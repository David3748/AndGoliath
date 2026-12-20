import * as K from '../pen.js';

/* songs, second pass: Fast Car, Paul Revere, What Could Have Been, Seventeen, Vertigo, Nebraska.
   Research notes with sources: scripts/research/g04-songs.md */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
  /* ---------- shared ---------- */
  /* clip away the type, ramp alpha, unit size U, drift d, base line weight, right edge */
  const B = (c, O) => {
    const { w, h, S, p, i, sc, g, L } = O,
      pad = 6 * sc;
    c.beginPath();
    c.rect(0, 0, w, h);
    for (const r of L.rs) c.rect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
    c.clip('evenodd');
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.globalAlpha = sm(O.a * 2);
    return {
      U: Math.min(S, w * 0.19, h * 0.33),
      d: cl(p - i, -1.5, 1.5),
      lw: Math.max(0.5, 0.75 * sc),
      xr: w - g * 0.6,
    };
  };
  const inPoly = (pts, x, y) => {
    let s = 0;
    for (let k = 0, n = pts.length, j = n - 1; k < n; j = k++) {
      const xi = pts[k][0],
        yi = pts[k][1],
        xj = pts[j][0],
        yj = pts[j][1];
      if (yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s ^= 1;
    }
    return s;
  };
  /* Catmull-Rom through points (open) */
  const spl = (pts, n = 5) => {
    const o = [],
      m = pts.length;
    for (let k = 0; k < m - 1; k++) {
      const a = pts[Math.max(0, k - 1)],
        b = pts[k],
        e = pts[k + 1],
        f = pts[Math.min(m - 1, k + 2)];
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
    o.push(pts[m - 1]);
    return o;
  };
  /* a symmetric body from a half-width profile [[t,hw]], t from 0 (top) to 1 (bottom) */
  const prof = (ctrl) => {
    const half = spl(
        ctrl.map(([t, hw]) => [hw, t]),
        5,
      ),
      out = half.concat(
        half
          .slice()
          .reverse()
          .map(([x, y]) => [-x, y]),
      );
    const hw = (y) => {
      if (y <= 0 || y >= 1) return 0;
      let k = 1;
      while (k < half.length - 1 && half[k][1] < y) k++;
      const A = half[k - 1],
        Bq = half[k],
        u = (y - A[1]) / (Bq[1] - A[1] || 1);
      return A[0] + (Bq[0] - A[0]) * u;
    };
    return { out, hw };
  };

  const GP = prof([
    [0, 0],
    [0.015, 0.14],
    [0.05, 0.24],
    [0.12, 0.3],
    [0.22, 0.31],
    [0.33, 0.285],
    [0.42, 0.27],
    [0.52, 0.32],
    [0.64, 0.4],
    [0.76, 0.43],
    [0.88, 0.4],
    [0.96, 0.29],
    [0.99, 0.15],
    [1, 0],
  ]);
  const JP = prof([
    [0, 0],
    [0.015, 0.15],
    [0.06, 0.27],
    [0.14, 0.33],
    [0.24, 0.335],
    [0.33, 0.3],
    [0.41, 0.26],
    [0.5, 0.31],
    [0.62, 0.44],
    [0.74, 0.5],
    [0.86, 0.47],
    [0.95, 0.35],
    [0.99, 0.18],
    [1, 0],
  ]);
  /* a local drawing frame: origin (ox,oy), s px per unit, rotation rot. All pen work lifts at O.ok. */
  function F(O, ox, oy, s, rot = 0) {
    const cr = Math.cos(rot),
      sr = Math.sin(rot),
      ok = O.ok,
      T = (x, y) => [ox + (x * cr - y * sr) * s, oy + (x * sr + y * cr) * s];
    const f = {
      T,
      s,
      ln(P, x1, y1, x2, y2) {
        const A = T(x1, y1),
          Bq = T(x2, y2);
        seg(P, A[0], A[1], Bq[0], Bq[1], ok, 0, 5);
      },
      cv(P, n, g) {
        trace(
          P,
          n,
          (t) => {
            const q = g(t);
            return q ? T(q[0], q[1]) : null;
          },
          ok,
          0,
        );
      },
      pl(P, pts, close = 1) {
        const n = pts.length;
        for (let k = 0; k < n - (close ? 0 : 1); k++) {
          const A = pts[k],
            Bq = pts[(k + 1) % n];
          f.ln(P, A[0], A[1], Bq[0], Bq[1]);
        }
      },
      el(P, x, y, rx, ry, a0 = 0, a1 = TAU) {
        f.cv(P, Math.max(8, Math.ceil((Math.abs(a1 - a0) * Math.max(rx, ry) * s) / 4)), (t) => {
          const an = a0 + (a1 - a0) * t;
          return [x + Math.cos(an) * rx, y + Math.sin(an) * ry];
        });
      },
      shape(c, pts) {
        c.beginPath();
        pts.forEach((q, k) => {
          const A = T(q[0], q[1]);
          k ? c.lineTo(A[0], A[1]) : c.moveTo(A[0], A[1]);
        });
        c.closePath();
      },
      fill(c, pts, st) {
        f.shape(c, pts);
        c.fillStyle = st;
        c.fill();
      },
      ellPts(x, y, rx, ry, n = 28, a0 = 0, a1 = TAU) {
        const o = [];
        for (let k = 0; k <= n; k++) {
          const an = a0 + ((a1 - a0) * k) / n;
          o.push([x + Math.cos(an) * rx, y + Math.sin(an) * ry]);
        }
        return o;
      },
      /* parallel hatching in local units; gap given in px */
      hat(P, x0, y0, x1, y1, gpx, an, inside) {
        const gp = gpx / s,
          ca = Math.cos(an),
          sa = Math.sin(an),
          mx = (x0 + x1) / 2,
          my = (y0 + y1) / 2,
          Rr = Math.hypot(x1 - x0, y1 - y0) / 2,
          n = Math.max(2, Math.ceil((2 * Rr * s) / 5));
        for (let o = -Rr; o <= Rr; o += gp)
          trace(
            P,
            n,
            (t) => {
              const u = -Rr + 2 * Rr * t,
                x = mx + ca * u - sa * o,
                y = my + sa * u + ca * o;
              return inside(x, y) ? T(x, y) : null;
            },
            ok,
            0,
          );
      },
      hatP(P, pts, gpx, an, also) {
        let a = 1e9,
          b = 1e9,
          e = -1e9,
          g = -1e9;
        for (const q of pts) {
          a = Math.min(a, q[0]);
          b = Math.min(b, q[1]);
          e = Math.max(e, q[0]);
          g = Math.max(g, q[1]);
        }
        f.hat(P, a, b, e, g, gpx, an, (x, y) => inPoly(pts, x, y) && (!also || also(x, y)));
      },
    };
    return f;
  }
  /* screen-space helpers */
  const poly = (P, pts, ok, close = 1, st = 5) => {
    const n = pts.length;
    for (let k = 0; k < n - (close ? 0 : 1); k++) {
      const A = pts[k],
        Bq = pts[(k + 1) % n];
      seg(P, A[0], A[1], Bq[0], Bq[1], ok, 0, st);
    }
  };
  const ell = (P, x, y, rx, ry, ok, a0 = 0, a1 = TAU) =>
    trace(
      P,
      Math.max(8, Math.ceil((Math.abs(a1 - a0) * Math.max(rx, ry)) / 4)),
      (t) => {
        const an = a0 + (a1 - a0) * t;
        return [x + Math.cos(an) * rx, y + Math.sin(an) * ry];
      },
      ok,
      0,
    );
  const fillP = (c, pts, st) => {
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fillStyle = st;
    c.fill();
  };
  const fillE = (c, x, y, rx, ry, st) => {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
    c.fillStyle = st;
    c.fill();
  };
  const hatch = (P, x0, y0, x1, y1, gp, an, inside, ok, st = 5) => {
    st = Math.max(st, 6.5);
    const ca = Math.cos(an),
      sa = Math.sin(an),
      cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      Rr = Math.hypot(x1 - x0, y1 - y0) / 2,
      n = Math.max(2, Math.ceil((2 * Rr) / st));
    for (let o = -Rr; o <= Rr; o += gp)
      trace(
        P,
        n,
        (t) => {
          const u = -Rr + 2 * Rr * t,
            x = cx + ca * u - sa * o,
            y = cy + sa * u + ca * o;
          return x < x0 || x > x1 || y < y0 || y > y1 || !inside(x, y) ? null : [x, y];
        },
        ok,
        0,
      );
  };

  const stroke = (c, P, st, lw) => {
    c.strokeStyle = st;
    c.lineWidth = lw;
    c.stroke(P);
  };
  const dots = (c, O, n, seed, x0, y0, x1, y1, rmin, rmax, st, skip) => {
    const D = new Path2D();
    for (let k = 0; k < n; k++) {
      if (R(k, seed) > O.a * 1.15) continue;
      const x = x0 + R(k, seed + 1) * (x1 - x0),
        y = y0 + R(k, seed + 2) * (y1 - y0),
        r = (rmin + R(k, seed + 3) * (rmax - rmin)) * O.sc;
      if (skip && skip(x, y)) continue;
      if (O.ok(x, y, r + 1)) {
        D.moveTo(x + r, y);
        D.arc(x, y, r, 0, TAU);
      }
    }
    c.fillStyle = st;
    c.fill(D);
  };
  const label = (c, O, txt, x, y, px, font, st, al = 'center') => {
    if (!O.ok(x, y, px * 0.6)) return;
    c.font = `${px}px ${font}`;
    c.textAlign = al;
    c.textBaseline = 'middle';
    c.fillStyle = st;
    c.fillText(txt, x, y);
  };
  /* bare stick-season tree */
  const tree = (P, O, x, y, len, an, dep, seed, id = 1) => {
    if (dep < 0 || len < 1.2) return;
    const x2 = x + Math.cos(an) * len,
      y2 = y + Math.sin(an) * len;
    seg(P, x, y, x2, y2, O.ok, 0, 4);
    const n = dep > 2 ? 2 + (R(id, seed) < 0.4 ? 1 : 0) : 2;
    for (let k = 0; k < n; k++) {
      const sp = (k / (n - 1 || 1) - 0.5) * 1.1 + (R(id * 3 + k, seed + 1) - 0.5) * 0.5;
      tree(P, O, x2, y2, len * (0.66 + R(id * 5 + k, seed + 2) * 0.16), an + sp, dep - 1, seed, id * 3 + k + 1);
    }
  };

  /* ---------- instruments ---------- */
  /* violin (bass=false) or double bass (bass=true); local unit = body length, body from y=0 to y=1 */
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
        c.lineWidth = lw * 1.3;
        c.beginPath();
        ln([0, 1], [0, 1 + ep]);
        c.stroke();
        c.lineWidth = lw * 0.8;
        c.beginPath();
        ln([-0.012, 1 + ep * 0.55], [0.012, 1 + ep * 0.55]);
        c.stroke();
      }
      // body: 3D rib side extrusion (solid carved instrument depth), knock-out, warm varnish wash, spruce grain, edge shading, purfling, outline
      const rib = M(S.O.map(([u, v]) => [u + (b ? 0.036 : 0.03), v + (b ? 0.014 : 0.01)]));
      c.beginPath();
      shape(c, rib);
      c.fillStyle = paper;
      c.fill();
      c.globalAlpha = ga * 0.24;
      c.fillStyle = ink;
      c.fill();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      pl(c, ok, rib, 1);
      c.stroke();
      const body = M(S.O);
      c.beginPath();
      shape(c, body);
      c.fillStyle = paper;
      c.fill();
      c.globalAlpha = ga * 0.22;
      c.fillStyle = acc2;
      c.fill();
      // carved-top varnish shadow falloff on lower-right side of arched belly
      c.save();
      c.beginPath();
      shape(c, body);
      c.clip();
      const shPt = T(0.14, 0.54);
      c.globalAlpha = ga * 0.09;
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(shPt[0], shPt[1], L * 0.24, L * 0.52, rot, 0, TAU);
      c.fill();
      // subtle sunlit bass-bar ridge highlight on left-center belly
      const hiPt = T(-0.08, 0.34);
      c.globalAlpha = ga * 0.35;
      c.fillStyle = paper;
      c.beginPath();
      c.ellipse(hiPt[0], hiPt[1], L * 0.085, L * 0.24, rot, 0, TAU);
      c.fill();
      c.restore();
      c.globalAlpha = ga;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.32;
      c.globalAlpha = ga * 0.55;
      c.beginPath();
      for (const [u, v0, v1] of GR[kind]) {
        const P = T(u, v0),
          Q = T(u, v1);
        seg(c, P[0], P[1], Q[0], Q[1], ok, 0, 6);
      }
      c.stroke();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      for (let k = 1; k < 3; k++) {
        const I = S.I[k];
        let run = [];
        for (const q of I) {
          if (
            q[0] > 0.06 + k * 0.02 &&
            ((q[1] > 0.09 && q[1] < (b ? 0.29 : 0.21)) || (q[1] > (b ? 0.6 : 0.62) && q[1] < 0.97))
          )
            run.push(T(...q));
          else {
            if (run.length > 1) pl(c, ok, run, 0);
            run = [];
          }
        }
        if (run.length > 1) pl(c, ok, run, 0);
      }
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      pl(c, ok, M(S.I[0]), 1);
      c.stroke();
      c.lineWidth = lw * 1.45;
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
      // bridge, standing face on, with its feet between the notches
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
          const q = T(sx * 0.095, v);
          c.beginPath();
          if (ok(q[0], q[1], L * 0.036)) c.ellipse(q[0], q[1], L * 0.019, L * 0.029, rot, 0, TAU);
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
        const q = T(-0.245, 0.28);
        for (let j = 0; j < 2; j++) {
          const f = (o.knock + j * 0.5) % 1,
            rr = L * (0.045 + f * 0.085);
          c.globalAlpha = ga * (1 - f) * 0.72;
          c.beginPath();
          trace(
            c,
            16,
            (t) => {
              const th = rot + PI * 0.72 + t * PI * 0.62;
              return [q[0] + Math.cos(th) * rr, q[1] + Math.sin(th) * rr];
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
  /* the instruments themselves are drawn by SI (true proportions); f is a local frame whose origin is the top of the body */
  function bowed(c, O, f, lw, bass) {
    const o = f.T(0, 0),
      e = f.T(0, 1),
      rot = Math.atan2(-(e[0] - o[0]), e[1] - o[1]);
    SI.inst(c, O, o[0], o[1], f.s, rot, lw, bass ? 'b' : 'v', {
      ep: 0.17,
      pluck: sm(O.a) * 0.5,
      knock: bass ? (((O.p * 1.1) % 1) + 1) % 1 : 0,
    });
  }
  /* a bow drawn in screen space from frog (x1,y1) to tip (x2,y2) */

  /* acoustic guitar; local unit = body length, body y 0..1, neck up to the nut */
  function guitar(c, O, f, lw, o = {}) {
    const Pf = o.jumbo ? JP : GP,
      P = new Path2D(),
      H = new Path2D(),
      N = new Path2D(),
      S = new Path2D(),
      ga = c.globalAlpha,
      p = O.p;
    const nut = o.nut || -0.74,
      sad = 0.73,
      Ls = sad - nut,
      fy = (n) => nut + Ls * (1 - Math.pow(2, -n / 12)),
      fe = 0.21,
      hn = 0.045,
      he = 0.058,
      sh = o.jumbo ? 0.3 : 0.29,
      sr = o.jumbo ? 0.12 : 0.11;
    f.fill(c, Pf.out, O.paper);
    c.globalAlpha = ga * 0.16;
    f.fill(c, Pf.out, O.acc2);
    c.globalAlpha = ga;
    f.pl(P, Pf.out);
    f.pl(
      H,
      Pf.out.map(([x, y]) => [x * 0.955, 0.022 + y * 0.956]),
    );
    f.hat(H, -0.5, 0, 0.5, 1, Math.max(1.6, 2.2 * O.sc), 1.1, (x, y) => {
      const q = Pf.hw(y);
      return x > q * 0.55 && x < q * 0.93;
    });
    f.el(P, 0, sh, sr, sr);
    f.el(H, 0, sh, sr * 1.14, sr * 1.14);
    f.el(H, 0, sh, sr * 1.24, sr * 1.24);
    const pg = o.jumbo
      ? [
          [0.06, 0.4],
          [0.14, 0.3],
          [0.26, 0.33],
          [0.33, 0.45],
          [0.36, 0.6],
          [0.28, 0.72],
          [0.18, 0.64],
          [0.1, 0.5],
        ]
      : [
          [0.08, 0.38],
          [0.15, 0.31],
          [0.24, 0.36],
          [0.26, 0.48],
          [0.2, 0.58],
          [0.12, 0.5],
        ];
    const pgs = spl(pg.concat([pg[0]]), 4);
    c.globalAlpha = ga * 0.35;
    f.fill(c, pgs, O.ink2);
    c.globalAlpha = ga;
    f.pl(H, pgs);
    if (o.jumbo) {
      const m = spl(
        [
          [-0.24, 0.73],
          [-0.2, 0.7],
          [-0.12, 0.71],
          [-0.07, 0.69],
          [0, 0.705],
          [0.07, 0.69],
          [0.12, 0.71],
          [0.2, 0.7],
          [0.24, 0.73],
          [0.2, 0.76],
          [0.12, 0.745],
          [0.07, 0.765],
          [0, 0.75],
          [-0.07, 0.765],
          [-0.12, 0.745],
          [-0.2, 0.76],
          [-0.24, 0.73],
        ],
        3,
      );
      f.fill(c, m, O.paper);
      f.pl(P, m);
    } else {
      const bq = [
        [-0.14, 0.71],
        [0.14, 0.71],
        [0.14, 0.75],
        [-0.14, 0.75],
      ];
      f.fill(c, bq, O.paper);
      f.pl(P, bq);
    }
    f.ln(P, -0.06, sad, 0.06, sad - 0.004);
    const fb = [
      [-hn, nut],
      [hn, nut],
      [he, fe],
      [-he, fe],
    ];
    f.fill(c, fb, O.paper);
    f.pl(N, fb);
    for (let n = 1; n < 20; n++) {
      const y = fy(n);
      if (y > fe) break;
      const u = (y - nut) / (fe - nut),
        ww = hn + (he - hn) * u;
      f.ln(N, -ww, y, ww, y);
    }
    for (const n of [3, 5, 7, 9, 15]) {
      const y = (fy(n) + fy(n - 1)) / 2;
      if (y < fe) f.el(N, 0, y, 0.008, 0.008);
    }
    const y12 = (fy(12) + fy(11)) / 2;
    f.el(N, -0.02, y12, 0.008, 0.008);
    f.el(N, 0.02, y12, 0.008, 0.008);
    const hs = [
      [-hn, nut],
      [-0.07, nut - 0.2],
      [-0.04, nut - 0.24],
      [0, nut - 0.225],
      [0.04, nut - 0.24],
      [0.07, nut - 0.2],
      [hn, nut],
    ];
    f.fill(c, hs, O.paper);
    f.pl(N, hs);
    for (let k = 0; k < 3; k++)
      for (const g of [-1, 1]) {
        const y = nut - 0.05 - k * 0.055,
          x = g * (0.05 + k * 0.006);
        f.el(N, x, y, 0.011, 0.011);
        f.ln(N, x + g * 0.011, y, x + g * 0.04, y);
        f.el(N, x + g * 0.05, y, 0.012, 0.008);
      }
    if (o.capo) {
      const y = fy(o.capo) - 0.014,
        cp = [
          [-hn * 1.45, y - 0.012],
          [hn * 1.45, y - 0.012],
          [hn * 1.45, y + 0.012],
          [-hn * 1.45, y + 0.012],
        ];
      f.fill(c, cp, O.acc);
      f.pl(N, cp);
      f.ln(N, hn * 1.45, y, hn * 2.6, y - 0.03);
      f.ln(N, hn * 2.6, y - 0.03, hn * 3.2, y - 0.02);
    }
    const vib = o.vib || 0;
    for (let k = 0; k < 6; k++) {
      const u = (k - 2.5) / 2.5,
        a0 = u * hn * 0.8,
        a1 = u * 0.05,
        ph = p * 9 + k * 1.7;
      f.cv(S, 36, (t) => [
        a0 + (a1 - a0) * t + vib * Math.sin(t * PI) * Math.sin(ph + t * 3) * (1 - k * 0.08),
        nut + (sad - nut) * t,
      ]);
    }
    stroke(c, H, O.ink, lw * 0.42);
    stroke(c, P, O.ink, lw);
    stroke(c, N, O.ink, lw * 0.8);
    stroke(c, S, O.ink, lw * 0.38);
  }
  /* mic on a stand: base at (x,yb), top at height ht, boom toward dir (+1 right / -1 left) */
  function micStand(c, O, x, yb, ht, dir, lw, slim) {
    const P = new Path2D(),
      ok = O.ok,
      tY = yb - ht,
      hubY = yb - ht * 0.068,
      bl = ht * 0.3,
      ex = x + dir * bl * 0.8,
      ey = tY - bl * 0.24;
    // tripod legs with rubber foot caps and hub collar
    for (const g of [-1, -0.22, 1]) {
      const fx = x + g * ht * 0.13;
      seg(P, x, hubY, fx, yb, ok, 0, 4);
      seg(P, fx - ht * 0.012, yb, fx + ht * 0.012, yb, ok, 0, 2);
    }
    fillE(c, x, hubY, ht * 0.018, ht * 0.012, O.ink);
    // telescoping shaft + mid-height clutch collar + boom clamp
    seg(P, x, hubY, x, tY, ok, 0, 5);
    fillE(c, x, yb - ht * 0.54, ht * 0.014, ht * 0.01, O.ink);
    fillE(c, x, tY, ht * 0.018, ht * 0.016, O.ink);
    // boom arm with counterweight at back tail
    const bx0 = x - dir * bl * 0.3,
      by0 = tY + bl * 0.09;
    seg(P, bx0, by0, ex, ey, ok, 0, 4);
    fillE(c, bx0, by0, ht * 0.018, ht * 0.015, O.ink);
    const ml = ht * (slim ? 0.2 : 0.155),
      an = Math.atan2(0.55, dir),
      mx = ex + Math.cos(an) * ml * 0.1,
      my = ey + Math.sin(an) * ml * 0.1,
      hx = mx + Math.cos(an) * ml,
      hy = my + Math.sin(an) * ml,
      nx = -Math.sin(an),
      ny = Math.cos(an),
      r0 = ml * 0.1,
      r1 = ml * (slim ? 0.13 : 0.16);
    const body = [
      [mx + nx * r0, my + ny * r0],
      [hx + nx * r1, hy + ny * r1],
      [hx - nx * r1, hy - ny * r1],
      [mx - nx * r0, my - ny * r0],
    ];
    fillP(c, body, O.paper);
    poly(P, body, ok, 1, 3);
    const gx = hx + Math.cos(an) * r1 * (slim ? 1.6 : 1.1),
      gy = hy + Math.sin(an) * r1 * (slim ? 1.6 : 1.1);
    if (slim) {
      const gr = [
        [hx + nx * r1, hy + ny * r1],
        [gx + nx * r1 * 0.8, gy + ny * r1 * 0.8],
        [gx - nx * r1 * 0.8, gy - ny * r1 * 0.8],
        [hx - nx * r1, hy - ny * r1],
      ];
      fillP(c, gr, O.paper);
      poly(P, gr, ok, 1, 3);
      const G = new Path2D();
      for (let k = 1; k < 4; k++) {
        const t = k / 4;
        seg(
          G,
          hx + (gx - hx) * t + nx * r1,
          hy + (gy - hy) * t + ny * r1,
          hx + (gx - hx) * t - nx * r1,
          hy + (gy - hy) * t - ny * r1,
          ok,
          0,
          3,
        );
      }
      stroke(c, G, O.ink, lw * 0.4);
    } else {
      fillE(c, gx, gy, r1 * 1.25, r1 * 1.25, O.paper);
      ell(P, gx, gy, r1 * 1.25, r1 * 1.25, ok);
      const G = new Path2D();
      hatch(
        G,
        gx - r1 * 1.3,
        gy - r1 * 1.3,
        gx + r1 * 1.3,
        gy + r1 * 1.3,
        Math.max(1.4, r1 * 0.4),
        0.8,
        (u, v) => (u - gx) ** 2 + (v - gy) ** 2 < r1 * r1 * 1.4,
        ok,
        3,
      );
      stroke(c, G, O.ink, lw * 0.35);
    }
    stroke(c, P, O.ink, lw * 0.85);
  }
  /* boxy 80s sedan, side view, facing dir */

  /* a sedan seen from behind, centred at (x,y) ground, width W; plate colour */

  /* ================= FAST CAR ================= */
  /* Wembley '88: one spotlight, a lone mic and an acoustic guitar, the twin towers over the stands */
  function wembley(c, O) {
    const { w, h, cy, a, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    c.save();
    const ink = O.ink,
      cx = xr - U * 1.4 + d * U * 0.08,
      gy = cy + U * 0.42,
      yr = gy - U * 1.02,
      xl = cx - U * 2.75,
      xe = Math.min(w - 18, cx + U * 1.88),
      rim = (x) => yr + U * 0.11 * ((x - cx) / (U * 2.55)) ** 2;
    const P = new Path2D(),
      Hh = new Path2D(),
      ga = c.globalAlpha;
    // the iconic Wembley Twin Towers receding beyond the far stands (atmospheric ink2 weight)
    for (const tx of [cx - U * 2.02, cx - U * 1.6]) {
      const W = U * 0.135,
        Ht = U * 1.02 * sm(a * 1.5),
        yb = rim(tx) + U * 0.025,
        y1 = yb - Ht * 0.54,
        y2 = yb - Ht * 0.76;
      if (Ht < U * 0.05) continue;
      const sh = [
          [tx - W / 2, yb],
          [tx - W / 2, y1],
          [tx + W / 2, y1],
          [tx + W / 2, yb],
        ],
        up = [
          [tx - W * 0.42, y1],
          [tx - W * 0.42, y2],
          [tx + W * 0.42, y2],
          [tx + W * 0.42, y1],
        ];
      fillP(c, sh, O.paper);
      fillP(c, up, O.paper);
      fillE(c, tx, y2, W * 0.42, W * 0.54, O.paper);
      // delicate right-side directional shadow across tower shaft & ogee dome
      c.globalAlpha = ga * 0.12;
      fillP(
        c,
        [
          [tx + W * 0.12, yb],
          [tx + W * 0.12, y1],
          [tx + W / 2, y1],
          [tx + W / 2, yb],
        ],
        ink,
      );
      c.globalAlpha = ga;
      poly(P, sh, ok, 0, 4);
      poly(P, up, ok, 0, 4);
      // crisp cornice ledges
      seg(P, tx - W * 0.64, y1, tx + W * 0.64, y1, ok, 0, 3);
      seg(P, tx - W * 0.64, y1 + W * 0.11, tx + W * 0.64, y1 + W * 0.11, ok, 0, 3);
      seg(P, tx - W * 0.54, y2, tx + W * 0.54, y2, ok, 0, 3);
      // concrete vertical flutes
      for (const g of [-0.26, 0, 0.26]) seg(Hh, tx + g * W, yb, tx + g * W, y1 + W * 0.11, ok, 0, 4);
      // recessed arched belfry openings
      for (const g of [-1, 0, 1]) {
        const ax = tx + g * W * 0.24,
          aw = W * 0.08,
          at = y2 + W * 0.16,
          ab = y1 - W * 0.1;
        c.globalAlpha = ga * 0.42;
        fillE(c, ax, at, aw, aw, O.ink2);
        fillP(
          c,
          [
            [ax - aw, at],
            [ax + aw, at],
            [ax + aw, ab],
            [ax - aw, ab],
          ],
          O.ink2,
        );
        c.globalAlpha = ga;
        ell(P, ax, at, aw, aw, ok, PI, TAU);
        seg(P, ax - aw, at, ax - aw, ab, ok, 0, 3);
        seg(P, ax + aw, at, ax + aw, ab, ok, 0, 3);
      }
      // domed cupola + meridian ribs
      ell(P, tx, y2, W * 0.42, W * 0.54, ok, PI, TAU);
      for (const f of [-0.5, 0.5]) {
        trace(
          Hh,
          10,
          (t) => {
            const an = -PI / 2 + t * (PI / 2);
            return [tx + Math.sign(f) * Math.cos(an) * W * 0.42 * Math.abs(f), y2 + Math.sin(an) * W * 0.54];
          },
          ok,
          0,
        );
      }
      // flagstaff + fluttering Wembley pennant (O.acc echo!)
      const fy = yb - Ht;
      seg(P, tx, y2 - W * 0.54, tx, fy, ok, 0, 3);
      if (ok(tx, fy, 4))
        fillP(
          c,
          [
            [tx, fy],
            [tx + W * 0.38, fy + W * 0.08],
            [tx, fy + W * 0.19],
          ],
          O.acc,
        );
    }
    c.globalAlpha = ga * 0.72;
    stroke(c, Hh, O.ink2, lw * 0.4);
    stroke(c, P, O.ink2, lw * 0.68);
    c.globalAlpha = ga;

    // stadium bowl stands: curved concrete rim canopy, deck tiers, radiating stair aisles, seated crowd texture dashes
    const StRim = new Path2D(),
      StH = new Path2D();
    trace(
      StRim,
      64,
      (t) => {
        const x = xl + (xe - xl) * t;
        return [x, rim(x)];
      },
      ok,
      0,
    );
    // subtle fascia canopy overhang shadow along roof rim
    trace(
      StRim,
      64,
      (t) => {
        const x = xl + (xe - xl) * t;
        return [x, rim(x) + U * 0.032];
      },
      ok,
      0,
    );
    for (let r = 1; r < 8; r++) {
      trace(
        StH,
        56,
        (t) => {
          const x = xl + (xe - xl) * t;
          return [x, rim(x) + U * (0.04 + r * 0.105)];
        },
        ok,
        0,
      );
    }
    // radiating vertical aisle stairways cutting cleanly down the stadium bowl
    for (let ai = 0; ai < 9; ai++) {
      const f = 0.06 + (ai / 8) * 0.88,
        axTop = xl + (xe - xl) * f,
        ayTop = rim(axTop) + U * 0.035,
        lean = (f - 0.5) * U * 0.22;
      seg(StH, axTop, ayTop, axTop + lean, gy - U * 0.08, ok, 0, 5);
    }
    // quiet rhythmic horizontal crowd stroke dashes nestled neatly along the tiers (not pepper dots!)
    for (let r = 0; r < 7; r++) {
      for (let k = 0; k < 44; k++) {
        if (R(r * 73 + k, 801) > a * 0.92) continue;
        const x = xl + R(r * 59 + k, 802) * (xe - xl),
          y = rim(x) + U * (0.075 + r * 0.105 + (R(r * 37 + k, 803) - 0.5) * 0.038);
        if (y > gy - U * 0.1 || !ok(x, y, 2)) continue;
        const dl = (1.8 + R(r * 23 + k, 804) * 3.0) * sc;
        seg(StH, x, y, x + dl, y, ok, 0, 2);
      }
    }
    c.globalAlpha = ga * 0.65;
    stroke(c, StH, O.ink2, lw * 0.42);
    c.globalAlpha = ga;
    stroke(c, StRim, ink, lw * 0.82);

    // main concert stage: velvety pleated backdrop, perspective plank deck, truss, rigged line arrays, par-cans
    const tt = gy - U * 1.18,
      dk = U * 0.13,
      S1 = new Path2D(),
      S2 = new Path2D(),
      bx0 = cx - U * 1.12,
      bx1 = cx + U * 1.12;
    const bd = [
      [bx0, gy - dk],
      [bx0, tt],
      [bx1, tt],
      [bx1, gy - dk],
    ];
    fillP(c, bd, O.paper);
    // dark velvet stage backdrop wash (heavier toward wings, slightly softer around center spotlight)
    c.globalAlpha = ga * 0.11;
    fillP(c, bd, ink);
    c.globalAlpha = ga * 0.1;
    fillP(
      c,
      [
        [bx0, gy - dk],
        [bx0, tt],
        [cx - U * 0.45, tt],
        [cx - U * 0.45, gy - dk],
      ],
      ink,
    );
    fillP(
      c,
      [
        [cx + U * 0.45, gy - dk],
        [cx + U * 0.45, tt],
        [bx1, tt],
        [bx1, gy - dk],
      ],
      ink,
    );
    c.globalAlpha = ga;
    // soft vertical acoustic curtain drapery pleats + delicate horizon cross-tone
    for (let px = bx0 + U * 0.04; px < bx1; px += U * 0.055) {
      const dist = Math.abs(px - cx) / (U * 1.12);
      if (dist < 0.25 && R((px * 0.2) | 0, 811) < 0.35) continue;
      seg(S2, px + Math.sin(px * 0.14) * U * 0.008, tt + U * 0.05, px, gy - dk, ok, 0, 6);
    }
    // subtle horizontal scrim seams
    for (const fy of [0.32, 0.66]) {
      seg(S2, bx0, tt + (gy - dk - tt) * fy, bx1, tt + (gy - dk - tt) * fy, ok, 0, 6);
    }
    // perspective-converging stage deck & pleated front fascia apron
    const deck = [
        [cx - U * 1.14, gy - dk],
        [cx + U * 1.14, gy - dk],
        [cx + U * 1.29, gy],
        [cx - U * 1.29, gy],
      ],
      face = [
        [cx - U * 1.29, gy],
        [cx + U * 1.29, gy],
        [cx + U * 1.29, gy + U * 0.15],
        [cx - U * 1.29, gy + U * 0.15],
      ];
    fillP(c, deck, O.paper);
    fillP(c, face, O.paper);
    c.globalAlpha = ga * 0.12;
    fillP(c, face, ink);
    c.globalAlpha = ga;
    // stage deck planks fanning slightly in one-point perspective
    for (let k = 1; k < 16; k++) {
      const u = k / 16;
      seg(
        S2,
        cx - U * 1.14 + U * 2.28 * u,
        gy - dk,
        cx - U * 1.29 + U * 2.58 * u,
        gy,
        ok,
        0,
        4,
      );
    }
    poly(S1, deck, ok);
    poly(S1, face, ok);
    // vertical pleated stage skirting fascia
    for (let x = cx - U * 1.29 + U * 0.085; x < cx + U * 1.29; x += U * 0.085)
      seg(S2, x, gy, x, gy + U * 0.15, ok, 0, 4);
    // sleek box-truss towers & overhead lighting gantry
    const truss = (x1, y1, x2, y2, wd) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1,
        nx = ((-(y2 - y1) / L) * wd) / 2,
        ny = (((x2 - x1) / L) * wd) / 2;
      seg(S1, x1 + nx, y1 + ny, x2 + nx, y2 + ny, ok, 0, 5);
      seg(S1, x1 - nx, y1 - ny, x2 - nx, y2 - ny, ok, 0, 5);
      const n = Math.max(2, Math.round(L / wd));
      for (let k = 0; k < n; k++) {
        const t0 = k / n,
          t1 = (k + 1) / n,
          g = k % 2 ? 1 : -1;
        seg(
          S2,
          x1 + (x2 - x1) * t0 + nx * g,
          y1 + (y2 - y1) * t0 + ny * g,
          x1 + (x2 - x1) * t1 - nx * g,
          y1 + (y2 - y1) * t1 - ny * g,
          ok,
          0,
          4,
        );
        seg(
          S2,
          x1 + (x2 - x1) * t0 + nx,
          y1 + (y2 - y1) * t0 + ny,
          x1 + (x2 - x1) * t0 - nx,
          y1 + (y2 - y1) * t0 - ny,
          ok,
          0,
          3,
        );
      }
    };
    for (const g of [-1, 1]) truss(cx + g * U * 1.19, gy - dk, cx + g * U * 1.19, tt, U * 0.072);
    truss(cx - U * 1.3, tt, cx + U * 1.3, tt, U * 0.072);
    // suspended curved line-array speaker stacks hung on twin rigging chains
    for (const g of [-1, 1]) {
      const sx = cx + g * U * 0.96;
      // rigging chains from truss down to top bumper frame
      seg(S2, sx - U * 0.055, tt + U * 0.036, sx - U * 0.055, tt + U * 0.1, ok, 0, 2);
      seg(S2, sx + U * 0.055, tt + U * 0.036, sx + U * 0.055, tt + U * 0.1, ok, 0, 2);
      for (let k = 0; k < 5; k++) {
        const y = tt + U * (0.1 + k * 0.115),
          tilt = g * k * U * 0.008,
          bxs = [
            [sx - U * 0.078 + tilt, y],
            [sx + U * 0.078 + tilt, y],
            [sx + U * 0.072 + tilt, y + U * 0.105],
            [sx - U * 0.072 + tilt, y + U * 0.105],
          ];
        fillP(c, bxs, O.paper);
        c.globalAlpha = ga * 0.14;
        fillP(c, bxs, ink);
        c.globalAlpha = ga;
        poly(S1, bxs, ok, 1, 3);
        // dual woofer driver cones inside each line-array cabinet
        ell(S2, sx + tilt - U * 0.032, y + U * 0.052, U * 0.022, U * 0.026, ok);
        ell(S2, sx + tilt + U * 0.032, y + U * 0.052, U * 0.022, U * 0.026, ok);
      }
    }
    // par-can lighting fixtures with yokes hung along the overhead truss
    const lx = cx + U * 0.42,
      ly = tt + U * 0.06;
    for (let k = 0; k < 7; k++) {
      const x = cx + U * (-0.75 + k * 0.25),
        lit = Math.abs(x - lx) < 1,
        cn = [
          [x - U * 0.036, tt + U * 0.038],
          [x + U * 0.036, tt + U * 0.038],
          [x + U * 0.024, tt + U * 0.106],
          [x - U * 0.024, tt + U * 0.106],
        ];
      fillP(c, cn, lit ? O.acc : O.paper);
      poly(S1, cn, ok, 1, 3);
      if (lit) {
        // glowing bright lens rim on the ONE active spotlight!
        fillE(c, x, tt + U * 0.108, U * 0.024, U * 0.01, O.acc2);
      }
    }
    // low angled floor wedge monitors flanking the center stage apron
    for (const mx of [cx - U * 0.62, cx + U * 0.56]) {
      const wdPts = [
        [mx - U * 0.09, gy - U * 0.01],
        [mx - U * 0.075, gy - U * 0.07],
        [mx + U * 0.075, gy - U * 0.07],
        [mx + U * 0.09, gy - U * 0.01],
      ];
      fillP(c, wdPts, O.paper);
      c.globalAlpha = ga * 0.18;
      fillP(c, wdPts, ink);
      c.globalAlpha = ga;
      poly(S1, wdPts, ok, 1, 3);
    }
    stroke(c, S2, O.ink2, lw * 0.42);
    stroke(c, S1, ink, lw * 0.85);

    // THE ONE SPOTLIGHT: soft layered volumetric beam + glowing concentric floor pool + dust motes
    const px = cx - U * 0.06,
      py = gy - U * 0.055,
      rx = U * 0.4 * (0.65 + 0.35 * sm(a)),
      bmOuter = [
        [lx - U * 0.026, ly + U * 0.048],
        [lx + U * 0.026, ly + U * 0.048],
        [px + rx * 1.12, py],
        [px - rx * 1.12, py],
      ],
      bmInner = [
        [lx - U * 0.014, ly + U * 0.048],
        [lx + U * 0.014, ly + U * 0.048],
        [px + rx * 0.64, py],
        [px - rx * 0.64, py],
      ];
    // outer warm atmospheric light shaft
    c.globalAlpha = ga * 0.13 * sm(a * 1.3);
    fillP(c, bmOuter, O.acc);
    // brighter intense inner core beam echoing O.acc2 warmth
    c.globalAlpha = ga * 0.16 * sm(a * 1.3);
    fillP(c, bmInner, O.acc2);
    // layered concentric light pool on the wooden stage deck
    c.globalAlpha = ga * 0.2 * sm(a * 1.3);
    fillE(c, px, py, rx * 1.12, rx * 0.165, O.acc);
    c.globalAlpha = ga * 0.3 * sm(a * 1.3);
    fillE(c, px, py, rx * 0.66, rx * 0.1, O.acc2);
    // delicate dust motes dancing strictly inside the spotlight shaft
    const Motes = new Path2D();
    for (let k = 0; k < 16; k++) {
      const f = 0.2 + R(k, 818) * 0.72,
        wAt = 0.03 + (rx * 0.9 - 0.03) * f,
        mx0 = lx + (px - lx) * f + (R(k, 819) * 2 - 1) * wAt,
        my0 = ly + U * 0.05 + (py - (ly + U * 0.05)) * f,
        mr = (0.7 + R(k, 820) * 0.85) * sc;
      if (ok(mx0, my0, mr + 1)) {
        Motes.moveTo(mx0 + mr, my0);
        Motes.arc(mx0, my0, mr, 0, TAU);
      }
    }
    c.globalAlpha = ga * 0.55;
    c.fillStyle = O.paper;
    c.fill(Motes);
    c.globalAlpha = ga;
    // crisp delicate outer shaft edge hairlines
    const Bm = new Path2D();
    seg(Bm, bmOuter[0][0], bmOuter[0][1], bmOuter[3][0], bmOuter[3][1], ok, 0, 5);
    seg(Bm, bmOuter[1][0], bmOuter[1][1], bmOuter[2][0], bmOuter[2][1], ok, 0, 5);
    c.globalAlpha = ga * 0.55;
    stroke(c, Bm, O.acc, lw * 0.45);
    c.globalAlpha = ga;

    // long dramatic leftward cast shadows across the lit deck pool from guitar & mic stands
    const gs = U * 0.34,
      gx = px - U * 0.15,
      gyb = py - U * 0.015,
      mx = px + U * 0.16;
    c.globalAlpha = ga * 0.2;
    fillE(c, gx - U * 0.14, py + U * 0.006, U * 0.19, U * 0.025, ink);
    fillE(c, mx - U * 0.14, py + U * 0.006, U * 0.18, U * 0.02, ink);
    c.globalAlpha = ga;
    // snaking mic cable coiled across the deck planks from the tripod base
    const Cbl = new Path2D();
    trace(
      Cbl,
      20,
      (t) => [mx + t * U * 0.36, py + Math.sin(t * PI * 2.2) * U * 0.022 + t * U * 0.01],
      ok,
      0,
    );
    stroke(c, Cbl, ink, lw * 0.65);

    // the lone acoustic guitar on a proper A-frame cradle stand, and the boom mic
    const f = F(O, gx, gyb - gs, gs, -0.07);
    const St = new Path2D();
    seg(St, gx - U * 0.11, py, gx + U * 0.01, gyb - gs * 0.5, ok, 0, 4);
    seg(St, gx + U * 0.1, py, gx - U * 0.01, gyb - gs * 0.5, ok, 0, 4);
    seg(St, gx - U * 0.125, py, gx - U * 0.095, py, ok, 0, 2);
    seg(St, gx + U * 0.085, py, gx + U * 0.115, py, ok, 0, 2);
    seg(St, gx - U * 0.08, py - gs * 0.18, gx + U * 0.07, py - gs * 0.18, ok, 0, 2);
    stroke(c, St, ink, lw * 0.85);
    guitar(c, O, f, lw * 0.82, {});
    micStand(c, O, mx, py, U * 0.8, -1, lw);

    // horizontal pit barricade rail cleanly separating stage apron from crowd sea
    const barY = gy + U * 0.24;
    const Bar = new Path2D();
    seg(Bar, xl, barY, xe, barY, ok, 0, 6);
    for (let x = xl + U * 0.12; x < xe; x += U * 0.24) seg(Bar, x, barY, x, barY + U * 0.075, ok, 0, 3);
    c.globalAlpha = ga * 0.65;
    stroke(c, Bar, ink, lw * 0.65);
    c.globalAlpha = ga;

    // FOREGROUND CROWD: dense editorial-etching silhouette sea (replaces wireframe bubble wrap!)
    const Hd = new Path2D();
    let y = gy + U * 0.31;
    for (let row = 0; row < 10 && y < h + 16; row++) {
      const fRow = row / 9,
        r = U * (0.019 + row * 0.0072),
        st = r * 2.15,
        RowSil = new Path2D(),
        Rim = new Path2D();
      if (R(row, 830) * 0.45 + 0.3 > a * 1.3) {
        y += r * 1.85;
        continue;
      }
      for (let x = xl - st * 0.5 + (row % 2) * st * 0.5, k = 0; x < xe + st; x += st, k++) {
        const jx = x + (R(row * 91 + k, 831) - 0.5) * r * 1.1,
          jy = y + (R(row * 53 + k, 832) - 0.5) * r * 0.58;
        if (!ok(jx, jy, r * 1.1)) continue;
        // head & rounded shoulders fused into solid silhouette mass
        RowSil.moveTo(jx + r * 0.94, jy);
        RowSil.ellipse(jx, jy, r * 0.94, r * 1.06, 0, 0, TAU);
        RowSil.moveTo(jx - r * 1.95, jy + r * 2.6);
        RowSil.quadraticCurveTo(jx - r * 1.6, jy + r * 0.85, jx, jy + r * 0.88);
        RowSil.quadraticCurveTo(jx + r * 1.6, jy + r * 0.85, jx + r * 1.95, jy + r * 2.6);
        RowSil.closePath();
        // delicate upper crown rim-light arc catching the stage glow from above!
        ell(Rim, jx, jy, r * 0.88, r * 0.98, ok, PI * 1.15, PI * 1.85);
        // occasional natural bent-elbow raised arms & palms silhouetted against the lit arena
        if (R(row * 71 + k, 833) < 0.055 && row > 0) {
          const side = R(row * 17 + k, 834) < 0.5 ? 1 : -1,
            ax0 = jx + side * r * 1.2,
            ay0 = jy + r * 0.95,
            elX = ax0 + side * r * 0.32,
            elY = jy - r * 0.65,
            hdX = elX - side * r * 0.14 + (R(k, 835) - 0.5) * r * 0.35,
            hdY = jy - r * (2.15 + R(row + k, 836) * 0.6);
          seg(Hd, ax0, ay0, elX, elY, ok, 0, 3);
          seg(Hd, elX, elY, hdX, hdY, ok, 0, 3);
          // tiny open palm dot
          Hd.moveTo(hdX + r * 0.24, hdY);
          Hd.arc(hdX, hdY, r * 0.24, 0, TAU);
        }
      }
      // stepping deeper from lighter distant front-row silhouettes down to rich dark foreground rows!
      c.fillStyle = O.paper;
      c.fill(RowSil);
      c.globalAlpha = ga * (0.28 + fRow * 0.56);
      c.fillStyle = fRow < 0.35 ? O.ink2 : ink;
      c.fill(RowSil);
      // subtle crisp rim highlight along the top edge of every silhouetted head
      c.globalAlpha = ga * (0.55 - fRow * 0.18);
      stroke(c, Rim, O.paper, Math.max(0.45, lw * 0.68));
      c.globalAlpha = ga;
      y += r * 1.85;
    }
    c.globalAlpha = ga * 0.78;
    stroke(c, Hd, ink, lw * 1.15);
    c.fillStyle = ink;
    c.fill(Hd);
    c.restore();
  }

  /* Capo II: the riff, a capo on the second fret and the four shapes that loop for two minutes */

  /* Checkout: the market at night, the car leaving, the city lit on the horizon */

  /* ================= PAUL REVERE ================= */
  /* a ridge with asymmetrical crest, spur shadow, serrated treeline, and ski trails cut through forest hatch */
  function mountain(c, O, x0, x1, yb, top, seed, lw, trails) {
    const P = new Path2D(),
      H = new Path2D(),
      H2 = new Path2D(),
      ok = O.ok,
      sc = O.sc;
    const ry = (x) => {
      const u = cl((x - x0) / (x1 - x0), 0, 1);
      // natural Green Mountain asymmetric shoulder: steeper left approach, long eastern spur
      const env = Math.pow(Math.sin(Math.pow(u, 0.86) * PI), 1.12);
      const ridge = 0.84 + 0.1 * Math.sin(u * 6.5 + seed) + 0.06 * Math.cos(u * 13.5 + seed * 1.9);
      return yb - (yb - top) * env * ridge;
    };
    const pts = [];
    for (let k = 0; k <= 56; k++) {
      const x = x0 + ((x1 - x0) * k) / 56;
      pts.push([x, ry(x)]);
    }
    fillP(
      c,
      pts.concat([
        [x1, yb],
        [x0, yb],
      ]),
      O.paper,
    );
    // distant secondary ridge behind the left shoulder for atmospheric depth
    const backPts = [];
    for (let k = 0; k <= 28; k++) {
      const u = k / 28,
        bx = x0 - (x1 - x0) * 0.14 + u * (x1 - x0) * 0.62,
        bh = (yb - top) * 0.68 * Math.pow(Math.sin(u * PI), 1.2) * (0.9 + 0.1 * Math.sin(u * 9 + seed + 3));
      backPts.push([bx, yb - bh]);
    }
    const Bp = new Path2D();
    poly(Bp, backPts, ok, 0, 5);
    stroke(c, Bp, O.ink2, lw * 0.45);
    // serrated conifer treeline along the main crest
    for (let k = 1; k < 56; k++) {
      const [px, py] = pts[k],
        u = k / 56;
      if (u < 0.08 || u > 0.94) continue;
      const th = (2.2 + R(k, seed + 20) * 3.8) * sc;
      seg(P, px, py + 0.8 * sc, px, py - th, ok, 0, 3);
      if (R(k, seed + 21) > 0.35) {
        seg(P, px - 1.4 * sc, py - th * 0.35, px, py - th * 0.95, ok, 0, 2);
        seg(P, px + 1.4 * sc, py - th * 0.35, px, py - th * 0.95, ok, 0, 2);
      }
    }
    poly(P, pts, ok, 0, 5);
    // ski trails: winding narrow ribbons carved through the forest hatch
    const T = (trails || []).map(([u, wd], idx) => {
      const x = x0 + (x1 - x0) * u;
      return { x, y: ry(x), wd, idx };
    });
    const trailX = (tr, y) => {
      const dy = Math.max(0, y - tr.y);
      return tr.x + dy * 0.36 + Math.sin(dy * 0.024 + tr.idx * 2.1) * (10 * sc);
    };
    const trailW = (tr, y) => tr.wd * (0.48 + (0.62 * Math.max(0, y - tr.y)) / Math.max(1, yb - tr.y));
    const inTrail = (x, y) => T.some((tr) => y > tr.y + 3 * sc && Math.abs(x - trailX(tr, y)) < trailW(tr, y));
    // ridge fall line divides sunlit left slope from deeper hatched eastern face
    const crestX = x0 + (x1 - x0) * 0.44;
    const ridgeLine = (y) => crestX + (y - top) * 0.28 + Math.sin(y * 0.04) * 5 * sc;
    hatch(
      H,
      x0,
      top,
      x1,
      yb,
      Math.max(2.1, 2.85 * sc),
      1.08,
      (x, y) => y > ry(x) + 2 && y < yb && !inTrail(x, y) && (x > ridgeLine(y) - 18 * sc || R((x * 0.15) | 0, (y * 0.15) | 0) > 0.28),
      ok,
      5,
    );
    // secondary cross-hatch along the deeper shaded right slope for sculpted volume
    hatch(
      H2,
      crestX - 8 * sc,
      top,
      x1,
      yb,
      Math.max(2.6, 3.8 * sc),
      0.22,
      (x, y) => y > ry(x) + 3 && y < yb && !inTrail(x, y) && x > ridgeLine(y) + 8 * sc,
      ok,
      5,
    );
    // crisp ski-trail edge strokes so the cut runs pop cleanly
    for (const tr of T) {
      for (const side of [-1, 1]) {
        trace(
          P,
          20,
          (t) => {
            const y = tr.y + 4 * sc + t * (yb - tr.y - 6 * sc);
            if (y <= ry(trailX(tr, y)) + 2) return null;
            return [trailX(tr, y) + side * trailW(tr, y), y];
          },
          ok,
          0,
        );
      }
    }
    const ga = c.globalAlpha;
    c.globalAlpha = ga * 0.7;
    stroke(c, H, O.ink2, lw * 0.42);
    c.globalAlpha = ga * 0.48;
    stroke(c, H2, O.ink2, lw * 0.36);
    c.globalAlpha = ga;
    stroke(c, P, O.ink, lw * 0.72);
    return ry;
  }
  const lift = (c, O, x0, y0, x1, y1, n, lw) => {
    const P = new Path2D(),
      C = new Path2D(),
      ok = O.ok,
      s = (Math.hypot(x1 - x0, y1 - y0) / n) * 0.28;
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        x = x0 + (x1 - x0) * t,
        y = y0 + (y1 - y0) * t,
        sc = 0.72 + (1 - t) * 0.45;
      seg(P, x, y + s * 0.9 * sc, x, y - s * 0.55 * sc, ok, 0, 3);
      seg(P, x - s * 0.36 * sc, y - s * 0.52 * sc, x + s * 0.36 * sc, y - s * 0.52 * sc, ok, 0, 3);
    }
    for (const off of [-0.26, 0.26]) {
      trace(
        C,
        36,
        (t) => {
          const sc = 0.72 + (1 - t) * 0.45;
          return [
            x0 + (x1 - x0) * t + off * s * sc,
            y0 + (y1 - y0) * t - s * 0.52 * sc + Math.sin(t * n * PI) ** 2 * s * 0.14 * sc,
          ];
        },
        ok,
        0,
      );
    }
    // tiny suspended chairs along the cables
    for (let k = 0; k < n * 2; k++) {
      const t = (k + 0.35) / (n * 2),
        sc = 0.72 + (1 - t) * 0.45,
        side = k % 2 ? -0.26 : 0.26,
        cx = x0 + (x1 - x0) * t + side * s * sc,
        cy = y0 + (y1 - y0) * t - s * 0.52 * sc + Math.sin(t * n * PI) ** 2 * s * 0.14 * sc;
      seg(P, cx, cy, cx, cy + s * 0.22 * sc, ok, 0, 2);
      seg(P, cx - s * 0.08 * sc, cy + s * 0.22 * sc, cx + s * 0.08 * sc, cy + s * 0.22 * sc, ok, 0, 2);
    }
    stroke(c, C, O.ink2, lw * 0.42);
    stroke(c, P, O.ink, lw * 0.7);
  };
  const mailbox = (c, O, x, yb, s, flag, lw) => {
    const P = new Path2D(),
      Hh = new Path2D(),
      ok = O.ok,
      ga = c.globalAlpha,
      bt = yb - s * 1.15;
    // soft ground contact shadow extending rightward
    c.globalAlpha = ga * 0.18;
    fillE(c, x + s * 0.16, yb + s * 0.02, s * 0.34, s * 0.06, O.ink);
    c.globalAlpha = ga;
    // wooden post with base chamfer and horizontal cross-bracket
    const post = [
      [x - s * 0.05, yb],
      [x - s * 0.05, bt],
      [x + s * 0.05, bt],
      [x + s * 0.05, yb],
    ];
    fillP(c, post, O.paper);
    poly(P, post, ok, 0, 3);
    seg(Hh, x + s * 0.02, yb, x + s * 0.02, bt, ok, 0, 3);
    seg(P, x - s * 0.34, bt + s * 0.03, x + s * 0.34, bt + s * 0.03, ok, 0, 3);
    seg(P, x, bt + s * 0.28, x + s * 0.24, bt + s * 0.03, ok, 0, 3);
    // cylindrical tunnel-top mailbox in subtle 3/4 view (front door faces left-down slightly)
    const body = [
      [x - s * 0.5, bt],
      [x - s * 0.5, bt - s * 0.3],
      [x + s * 0.48, bt - s * 0.3],
      [x + s * 0.48, bt],
    ];
    fillP(c, body, O.paper);
    fillE(c, x - s * 0.01, bt - s * 0.3, s * 0.49, s * 0.18, O.paper);
    // shadow hatch along lower side of mailbox barrel
    hatch(
      Hh,
      x - s * 0.5,
      bt - s * 0.2,
      x + s * 0.48,
      bt,
      Math.max(1.5, 1.9 * O.sc),
      0.08,
      (u, v) => v > bt - s * 0.14 && u > x - s * 0.42,
      ok,
      3,
    );
    poly(P, body, ok, 0, 3);
    ell(P, x - s * 0.01, bt - s * 0.3, s * 0.49, s * 0.18, ok, PI, TAU);
    // hinged front door panel on left end
    fillE(c, x - s * 0.5, bt - s * 0.23, s * 0.08, s * 0.25, O.paper);
    ell(P, x - s * 0.5, bt - s * 0.23, s * 0.08, s * 0.25, ok);
    // small door latch knob
    seg(P, x - s * 0.52, bt - s * 0.44, x - s * 0.46, bt - s * 0.47, ok, 0, 2);
    if (flag) {
      const fx = x + s * 0.26,
        fy = bt - s * 0.22;
      fillP(
        c,
        [
          [fx, fy],
          [fx + s * 0.05, fy],
          [fx + s * 0.05, fy - s * 0.58],
          [fx, fy - s * 0.58],
        ],
        O.acc,
      );
      fillP(
        c,
        [
          [fx + s * 0.05, fy - s * 0.58],
          [fx + s * 0.3, fy - s * 0.58],
          [fx + s * 0.3, fy - s * 0.4],
          [fx + s * 0.05, fy - s * 0.4],
        ],
        O.acc,
      );
      poly(
        P,
        [
          [fx, fy],
          [fx, fy - s * 0.58],
          [fx + s * 0.3, fy - s * 0.58],
          [fx + s * 0.3, fy - s * 0.4],
          [fx + s * 0.05, fy - s * 0.4],
          [fx + s * 0.05, fy],
        ],
        ok,
        1,
        2,
      );
    }
    stroke(c, Hh, O.ink2, lw * 0.45);
    stroke(c, P, O.ink, lw * 0.85);
  };
  const leaves = (c, O, n, seed, x0, y0, x1, y1, fall) => {
    const D = new Path2D(),
      D2 = new Path2D();
    for (let k = 0; k < n; k++) {
      if (R(k, seed) > O.a) continue;
      const H = y1 - y0,
        yy = (((R(k, seed + 1) * H + fall * (0.5 + R(k, seed + 2))) % H) + H) % H,
        x = x0 + R(k, seed + 3) * (x1 - x0) + Math.sin(yy * 0.042 + k * 1.1) * O.S * 0.035,
        y = y0 + yy,
        r = (1.6 + R(k, seed + 4) * 1.8) * O.sc,
        an = k * 0.9 + yy * 0.03;
      if (O.ok(x, y, r + 1.5)) {
        const tgt = k % 4 === 0 ? D2 : D;
        tgt.moveTo(x + r, y);
        tgt.ellipse(x, y, r, r * 0.44, an, 0, TAU);
      }
    }
    c.fillStyle = O.acc;
    c.fill(D);
    c.fillStyle = O.acc2;
    c.fill(D2);
  };
  /* organic bare Vermont maple/elm with tapered trunk, root flare, sweeping boughs, and fine twigs */
  const stickTree = (c, O, x, y, h0, lw, seed) => {
    const Tk = new Path2D(),
      Br = new Path2D(),
      ok = O.ok;
    const grow = (px, py, len, an, dep, id) => {
      if (dep < 0 || len < 1.8) return;
      const bend = (R(id, seed + 5) - 0.5) * (dep >= 3 ? 0.14 : 0.3),
        mx = px + Math.cos(an + bend * 0.5) * len * 0.52,
        my = py + Math.sin(an + bend * 0.5) * len * 0.52,
        ex = px + Math.cos(an + bend) * len,
        ey = py + Math.sin(an + bend) * len,
        tgt = dep >= 3 ? Tk : Br;
      trace(
        tgt,
        5,
        (t) => {
          const s = 1 - t;
          return [s * s * px + 2 * s * t * mx + t * t * ex, s * s * py + 2 * s * t * my + t * t * ey];
        },
        ok,
        0,
      );
      if (dep === 4) {
        // double-pass trunk width & root flare
        seg(Tk, px - len * 0.11, py + len * 0.04, mx - len * 0.04, my, ok, 0, 3);
        seg(Tk, px + len * 0.13, py + len * 0.04, mx + len * 0.045, my, ok, 0, 3);
      }
      const n = dep >= 3 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const sp =
          ((k / (n - 1 || 1) - 0.5) * (dep >= 3 ? 1.18 : 0.92)) + (R(id * 3 + k, seed + 1) - 0.5) * 0.38;
        grow(
          ex,
          ey,
          len * (0.64 + R(id * 5 + k, seed + 2) * 0.2),
          an + bend * 0.5 + sp,
          dep - 1,
          id * 3 + k + 1,
        );
      }
    };
    const lean = (R(1, seed + 9) - 0.5) * 0.14;
    grow(x, y, h0 * 0.34, -PI / 2 + lean, 4, 1);
    const ga = c.globalAlpha;
    c.globalAlpha = ga * 0.16;
    fillE(c, x + h0 * 0.12, y + 1.5 * O.sc, h0 * 0.24, h0 * 0.04, O.ink);
    c.globalAlpha = ga;
    stroke(c, Br, O.ink2, lw * 0.45);
    stroke(c, Tk, O.ink, lw * 1.15);
  };

  /* Strafford: the 1799 town house atop its hill, stick season, the mailboxes, the mountain Vail bought */
  function townhouse(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    c.save();
    const ink = O.ink,
      cx = xr - U * 1.3 + d * U * 0.08,
      gy = cy + U * 0.78,
      ga = c.globalAlpha,
      xe = Math.min(w - 18, xr + U * 0.36);
    const mx0 = cx - U * 1.55 + d * U * 0.05,
      mx1 = Math.min(w - 20, cx + U * 1.62),
      mb = gy - U * 0.48,
      mt = cy - U * 1.14;
    const ry = mountain(c, O, mx0, mx1, mb, mt, 2, lw, [
      [0.54, U * 0.055],
      [0.67, U * 0.042],
      [0.42, U * 0.036],
    ]);
    const lx0 = mx0 + (mx1 - mx0) * 0.76,
      lx1 = mx0 + (mx1 - mx0) * 0.56;
    lift(c, O, lx0, mb - U * 0.03, lx1, ry(lx1) + U * 0.09, 6, lw);
    // the hill and the common
    const hx = cx - U * 0.05,
      hill = (x) => gy - U * 0.42 * Math.exp(-(((x - hx) / (U * 1.18)) ** 2)),
      P = new Path2D(),
      Hh = new Path2D();
    const hp = [];
    for (let k = 0; k <= 52; k++) {
      const x = cx - U * 2.55 + (k * (xe - cx + U * 2.55)) / 52;
      hp.push([x, hill(x)]);
    }
    fillP(
      c,
      hp.concat([
        [xe, h],
        [cx - U * 2.55, h],
      ]),
      O.paper,
    );
    // gentle contour slope hatching on the right (shaded) flank of the knoll
    hatch(
      Hh,
      hx + U * 0.12,
      hill(hx),
      xe,
      gy + U * 0.52,
      Math.max(2.6, 3.6 * sc),
      0.14,
      (x, y) => {
        const hy0 = hill(x);
        return y > hy0 + U * 0.025 && y < hy0 + U * 0.24 * Math.exp(-(((x - (hx + U * 0.65)) / (U * 1.0)) ** 2));
      },
      ok,
      6,
    );
    poly(P, hp, ok, 0, 5);
    // stick-season trees tucked around the hill crown (drawn behind the town house)
    [
      [-1.08, 0.54, 903],
      [0.98, 0.5, 904],
      [-1.62, 0.44, 905],
      [1.36, 0.4, 906],
      [-0.64, 0.34, 907],
    ].forEach(([u, s, sd], k) => {
      if (a < 0.25 + k * 0.1) return;
      const x = hx + u * U,
        y = hill(x) + U * 0.02;
      if (x > xe - U * 0.08) return;
      stickTree(c, O, x, y, U * s * 0.72 * sm(a * 1.4 - k * 0.1), lw, sd);
    });
    // gravel road curves gracefully up to the front steps
    const rL = (t) => cx - U * 0.96 + (hx - U * 0.16 - (cx - U * 0.96)) * Math.pow(t, 1.55),
      rR = (t) => cx - U * 0.04 + (hx + U * 0.18 - (cx - U * 0.04)) * Math.pow(t, 1.55),
      yb = hill(hx) + U * 0.015,
      rY = (t) => h - 14 + (yb + U * 0.03 - (h - 14)) * t;
    // road shoulder shading and faint wheel ruts
    const roadEdgeL = [],
      roadEdgeR = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      roadEdgeL.push([rL(t), rY(t)]);
      roadEdgeR.push([rR(t), rY(t)]);
    }
    poly(P, roadEdgeL, ok, 0, 5);
    poly(P, roadEdgeR, ok, 0, 5);
    for (const u of [0.28, 0.72]) {
      trace(
        Hh,
        24,
        (t) => [rL(t) + (rR(t) - rL(t)) * u, rY(t)],
        ok,
        0,
      );
    }
    // subtle dry Vermont grass tufts & scattered fallen edge stones along the road
    for (let k = 0; k < 58; k++) {
      const x = cx - U * 2.2 + R(k, 900) * (xe - cx + U * 2.15),
        y = hill(x) + U * (0.04 + R(k, 901) * 0.44);
      if (y > h - 18) continue;
      const t = (y - (h - 14)) / (yb + U * 0.03 - (h - 14));
      if (t > 0 && t < 1 && x > rL(t) - 6 * sc && x < rR(t) + 6 * sc) continue;
      const gh = U * (0.02 + R(k, 902) * 0.022);
      seg(Hh, x, y, x - gh * 0.35, y - gh, ok, 0, 2);
      seg(Hh, x, y, x + gh * 0.45, y - gh * 0.8, ok, 0, 2);
    }
    // short fieldstone wall hugging the right roadside slope
    for (let k = 0; k < 11; k++) {
      const t = 0.25 + k * 0.055,
        sx = rR(t) + U * (0.1 + t * 0.06),
        sy = rY(t),
        sw0 = U * (0.085 - t * 0.03),
        sh0 = sw0 * 0.42;
      fillE(c, sx, sy, sw0 * 0.55, sh0 * 0.6, O.paper);
      ell(P, sx, sy, sw0 * 0.55, sh0 * 0.6, ok);
    }
    // the 1799 Strafford town house: slight 3/4 view, coherent perspective (horizon near sill level)
    const W = U * 0.62,
      Hw = U * 0.36,
      L = hx - W / 2,
      Rt = hx + W / 2,
      D = U * 0.42,
      pk = U * 0.22,
      ry0 = yb - Hw,
      vpX = hx + U * 2.15,
      vpY = yb + U * 0.08,
      pPt = (x0, y0, f) => [x0 + (vpX - x0) * f, y0 + (vpY - y0) * f],
      rf = 0.21;
    const fSillR = pPt(Rt, yb, rf),
      fEaveR = pPt(Rt, ry0, rf),
      fPeakR = pPt(hx, ry0 - pk, rf);
    const front = [
        [L, yb],
        [L, ry0],
        [hx, ry0 - pk],
        [Rt, ry0],
        [Rt, yb],
      ],
      side = [[Rt, yb], [Rt, ry0], fEaveR, fSillR],
      roof = [[hx, ry0 - pk], [Rt, ry0], fEaveR, fPeakR];
    // dressed granite foundation plinth anchoring the meeting house to the knoll
    const plh = U * 0.055,
      fPl = [
        [L - U * 0.015, yb + plh * 0.65],
        [L - U * 0.015, yb - U * 0.006],
        [Rt + U * 0.01, yb - U * 0.006],
        [Rt + U * 0.01, yb + plh * 0.65],
      ],
      sPl = [
        [Rt + U * 0.01, yb + plh * 0.65],
        [Rt + U * 0.01, yb - U * 0.006],
        [fSillR[0] + U * 0.005, fSillR[1] - U * 0.004],
        [fSillR[0] + U * 0.005, fSillR[1] + plh * 0.45],
      ];
    // soft cast shadow to the right down the hill
    c.globalAlpha = ga * 0.14;
    fillP(
      c,
      [
        [Rt, yb + plh * 0.5],
        [fSillR[0], fSillR[1] + plh * 0.4],
        [fSillR[0] + U * 0.28, fSillR[1] + plh * 1.1],
        [Rt + U * 0.2, yb + plh * 1.4],
      ],
      O.ink,
    );
    c.globalAlpha = ga;
    // small brick chimney rising from the far roof slope
    const chX = hx + (fPeakR[0] - hx) * 0.68,
      chY = ry0 - pk + (fPeakR[1] - (ry0 - pk)) * 0.68,
      chW = U * 0.068,
      chH = U * 0.115,
      chim = [
        [chX - chW * 0.5, chY + chH * 0.25],
        [chX - chW * 0.5, chY - chH],
        [chX + chW * 0.5, chY - chH],
        [chX + chW * 0.5, chY + chH * 0.25],
      ];
    fillP(c, chim, O.paper);
    c.globalAlpha = ga * 0.45;
    fillP(c, chim, O.acc);
    c.globalAlpha = ga;
    poly(P, chim, ok, 1, 3);
    seg(P, chX - chW * 0.62, chY - chH, chX + chW * 0.62, chY - chH, ok, 0, 2);
    // main building fills
    fillP(c, side, O.paper);
    fillP(c, roof, O.paper);
    fillP(c, front, O.paper);
    fillP(c, fPl, O.paper);
    fillP(c, sPl, O.paper);
    // shaded receding side clapboards and shadow tone
    c.globalAlpha = ga * 0.1;
    fillP(c, side, O.ink);
    c.globalAlpha = ga;
    for (let k = 1; k < 12; k++) {
      const t = k / 12,
        yF = yb - Hw * t;
      seg(Hh, L, yF, Rt, yF, ok, 0, 5);
      const yR = fSillR[1] + (fEaveR[1] - fSillR[1]) * t;
      seg(Hh, Rt, yF, fSillR[0], yR, ok, 0, 5);
    }
    // gable clapboards inside the front pediment
    for (let k = 1; k < 6; k++) {
      const t = k / 6,
        yg = ry0 - pk * t,
        span = (W / 2) * (1 - t);
      seg(Hh, hx - span, yg, hx + span, yg, ok, 0, 4);
    }
    // shingled roof hatching aligned cleanly with perspective slope
    hatch(
      Hh,
      hx - U * 0.02,
      ry0 - pk - U * 0.01,
      fEaveR[0] + U * 0.02,
      fEaveR[1] + U * 0.02,
      Math.max(1.8, 2.35 * sc),
      0.16,
      (x, y) => inPoly(roof, x, y),
      ok,
      5,
    );
    hatch(
      Hh,
      L,
      yb - U * 0.01,
      fSillR[0],
      yb + plh * 0.7,
      Math.max(1.8, 2.4 * sc),
      1.2,
      (x, y) => inPoly(fPl, x, y) || inPoly(sPl, x, y),
      ok,
      3,
    );
    // building outlines, cornice eaves & corner pilasters
    poly(P, front, ok, 1, 4);
    poly(P, side, ok, 0, 4);
    poly(P, roof, ok, 0, 4);
    poly(P, fPl, ok, 1, 3);
    poly(P, sPl, ok, 0, 3);
    // crisp overhanging pediment raking cornice on front gable
    seg(P, L - U * 0.028, ry0 + U * 0.008, hx, ry0 - pk - U * 0.014, ok, 0, 4);
    seg(P, hx, ry0 - pk - U * 0.014, Rt + U * 0.028, ry0 + U * 0.008, ok, 0, 4);
    seg(P, L - U * 0.022, ry0, Rt + U * 0.022, ry0, ok, 0, 4);
    seg(P, L + W * 0.045, yb, L + W * 0.045, ry0, ok, 0, 3);
    seg(P, Rt - W * 0.045, yb, Rt - W * 0.045, ry0, ok, 0, 3);
    // 6-over-6 windows with dark glazed panes and shutters
    const win = (x, y, ww, wh, shutters) => {
      const r = [
        [x, y],
        [x + ww, y],
        [x + ww, y + wh],
        [x, y + wh],
      ];
      if (shutters) {
        const sw0 = ww * 0.34;
        for (const sx of [x - sw0 - 0.8 * sc, x + ww + 0.8 * sc]) {
          const sh = [
            [sx, y],
            [sx + sw0, y],
            [sx + sw0, y + wh],
            [sx, y + wh],
          ];
          c.globalAlpha = ga * 0.55;
          fillP(c, sh, O.ink2);
          c.globalAlpha = ga;
          poly(P, sh, ok, 1, 2);
        }
      }
      c.globalAlpha = ga * 0.72;
      fillP(c, r, O.ink);
      c.globalAlpha = ga;
      poly(P, r, ok, 1, 3);
      c.strokeStyle = O.paper;
      c.lineWidth = Math.max(0.45, lw * 0.52);
      const Mn = new Path2D();
      seg(Mn, x + ww * 0.5, y, x + ww * 0.5, y + wh, ok, 0, 2);
      seg(Mn, x, y + wh * 0.35, x + ww, y + wh * 0.35, ok, 0, 2);
      seg(Mn, x, y + wh * 0.68, x + ww, y + wh * 0.68, ok, 0, 2);
      c.stroke(Mn);
      // subtle sill
      seg(P, x - ww * 0.1, y + wh, x + ww * 1.1, y + wh, ok, 0, 2);
    };
    for (const r of [0, 1])
      for (const k of [0, 1, 2]) {
        if (r === 0 && k === 1) continue;
        win(L + W * (0.125 + k * 0.305), yb - Hw * (r ? 0.84 : 0.44), W * 0.145, Hw * 0.275, 1);
      }
    // side-wall windows properly foreshortened along the receding wall plane
    for (const r of [0, 1])
      for (let k = 0; k < 3; k++) {
        const u0 = 0.14 + k * 0.29,
          u1 = u0 + 0.16,
          v0 = r ? 0.57 : 0.16,
          v1 = v0 + 0.27;
        const bPt = (u, v) => {
          const sx = Rt + (fSillR[0] - Rt) * u,
            yBot = yb + (fSillR[1] - yb) * u,
            yTop = ry0 + (fEaveR[1] - ry0) * u;
          return [sx, yBot + (yTop - yBot) * v];
        };
        const q = [bPt(u0, v0), bPt(u1, v0), bPt(u1, v1), bPt(u0, v1)];
        c.globalAlpha = ga * 0.72;
        fillP(c, q, O.ink);
        c.globalAlpha = ga;
        poly(P, q, ok, 1, 2);
        const midA = bPt((u0 + u1) * 0.5, v0),
          midB = bPt((u0 + u1) * 0.5, v1),
          midL = bPt(u0, (v0 + v1) * 0.5),
          midR = bPt(u1, (v0 + v1) * 0.5);
        c.strokeStyle = O.paper;
        c.lineWidth = Math.max(0.4, lw * 0.45);
        const Mn = new Path2D();
        seg(Mn, midA[0], midA[1], midB[0], midB[1], ok, 0, 2);
        seg(Mn, midL[0], midL[1], midR[0], midR[1], ok, 0, 2);
        c.stroke(Mn);
      }
    // central double entrance door with pediment hood, transom fanlight, and granite steps
    const drW = W * 0.19,
      drH = Hw * 0.44,
      dr = [
        [hx - drW / 2, yb],
        [hx - drW / 2, yb - drH],
        [hx + drW / 2, yb - drH],
        [hx + drW / 2, yb],
      ];
    fillP(c, dr, O.paper);
    c.globalAlpha = ga * 0.25;
    fillP(c, dr, O.ink2);
    c.globalAlpha = ga;
    poly(P, dr, ok, 0, 3);
    seg(P, hx, yb, hx, yb - drH, ok, 0, 2);
    poly(
      P,
      [
        [hx - drW * 0.72, yb - drH],
        [hx, yb - drH - Hw * 0.15],
        [hx + drW * 0.72, yb - drH],
      ],
      ok,
      1,
      3,
    );
    // granite entry steps
    for (let st = 0; st < 2; st++) {
      const sw0 = drW * (0.68 + st * 0.16),
        sy0 = yb + st * plh * 0.34;
      fillP(
        c,
        [
          [hx - sw0, sy0],
          [hx + sw0, sy0],
          [hx + sw0, sy0 + plh * 0.32],
          [hx - sw0, sy0 + plh * 0.32],
        ],
        O.paper,
      );
      poly(
        P,
        [
          [hx - sw0, sy0],
          [hx + sw0, sy0],
          [hx + sw0, sy0 + plh * 0.32],
          [hx - sw0, sy0 + plh * 0.32],
        ],
        ok,
        1,
        2,
      );
    }
    // circular attic louver/oculus window in pediment
    c.globalAlpha = ga * 0.65;
    fillE(c, hx, ry0 - pk * 0.42, W * 0.056, W * 0.056, O.ink2);
    c.globalAlpha = ga;
    ell(P, hx, ry0 - pk * 0.42, W * 0.058, W * 0.058, ok);
    // steeple seated squarely on the ridge saddle behind the gable pediment
    const g = sm(a * 1.5 - 0.15),
      sw = U * 0.155,
      b0 = ry0 - pk * 0.76,
      b1 = b0 - U * 0.2 * g,
      b2 = b1 - U * 0.15 * g,
      b3 = b2 - U * 0.1 * g,
      sp = b3 - U * 0.32 * g;
    if (g > 0.02) {
      const tw = [
          [hx - sw / 2, b0],
          [hx - sw / 2, b1],
          [hx + sw / 2, b1],
          [hx + sw / 2, b0],
        ],
        bl = [
          [hx - sw * 0.42, b1],
          [hx - sw * 0.42, b2],
          [hx + sw * 0.42, b2],
          [hx + sw * 0.42, b1],
        ],
        ln = [
          [hx - sw * 0.3, b2],
          [hx - sw * 0.3, b3],
          [hx + sw * 0.3, b3],
          [hx + sw * 0.3, b2],
        ],
        spr = [
          [hx - sw * 0.25, b3],
          [hx, sp],
          [hx + sw * 0.25, b3],
        ];
      for (const q of [tw, bl, ln, spr]) fillP(c, q, O.paper);
      // right-side directional shadow across tower, belfry, lantern, and spire
      c.globalAlpha = ga * 0.16;
      fillP(
        c,
        [
          [hx + sw * 0.1, b0],
          [hx + sw * 0.1, b1],
          [hx + sw / 2, b1],
          [hx + sw / 2, b0],
        ],
        O.ink,
      );
      fillP(
        c,
        [
          [hx, sp],
          [hx + sw * 0.25, b3],
          [hx + sw * 0.04, b3],
        ],
        O.ink,
      );
      c.globalAlpha = ga;
      for (const q of [tw, bl, ln]) poly(P, q, ok, 1, 3);
      poly(P, spr, ok, 0, 3);
      // cornice bands & miniature balustrade urns
      seg(P, hx - sw * 0.58, b1, hx + sw * 0.58, b1, ok, 0, 3);
      seg(P, hx - sw * 0.48, b2, hx + sw * 0.48, b2, ok, 0, 3);
      seg(P, hx - sw * 0.36, b3, hx + sw * 0.36, b3, ok, 0, 3);
      for (const sx of [-1, 1]) {
        seg(P, hx + sx * sw * 0.52, b1, hx + sx * sw * 0.52, b1 - U * 0.036 * g, ok, 0, 2);
        seg(P, hx + sx * sw * 0.42, b2, hx + sx * sw * 0.42, b2 - U * 0.024 * g, ok, 0, 2);
      }
      // arched belfry opening with bell silhouette (warm brass echo O.acc2)
      const aw = sw * 0.17,
        ay = b1 - (b1 - b2) * 0.46;
      c.globalAlpha = ga * 0.65;
      fillE(c, hx, ay, aw, (b1 - b2) * 0.28, O.ink2);
      fillP(
        c,
        [
          [hx - aw, ay],
          [hx + aw, ay],
          [hx + aw, b1 - U * 0.014],
          [hx - aw, b1 - U * 0.014],
        ],
        O.ink2,
      );
      c.globalAlpha = ga;
      fillE(c, hx, b1 - (b1 - b2) * 0.28, aw * 0.52, aw * 0.58, O.acc2);
      ell(P, hx, ay, aw, (b1 - b2) * 0.28, ok, PI, TAU);
      seg(P, hx - aw, ay, hx - aw, b1 - U * 0.01, ok, 0, 2);
      seg(P, hx + aw, ay, hx + aw, b1 - U * 0.01, ok, 0, 2);
      // clock/louvre dial on tower face
      ell(P, hx, (b0 + b1) * 0.52, sw * 0.16, sw * 0.16, ok);
      seg(P, hx, (b0 + b1) * 0.52, hx, (b0 + b1) * 0.52 - sw * 0.09, ok, 0, 2);
      seg(P, hx, (b0 + b1) * 0.52, hx + sw * 0.08, (b0 + b1) * 0.52, ok, 0, 2);
      // spire shadow hatch & slender finial cross
      hatch(Hh, hx - sw / 2, b1, hx + sw / 2, b0, Math.max(1.6, 2 * sc), 0, (x, y) => x > hx + sw * 0.15, ok, 3);
      seg(P, hx, sp, hx, sp - U * 0.075 * g, ok, 0, 2);
      seg(P, hx - U * 0.032, sp - U * 0.052 * g, hx + U * 0.032, sp - U * 0.052 * g, ok, 0, 2);
    }
    stroke(c, Hh, O.ink2, lw * 0.44);
    stroke(c, P, ink, lw * 0.85);
    // the four rural mailboxes staggered slightly along the left roadside shoulder
    for (let k = 0; k < 4; k++) {
      const x = cx - U * (1.76 - k * 0.235),
        y = gy + U * (0.31 - k * 0.022),
        ms = U * (0.158 - k * 0.008);
      if (a > 0.3 + k * 0.08) mailbox(c, O, x, y, ms, k === 2, lw);
    }
    leaves(c, O, 18, 910, cx - U * 1.95, cy - U * 0.55, xe - U * 0.05, gy + U * 0.35, p * U * 0.8);
    c.restore();
  }

  /* The Yard: the chain-link fence, the dog's grave, a mailbox at the gate, the mountains past it all */

  /* Two Lanterns: the steeple with its two lights, the road out of town past the county line */

  /* ================= WHAT COULD HAVE BEEN ================= */
  /* The Rocket: Zaun's stacks below, the council chamber above, a gem-lit rocket breaking its windows */
  function rocket(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    c.save();
    const ink = O.ink,
      cx = xr - U * 1.3 + d * U * 0.06,
      xe = Math.min(w - 18, xr + U * 0.36),
      xl = cx - U * 2.48,
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D(),
      Hh2 = new Path2D(),
      Z = new Path2D();
    // the undercity: dense tiered industrial blocks, sawtooth roofs, flanged pipes, smokestacks
    const zb = Math.min(h - 14, cy + U * 1.35);
    const by = cy + U * 0.32;
    // subtle atmospheric backdrop mass behind Zaun's foreground stacks
    const bgZ = new Path2D();
    let bx0 = xl - U * 0.04,
      bj = 0;
    while (bx0 < xe) {
      const bw = U * (0.2 + R(bj, 955) * 0.28),
        ht = U * (0.48 + R(bj, 956) * 0.42);
      poly(
        bgZ,
        [
          [bx0, zb],
          [bx0, zb - ht],
          [bx0 + bw, zb - ht],
          [bx0 + bw, zb],
        ],
        ok,
        0,
        5,
      );
      bx0 += bw * 0.92;
      bj++;
    }
    c.globalAlpha = ga * 0.35;
    stroke(c, bgZ, O.ink2, lw * 0.45);
    c.globalAlpha = ga;
    let x = xl,
      j = 0;
    const stacks = [],
      blocks = [];
    while (x < xe) {
      const bw = U * (0.15 + R(j, 960) * 0.21),
        ht = U * (0.3 + R(j, 961) * 0.5),
        sawtooth = R(j, 967) < 0.36 && bw > U * 0.22,
        topY = zb - ht;
      const q = sawtooth
        ? [
            [x, zb],
            [x, topY],
            [x + bw * 0.35, topY - U * 0.06],
            [x + bw * 0.35, topY],
            [x + bw * 0.7, topY - U * 0.06],
            [x + bw * 0.7, topY],
            [x + bw, topY - U * 0.05],
            [x + bw, zb],
          ]
        : [
            [x, zb],
            [x, topY],
            [x + bw, topY],
            [x + bw, zb],
          ];
      blocks.push({ x, bw, topY, q, j });
      fillP(c, q, O.paper);
      // heavier shaded face on right two-thirds for Zaun gloom vs. gleaming Piltover
      c.globalAlpha = ga * (0.08 + R(j, 968) * 0.09);
      fillP(c, q, O.ink);
      c.globalAlpha = ga;
      poly(Z, q, ok, 0, 4);
      // crisp lit top cornice ledge
      seg(Z, x - 0.5 * sc, topY, x + bw + 0.5 * sc, topY, ok, 0, 3);
      // directional masonry hatching
      hatch(
        Hh,
        x,
        topY,
        x + bw,
        zb,
        Math.max(1.6, 2.05 * sc),
        j % 2 ? 0.95 : 0.06,
        (u, v) => inPoly(q, u, v),
        ok,
        4,
      );
      if (j % 3 === 0) {
        hatch(
          Hh2,
          x + bw * 0.38,
          topY,
          x + bw,
          zb,
          Math.max(1.9, 2.5 * sc),
          1.42,
          (u, v) => inPoly(q, u, v),
          ok,
          4,
        );
      }
      // recessed glowing foundry windows aligned neatly on floor rows
      const cols = Math.max(2, Math.floor(bw / (U * 0.068)));
      for (let r = 0; r < 4; r++) {
        const wy = zb - ht * (0.14 + r * 0.2);
        if (wy < topY + U * 0.05) continue;
        for (let ci = 0; ci < cols; ci++) {
          if (R(j * 13 + r * 5 + ci, 962) < 0.56) continue;
          const wx = x + ((ci + 0.5) / cols) * bw,
            ww = U * 0.022,
            wh = U * 0.036;
          if (!ok(wx, wy, 3)) continue;
          fillP(
            c,
            [
              [wx - ww * 0.5, wy - wh * 0.5],
              [wx + ww * 0.5, wy - wh * 0.5],
              [wx + ww * 0.5, wy + wh * 0.5],
              [wx - ww * 0.5, wy + wh * 0.5],
            ],
            R(j * 9 + r + ci, 969) < 0.16 ? O.acc : O.acc2,
          );
          poly(
            Z,
            [
              [wx - ww * 0.5, wy - wh * 0.5],
              [wx + ww * 0.5, wy - wh * 0.5],
              [wx + ww * 0.5, wy + wh * 0.5],
              [wx - ww * 0.5, wy + wh * 0.5],
            ],
            ok,
            1,
            2,
          );
        }
      }
      if (R(j, 964) < 0.48) stacks.push([x + bw * 0.62, topY]);
      // horizontal flanged industrial pipes bridging between blocks
      if (R(j, 965) < 0.58) {
        const py = zb - ht * (0.28 + R(j, 966) * 0.42),
          pl = U * 0.22;
        fillP(
          c,
          [
            [x + bw, py],
            [x + bw + pl, py],
            [x + bw + pl, py + U * 0.03],
            [x + bw, py + U * 0.03],
          ],
          O.paper,
        );
        seg(Z, x + bw, py, x + bw + pl, py, ok, 0, 4);
        seg(Z, x + bw, py + U * 0.03, x + bw + pl, py + U * 0.03, ok, 0, 4);
        // flange collars
        for (const u of [0.22, 0.72]) {
          seg(Z, x + bw + pl * u, py - U * 0.012, x + bw + pl * u, py + U * 0.042, ok, 0, 2);
        }
      }
      x += bw;
      j++;
    }
    // tapered riveted smokestacks with curling organic smoke ribbons (no bubble chains!)
    for (let si = 0; si < stacks.length; si++) {
      const [sx, sy] = stacks[si],
        sh = U * (0.24 + R(si, 971) * 0.1),
        st = [
          [sx - U * 0.028, sy],
          [sx - U * 0.019, sy - sh],
          [sx + U * 0.019, sy - sh],
          [sx + U * 0.028, sy],
        ];
      fillP(c, st, O.paper);
      c.globalAlpha = ga * 0.18;
      fillP(
        c,
        [
          [sx, sy],
          [sx, sy - sh],
          [sx + U * 0.019, sy - sh],
          [sx + U * 0.028, sy],
        ],
        O.ink,
      );
      c.globalAlpha = ga;
      poly(Z, st, ok, 0, 3);
      // flared crown collar & iron bands
      seg(Z, sx - U * 0.027, sy - sh, sx + U * 0.027, sy - sh, ok, 0, 2);
      seg(Z, sx - U * 0.024, sy - sh * 0.65, sx + U * 0.024, sy - sh * 0.65, ok, 0, 2);
      // curling etched smoke plume drifting gently up-right
      const Sp = new Path2D();
      for (const off of [-0.012, 0, 0.012]) {
        trace(
          Sp,
          20,
          (t) => {
            const dx0 = t * U * 0.24 + Math.sin(t * 5.2 + si + p * 0.4) * U * 0.03 * t,
              dy0 = -t * U * 0.34,
              spread = off * U * (1 + t * 3.8);
            return [sx + dx0 + spread, sy - sh - U * 0.01 + dy0];
          },
          ok,
          0,
        );
      }
      c.globalAlpha = ga * 0.5;
      stroke(c, Sp, O.ink2, lw * 0.42);
      c.globalAlpha = ga;
    }
    stroke(c, Hh, O.ink2, lw * 0.38);
    stroke(c, Hh2, O.ink2, lw * 0.34);
    stroke(c, Z, ink, lw * 0.85);
    // the grand masonry bridge separating gleaming Piltover from Zaun
    const B2 = new Path2D(),
      Bh = new Path2D(),
      dkH = U * 0.068,
      bk = [
        [xl, by],
        [xe, by],
        [xe, by + dkH],
        [xl, by + dkH],
      ];
    // bridge masonry piers extending downward behind foreground stacks
    const spanW = U * 0.52;
    for (let ax = xl; ax < xe + spanW * 0.5; ax += spanW) {
      const px = ax;
      const pier = [
        [px - U * 0.038, by + dkH],
        [px - U * 0.038, by + U * 0.36],
        [px + U * 0.038, by + U * 0.36],
        [px + U * 0.038, by + dkH],
      ];
      fillP(c, pier, O.paper);
      poly(B2, pier, ok, 0, 3);
      seg(Bh, px + U * 0.012, by + dkH, px + U * 0.012, by + U * 0.35, ok, 0, 3);
    }
    fillP(c, bk, O.paper);
    poly(B2, bk, ok, 0, 5);
    // delicate balustrade railing along the bridge deck top
    seg(B2, xl, by - U * 0.022, xe, by - U * 0.022, ok, 0, 5);
    for (let ax = xl + U * 0.04; ax < xe; ax += U * 0.065) {
      seg(Bh, ax, by, ax, by - U * 0.022, ok, 0, 2);
    }
    // semicircular stone arches with crisp outer voussoir ring
    for (let ax = xl; ax < xe; ax += spanW) {
      const acx = ax + spanW * 0.5,
        acy = by + U * 0.3,
        rxA = spanW * 0.42,
        ryA = U * 0.23;
      ell(B2, acx, acy, rxA, ryA, ok, PI, TAU);
      ell(Bh, acx, acy, rxA + U * 0.026, ryA + U * 0.024, ok, PI, TAU);
      for (let v = 1; v < 8; v++) {
        const an = PI + (v / 8) * PI;
        seg(
          Bh,
          acx + Math.cos(an) * rxA,
          acy + Math.sin(an) * ryA,
          acx + Math.cos(an) * (rxA + U * 0.026),
          acy + Math.sin(an) * (ryA + U * 0.024),
          ok,
          0,
          2,
        );
      }
    }
    // Piltover: the council chamber — Art-Deco Beaux-Arts drum of tall arched windows under a ribbed dome
    const rx = cx + U * 0.24,
      rb = by,
      pw = U * 0.98,
      podH = U * 0.26,
      dw = U * 0.64,
      dt = rb - podH - U * 0.36,
      domeRy = dw * 0.49;
    // flanking brass-tipped spire towers
    for (const [tx, th] of [
      [rx - U * 0.86, 0.96],
      [rx + U * 0.82, 0.82],
    ]) {
      const tw = U * 0.145,
        t0 = rb,
        t1 = rb - U * th,
        q = [
          [tx - tw / 2, t0],
          [tx - tw / 2, t1],
          [tx, t1 - U * 0.24],
          [tx + tw / 2, t1],
          [tx + tw / 2, t0],
        ];
      fillP(c, q, O.paper);
      c.globalAlpha = ga * 0.1;
      fillP(
        c,
        [
          [tx + tw * 0.08, t0],
          [tx + tw * 0.08, t1],
          [tx + tw / 2, t1],
          [tx + tw / 2, t0],
        ],
        O.ink,
      );
      c.globalAlpha = ga;
      poly(B2, q, ok, 0, 4);
      // spire cornice bands and vertical flutes
      for (let k = 1; k < 5; k++) {
        const ty0 = t0 - ((t0 - t1) * k) / 5;
        seg(B2, tx - tw * 0.56, ty0, tx + tw * 0.56, ty0, ok, 0, 3);
      }
      seg(Bh, tx - tw * 0.22, t0, tx - tw * 0.22, t1 + U * 0.08, ok, 0, 4);
      seg(Bh, tx + tw * 0.22, t0, tx + tw * 0.22, t1 + U * 0.08, ok, 0, 4);
      // recessed spire arch window + golden astrolabe ring
      ell(B2, tx, t1 - U * 0.03, tw * 0.3, tw * 0.3, ok);
      if (ok(tx, t1 - U * 0.03, 3)) fillE(c, tx, t1 - U * 0.03, tw * 0.13, tw * 0.13, O.acc2);
      // thin spire finial needle
      seg(B2, tx, t1 - U * 0.24, tx, t1 - U * 0.33, ok, 0, 2);
    }
    // stepped classical podium base with fluted pilasters
    const pod = [
      [rx - pw / 2, rb],
      [rx - pw / 2, rb - podH],
      [rx + pw / 2, rb - podH],
      [rx + pw / 2, rb],
    ];
    fillP(c, pod, O.paper);
    c.globalAlpha = ga * 0.08;
    fillP(
      c,
      [
        [rx + pw * 0.16, rb],
        [rx + pw * 0.16, rb - podH],
        [rx + pw / 2, rb - podH],
        [rx + pw / 2, rb],
      ],
      O.ink,
    );
    c.globalAlpha = ga;
    poly(B2, pod, ok, 0, 4);
    seg(B2, rx - pw * 0.55, rb - podH, rx + pw * 0.55, rb - podH, ok, 0, 4);
    seg(B2, rx - pw * 0.52, rb - podH + U * 0.032, rx + pw * 0.52, rb - podH + U * 0.032, ok, 0, 4);
    seg(B2, rx - pw * 0.53, rb - U * 0.04, rx + pw * 0.53, rb - U * 0.04, ok, 0, 4);
    for (let k = 0; k < 9; k++) {
      const x2 = rx - pw * 0.44 + (pw * 0.88 * k) / 8;
      seg(Bh, x2, rb - U * 0.04, x2, rb - podH + U * 0.032, ok, 0, 4);
    }
    // council chamber drum
    const drum = [
      [rx - dw / 2, rb - podH],
      [rx - dw / 2, dt],
      [rx + dw / 2, dt],
      [rx + dw / 2, rb - podH],
    ];
    fillP(c, drum, O.paper);
    c.globalAlpha = ga * 0.08;
    fillP(
      c,
      [
        [rx + dw * 0.12, rb - podH],
        [rx + dw * 0.12, dt],
        [rx + dw / 2, dt],
        [rx + dw / 2, rb - podH],
      ],
      O.ink,
    );
    c.globalAlpha = ga;
    poly(B2, drum, ok, 0, 4);
    seg(B2, rx - dw * 0.54, dt, rx + dw * 0.54, dt, ok, 0, 4);
    seg(B2, rx - dw * 0.52, dt + U * 0.025, rx + dw * 0.52, dt + U * 0.025, ok, 0, 4);
    // dome silhouette + correct spherical meridian ribs converging cleanly at the apex!
    fillE(c, rx, dt, dw / 2, domeRy, O.paper);
    // shade right hemisphere of dome with delicate curved cross-hatch
    hatch(
      Bh,
      rx,
      dt - domeRy,
      rx + dw / 2,
      dt,
      Math.max(1.9, 2.5 * sc),
      0.55,
      (u, v) => {
        const dx0 = (u - rx) / (dw / 2),
          dy0 = (v - dt) / domeRy;
        return dx0 > 0.12 && v < dt && dx0 * dx0 + dy0 * dy0 < 0.99;
      },
      ok,
      4,
    );
    ell(B2, rx, dt, dw / 2, domeRy, ok, PI, TAU);
    // crisp proper meridian ribs (each is a vertical semi-ellipse of rx = f*(dw/2), ry = domeRy)
    for (const f of [-0.74, -0.44, -0.16, 0.16, 0.44, 0.74]) {
      const mrx = Math.abs(f) * (dw / 2);
      trace(
        Bh,
        20,
        (t) => {
          const an = -PI / 2 + t * (PI / 2);
          return [rx + Math.sign(f) * Math.cos(an) * mrx, dt - Math.sin(an) * domeRy * -1];
        },
        ok,
        0,
      );
    }
    // horizontal collar rib band halfway up dome
    ell(Bh, rx, dt - domeRy * 0.48, dw * 0.435, domeRy * 0.055, ok, 0.15, PI - 0.15);
    // small cupola lantern & finial orb at crown
    const lpY = dt - domeRy;
    fillP(
      c,
      [
        [rx - U * 0.055, lpY + U * 0.015],
        [rx - U * 0.045, lpY - U * 0.06],
        [rx + U * 0.045, lpY - U * 0.06],
        [rx + U * 0.055, lpY + U * 0.015],
      ],
      O.paper,
    );
    poly(
      B2,
      [
        [rx - U * 0.055, lpY + U * 0.015],
        [rx - U * 0.045, lpY - U * 0.06],
        [rx + U * 0.045, lpY - U * 0.06],
        [rx + U * 0.055, lpY + U * 0.015],
      ],
      ok,
      1,
      2,
    );
    ell(B2, rx, lpY - U * 0.06, U * 0.045, U * 0.036, ok, PI, TAU);
    seg(B2, rx, lpY - U * 0.096, rx, lpY - U * 0.19, ok, 0, 2);
    if (ok(rx, lpY - U * 0.19, 4)) fillE(c, rx, lpY - U * 0.19, U * 0.025, U * 0.025, O.acc2);
    // tall arched council chamber windows with dark glazed recesses and tracery mullions
    const wins = [];
    for (let k = 0; k < 5; k++) {
      const u = (k - 2) / 2.42,
        wx = rx + (u * dw) / 2,
        ww = dw * 0.068 * Math.sqrt(Math.max(0.25, 1 - u * u * 0.85)),
        wt = dt + U * 0.058,
        wb = rb - podH - U * 0.036;
      wins.push([wx, wt, wb, ww]);
      // recessed dark glass fill (skip shattered target window k===1 for dramatic backlight)
      const wp = [];
      for (let t0 = 0; t0 <= 12; t0++) {
        const t = t0 / 12;
        const an = PI + t * PI;
        wp.push([wx + Math.cos(an) * ww, wt + ww + Math.sin(an) * ww]);
      }
      wp.push([wx + ww, wb], [wx - ww, wb]);
      if (k !== 1) {
        c.globalAlpha = ga * 0.65;
        fillP(c, wp, O.ink2);
        c.globalAlpha = ga;
      } else {
        c.globalAlpha = ga * 0.25;
        fillP(c, wp, O.acc);
        c.globalAlpha = ga;
      }
      poly(B2, wp, ok, 1, 3);
      // vertical mullion and arched transom line
      c.strokeStyle = k === 1 ? O.ink : O.paper;
      c.lineWidth = Math.max(0.4, lw * 0.44);
      const Wm = new Path2D();
      seg(Wm, wx, wt + ww * 0.2, wx, wb, ok, 0, 2);
      seg(Wm, wx - ww, wt + (wb - wt) * 0.56, wx + ww, wt + (wb - wt) * 0.56, ok, 0, 2);
      c.stroke(Wm);
    }
    stroke(c, Bh, O.ink2, lw * 0.42);
    stroke(c, B2, ink, lw * 0.82);
    // the rocket: curved sweeping billowing exhaust plume from Zaun to impact (no soap bubbles!)
    const [wx, wt, wb] = wins[1],
      tx = wx,
      ty = (wt + wb) / 2,
      P0 = [cx - U * 1.62, zb - U * 0.14],
      P1 = [cx - U * 1.48, cy - U * 1.08],
      tr = sm(a * 1.25),
      // keep rocket tail visibly entering the shattered window at a=1 so the subject always reads!
      rT = Math.min(0.955, tr);
    const bz = (t) => [
        (1 - t) * (1 - t) * P0[0] + 2 * t * (1 - t) * P1[0] + t * t * tx,
        (1 - t) * (1 - t) * P0[1] + 2 * t * (1 - t) * P1[1] + t * t * ty,
      ],
      bzd = (t) => [
        2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (tx - P1[0]),
        2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (ty - P1[1]),
      ];
    // sculpted ribbon plume (upper + lower scalloped billowing edges)
    const u0 = Math.max(0.06, rT - 0.72),
      u1 = rT - 0.015,
      N = 32,
      plumeU = [],
      plumeL = [];
    for (let k = 0; k <= N; k++) {
      const f = k / N,
        u = u0 + (u1 - u0) * f,
        q = bz(u),
        dv = bzd(u),
        dl = Math.hypot(dv[0], dv[1]) || 1,
        nx = -dv[1] / dl,
        ny = dv[0] / dl,
        // widens behind the rocket, tapers smoothly back toward the launch stack
        baseW = U * (0.016 + 0.068 * (1 - f * 0.72) * Math.sin(f * PI * 0.85 + 0.15)),
        puffU = baseW * (0.86 + 0.28 * Math.abs(Math.sin(k * 1.25 + p * 0.3))),
        puffL = baseW * (0.82 + 0.3 * Math.abs(Math.cos(k * 1.1 + p * 0.3)));
      plumeU.push([q[0] + nx * puffU, q[1] + ny * puffU]);
      plumeL.push([q[0] - nx * puffL, q[1] - ny * puffL]);
    }
    const plume = plumeU.concat(plumeL.slice().reverse());
    if (plume.length > 4) {
      fillP(c, plume, O.paper);
      // subtle directional underside smoke hatching
      const SmH = new Path2D();
      for (let k = 2; k < N; k += 2) {
        const q = bz(u0 + (u1 - u0) * (k / N)),
          lo = plumeL[k];
        seg(SmH, q[0], q[1], lo[0], lo[1], ok, 0, 2);
      }
      c.globalAlpha = ga * 0.42;
      stroke(c, SmH, O.ink2, lw * 0.4);
      c.globalAlpha = ga;
      const Sm = new Path2D();
      poly(Sm, plumeU, ok, 0, 4);
      poly(Sm, plumeL, ok, 0, 4);
      stroke(c, Sm, O.ink2, lw * 0.56);
    }
    // glowing fiery inner exhaust core arc + echo embers
    const G = new Path2D(),
      G2 = new Path2D();
    trace(G, 60, (t) => bz(u0 + t * (u1 - u0)), ok, 0);
    trace(G2, 48, (t) => bz(u0 + (u1 - u0) * (0.35 + t * 0.65)), ok, 0);
    stroke(c, G, O.acc, lw * 1.35);
    stroke(c, G2, O.acc2, lw * 0.72);
    // tiny trailing spark embers along plume arc
    const Emb = new Path2D();
    for (let k = 0; k < 10; k++) {
      const f = 0.22 + R(k, 981) * 0.72,
        q = bz(u0 + (u1 - u0) * f),
        ex = q[0] + (R(k, 982) - 0.5) * U * 0.14,
        ey = q[1] + (R(k, 983) - 0.5) * U * 0.11,
        er = (1.1 + R(k, 984) * 1.3) * sc;
      if (ok(ex, ey, er + 1)) {
        Emb.moveTo(ex + er, ey);
        Emb.arc(ex, ey, er, 0, TAU);
      }
    }
    c.fillStyle = O.acc2;
    c.fill(Emb);
    // Jinx's Fishbones-style rocket fuselage & fins visibly entering the glass!
    const rq = bz(rT),
      rq2 = bz(Math.max(0, rT - 0.02)),
      an = Math.atan2(rq[1] - rq2[1], rq[0] - rq2[0]),
      ca = Math.cos(an),
      sa = Math.sin(an),
      L = U * 0.21,
      rw = U * 0.038;
    const rt = (u, v) => [rq[0] + ca * u - sa * v, rq[1] + sa * u + ca * v];
    const body = [rt(-L, rw * 0.85), rt(-L * 0.2, rw), rt(rw * 1.15, rw * 0.5), rt(rw * 1.65, 0), rt(rw * 1.15, -rw * 0.5), rt(-L * 0.2, -rw), rt(-L, -rw * 0.85)];
    fillP(c, body, O.paper);
    c.globalAlpha = ga * 0.18;
    fillP(c, [rt(-L, rw * 0.85), rt(rw * 1.15, rw * 0.5), rt(rw * 1.65, 0), rt(-L, 0)], O.ink);
    c.globalAlpha = ga;
    const Rk = new Path2D();
    poly(Rk, body, ok, 1, 2);
    // riveted noseband & tail ring
    seg(Rk, ...rt(-L * 0.22, -rw), ...rt(-L * 0.22, rw), ok, 0, 2);
    seg(Rk, ...rt(-L * 0.72, -rw * 0.9), ...rt(-L * 0.72, rw * 0.9), ok, 0, 2);
    // swept tail fins
    for (const g of [-1, 1]) {
      const fin = [rt(-L * 0.56, g * rw * 0.9), rt(-L * 1.08, g * rw * 2.5), rt(-L * 1.04, g * rw * 0.9)];
      fillP(c, fin, O.paper);
      c.globalAlpha = ga * 0.4;
      fillP(c, fin, O.ink2);
      c.globalAlpha = ga;
      poly(Rk, fin, ok, 1, 2);
    }
    stroke(c, Rk, ink, lw * 0.95);
    // blazing hextech crystal gem right at the shattered impact center
    const hx = tr > 0.94 ? tx : rq[0] + ca * rw * 0.6,
      hy = tr > 0.94 ? ty : rq[1] + sa * rw * 0.6,
      hr = U * (tr > 0.94 ? 0.056 : 0.032);
    c.globalAlpha = ga * 0.18;
    fillE(c, hx, hy, hr * 2.8, hr * 2.8, O.acc2);
    c.globalAlpha = ga * 0.34;
    fillE(c, hx, hy, hr * 1.8, hr * 1.8, O.acc);
    c.globalAlpha = ga;
    const hex = [];
    for (let k = 0; k < 6; k++)
      hex.push([hx + Math.cos((k * PI) / 3 + p * 0.2) * hr, hy + Math.sin((k * PI) / 3 + p * 0.2) * hr]);
    fillP(c, hex, O.acc);
    const Hx = new Path2D();
    poly(Hx, hex, ok, 1, 2);
    // bright inner crystal facet
    const ihex = hex.map((q) => [hx + (q[0] - hx) * 0.48, hy + (q[1] - hy) * 0.48]);
    fillP(c, ihex, O.paper);
    for (let k = 0; k < 6; k++) seg(Hx, hex[k][0], hex[k][1], ihex[k][0], ihex[k][1], ok, 0, 2);
    stroke(c, Hx, ink, lw * 0.65);
    // dramatic shattered glass starburst, shockwave arc, and faceted shards
    if (tr > 0.85) {
      const k = Math.min(1, (tr - 0.85) / 0.15),
        Cr = new Path2D();
      // subtle curved shockwave arc expanding forward from impact
      ell(Cr, tx, ty, U * 0.16 * k, U * 0.16 * k, ok, -0.9, 1.1);
      for (let i = 0; i < 11; i++) {
        const an2 = (i / 11) * TAU + R(i, 975) * 0.4,
          l = U * (0.09 + R(i, 976) * 0.15) * k;
        seg(Cr, tx, ty, tx + Math.cos(an2) * l, ty + Math.sin(an2) * l * 0.88, ok, 0, 3);
      }
      for (let i = 0; i < 12; i++) {
        const an2 = -0.8 + R(i, 977) * PI * 1.45,
          dist = U * (0.14 + R(i, 978) * 0.34) * k,
          sx = tx + Math.cos(an2) * dist,
          sy = ty + Math.sin(an2) * dist + U * 0.16 * k * k,
          r = U * (0.015 + R(i, 979) * 0.024);
        if (!ok(sx, sy, r + 1)) continue;
        const sh = [
          [sx - r, sy + r * 0.2],
          [sx + r * 0.35, sy - r],
          [sx + r * 1.05, sy + r * 0.55],
        ];
        fillP(c, sh, i % 4 === 0 ? O.acc2 : O.paper);
        poly(Cr, sh, ok, 1, 2);
      }
      stroke(c, Cr, ink, lw * 0.72);
    }
    c.restore();
  }

  /* Tea Party: the table and its chairs, ropes on the backs, the cloche lifted off a gem-topped cupcake */

  /* Violin & Piano: Ray Chen's violin and bow over the keys of the piano the song began on */

  /* ================= SEVENTEEN ================= */
  /* Slushie & Scrunchie: J.D.'s Slurpee, Heather's red scrunchie, Veronica's diary dated 1989 */
  function slushie(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    c.save();
    const ink = O.ink,
      cx = xr - U * 0.92 + d * U * 0.06,
      xl = cx - U * 2.55,
      xe = Math.min(w - 18, xr + U * 0.32),
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D(),
      Wg = new Path2D();
    // wooden tabletop with subtle perspective plank seams, knots, and beveled front edge
    const t0 = cy + U * 0.34,
      t1 = cy + U * 1.06,
      tl = xl,
      tr0 = xe;
    fillP(
      c,
      [
        [tl, t0],
        [tr0, t0],
        [tr0, t1],
        [tl, t1],
      ],
      O.paper,
    );
    seg(P, tl, t0, tr0, t0, ok, 0, 6);
    seg(P, tl, t1, tr0, t1, ok, 0, 6);
    seg(P, tl, t1 + U * 0.045, tr0, t1 + U * 0.045, ok, 0, 6);
    // subtle shadow strip under the beveled table front lip
    hatch(
      Wg,
      tl,
      t1,
      tr0,
      t1 + U * 0.045,
      Math.max(1.8, 2.6 * sc),
      1.2,
      () => 1,
      ok,
      6,
    );
    // plank seams and delicate organic woodgrain (not uniform notebook lines!)
    for (let k = 1; k < 4; k++) {
      const y0 = t0 + ((t1 - t0) * k) / 4;
      seg(Wg, tl, y0, tr0, y0, ok, 0, 8);
    }
    for (let k = 0; k < 10; k++) {
      const yBase = t0 + (t1 - t0) * (0.06 + R(k, 1005) * 0.88),
        xStart = tl + R(k, 1006) * (tr0 - tl) * 0.3,
        xEnd = xStart + (tr0 - tl) * (0.35 + R(k, 1007) * 0.45),
        kx = xStart + (xEnd - xStart) * (0.3 + R(k, 1008) * 0.4);
      trace(
        Wg,
        24,
        (t) => {
          const x = xStart + (xEnd - xStart) * t,
            bump = Math.exp(-(((x - kx) / (U * 0.22)) ** 2)) * U * (k % 2 ? 0.022 : -0.018);
          return [x, yBase + Math.sin(t * 5 + k) * U * 0.008 + bump];
        },
        ok,
        0,
      );
      if (k % 4 === 1 && ok(kx, yBase, 8)) ell(Wg, kx, yBase, U * 0.055, U * 0.011, ok);
    }
    c.globalAlpha = ga * 0.52;
    stroke(c, Wg, O.ink2, lw * 0.38);
    c.globalAlpha = ga;

    // 1. Open hardcover diary ('1989') — arched pages, spine gutter, fanned page stack, cover, bookmark ribbon
    const dx = cx - U * 1.66,
      dy = cy + U * 0.62,
      pageW = U * 0.54,
      pageH = U * 0.29,
      archH = U * 0.036;
    // soft grounded cast shadow extending rightward under diary cover
    c.globalAlpha = ga * 0.14;
    fillP(
      c,
      [
        [dx - pageW * 1.06, dy - pageH * 0.35],
        [dx + pageW * 1.18, dy - pageH * 0.42],
        [dx + pageW * 1.24, dy + pageH * 0.66],
        [dx - pageW * 0.94, dy + pageH * 0.72],
      ],
      O.ink,
    );
    c.globalAlpha = ga;
    // peeking hardcover binding boards behind pages
    const covPts = [
      [dx - pageW * 1.07, dy - pageH * 0.4],
      [dx + pageW * 1.04, dy - pageH * 0.52],
      [dx + pageW * 1.14, dy + pageH * 0.56],
      [dx - pageW * 0.98, dy + pageH * 0.68],
    ];
    fillP(c, covPts, O.paper);
    c.globalAlpha = ga * 0.62;
    fillP(c, covPts, O.ink2);
    c.globalAlpha = ga;
    poly(P, covPts, ok, 1, 4);
    // fanned page-block edge thickness along bottom
    const blkL = [
        [dx - pageW * 1.02, dy + pageH * 0.42],
        [dx, dy + pageH * 0.56],
        [dx, dy + pageH * 0.66],
        [dx - pageW * 0.98, dy + pageH * 0.54],
      ],
      blkR = [
        [dx, dy + pageH * 0.56],
        [dx + pageW * 1.09, dy + pageH * 0.4],
        [dx + pageW * 1.09, dy + pageH * 0.51],
        [dx, dy + pageH * 0.66],
      ];
    fillP(c, blkL, O.paper);
    fillP(c, blkR, O.paper);
    poly(P, blkL, ok, 1, 3);
    poly(P, blkR, ok, 1, 3);
    for (let l = 1; l < 4; l++) {
      const f = l / 4;
      seg(Hh, dx - pageW * 1.0, dy + pageH * (0.42 + f * 0.12), dx, dy + pageH * (0.56 + f * 0.1), ok, 0, 3);
      seg(Hh, dx, dy + pageH * (0.56 + f * 0.1), dx + pageW * 1.09, dy + pageH * (0.4 + f * 0.11), ok, 0, 3);
    }
    // open arched left & right pages curving down into central spine gutter
    const pageEdge = (g, v) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12,
          arc = Math.sin(u * PI) * archH,
          x = dx + g * pageW * (u + v * 0.08),
          yBase = dy + (v - 0.46) * pageH - u * U * 0.032 - g * v * U * 0.008;
        pts.push([x, yBase - arc * (g > 0 ? 1 : 0.88)]);
      }
      return pts;
    };
    for (const g of [-1, 1]) {
      const topE = pageEdge(g, 0),
        botE = pageEdge(g, 1),
        q = topE.concat(botE.slice().reverse());
      fillP(c, q, O.paper);
      // gentle gutter shadow on right side of spine
      if (g < 0) {
        c.globalAlpha = ga * 0.12;
        fillP(
          c,
          [
            [dx - pageW * 0.22, dy - pageH * 0.46],
            [dx, dy - pageH * 0.42],
            [dx, dy + pageH * 0.54],
            [dx - pageW * 0.22, dy + pageH * 0.5],
          ],
          O.ink,
        );
        c.globalAlpha = ga;
      }
      poly(P, q, ok, 1, 4);
      // rhythmic handwritten journal entry lines (broken dashes following the page curve)
      for (let r = 1; r < 6; r++) {
        const v = 0.16 + (r / 6) * 0.72,
          startU = g > 0 && r === 1 ? 0.14 : 0.12,
          endU = g > 0 && r === 1 ? 0.44 : 0.84 - R(r + (g > 0 ? 7 : 0), 1012) * 0.2;
        trace(
          Hh,
          16,
          (t) => {
            const u = startU + (endU - startU) * t;
            if (R((u * 19 + r * 7 + (g > 0 ? 31 : 0)) | 0, 1013) < 0.16) return null;
            const arc = Math.sin(u * PI) * archH,
              x = dx + g * pageW * (u + v * 0.08),
              y = dy + (v - 0.46) * pageH - u * U * 0.032 - g * v * U * 0.008 - arc * (g > 0 ? 1 : 0.88);
            return [x, y];
          },
          ok,
          0,
        );
      }
    }
    // subtle silk bookmark ribbon peeking out from the bottom spine gutter (accent echo)
    const rib = [
      [dx - U * 0.018, dy + pageH * 0.48],
      [dx + U * 0.018, dy + pageH * 0.48],
      [dx + U * 0.06, dy + pageH * 0.84],
      [dx + U * 0.028, dy + pageH * 0.78],
      [dx - U * 0.002, dy + pageH * 0.85],
    ];
    fillP(c, rib, O.acc);
    poly(P, rib, ok, 1, 2);
    // preserved '1989' date seated neatly on the upper right diary page
    label(c, O, '1989', dx + U * 0.265, dy - U * 0.108, U * 0.076, `italic ${O.C.meta}`, O.acc, 'center');

    // detailed click ballpoint pen resting diagonally below the diary
    const px0 = dx - U * 0.42,
      py0 = dy + U * 0.245,
      px1 = dx + U * 0.22,
      py1 = dy + U * 0.315,
      pl = Math.hypot(px1 - px0, py1 - py0) || 1,
      ux = (px1 - px0) / pl,
      uy = (py1 - py0) / pl,
      nx = -uy,
      ny = ux,
      pr = U * 0.016,
      pp = (t, o) => [px0 + ux * pl * t + nx * o, py0 + uy * pl * t + ny * o];
    c.globalAlpha = ga * 0.16;
    fillP(c, [pp(0.02, pr * 1.4), pp(0.98, pr * 1.4), pp(0.98, pr * 2.1), pp(0.02, pr * 2.1)], O.ink);
    c.globalAlpha = ga;
    const barrel = [pp(0, -pr * 0.9), pp(0.84, -pr), pp(1, 0), pp(0.84, pr), pp(0, pr * 0.9)];
    fillP(c, barrel, O.paper);
    c.globalAlpha = ga * 0.78;
    fillP(c, [pp(0, -pr * 0.9), pp(0.82, -pr), pp(0.82, pr), pp(0, pr * 0.9)], O.ink);
    c.globalAlpha = ga;
    poly(P, barrel, ok, 1, 3);
    // metal nib cone & pocket clip echo (O.acc2)
    fillP(c, [pp(0.82, -pr), pp(0.97, 0), pp(0.82, pr)], O.acc2);
    poly(P, [pp(0.82, -pr), pp(0.97, 0), pp(0.82, pr)], ok, 1, 2);
    const clip = [pp(0.08, -pr * 1.05), pp(0.38, -pr * 1.15), pp(0.36, -pr * 1.65), pp(0.09, -pr * 1.55)];
    fillP(c, clip, O.acc2);
    poly(P, clip, ok, 1, 2);
    // crisp top barrel specular highlight
    c.strokeStyle = O.paper;
    c.lineWidth = Math.max(0.4, lw * 0.5);
    const Ph = new Path2D();
    seg(Ph, ...pp(0.06, -pr * 0.35), ...pp(0.76, -pr * 0.35), ok, 0, 2);
    c.stroke(Ph);

    // 2. Heather's red scrunchie — sculpted gathered velvet torus with deep radial pleats & satin highlights
    const sx = cx - U * 0.68,
      sy = cy + U * 0.69,
      S2 = new Path2D(),
      Sh = new Path2D(),
      rxOut = U * 0.3,
      ryOut = U * 0.125,
      rxIn = U * 0.115,
      ryIn = U * 0.036;
    // soft grounded contact shadow shifted slightly right-down
    c.globalAlpha = ga * 0.17;
    fillE(c, sx + U * 0.035, sy + U * 0.035, rxOut * 1.08, ryOut * 1.06, O.ink);
    c.globalAlpha = ga;
    // ruffled outer torus contour with organic gather variation
    const nLobes = 24,
      scOuter = [],
      scInner = [];
    for (let k = 0; k < 72; k++) {
      const an = (k / 72) * TAU,
        ruff = 1 + 0.085 * Math.sin(an * nLobes) + 0.04 * Math.sin(an * 7 + 1.2);
      scOuter.push([sx + Math.cos(an) * rxOut * ruff, sy + Math.sin(an) * ryOut * ruff]);
      const iruff = 1 + 0.06 * Math.cos(an * 14 + 0.6);
      scInner.push([sx + Math.cos(an) * rxIn * iruff, sy + Math.sin(an) * ryIn * iruff]);
    }
    fillP(c, scOuter, O.paper);
    c.globalAlpha = ga * 0.84;
    fillP(c, scOuter, O.acc);
    c.globalAlpha = ga;
    // shaded underside crescent for plump 3D fabric volume
    c.globalAlpha = ga * 0.22;
    fillP(
      c,
      scOuter.filter((q) => q[1] > sy - U * 0.01).concat(scInner.filter((q) => q[1] > sy).reverse()),
      O.ink,
    );
    c.globalAlpha = ga;
    // radial fabric gather fold creases curving from inner elastic hole outward
    for (let k = 0; k < 22; k++) {
      const an = (k / 22) * TAU + (R(k, 1020) - 0.5) * 0.08,
        ca = Math.cos(an),
        sa = Math.sin(an),
        bend = Math.sin(an * 2) * 0.025,
        p0 = [sx + ca * rxIn * 1.02, sy + sa * ryIn * 1.02],
        pm = [sx + ca * (rxIn + rxOut) * 0.5 + bend * U, sy + sa * (ryIn + ryOut) * 0.5],
        p1 = [sx + ca * rxOut * 0.94, sy + sa * ryOut * 0.94];
      trace(
        S2,
        8,
        (t) => {
          const s = 1 - t;
          return [s * s * p0[0] + 2 * s * t * pm[0] + t * t * p1[0], s * s * p0[1] + 2 * s * t * pm[1] + t * t * p1[1]];
        },
        ok,
        0,
      );
      // delicate upper-left satin sheen stroke on lit pleats
      if (sa < 0.25 && k % 2 === 0) {
        seg(
          Sh,
          sx + ca * (rxIn * 1.25),
          sy + sa * (ryIn * 1.25) - 1.1 * sc,
          sx + ca * (rxOut * 0.72),
          sy + sa * (ryOut * 0.72) - 1.1 * sc,
          ok,
          0,
          2,
        );
      }
    }
    poly(S2, scOuter, ok, 1, 3);
    // crisp inner hole punched out with tabletop paper
    fillP(c, scInner, O.paper);
    c.globalAlpha = ga * 0.14;
    fillP(c, scInner, O.ink);
    c.globalAlpha = ga;
    poly(S2, scInner, ok, 1, 3);
    stroke(c, Sh, O.paper, Math.max(0.45, lw * 0.65));
    stroke(c, S2, ink, lw * 0.68);

    // 3. J.D.'s 1980s Slurpee cup — taller hero presence, wrap-around retro stripes, slushie dome, spoon straw
    const ch = U * 0.92,
      cb = cy + U * 0.72,
      ct = cb - ch * sm(a * 1.2 + 0.15),
      hb = U * 0.165,
      ht = U * 0.235,
      cup = [
        [cx - hb, cb],
        [cx - ht, ct],
        [cx + ht, ct],
        [cx + hb, cb],
      ],
      hwAt = (y) => hb + ((ht - hb) * (cb - y)) / Math.max(1, cb - ct);
    // cast shadow + subtle damp coaster ring under the cup base
    c.globalAlpha = ga * 0.15;
    fillE(c, cx + U * 0.12, cb + U * 0.025, hb * 1.48, U * 0.048, O.ink);
    c.globalAlpha = ga * 0.35;
    const Ring = new Path2D();
    ell(Ring, cx, cb + U * 0.012, hb * 1.16, U * 0.032, ok);
    stroke(c, Ring, O.ink2, lw * 0.45);
    c.globalAlpha = ga;
    // base cup fill (white paper) + icy cherry blush rising inside the clear upper cup
    fillP(c, cup, O.paper);
    // slight curved bottom foot edge
    const baseArc = (hw, yb0, sag, rev) => {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = rev ? 1 - i / 16 : i / 16;
        pts.push([cx + (u * 2 - 1) * hw, yb0 + Math.sin(u * PI) * sag]);
      }
      return pts;
    };
    // translucent frozen slushie filling visible inside upper & lower clear cup
    c.globalAlpha = ga * 0.22;
    fillP(
      c,
      baseArc(hwAt(ct + (cb - ct) * 0.18), ct + (cb - ct) * 0.18, U * 0.02, 0).concat(
        baseArc(hwAt(ct), ct, U * 0.025, 1),
      ),
      O.acc,
    );
    c.globalAlpha = ga;
    // bold curved retro 7-Eleven/Slurpee horizontal wrap stripes curving downward across front face
    [
      [0.24, 0.33, O.acc2],
      [0.345, 0.45, O.acc],
      [0.465, 0.545, O.ink2],
    ].forEach(([u0, u1, col], k) => {
      const yA = cb - (cb - ct) * u0,
        yB = cb - (cb - ct) * u1,
        hwA = hwAt(yA) - 0.6 * sc,
        hwB = hwAt(yB) - 0.6 * sc,
        band = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16,
          x = cx + (u * 2 - 1) * hwA,
          sag = Math.sin(u * PI) * U * 0.024,
          wave = Math.sin(u * PI * 3 + k * 1.1) * U * 0.008;
        band.push([x, yA + sag + wave]);
      }
      for (let i = 16; i >= 0; i--) {
        const u = i / 16,
          x = cx + (u * 2 - 1) * hwB,
          sag = Math.sin(u * PI) * U * 0.024,
          wave = Math.sin(u * PI * 3 + k * 1.1 + 0.8) * U * 0.008;
        band.push([x, yB + sag + wave]);
      }
      c.globalAlpha = ga * 0.88;
      fillP(c, band, col);
      c.globalAlpha = ga;
      poly(Hh, band, ok, 0, 4);
    });
    // right-side cylindrical shading hatch wrapping smoothly along the taper
    hatch(
      Hh,
      cx + hb * 0.25,
      ct,
      cx + ht,
      cb,
      Math.max(1.6, 2.2 * sc),
      PI / 2 - 0.07,
      (x, y) => x > cx + hwAt(y) * 0.52 && x < cx + hwAt(y) * 0.98 && y > ct && y < cb,
      ok,
      4,
    );
    // crisp left vertical specular reflection strip (suggests clear glossy cup)
    c.strokeStyle = O.paper;
    c.lineWidth = lw * 2.1;
    const Gl = new Path2D();
    seg(Gl, cx - ht * 0.68, ct + U * 0.08, cx - hb * 0.68, cb - U * 0.08, ok, 0, 5);
    c.globalAlpha = ga * 0.7;
    c.stroke(Gl);
    c.globalAlpha = ga;
    // crisp outer cup contour & curved base rim
    seg(P, cx - hb, cb, cx - ht, ct, ok, 0, 4);
    seg(P, cx + hb, cb, cx + ht, ct, ok, 0, 4);
    poly(P, baseArc(hb, cb, U * 0.026, 0), ok, 0, 3);
    // icy condensation droplets with tiny glint offsets
    for (let k = 0; k < 11; k++) {
      const f = 0.08 + R(k, 1001) * 0.78,
        y = cb - (cb - ct) * f,
        hw = hwAt(y),
        x = cx + (R(k, 1000) * 1.6 - 0.8) * hw,
        r = U * (0.008 + R(k, 1002) * 0.007);
      if (!ok(x, y, r + 1)) continue;
      fillE(c, x, y, r, r * 1.45, O.paper);
      ell(Hh, x, y, r, r * 1.45, ok);
    }
    // snap-on ribbed plastic dome lid rim
    const dm = ct - U * 0.022;
    fillE(c, cx, ct, ht * 1.1, U * 0.045, O.paper);
    ell(P, cx, ct, ht * 1.1, U * 0.045, ok);
    ell(Hh, cx, ct + U * 0.015, ht * 1.07, U * 0.038, ok, 0.12, PI - 0.12);
    // rounded clear plastic dome filled with mounded cherry-red slushie stipple
    fillE(c, cx, dm, ht * 1.0, U * 0.225, O.paper);
    c.globalAlpha = ga * 0.42;
    fillE(c, cx, dm + U * 0.01, ht * 0.88, U * 0.16, O.acc);
    c.globalAlpha = ga;
    // crisp crystalline slushie stipple inside the dome mound
    const Slush = new Path2D();
    for (let k = 0; k < 34; k++) {
      const an = PI + R(k, 1030) * PI,
        rr = Math.sqrt(R(k, 1031)),
        x = cx + Math.cos(an) * ht * 0.82 * rr,
        y = dm + U * 0.01 + Math.sin(an) * U * 0.14 * rr,
        r = (0.75 + R(k, 1032) * 0.85) * sc;
      if (ok(x, y, r + 1)) {
        Slush.moveTo(x + r, y);
        Slush.arc(x, y, r, 0, TAU);
      }
    }
    c.globalAlpha = ga * 0.45;
    c.fillStyle = O.acc;
    c.fill(Slush);
    c.globalAlpha = ga;
    // slushie dome highlight sheen arc & outer clear dome contour
    const Dh = new Path2D();
    ell(Dh, cx, dm, ht * 0.78, U * 0.175, ok, PI * 1.12, PI * 1.44);
    c.strokeStyle = O.paper;
    c.lineWidth = lw * 1.9;
    c.stroke(Dh);
    ell(P, cx, dm, ht * 1.0, U * 0.225, ok, PI, TAU);
    // circular opening collar at the crown of the dome lid
    ell(P, cx + U * 0.02, dm - U * 0.195, U * 0.068, U * 0.024, ok);
    // iconic barber-pole-striped Slurpee spoon straw with tiny flared scoop inside the dome
    const sIn = [cx - U * 0.015, dm + U * 0.02],
      s0 = [cx + U * 0.025, dm - U * 0.19],
      s1 = [cx + U * 0.195, dm - U * 0.68],
      sw = U * 0.023,
      sdx = s1[0] - s0[0],
      sdy = s1[1] - s0[1],
      sl = Math.hypot(sdx, sdy) || 1,
      snx = -sdy / sl,
      sny = sdx / sl;
    // subtle translucent inner straw section plunging into slushie
    c.globalAlpha = ga * 0.35;
    fillP(
      c,
      [
        [sIn[0] - snx * sw * 0.85, sIn[1] - sny * sw * 0.85],
        [s0[0] - snx * sw * 0.9, s0[1] - sny * sw * 0.9],
        [s0[0] + snx * sw * 0.9, s0[1] + sny * sw * 0.9],
        [sIn[0] + snx * sw * 1.35, sIn[1] + sny * sw * 0.9],
      ],
      O.acc,
    );
    c.globalAlpha = ga;
    // outer straw shaft
    const stPts = [
      [s0[0] - snx * sw, s0[1] - sny * sw],
      [s1[0] - snx * sw, s1[1] - sny * sw],
      [s1[0] + snx * sw, s1[1] + sny * sw],
      [s0[0] + snx * sw, s0[1] + sny * sw],
    ];
    fillP(c, stPts, O.paper);
    const StS = new Path2D();
    for (let k = 0; k < 7; k++) {
      const t0 = (k + 0.15) / 7,
        t1 = (k + 0.62) / 7,
        A0 = [s0[0] + sdx * t0 - snx * sw, s0[1] + sdy * t0 - sny * sw],
        A1 = [s0[0] + sdx * t1 + snx * sw, s0[1] + sdy * t1 + sny * sw],
        B1 = [s0[0] + sdx * Math.min(1, t1 + 0.08) + snx * sw, s0[1] + sdy * Math.min(1, t1 + 0.08) + sny * sw],
        B0 = [s0[0] + sdx * Math.min(1, t0 + 0.08) - snx * sw, s0[1] + sdy * Math.min(1, t0 + 0.08) - sny * sw];
      fillP(c, [A0, A1, B1, B0], O.acc);
    }
    poly(StS, stPts, ok, 0, 3);
    // flared iconic Slurpee spoon-tip notch at the top of the straw
    const spnPts = [
      [s1[0] - snx * sw, s1[1] - sny * sw],
      [s1[0] + sdx * 0.09 - snx * sw * 1.45, s1[1] + sdy * 0.09 - sny * sw * 1.45],
      [s1[0] + sdx * 0.14 + snx * sw * 0.1, s1[1] + sdy * 0.14 + sny * sw * 0.1],
      [s1[0] + snx * sw, s1[1] + sny * sw],
    ];
    fillP(c, spnPts, O.acc);
    poly(StS, spnPts, ok, 1, 2);
    stroke(c, Hh, O.ink2, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
    stroke(c, StS, ink, lw * 0.65);
    c.restore();
  }

  /* Double Funeral: two matching stones dated 1989, lilies and a wreath, the folding chairs */

  /* Westerberg: the corridor of lockers, each its own, Heather's scrunchie hung on one */

  /* ================= VERTIGO ================= */
  /* Six Feet Apart: two violins and the double bass at playing height, a mic each, spaced out */

  /* Vertigo: the bass at the centre, the two violins circling it, three harmony lines winding in */
  function spin(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    c.save();
    const ink = O.ink,
      ga = c.globalAlpha,
      cx = xr - U * 1.32 + d * U * 0.05,
      cy0 = cy + U * 0.04,
      R0 = U * 1.36,
      gr = sm(a * 1.2);
    // helper to split the three winding harmony ribbons into back (sin<0) & front (sin>=0) passes around the bass!
    const drawRibbons = (front) => {
      const Sp = new Path2D(),
        Halo = new Path2D(),
        N = new Path2D(),
        Stm = new Path2D();
      for (let v = 0; v < 3; v++) {
        const off = v * 0.12 + p * 0.8;
        trace(
          Sp,
          180,
          (t) => {
            const u = t * gr,
              r = R0 * (1 - u * 0.8) * (1 + v * 0.052),
              an = u * PI * 3.45 + off,
              sAn = Math.sin(an);
            if (front ? sAn < -0.02 : sAn > 0.02) return null;
            return [cx + Math.cos(an) * r, cy0 + sAn * r * 0.4];
          },
          ok,
          0,
        );
        if (front) {
          trace(
            Halo,
            180,
            (t) => {
              const u = t * gr,
                r = R0 * (1 - u * 0.8) * (1 + v * 0.052),
                an = u * PI * 3.45 + off,
                sAn = Math.sin(an);
              if (sAn < 0.04) return null;
              return [cx + Math.cos(an) * r, cy0 + sAn * r * 0.4];
            },
            ok,
            0,
          );
        }
        // engraved stemmed eighth/quarter notes perched delicately along each ribbon
        for (let k = 0; k < 8; k++) {
          const u = ((k + 0.42 + v * 0.17) / 8) * gr;
          if (u > gr || R(k + v * 11, 1040) > 0.62) continue;
          const r = R0 * (1 - u * 0.8) * (1 + v * 0.052),
            an = u * PI * 3.45 + off,
            sAn = Math.sin(an);
          if (front ? sAn < 0.04 : sAn >= 0.04) continue;
          const x = cx + Math.cos(an) * r,
            y = cy0 + sAn * r * 0.4,
            nr = U * 0.024 * (1 - u * 0.35),
            sh = nr * 4.1;
          if (!ok(x, y - sh * 0.5, nr * 3)) continue;
          N.moveTo(x + nr, y);
          N.ellipse(x, y, nr * 1.15, nr * 0.78, -0.36, 0, TAU);
          // crisp upward stem + subtle curved eighth-note flag on alternating notes
          seg(Stm, x + nr * 0.92, y - nr * 0.15, x + nr * 0.92, y - sh, ok, 0, 2);
          if ((k + v) % 2 === 0) {
            trace(
              Stm,
              6,
              (t) => [
                x + nr * 0.92 + Math.sin(t * PI * 0.85) * nr * 1.65,
                y - sh + t * sh * 0.52,
              ],
              ok,
              0,
            );
          }
        }
      }
      if (front) {
        c.globalAlpha = ga * 0.75;
        stroke(c, Halo, O.paper, lw * 2.8);
      }
      c.globalAlpha = ga * (front ? 0.82 : 0.46);
      stroke(c, Sp, front ? ink : O.ink2, lw * (front ? 0.58 : 0.42));
      c.globalAlpha = ga * (front ? 0.94 : 0.55);
      c.fillStyle = O.acc;
      c.fill(N);
      stroke(c, Stm, O.acc, lw * (front ? 0.65 : 0.48));
      c.globalAlpha = ga;
    };
    // back pass of swirling harmony ribbons
    drawRibbons(0);
    // orbiting violins positioned cleanly with graceful counter-tilt and subtle trailing motion arcs
    const vio = [0, 1].map((k) => {
      const th = p * 1.15 + k * PI + 0.55;
      return { th, dz: Math.sin(th), x: cx + Math.cos(th) * U * 1.32, y: cy0 - U * 0.22 + Math.sin(th) * U * 0.34 };
    });
    const drawV = (o) => {
      const sv = U * 0.47 * (0.85 + 0.15 * o.dz),
        rv = Math.cos(o.th) * 0.82 + 0.16,
        cr = Math.cos(rv),
        sr = Math.sin(rv);
      // delicate curved motion wake arc trailing behind each spinning violin
      const Wk = new Path2D();
      for (const dr of [-0.04, 0.04]) {
        trace(
          Wk,
          14,
          (t) => {
            const ta = o.th - 0.18 - t * 0.32,
              rr = U * (1.32 + dr);
            return [cx + Math.cos(ta) * rr, cy0 - U * 0.22 + Math.sin(ta) * U * 0.34];
          },
          ok,
          0,
        );
      }
      c.globalAlpha = ga * 0.26;
      stroke(c, Wk, O.ink2, lw * 0.42);
      c.globalAlpha = ga;
      bowed(c, O, F(O, o.x + 0.5 * sr * sv, o.y - 0.5 * cr * sv, sv, rv), lw * (0.82 + 0.14 * o.dz), 0);
    };
    // behind violins
    vio.filter((o) => o.dz < 0).forEach(drawV);
    // quiet elliptical stage shadow anchoring the towering double bass endpin
    const s = U * 0.94,
      rb = Math.sin(p * 1.3) * 0.1 + (1 - sm(a)) * 0.36,
      cr = Math.cos(rb),
      sr = Math.sin(rb),
      bTop = [cx + 0.42 * sr * s, cy0 - 0.42 * cr * s],
      pinX = bTop[0] - 1.17 * sr * s,
      pinY = bTop[1] + 1.17 * cr * s;
    c.globalAlpha = ga * 0.14;
    fillE(c, pinX + U * 0.04, pinY + U * 0.01, U * 0.3, U * 0.048, ink);
    c.globalAlpha = ga;
    // central double bass
    bowed(c, O, F(O, bTop[0], bTop[1], s, rb), lw, 1);
    // front pass of swirling harmony ribbons wrapping IN FRONT of the double bass!
    drawRibbons(1);
    // foreground violins
    vio.filter((o) => o.dz >= 0).forEach(drawV);
    c.restore();
  }

  /* ================= NEBRASKA ================= */
  /* Windshield: the cover, a black-top road under a heavy sky seen over the dash, the red title above */

  /* Colts Neck: the TEAC 144 four-track, two SM57s, the J-200 leaning, a harmonica in its rack, a winter window */

  /* State Trooper: a deserted highway at night across the plains, one car's lights, a trooper far behind */
  function trooper(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    c.save();
    const ink = O.ink,
      cx = xr - U * 1.4 + d * U * 0.08,
      hy = cy - U * 0.02,
      xe = Math.min(w - 18, xr + U * 0.36),
      xl = cx - U * 2.55,
      vx = cx + U * 0.25,
      yb = h - 14,
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D(),
      Sky = new Path2D();
    // brooding low plains night-cloud etching strata (no noisy dust dots!)
    for (let k = 0; k < 14; k++) {
      const f = k / 14,
        y = hy - U * (0.05 + f * f * 0.92),
        xSpan = (xe - xl) * (0.28 + R(k, 1061) * 0.56),
        x0 = xl + R(k, 1062) * (xe - xl - xSpan);
      trace(
        Sky,
        18,
        (t) => {
          const u = t;
          if (R((u * 14 + k * 7) | 0, 1063) < 0.14) return null;
          return [x0 + xSpan * u, y + Math.sin(u * PI * 2 + k) * U * 0.008];
        },
        ok,
        0,
      );
    }
    c.globalAlpha = ga * 0.34;
    stroke(c, Sky, O.ink2, lw * 0.44);
    c.globalAlpha = ga;
    // a handful of calm, intentional high sky pinpoints (restrained)
    dots(c, O, 12, 1060, xl + U * 0.2, cy - U * 1.25, xe - U * 0.15, hy - U * 0.38, 0.55, 0.95, ink);
    // crisp low horizon line
    seg(P, xl, hy, xe, hy, ok, 0, 6);
    // iconic Midwestern cylindrical concrete grain elevator & headhouse on the horizon
    const ex = cx - U * 1.18,
      eh = U * 0.44 * sm(a * 1.4);
    if (eh > 2) {
      const silW = U * 0.095,
        hhX = ex + 4 * silW;
      // soft horizon shadow stretching rightward from elevator
      c.globalAlpha = ga * 0.14;
      fillP(
        c,
        [
          [ex + silW * 5.2, hy],
          [ex + silW * 6.9, hy],
          [ex + silW * 6.5, hy + U * 0.015],
          [ex + silW * 5.0, hy + U * 0.015],
        ],
        ink,
      );
      c.globalAlpha = ga;
      // small annex metal shed beside the silos
      const shPts = [
        [ex - silW * 0.95, hy],
        [ex - silW * 0.95, hy - eh * 0.38],
        [ex - silW * 0.45, hy - eh * 0.46],
        [ex + silW * 0.02, hy - eh * 0.38],
        [ex + silW * 0.02, hy],
      ];
      fillP(c, shPts, O.paper);
      poly(P, shPts, ok, 0, 3);
      // 4 cylindrical concrete silos with curved contour shadow hatching on right edge
      for (let k = 0; k < 4; k++) {
        const sx = ex + k * silW,
          q = [
            [sx, hy],
            [sx, hy - eh],
            [sx + silW, hy - eh],
            [sx + silW, hy],
          ];
        fillP(c, q, O.paper);
        c.globalAlpha = ga * 0.1;
        fillP(
          c,
          [
            [sx + silW * 0.56, hy],
            [sx + silW * 0.56, hy - eh],
            [sx + silW, hy - eh],
            [sx + silW, hy],
          ],
          ink,
        );
        c.globalAlpha = ga;
        poly(P, q, ok, 0, 3);
        // curved cylinder shading lines tighter toward the right edge
        for (const u of [0.68, 0.84]) {
          seg(Hh, sx + silW * u, hy - eh + 1 * sc, sx + silW * u, hy, ok, 0, 3);
        }
        ell(P, sx + silW * 0.5, hy - eh, silW * 0.5, U * 0.012, ok, PI, TAU);
      }
      // tall concrete headhouse tower + recessed upper gallery windows + gable cap
      const hW = U * 0.135,
        hhT = hy - eh * 1.48,
        hq = [
          [hhX, hy],
          [hhX, hhT],
          [hhX + hW, hhT],
          [hhX + hW, hy],
        ];
      fillP(c, hq, O.paper);
      c.globalAlpha = ga * 0.12;
      fillP(
        c,
        [
          [hhX + hW * 0.55, hy],
          [hhX + hW * 0.55, hhT],
          [hhX + hW, hhT],
          [hhX + hW, hy],
        ],
        ink,
      );
      c.globalAlpha = ga;
      poly(P, hq, ok, 0, 3);
      // gable roof cap & overhang
      const cap = [
        [hhX - U * 0.02, hhT],
        [hhX + hW * 0.5, hhT - U * 0.13],
        [hhX + hW + U * 0.02, hhT],
      ];
      fillP(c, cap, O.paper);
      poly(P, cap, ok, 1, 3);
      // tiny recessed upper headhouse windows
      for (const u of [0.28, 0.68]) {
        fillP(
          c,
          [
            [hhX + hW * (u - 0.1), hhT + U * 0.04],
            [hhX + hW * (u + 0.1), hhT + U * 0.04],
            [hhX + hW * (u + 0.1), hhT + U * 0.085],
            [hhX + hW * (u - 0.1), hhT + U * 0.085],
          ],
          O.ink2,
        );
      }
      // faint horizontal safety beacon echo on headhouse roof peak
      if (ok(hhX + hW * 0.5, hhT - U * 0.13, 3)) fillE(c, hhX + hW * 0.5, hhT - U * 0.135, 1.4 * sc, 1.4 * sc, O.acc);
      // angled conveyor leg/spout bridging down from headhouse toward annex
      seg(P, hhX + hW * 0.1, hhT + U * 0.16, ex + silW * 1.5, hy - eh - U * 0.02, ok, 0, 3);
      // top silo gallery catwalk bar
      seg(P, ex, hy - eh - U * 0.035, hhX, hy - eh - U * 0.035, ok, 0, 3);
    }
    // highway road geometry (one-point perspective)
    const rLeftB = cx - U * 0.72,
      rRightB = Math.min(w - 18, cx + U * 1.92),
      rEdgeX = (side, s) => (side < 0 ? vx - U * 0.012 + (rLeftB - (vx - U * 0.012)) * s : vx + U * 0.012 + (rRightB - (vx + U * 0.012)) * s);
    // plowed prairie furrows fanning gracefully outward from the vanishing point across both plains
    for (let k = 1; k <= 7; k++) {
      const f = k / 7;
      // left field rows
      const lxB = xl + (rLeftB - xl) * f * 0.94,
        lxH = xl + (vx - xl) * (0.2 + f * 0.78);
      seg(Hh, lxH, hy, lxB, yb, ok, 0, 6);
      // right field rows
      const rxB = rRightB + (xe - rRightB) * (1 - f * 0.72),
        rxH = vx + (xe - vx) * (0.1 + f * 0.85);
      seg(Hh, rxH, hy, rxB, yb, ok, 0, 6);
    }
    // subtle horizontal distant field section breaks (light & sparse)
    for (let k = 0; k < 4; k++) {
      const s = Math.pow((k + 1) / 5, 2.0),
        y = hy + (yb - hy) * s;
      seg(Hh, xl, y, rEdgeX(-1, s) - U * 0.04 * s, y, ok, 0, 6);
      seg(Hh, rEdgeX(1, s) + U * 0.04 * s, y, xe, y, ok, 0, 6);
    }
    // asphalt road base tint (subtle mood wash on the dark turnpike!)
    c.globalAlpha = ga * 0.055;
    fillP(
      c,
      [
        [vx - U * 0.012, hy],
        [vx + U * 0.012, hy],
        [rRightB, yb],
        [rLeftB, yb],
      ],
      ink,
    );
    c.globalAlpha = ga;
    // crisp highway shoulders + inner white-line rumble strips
    seg(P, rLeftB, yb, vx - U * 0.012, hy, ok, 0, 5);
    seg(P, rRightB, yb, vx + U * 0.012, hy, ok, 0, 5);
    const shOff = 0.065;
    for (const side of [-1, 1]) {
      const bX = side < 0 ? rLeftB + (rRightB - rLeftB) * shOff : rRightB - (rRightB - rLeftB) * shOff;
      seg(Hh, bX, yb, vx + side * U * 0.009, hy, ok, 0, 5);
    }
    // properly foreshortened dashed centerline marching cleanly all the way to the vanishing point!
    const ph = (((p * 1.4) % 1) + 1) % 1,
      cLineB = (rLeftB + rRightB) * 0.5;
    c.fillStyle = ink;
    c.beginPath();
    for (let k = 0; k < 14; k++) {
      const z0 = 0.72 + (k + ph * 0.5) * 0.65,
        z1 = z0 + 0.28;
      const s0 = Math.min(1, 0.72 / z0),
        s1 = Math.min(1, 0.72 / z1);
      if (s0 < 0.03) break;
      const y0 = hy + (yb - hy) * s0,
        y1 = hy + (yb - hy) * s1,
        x0 = vx + (cLineB - vx) * s0,
        x1 = vx + (cLineB - vx) * s1,
        w0 = U * 0.016 * s0,
        w1 = U * 0.016 * s1;
      if (ok(x0, y0, 2) && ok(x1, y1, 2)) {
        c.moveTo(x0 - w0, y0);
        c.lineTo(x0 + w0, y0);
        c.lineTo(x1 + w1, y1);
        c.lineTo(x1 - w1, y1);
        c.closePath();
      }
    }
    c.fill();
    // small roadside reflector posts marching down the left shoulder (subtle O.acc echo!)
    for (let k = 0; k < 8; k++) {
      const s = Math.pow(0.14 + k * 0.115, 1.55);
      if (s > 0.96) continue;
      const px = rEdgeX(-1, s) - U * 0.06 * s,
        py = hy + (yb - hy) * s,
        ph0 = U * 0.14 * s;
      seg(P, px, py, px, py - ph0, ok, 0, 2);
      if (ok(px, py - ph0 * 0.85, 2.5)) {
        fillE(c, px, py - ph0 * 0.85, Math.max(0.9, 1.7 * s * sc), Math.max(0.9, 2.1 * s * sc), O.acc);
      }
    }
    // telephone poles down the right shoulder WITH sagging catenary utility wires & insulators!
    const poles = [];
    for (let k = 0; k < 9; k++) {
      const z = 1 + k * 0.88 - ((((p * 0.5) % 0.88) + 0.88) % 0.88),
        s = 1 / Math.max(0.75, z),
        x = vx + (cx + U * 2.08 - vx) * s,
        y = hy + (yb - hy) * s,
        ht = U * 1.12 * s;
      if (x > w + 30) continue;
      poles.push({ x, y, ht, s });
      // angled pole shadow stretching rightward onto the ditch
      c.globalAlpha = ga * 0.14;
      seg(Hh, x, y, x + ht * 0.55, y + ht * 0.04, ok, 0, 3);
      c.globalAlpha = ga;
      seg(P, x, y, x, y - ht, ok, 0, 4);
      const cw0 = ht * 0.16,
        cy0 = y - ht * 0.9;
      seg(P, x - cw0, cy0, x + cw0, cy0, ok, 0, 3);
      // diagonal crossarm brace struts
      seg(Hh, x, y - ht * 0.8, x - cw0 * 0.5, cy0, ok, 0, 2);
      seg(Hh, x, y - ht * 0.8, x + cw0 * 0.5, cy0, ok, 0, 2);
      // tiny ceramic insulator pins along crossarm
      for (const u of [-0.9, -0.35, 0.35, 0.9]) {
        seg(P, x + cw0 * u, cy0, x + cw0 * u, cy0 - ht * 0.032, ok, 0, 2);
      }
    }
    // graceful catenary sagging wires connecting every pole cleanly into the horizon
    const Wires = new Path2D();
    for (let k = 0; k < poles.length - 1; k++) {
      const A = poles[k],
        Bq = poles[k + 1];
      for (const u of [-0.88, 0.88]) {
        const ax = A.x + A.ht * 0.16 * u,
          ay = A.y - A.ht * 0.92,
          bx = Bq.x + Bq.ht * 0.16 * u,
          by0 = Bq.y - Bq.ht * 0.92,
          sag = Math.hypot(bx - ax, by0 - ay) * 0.065;
        trace(
          Wires,
          12,
          (t) => [ax + (bx - ax) * t, ay + (by0 - ay) * t + Math.sin(t * PI) * sag],
          ok,
          0,
        );
      }
    }
    c.globalAlpha = ga * 0.45;
    stroke(c, Wires, O.ink2, lw * 0.38);
    c.globalAlpha = ga;
    stroke(c, Hh, O.ink2, lw * 0.4);
    stroke(c, P, ink, lw * 0.82);

    // far-off trooper's alternating flashing roof light-bar near the vanishing point
    const tx = vx + (cLineB - vx) * 0.06,
      tyy = hy + (yb - hy) * 0.06,
      fl = Math.sin(p * 14) > 0;
    // delicate horizontal lens-flare streak echoing down the lonely highway
    c.globalAlpha = ga * 0.22;
    fillE(c, tx - U * 0.02, tyy - U * 0.024, U * 0.11, U * 0.011, fl ? O.acc : O.acc2);
    fillE(c, tx + U * 0.02, tyy - U * 0.024, U * 0.09, U * 0.01, fl ? O.acc2 : O.acc);
    c.globalAlpha = ga;
    fillE(c, tx - U * 0.018, tyy - U * 0.024, U * 0.016, U * 0.01, fl ? O.acc : O.acc2);
    fillE(c, tx + U * 0.018, tyy - U * 0.024, U * 0.016, U * 0.01, fl ? O.acc2 : O.acc);

    // oncoming 1980s American boxy sedan + twin sweeping headlight cones (no backwards flat pink wedge!)
    const t = cl(0.32 + 0.42 * sm(a) + d * 0.1, 0.15, 0.9),
      zs = 0.2 + t * 0.46,
      carX = vx + (cLineB - vx) * zs,
      carY = hy + (yb - hy) * zs,
      cw = U * 0.56 * zs;
    // twin overlapping volumetric headlight cones fanning forward across the wet asphalt
    for (const g of [-1, 1]) {
      const lx = carX + g * cw * 0.34,
        ly = carY - cw * 0.21;
      // soft warm outer wash (O.acc2)
      c.globalAlpha = ga * 0.16;
      fillP(
        c,
        [
          [lx - cw * 0.06, ly],
          [lx + cw * 0.06, ly],
          [lx + g * cw * 0.55 + cw * 1.15, carY + cw * 1.48],
          [lx + g * cw * 0.55 - cw * 1.15, carY + cw * 1.48],
        ],
        O.acc2,
      );
      // brighter crisp inner paper core shaft
      c.globalAlpha = ga * 0.24;
      fillP(
        c,
        [
          [lx - cw * 0.04, ly],
          [lx + cw * 0.04, ly],
          [lx + g * cw * 0.36 + cw * 0.58, carY + cw * 1.32],
          [lx + g * cw * 0.36 - cw * 0.58, carY + cw * 1.32],
        ],
        O.paper,
      );
    }
    c.globalAlpha = ga;
    // deep grounded contact shadow beneath the car chassis & tires
    c.globalAlpha = ga * 0.42;
    fillE(c, carX, carY + cw * 0.03, cw * 0.62, cw * 0.065, ink);
    c.globalAlpha = ga;
    // wide grounded rubber tires
    for (const g of [-1, 1]) {
      const tx0 = carX + g * cw * 0.39,
        tw = cw * 0.16,
        th = cw * 0.15;
      fillP(
        c,
        [
          [tx0 - tw * 0.5, carY - th],
          [tx0 + tw * 0.5, carY - th],
          [tx0 + tw * 0.5, carY + cw * 0.03],
          [tx0 - tw * 0.5, carY + cw * 0.03],
        ],
        ink,
      );
    }
    // sedan lower body, flat hood, angled roof & A-pillars
    const cb = [
      [carX - cw * 0.5, carY - cw * 0.07],
      [carX - cw * 0.5, carY - cw * 0.32],
      [carX - cw * 0.42, carY - cw * 0.36],
      [carX - cw * 0.31, carY - cw * 0.56],
      [carX + cw * 0.31, carY - cw * 0.56],
      [carX + cw * 0.42, carY - cw * 0.36],
      [carX + cw * 0.5, carY - cw * 0.32],
      [carX + cw * 0.5, carY - cw * 0.07],
    ];
    fillP(c, cb, O.paper);
    // dark shaded windshield glass with crisp diagonal specular slash + tiny rearview mirror
    const ws = [
      [carX - cw * 0.38, carY - cw * 0.36],
      [carX - cw * 0.28, carY - cw * 0.53],
      [carX + cw * 0.28, carY - cw * 0.53],
      [carX + cw * 0.38, carY - cw * 0.36],
    ];
    c.globalAlpha = ga * 0.72;
    fillP(c, ws, ink);
    c.globalAlpha = ga;
    // side wing mirrors
    const Cp = new Path2D();
    for (const g of [-1, 1]) {
      const mPts = [
        [carX + g * cw * 0.42, carY - cw * 0.38],
        [carX + g * cw * 0.54, carY - cw * 0.38],
        [carX + g * cw * 0.54, carY - cw * 0.34],
        [carX + g * cw * 0.42, carY - cw * 0.34],
      ];
      fillP(c, mPts, O.paper);
      poly(Cp, mPts, ok, 1, 2);
    }
    // subtle reflection slash on windshield
    c.strokeStyle = O.paper;
    c.lineWidth = Math.max(0.4, lw * 0.55);
    const Wsh = new Path2D();
    seg(Wsh, carX - cw * 0.22, carY - cw * 0.37, carX - cw * 0.14, carY - cw * 0.51, ok, 0, 2);
    c.stroke(Wsh);
    // slatted horizontal front grille + chrome bumper + blank plate recess
    const gr = [
      [carX - cw * 0.22, carY - cw * 0.28],
      [carX + cw * 0.22, carY - cw * 0.28],
      [carX + cw * 0.22, carY - cw * 0.16],
      [carX - cw * 0.22, carY - cw * 0.16],
    ];
    c.globalAlpha = ga * 0.65;
    fillP(c, gr, O.ink2);
    c.globalAlpha = ga;
    for (const v of [0.24, 0.2, 0.16]) {
      seg(Cp, carX - cw * 0.22, carY - cw * v, carX + cw * 0.22, carY - cw * v, ok, 0, 2);
    }
    // chrome front bumper
    const bmp = [
      [carX - cw * 0.52, carY - cw * 0.14],
      [carX + cw * 0.52, carY - cw * 0.14],
      [carX + cw * 0.52, carY - cw * 0.06],
      [carX - cw * 0.52, carY - cw * 0.06],
    ];
    fillP(c, bmp, O.paper);
    poly(Cp, bmp, ok, 1, 2);
    // hood crease line & body outline
    seg(Cp, carX, carY - cw * 0.36, carX, carY - cw * 0.28, ok, 0, 2);
    poly(Cp, cb, ok, 1, 3);
    stroke(c, Cp, ink, lw * 0.78);
    // blazing quad rectangular headlights (paper bright core + warm amber halo!)
    for (const g of [-1, 1]) {
      const lx = carX + g * cw * 0.34,
        ly = carY - cw * 0.22;
      c.globalAlpha = ga * 0.42;
      fillE(c, lx, ly, cw * 0.14, cw * 0.095, O.acc2);
      c.globalAlpha = ga;
      const lamp = [
        [lx - cw * 0.09, ly - cw * 0.042],
        [lx + cw * 0.09, ly - cw * 0.042],
        [lx + cw * 0.09, ly + cw * 0.042],
        [lx - cw * 0.09, ly + cw * 0.042],
      ];
      fillP(c, lamp, O.paper);
      const Lp = new Path2D();
      poly(Lp, lamp, ok, 1, 2);
      stroke(c, Lp, ink, lw * 0.5);
    }
    c.restore();
  }

  K.register('paulrevere', { id: 'townhouse', label: 'Strafford', draw: townhouse });

  K.register('whatcouldhavebeen', { id: 'rocket', label: 'The Rocket', draw: rocket });

  K.register('seventeen', { id: 'slushie', label: 'Slushie & Scrunchie', draw: slushie });

  K.register('vertigo', { id: 'spin', label: 'Vertigo', draw: spin });

  K.register('nebraska', { id: 'trooper', label: 'State Trooper', draw: trooper });

  K.register('fastcar', { id: 'wembley', label: "Wembley '88", draw: wembley });

})();
