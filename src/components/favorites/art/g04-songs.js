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
  const VP = prof([
    [0, 0],
    [0.015, 0.085],
    [0.05, 0.14],
    [0.12, 0.165],
    [0.2, 0.158],
    [0.27, 0.135],
    [0.3, 0.14],
    [0.33, 0.115],
    [0.42, 0.1],
    [0.52, 0.112],
    [0.55, 0.142],
    [0.59, 0.158],
    [0.68, 0.195],
    [0.78, 0.207],
    [0.88, 0.19],
    [0.95, 0.145],
    [0.985, 0.08],
    [1, 0],
  ]);
  const BP = prof([
    [0, 0],
    [0.015, 0.05],
    [0.06, 0.1],
    [0.13, 0.17],
    [0.2, 0.222],
    [0.28, 0.248],
    [0.34, 0.236],
    [0.37, 0.24],
    [0.4, 0.2],
    [0.48, 0.185],
    [0.55, 0.2],
    [0.58, 0.245],
    [0.62, 0.27],
    [0.72, 0.312],
    [0.82, 0.32],
    [0.91, 0.29],
    [0.97, 0.21],
    [0.995, 0.1],
    [1, 0],
  ]);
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
  const hatchPoly = (P, pts, gp, an, ok) => {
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
    hatch(P, a, b, e, g, gp, an, (x, y) => inPoly(pts, x, y), ok);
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
      // body: knock-out, warm varnish wash, spruce grain, edge shading, purfling, outline
      const body = M(S.O);
      c.beginPath();
      shape(c, body);
      c.fillStyle = paper;
      c.fill();
      c.globalAlpha = ga * 0.2;
      c.fillStyle = acc2;
      c.fill();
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
            q[0] > 0.07 + k * 0.02 &&
            ((q[1] > 0.1 && q[1] < (b ? 0.27 : 0.2)) || (q[1] > (b ? 0.62 : 0.64) && q[1] < 0.97))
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
        c.lineWidth = lw;
        for (let j = 0; j < 2; j++) {
          const f = (o.knock + j * 0.5) % 1,
            q = T(-0.235, 0.27 + j * 0.05);
          c.globalAlpha = ga * (1 - f) * 0.9;
          c.beginPath();
          for (let m = 0; m < 4; m++) {
            const th = rot + PI * 0.8 + m * 0.28,
              r0 = L * (0.03 + f * 0.07),
              r1 = L * (0.06 + f * 0.1);
            seg(
              c,
              q[0] + Math.cos(th) * r0,
              q[1] + Math.sin(th) * r0,
              q[0] + Math.cos(th) * r1,
              q[1] + Math.sin(th) * r1,
              ok,
              0,
              2,
            );
          }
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
  function bow(c, O, x1, y1, x2, y2, lw, bass) {
    SI.bow(c, O, [x1, y1], [x2, y2], lw, bass);
  }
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
      bl = ht * 0.28,
      ex = x + dir * bl * 0.8,
      ey = tY - bl * 0.25;
    for (const g of [-1, -0.2, 1]) seg(P, x, yb - ht * 0.06, x + g * ht * 0.12, yb, ok, 0, 4);
    seg(P, x, yb - ht * 0.06, x, tY, ok, 0, 5);
    seg(P, x - dir * bl * 0.25, tY + bl * 0.08, ex, ey, ok, 0, 4);
    const ml = ht * (slim ? 0.2 : 0.15),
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
  function carSide(c, O, x, y, L, lw, dir) {
    const H = L * 0.26,
      ok = O.ok,
      X = (u) => x + dir * u * L;
    const body = [
      [X(-0.5), y - H * 0.28],
      [X(-0.5), y - H * 0.6],
      [X(-0.3), y - H * 0.64],
      [X(-0.2), y - H],
      [X(0.14), y - H],
      [X(0.25), y - H * 0.64],
      [X(0.5), y - H * 0.58],
      [X(0.5), y - H * 0.28],
    ];
    fillP(c, body, O.paper);
    const P = new Path2D();
    poly(P, body, ok, 1, 3);
    poly(
      P,
      [
        [X(-0.28), y - H * 0.62],
        [X(-0.19), y - H * 0.94],
        [X(-0.05), y - H * 0.94],
        [X(-0.05), y - H * 0.62],
      ],
      ok,
      1,
      3,
    );
    poly(
      P,
      [
        [X(-0.01), y - H * 0.62],
        [X(-0.01), y - H * 0.94],
        [X(0.12), y - H * 0.94],
        [X(0.21), y - H * 0.62],
      ],
      ok,
      1,
      3,
    );
    seg(P, X(-0.49), y - H * 0.44, X(0.49), y - H * 0.42, ok, 0, 3);
    stroke(c, P, O.ink, lw);
    c.beginPath();
    for (const u of [-0.31, 0.31]) {
      const wx = X(u),
        r = H * 0.29;
      if (ok(wx, y - r, r)) {
        c.moveTo(wx + r, y - r);
        c.arc(wx, y - r, r, 0, TAU);
      }
    }
    c.fillStyle = O.ink;
    c.fill();
    c.beginPath();
    for (const u of [-0.31, 0.31]) {
      const wx = X(u),
        r = H * 0.11;
      c.moveTo(wx + r, y - H * 0.29);
      c.arc(wx, y - H * 0.29, r, 0, TAU);
    }
    c.fillStyle = O.paper;
    c.fill();
    fillP(
      c,
      [
        [X(0.49), y - H * 0.56],
        [X(0.52), y - H * 0.56],
        [X(0.52), y - H * 0.44],
        [X(0.49), y - H * 0.44],
      ],
      O.acc,
    );
    fillP(
      c,
      [
        [X(-0.5), y - H * 0.56],
        [X(-0.53), y - H * 0.56],
        [X(-0.53), y - H * 0.44],
        [X(-0.5), y - H * 0.44],
      ],
      O.acc,
    );
  }
  /* a sedan seen from behind, centred at (x,y) ground, width W; plate colour */
  function carRear(c, O, x, y, W, lw, plate) {
    const ok = O.ok,
      H = W * 0.62,
      P = new Path2D();
    const bd = [
      [x - W * 0.5, y - H * 0.15],
      [x - W * 0.5, y - H * 0.55],
      [x - W * 0.36, y - H * 0.62],
      [x - W * 0.28, y - H],
      [x + W * 0.28, y - H],
      [x + W * 0.36, y - H * 0.62],
      [x + W * 0.5, y - H * 0.55],
      [x + W * 0.5, y - H * 0.15],
    ];
    fillP(c, bd, O.paper);
    poly(P, bd, ok, 1, 3);
    poly(
      P,
      [
        [x - W * 0.32, y - H * 0.64],
        [x - W * 0.25, y - H * 0.93],
        [x + W * 0.25, y - H * 0.93],
        [x + W * 0.32, y - H * 0.64],
      ],
      ok,
      1,
      3,
    );
    seg(P, x - W * 0.5, y - H * 0.55, x + W * 0.5, y - H * 0.55, ok, 0, 3);
    stroke(c, P, O.ink, lw);
    c.fillStyle = O.ink;
    c.fillRect(x - W * 0.46, y - H * 0.15, W * 0.16, H * 0.15);
    c.fillRect(x + W * 0.3, y - H * 0.15, W * 0.16, H * 0.15);
    if (ok(x, y - H * 0.35, W * 0.4)) {
      c.fillStyle = O.acc;
      c.fillRect(x - W * 0.48, y - H * 0.48, W * 0.16, H * 0.12);
      c.fillRect(x + W * 0.32, y - H * 0.48, W * 0.16, H * 0.12);
      if (plate) {
        c.fillStyle = plate;
        c.fillRect(x - W * 0.11, y - H * 0.4, W * 0.22, H * 0.13);
      }
      c.strokeStyle = O.ink;
      c.lineWidth = lw * 0.5;
      c.strokeRect(x - W * 0.11, y - H * 0.4, W * 0.22, H * 0.13);
    }
  }
  const skyline = (c, O, x0, x1, yb, hmin, hmax, seed, lw, lit = 0.3) => {
    const P = new Path2D(),
      Wn = new Path2D(),
      U = hmax;
    let x = x0,
      j = 0;
    while (x < x1) {
      const bw = U * (0.13 + R(j, seed) * 0.2),
        ht = (hmin + (hmax - hmin) * Math.pow(R(j, seed + 1), 1.4)) * sm(O.a * 1.8 - j * 0.03),
        pts = [
          [x, yb],
          [x, yb - ht],
          [x + bw, yb - ht],
          [x + bw, yb],
        ];
      if (ht > 2) {
        fillP(c, pts, O.paper);
        poly(P, pts, O.ok, 0, 5);
        if (R(j, seed + 2) < 0.25) seg(P, x + bw * 0.5, yb - ht, x + bw * 0.5, yb - ht - U * 0.12, O.ok, 0, 4);
        const ws = Math.max(2.6 * O.sc, U * 0.06),
          cols = Math.max(1, Math.floor(bw / ws) - 1);
        for (let r = 1; r * ws < ht - ws * 0.5; r++)
          for (let q = 0; q < cols; q++) {
            if (R(j * 97 + r * 13 + q, seed + 3) > lit) continue;
            const wx = x + ((q + 1) * bw) / (cols + 1),
              wy = yb - ht + r * ws;
            if (O.ok(wx, wy, 2)) Wn.rect(wx - ws * 0.18, wy - ws * 0.22, ws * 0.36, ws * 0.44);
          }
      }
      x += bw;
      j++;
    }
    stroke(c, P, O.ink, lw);
    c.fillStyle = O.acc;
    c.fill(Wn);
  };

  /* ================= FAST CAR ================= */
  /* Wembley '88: one spotlight, a lone mic and an acoustic guitar, the twin towers over the stands */
  function wembley(c, O) {
    const { w, h, cy, a, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.4 + d * U * 0.08,
      gy = cy + U * 0.42,
      yr = gy - U * 1.02,
      xl = cx - U * 2.8,
      xe = Math.min(w - 14, cx + U * 1.9),
      rim = (x) => yr + U * 0.1 * ((x - cx) / (U * 2.6)) ** 2;
    const P = new Path2D(),
      Hh = new Path2D(),
      ga = c.globalAlpha;
    // the twin towers, beyond the far stands
    for (const tx of [cx - U * 2.05, cx - U * 1.62]) {
      const W = U * 0.12,
        Ht = U * 0.98 * sm(a * 1.5),
        yb = rim(tx) + U * 0.02,
        y1 = yb - Ht * 0.55,
        y2 = yb - Ht * 0.76;
      if (Ht < U * 0.05) continue;
      const sh = [
          [tx - W / 2, yb],
          [tx - W / 2, y1],
          [tx + W / 2, y1],
          [tx + W / 2, yb],
        ],
        up = [
          [tx - W * 0.4, y1],
          [tx - W * 0.4, y2],
          [tx + W * 0.4, y2],
          [tx + W * 0.4, y1],
        ];
      fillP(c, sh, O.paper);
      fillP(c, up, O.paper);
      fillE(c, tx, y2, W * 0.4, W * 0.5, O.paper);
      poly(P, sh, ok, 0, 4);
      poly(P, up, ok, 0, 4);
      seg(P, tx - W * 0.62, y1, tx + W * 0.62, y1, ok, 0, 3);
      seg(P, tx - W * 0.62, y1 + W * 0.1, tx + W * 0.62, y1 + W * 0.1, ok, 0, 3);
      seg(P, tx - W * 0.5, y2, tx + W * 0.5, y2, ok, 0, 3);
      for (const g of [-1, 1]) seg(Hh, tx + g * W * 0.2, yb, tx + g * W * 0.2, y1 + W * 0.1, ok, 0, 4);
      for (const g of [-1, 0, 1]) {
        const ax = tx + g * W * 0.24,
          aw = W * 0.07;
        trace(
          P,
          10,
          (t) => (t < 0.5 ? [ax - aw, y2 + W * 0.15 + (y1 - y2 - W * 0.25) * (1 - t * 2)] : null),
          ok,
          0,
        );
        seg(P, ax - aw, y1 - W * 0.1, ax + aw, y1 - W * 0.1, ok, 0, 3);
        ell(P, ax, y2 + W * 0.15, aw, aw, ok, PI, TAU);
      }
      ell(P, tx, y2, W * 0.4, W * 0.5, ok, PI, TAU);
      seg(P, tx, y2 - W * 0.5, tx, yb - Ht, ok, 0, 3);
      if (ok(tx, yb - Ht, 3))
        fillP(
          c,
          [
            [tx, yb - Ht],
            [tx + W * 0.32, yb - Ht + W * 0.09],
            [tx, yb - Ht + W * 0.18],
          ],
          O.acc,
        );
    }
    // stands: roof edge, tiers and a far crowd
    trace(
      P,
      60,
      (t) => {
        const x = xl + (xe - xl) * t;
        return [x, rim(x)];
      },
      ok,
      0,
    );
    for (let r = 1; r < 7; r++)
      trace(
        Hh,
        50,
        (t) => {
          const x = xl + (xe - xl) * t;
          return [x, rim(x) + U * r * 0.11];
        },
        ok,
        0,
      );
    stroke(c, Hh, ink, lw * 0.4);
    stroke(c, P, ink, lw * 0.8);
    dots(c, O, 520, 801, xl, yr + U * 0.05, xe, gy - U * 0.2, 0.45, 1, O.ink2, (x, y) => y < rim(x) + U * 0.03);
    // stage: backdrop, deck, truss, line arrays, lamps
    const tt = gy - U * 1.18,
      dk = U * 0.12,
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
    hatch(S2, bx0, tt, bx1, gy - dk, Math.max(2.4, 3.2 * sc), 0, () => 1, ok, 6);
    const deck = [
        [cx - U * 1.13, gy - dk],
        [cx + U * 1.13, gy - dk],
        [cx + U * 1.27, gy],
        [cx - U * 1.27, gy],
      ],
      face = [
        [cx - U * 1.27, gy],
        [cx + U * 1.27, gy],
        [cx + U * 1.27, gy + U * 0.13],
        [cx - U * 1.27, gy + U * 0.13],
      ];
    fillP(c, deck, O.paper);
    fillP(c, face, O.paper);
    poly(S1, deck, ok);
    poly(S1, face, ok);
    for (let x = cx - U * 1.27 + U * 0.1; x < cx + U * 1.27; x += U * 0.1)
      seg(S2, x, gy, x, gy + U * 0.13, ok, 0, 5);
    const truss = (x1, y1, x2, y2, wd) => {
      const L = Math.hypot(x2 - x1, y2 - y1),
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
      }
    };
    for (const g of [-1, 1]) truss(cx + g * U * 1.18, gy - dk, cx + g * U * 1.18, tt, U * 0.07);
    truss(cx - U * 1.28, tt, cx + U * 1.28, tt, U * 0.07);
    for (const g of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const x = cx + g * U * 0.98,
          y = tt + U * (0.1 + k * 0.11),
          bxs = [
            [x - U * 0.07, y],
            [x + U * 0.07, y],
            [x + U * 0.07, y + U * 0.1],
            [x - U * 0.07, y + U * 0.1],
          ];
        fillP(c, bxs, O.paper);
        poly(S1, bxs, ok, 1, 3);
        ell(S2, x, y + U * 0.05, U * 0.03, U * 0.03, ok);
      }
    const lx = cx + U * 0.42,
      ly = tt + U * 0.06;
    for (let k = 0; k < 7; k++) {
      const x = cx + U * (-0.75 + k * 0.25),
        cn = [
          [x - U * 0.035, tt + U * 0.035],
          [x + U * 0.035, tt + U * 0.035],
          [x + U * 0.025, tt + U * 0.1],
          [x - U * 0.025, tt + U * 0.1],
        ];
      fillP(c, cn, Math.abs(x - lx) < 1 ? O.acc : O.paper);
      poly(S1, cn, ok, 1, 3);
    }
    stroke(c, S2, ink, lw * 0.42);
    stroke(c, S1, ink, lw * 0.8);
    // the one beam, and its pool
    const px = cx - U * 0.08,
      py = gy - U * 0.06,
      rx = U * 0.34 * (0.6 + 0.4 * sm(a)),
      bm = [
        [lx - U * 0.025, ly + U * 0.04],
        [lx + U * 0.025, ly + U * 0.04],
        [px + rx, py],
        [px - rx, py],
      ];
    c.globalAlpha = ga * 0.18 * sm(a * 1.3);
    fillP(c, bm, O.acc);
    c.globalAlpha = ga * 0.3 * sm(a * 1.3);
    fillE(c, px, py, rx, rx * 0.17, O.acc);
    c.globalAlpha = ga;
    const Bm = new Path2D();
    seg(Bm, bm[0][0], bm[0][1], bm[3][0], bm[3][1], ok, 0, 5);
    seg(Bm, bm[1][0], bm[1][1], bm[2][0], bm[2][1], ok, 0, 5);
    stroke(c, Bm, O.acc, lw * 0.5);
    // the lone acoustic on its stand, and the mic
    const gs = U * 0.29,
      gx = px - U * 0.14,
      gyb = py - U * 0.02,
      f = F(O, gx, gyb - gs, gs, -0.08);
    const St = new Path2D();
    seg(St, gx - U * 0.1, py, gx + U * 0.03, gyb - gs * 0.45, ok, 0, 4);
    seg(St, gx + U * 0.1, py, gx - U * 0.01, gyb - gs * 0.45, ok, 0, 4);
    stroke(c, St, ink, lw * 0.8);
    guitar(c, O, f, lw * 0.75, {});
    micStand(c, O, px + U * 0.14, py, U * 0.74, -1, lw);
    // foreground crowd, heads and a few raised hands
    const Cw = new Path2D(),
      Hd = new Path2D();
    let y = gy + U * 0.3;
    for (let row = 0; row < 9 && y < h - 8; row++) {
      const r = U * (0.02 + row * 0.0065),
        st = r * 2.5;
      if (R(row, 830) * 0.5 + 0.35 > a * 1.3) {
        y += r * 2.1;
        continue;
      }
      for (let x = xl + (row % 2) * st * 0.5, k = 0; x < xe + st; x += st, k++) {
        const jx = x + (R(row * 91 + k, 831) - 0.5) * r,
          jy = y + (R(row * 53 + k, 832) - 0.5) * r * 0.6;
        if (!ok(jx, jy, r * 1.2)) continue;
        Cw.moveTo(jx + r, jy);
        Cw.arc(jx, jy, r, 0, TAU);
        Cw.moveTo(jx - r * 1.8, jy + r * 2);
        Cw.quadraticCurveTo(jx - r * 1.5, jy + r * 0.9, jx, jy + r * 0.95);
        Cw.quadraticCurveTo(jx + r * 1.5, jy + r * 0.9, jx + r * 1.8, jy + r * 2);
        if (R(row * 71 + k, 833) < 0.07) {
          const hx = jx + r * (R(k, 834) < 0.5 ? 1.4 : -1.4);
          seg(Hd, hx, jy + r, hx + (R(k, 835) - 0.5) * r, jy - r * 2.2, ok, 0, 3);
        }
      }
      y += r * 2.1;
    }
    c.fillStyle = O.paper;
    c.fill(Cw);
    stroke(c, Cw, ink, lw * 0.55);
    stroke(c, Hd, ink, lw * 0.9);
  }

  /* Capo II: the riff, a capo on the second fret and the four shapes that loop for two minutes */
  function capo(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const s = U * 1.3,
      rot = -1.08 + d * 0.04 + (1 - sm(a)) * 0.25,
      tx = xr - U * 0.5,
      ty = cy + U * 0.82,
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      f = F(O, tx + 0.5 * sr * s, ty - 0.5 * cr * s, s, rot);
    guitar(c, O, f, lw, { capo: 2, vib: 0.006 * sm(a) });
    // chord boxes: shapes behind the capo, with the sounding names
    const nm = [
      ['D', 'C', [-1, 3, 2, 0, 1, 0]],
      ['A', 'G', [3, 2, 0, 0, 0, 3]],
      ['F♯m', 'Em', [0, 2, 2, 0, 0, 0]],
      ['E', 'D', [-1, -1, 0, 2, 3, 2]],
    ];
    const bw = U * 0.26,
      bh = U * 0.32,
      gap = U * 0.5,
      x0 = xr - U * 0.12 - gap * 3 - bw,
      y0 = cy - U * 1.02 + U * 0.06 * (1 - sm(a)),
      P = new Path2D(),
      Hv = new Path2D(),
      D = new Path2D();
    nm.forEach(([snd, shp, fr], k) => {
      const bx = x0 + k * gap,
        al = sm(a * 2.2 - k * 0.25);
      if (al < 0.02) return;
      const by = y0;
      for (let i = 0; i < 6; i++) seg(P, bx + (i * bw) / 5, by, bx + (i * bw) / 5, by + bh * al, ok, 0, 4);
      for (let j = 1; j <= 4; j++)
        if (j / 4 <= al) seg(P, bx, by + (j * bh) / 4, bx + bw, by + (j * bh) / 4, ok, 0, 4);
      seg(Hv, bx, by, bx + bw, by, ok, 0, 4);
      fr.forEach((v, i) => {
        const x = bx + (i * bw) / 5;
        if (v > 0) {
          const yy = by + ((v - 0.5) * bh) / 4,
            r = bw * 0.075;
          if (ok(x, yy, r)) {
            D.moveTo(x + r, yy);
            D.arc(x, yy, r, 0, TAU);
          }
        } else if (v == 0) ell(P, x, by - bw * 0.1, bw * 0.05, bw * 0.05, ok);
        else {
          const q = bw * 0.05;
          seg(P, x - q, by - bw * 0.1 - q, x + q, by - bw * 0.1 + q, ok, 0, 2);
          seg(P, x - q, by - bw * 0.1 + q, x + q, by - bw * 0.1 - q, ok, 0, 2);
        }
      });
      label(c, O, snd, bx + bw / 2, by - bw * 0.36, U * 0.14, `italic ${O.C.meta}`, O.ink, 'center');
      label(c, O, shp, bx + bw / 2, by + bh + bw * 0.24, U * 0.075, K.MONO, O.ink2, 'center');
    });
    label(c, O, 'CAPO II', x0 - U * 0.06, y0 + bh * 0.5, U * 0.075, K.MONO, O.acc, 'right');
    stroke(c, P, O.ink, lw * 0.7);
    stroke(c, Hv, O.ink, lw * 2.2);
    c.fillStyle = O.ink;
    c.fill(D);
    // the loop: round and round, an arrow back to the start
    const A = new Path2D(),
      lx0 = x0 + bw * 0.5,
      lx1 = x0 + gap * 3 + bw * 0.5,
      ly = y0 + bh + bw * 0.55,
      lt = sm(a * 1.4 - 0.3);
    if (lt > 0) {
      trace(
        A,
        50,
        (t) => {
          t *= lt;
          return [lx1 + (lx0 - lx1) * t, ly + U * 0.16 * Math.sin(t * PI)];
        },
        ok,
        0,
      );
      if (lt > 0.98) {
        seg(A, lx0, ly, lx0 + U * 0.06, ly + U * 0.02, ok, 0, 2);
        seg(A, lx0, ly, lx0 + U * 0.035, ly + U * 0.065, ok, 0, 2);
      }
    }
    stroke(c, A, O.acc, lw * 1.1);
  }

  /* Checkout: the market at night, the car leaving, the city lit on the horizon */
  function market(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.5 + d * U * 0.1,
      hy = cy - U * 0.12,
      gy = cy + U * 0.5,
      vx = cx + U * 1.1,
      P = new Path2D(),
      Hh = new Path2D(),
      ga = c.globalAlpha;
    // stars, horizon and the city
    dots(c, O, 40, 860, cx - U * 2.4, cy - U * 1.3, Math.min(w - 14, xr + U * 0.3), hy - U * 0.5, 0.4, 1, ink);
    const X1 = Math.min(w - 14, xr + U * 0.4);
    seg(P, cx - U * 2.6, hy, X1, hy, ok, 0, 6);
    skyline(c, O, vx - U * 0.75, Math.min(X1, vx + U * 1.1), hy, U * 0.05, U * 0.34, 870, lw * 0.6, 0.4);
    // the road out, toward the lights
    const ybot = h - 14,
      eL = [cx - U * 0.15, ybot],
      eR = [Math.min(w - 14, cx + U * 2.2), ybot];
    seg(P, eL[0], eL[1], vx - U * 0.03, hy, ok, 0, 6);
    seg(P, eR[0], eR[1], vx + U * 0.03, hy, ok, 0, 6);
    const ph = (((p * 2.3) % 1) + 1) % 1;
    c.fillStyle = ink;
    c.beginPath();
    for (let k = 0; k < 14; k++) {
      const z1 = 1 + k * 1.2 - ph * 1.2,
        z2 = z1 + 0.6;
      if (z2 < 1) continue;
      const s1 = 1 / Math.max(1, z1),
        s2 = 1 / z2,
        mx = (eL[0] + eR[0]) / 2,
        y1 = hy + (ybot - hy) * s1,
        y2 = hy + (ybot - hy) * s2,
        x1 = vx + (mx - vx) * s1,
        x2 = vx + (mx - vx) * s2,
        w1 = U * 0.02 * s1,
        w2 = U * 0.02 * s2;
      if (ok(x1, y1, 2) && ok(x2, y2, 2)) {
        c.moveTo(x1 - w1, y1);
        c.lineTo(x1 + w1, y1);
        c.lineTo(x2 + w2, y2);
        c.lineTo(x2 - w2, y2);
        c.closePath();
      }
    }
    c.fill();
    // the market, lit
    const sx0 = cx - U * 1.45,
      sx1 = cx - U * 0.08,
      sy = gy - U * 0.62,
      wall = [
        [sx0, gy],
        [sx0, sy],
        [sx1, sy],
        [sx1, gy],
      ];
    fillP(c, wall, O.paper);
    poly(P, wall, ok, 0);
    seg(P, sx0 - U * 0.03, sy, sx1 + U * 0.03, sy, ok, 0, 5);
    seg(P, sx0 - U * 0.03, sy - U * 0.04, sx1 + U * 0.03, sy - U * 0.04, ok, 0, 5);
    const sg = [
      [cx - U * 1.08, sy - U * 0.04],
      [cx - U * 1.08, sy - U * 0.22],
      [cx - U * 0.45, sy - U * 0.22],
      [cx - U * 0.45, sy - U * 0.04],
    ];
    fillP(c, sg, O.paper);
    poly(P, sg, ok);
    c.globalAlpha = ga * 0.25;
    fillP(c, sg, O.acc);
    c.globalAlpha = ga;
    label(c, O, 'MARKET', cx - U * 0.765, sy - U * 0.13, U * 0.1, K.MONO, ink, 'center');
    label(c, O, 'OPEN 24 HRS', cx - U * 0.3, sy + U * 0.26, U * 0.045, K.MONO, O.acc, 'center');
    const aw = sy + U * 0.12;
    for (let k = 0; k < 14; k++) {
      const x = sx0 + (k * (sx1 - sx0)) / 14,
        st = [
          [x, sy + U * 0.02],
          [x + (sx1 - sx0) / 14, sy + U * 0.02],
          [x + (sx1 - sx0) / 14 + U * 0.01, aw],
          [x + U * 0.01, aw],
        ];
      if (k % 2) fillP(c, st, O.acc2);
      poly(Hh, st, ok, 1, 3);
    }
    const win = (x0, x1) => {
      const wp = [
        [x0, aw + U * 0.05],
        [x1, aw + U * 0.05],
        [x1, gy - U * 0.08],
        [x0, gy - U * 0.08],
      ];
      c.globalAlpha = ga * 0.2;
      fillP(c, wp, O.acc);
      c.globalAlpha = ga;
      poly(P, wp, ok, 1, 4);
      for (let k = 1; k < 4; k++) {
        const y = aw + U * 0.05 + (k * (gy - aw - U * 0.13)) / 4;
        seg(Hh, x0 + U * 0.02, y, x1 - U * 0.02, y, ok, 0, 4);
      }
      for (let x = x0 + U * 0.05; x < x1 - U * 0.02; x += U * 0.045)
        for (let k = 0; k < 4; k++) {
          const y = aw + U * 0.05 + ((k + 1) * (gy - aw - U * 0.13)) / 4;
          if (R(x * 7 + k, 880) < 0.7) seg(Hh, x, y, x, y - U * 0.03, ok, 0, 2);
        }
    };
    win(sx0 + U * 0.06, cx - U * 0.88);
    win(cx - U * 0.62, sx1 - U * 0.32);
    const dr = [
      [cx - U * 0.84, gy],
      [cx - U * 0.84, aw + U * 0.06],
      [cx - U * 0.66, aw + U * 0.06],
      [cx - U * 0.66, gy],
    ];
    c.globalAlpha = ga * 0.32;
    fillP(c, dr, O.acc);
    c.globalAlpha = ga;
    poly(P, dr, ok, 0, 4);
    seg(Hh, cx - U * 0.75, aw + U * 0.06, cx - U * 0.75, gy, ok, 0, 4);
    const ph2 = [
      [sx1 - U * 0.26, gy - U * 0.06],
      [sx1 - U * 0.26, gy - U * 0.32],
      [sx1 - U * 0.12, gy - U * 0.32],
      [sx1 - U * 0.12, gy - U * 0.06],
    ];
    fillP(c, ph2, O.paper);
    poly(P, ph2, ok, 1, 3);
    seg(Hh, sx1 - U * 0.19, gy - U * 0.32, sx1 - U * 0.19, gy, ok, 0, 3);
    // the lot, a lamp post
    seg(P, sx0 - U * 0.2, gy, cx + U * 0.05, gy, ok, 0, 5);
    for (let k = 0; k < 6; k++) {
      const x = sx0 + U * (0.05 + k * 0.24);
      seg(Hh, x, gy + U * 0.04, x - U * 0.12, gy + U * 0.3, ok, 0, 4);
    }
    const lp = cx - U * 0.02;
    seg(P, lp, gy + U * 0.25, lp, sy - U * 0.32, ok, 0, 5);
    seg(P, lp, sy - U * 0.32, lp - U * 0.15, sy - U * 0.32, ok, 0, 4);
    c.globalAlpha = ga * 0.12 * sm(a);
    fillP(
      c,
      [
        [lp - U * 0.18, sy - U * 0.31],
        [lp - U * 0.12, sy - U * 0.31],
        [lp + U * 0.15, gy + U * 0.25],
        [lp - U * 0.5, gy + U * 0.25],
      ],
      O.acc,
    );
    c.globalAlpha = ga;
    fillE(c, lp - U * 0.15, sy - U * 0.3, U * 0.03, U * 0.015, O.acc);
    stroke(c, Hh, ink, lw * 0.45);
    stroke(c, P, ink, lw * 0.85);
    // the fast car, already on its way out
    const t = cl(0.08 + 0.6 * sm(a) + d * 0.12, 0.05, 0.9),
      zs = 1 - t * 0.85,
      mx = (eL[0] + eR[0]) / 2,
      carX = vx + (mx - U * 0.25 - vx) * zs,
      carY = hy + (ybot - hy) * zs,
      cw = U * 0.6 * zs;
    if (cw > 3) {
      c.globalAlpha = ga * 0.15;
      fillP(
        c,
        [
          [carX - cw * 0.45, carY - cw * 0.2],
          [carX + cw * 0.45, carY - cw * 0.2],
          [vx + U * 0.06, hy],
          [vx - U * 0.06, hy],
        ],
        O.acc,
      );
      c.globalAlpha = ga;
      carRear(c, O, carX, carY, cw, lw * 0.8);
    }
  }

  /* ================= PAUL REVERE ================= */
  /* a ridge with ski trails cut through the forest hatch; returns the ridge height function */
  function mountain(c, O, x0, x1, yb, top, seed, lw, trails) {
    const P = new Path2D(),
      H = new Path2D(),
      ok = O.ok;
    const ry = (x) => {
      const u = cl((x - x0) / (x1 - x0), 0, 1);
      return yb - (yb - top) * Math.pow(Math.sin(u * PI), 1.25) * (0.84 + 0.16 * Math.sin(u * 7 + seed));
    };
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const x = x0 + ((x1 - x0) * k) / 40;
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
    poly(P, pts, ok, 0, 5);
    const T = (trails || []).map(([u, wd]) => {
      const x = x0 + (x1 - x0) * u;
      return [x, ry(x), wd];
    });
    hatch(
      H,
      x0,
      top,
      x1,
      yb,
      Math.max(2, 2.7 * O.sc),
      1.05,
      (x, y) =>
        y > ry(x) + 2 &&
        y < yb &&
        !T.some(
          ([tx, ty, wd]) =>
            y > ty && Math.abs(x - tx - (y - ty) * 0.45) < wd * (0.5 + (0.5 * (y - ty)) / (yb - ty)),
        ),
      ok,
      5,
    );
    stroke(c, H, O.ink2, lw * 0.45);
    stroke(c, P, O.ink, lw * 0.8);
    return ry;
  }
  const lift = (c, O, x0, y0, x1, y1, n, lw) => {
    const P = new Path2D(),
      ok = O.ok,
      s = (Math.hypot(x1 - x0, y1 - y0) / n) * 0.25;
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        x = x0 + (x1 - x0) * t,
        y = y0 + (y1 - y0) * t;
      seg(P, x, y + s * 0.9, x, y - s * 0.5, ok, 0, 3);
      seg(P, x - s * 0.3, y - s * 0.5, x + s * 0.3, y - s * 0.5, ok, 0, 3);
    }
    trace(
      P,
      30,
      (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - s * 0.5 + Math.sin(t * n * PI) ** 2 * s * 0.12],
      ok,
      0,
    );
    stroke(c, P, O.ink, lw * 0.6);
  };
  const mailbox = (c, O, x, yb, s, flag, lw) => {
    const P = new Path2D(),
      ok = O.ok,
      bt = yb - s * 1.1,
      bx = [
        [x - s * 0.5, bt],
        [x - s * 0.5, bt - s * 0.3],
        [x + s * 0.5, bt - s * 0.3],
        [x + s * 0.5, bt],
      ];
    seg(P, x, yb, x, bt, ok, 0, 3);
    seg(P, x - s * 0.2, bt + s * 0.02, x + s * 0.2, bt + s * 0.02, ok, 0, 3);
    fillP(c, bx, O.paper);
    fillE(c, x, bt - s * 0.3, s * 0.5, s * 0.18, O.paper);
    poly(P, bx, ok, 0, 3);
    ell(P, x, bt - s * 0.3, s * 0.5, s * 0.18, ok, PI, TAU);
    ell(P, x - s * 0.5, bt - s * 0.24, s * 0.05, s * 0.24, ok);
    if (flag) {
      fillP(
        c,
        [
          [x + s * 0.38, bt - s * 0.3],
          [x + s * 0.42, bt - s * 0.3],
          [x + s * 0.42, bt - s * 0.78],
          [x + s * 0.38, bt - s * 0.78],
        ],
        O.acc,
      );
      fillP(
        c,
        [
          [x + s * 0.42, bt - s * 0.78],
          [x + s * 0.66, bt - s * 0.78],
          [x + s * 0.66, bt - s * 0.62],
          [x + s * 0.42, bt - s * 0.62],
        ],
        O.acc,
      );
    }
    stroke(c, P, O.ink, lw * 0.8);
  };
  const leaves = (c, O, n, seed, x0, y0, x1, y1, fall) => {
    const D = new Path2D();
    for (let k = 0; k < n; k++) {
      if (R(k, seed) > O.a) continue;
      const H = y1 - y0,
        yy = (((R(k, seed + 1) * H + fall * (0.5 + R(k, seed + 2))) % H) + H) % H,
        x = x0 + R(k, seed + 3) * (x1 - x0) + Math.sin(yy * 0.05 + k) * O.S * 0.03,
        y = y0 + yy,
        r = (1.4 + R(k, seed + 4) * 1.6) * O.sc;
      if (O.ok(x, y, r + 1)) {
        D.moveTo(x + r, y);
        D.ellipse(x, y, r, r * 0.45, k + yy * 0.04, 0, TAU);
      }
    }
    c.fillStyle = O.acc;
    c.fill(D);
  };

  /* Strafford: the 1799 town house atop its hill, stick season, the mailboxes, the mountain Vail bought */
  function townhouse(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.3 + d * U * 0.08,
      gy = cy + U * 0.78,
      ga = c.globalAlpha,
      xe = Math.min(w - 14, xr + U * 0.4);
    const mx0 = cx - U * 1.5 + d * U * 0.05,
      mx1 = Math.min(w - 14, cx + U * 1.7),
      mb = gy - U * 0.5,
      mt = cy - U * 1.12;
    const ry = mountain(c, O, mx0, mx1, mb, mt, 2, lw, [
      [0.56, U * 0.06],
      [0.68, U * 0.045],
      [0.44, U * 0.04],
    ]);
    const lx0 = mx0 + (mx1 - mx0) * 0.75,
      lx1 = mx0 + (mx1 - mx0) * 0.58;
    lift(c, O, lx0, mb - U * 0.03, lx1, ry(lx1) + U * 0.08, 6, lw);
    // the hill and the common
    const hx = cx - U * 0.05,
      hill = (x) => gy - U * 0.42 * Math.exp(-(((x - hx) / (U * 1.2)) ** 2)),
      P = new Path2D(),
      Hh = new Path2D();
    const hp = [];
    for (let k = 0; k <= 40; k++) {
      const x = cx - U * 2.6 + (k * (xe - cx + U * 2.6)) / 40;
      hp.push([x, hill(x)]);
    }
    fillP(
      c,
      hp.concat([
        [xe, h],
        [cx - U * 2.6, h],
      ]),
      O.paper,
    );
    poly(P, hp, ok, 0, 5);
    for (let k = 0; k < 70; k++) {
      const x = cx - U * 2.4 + R(k, 900) * (xe - cx + U * 2.4),
        y = hill(x) + U * (0.04 + R(k, 901) * 0.5);
      if (y < h - 14) seg(Hh, x, y, x + U * 0.02, y - U * 0.03, ok, 0, 3);
    }
    // stick-season trees
    const T = new Path2D();
    [
      [-1.05, 0.5, 903],
      [0.95, 0.46, 904],
      [-1.7, 0.42, 905],
      [1.45, 0.4, 906],
      [-0.62, 0.3, 907],
    ].forEach(([u, s, sd], k) => {
      if (a < 0.25 + k * 0.1) return;
      const x = hx + u * U,
        y = hill(x) + U * 0.02;
      tree(T, O, x, y, U * s * 0.38 * sm(a * 1.4 - k * 0.1), -PI / 2 + (R(k, sd) - 0.5) * 0.2, 6, sd);
    });
    stroke(c, T, ink, lw * 0.5);
    // the town house: gable end, receding side, clapboards, the steeple
    const yb = hill(hx) + U * 0.01,
      W = U * 0.6,
      Hw = U * 0.36,
      L = hx - W / 2,
      Rt = hx + W / 2,
      D = U * 0.42,
      pk = U * 0.2,
      ry0 = yb - Hw;
    const front = [
        [L, yb],
        [L, ry0],
        [hx, ry0 - pk],
        [Rt, ry0],
        [Rt, yb],
      ],
      side = [
        [Rt, yb],
        [Rt, ry0],
        [Rt + D, ry0 + D * 0.08],
        [Rt + D, yb - D * 0.05],
      ],
      roof = [
        [hx, ry0 - pk],
        [Rt, ry0],
        [Rt + D, ry0 + D * 0.08],
        [hx + D, ry0 - pk + D * 0.07],
      ];
    fillP(c, side, O.paper);
    fillP(c, roof, O.paper);
    fillP(c, front, O.paper);
    for (let y = yb - U * 0.03; y > ry0 + U * 0.01; y -= U * 0.03) {
      seg(Hh, L, y, Rt, y, ok, 0, 5);
      const t = (yb - y) / Hw;
      seg(Hh, Rt, y, Rt + D, yb - D * 0.05 - (Hw - D * 0.13) * t, ok, 0, 5);
    }
    hatch(
      Hh,
      hx,
      ry0 - pk,
      Rt + D,
      ry0 + D * 0.1,
      Math.max(1.6, 2.1 * sc),
      0.12,
      (x, y) => inPoly(roof, x, y),
      ok,
      5,
    );
    poly(P, front, ok, 1, 4);
    poly(P, side, ok, 0, 4);
    poly(P, roof, ok, 0, 4);
    const win = (x, y, ww, wh) => {
      const r = [
        [x, y],
        [x + ww, y],
        [x + ww, y + wh],
        [x, y + wh],
      ];
      fillP(c, r, O.paper);
      poly(P, r, ok, 1, 3);
      seg(Hh, x + ww / 2, y, x + ww / 2, y + wh, ok, 0, 3);
      seg(Hh, x, y + wh / 2, x + ww, y + wh / 2, ok, 0, 3);
    };
    for (const r of [0, 1])
      for (const k of [0, 1, 2]) {
        if (r == 0 && k == 1) continue;
        win(L + W * (0.12 + k * 0.3), yb - Hw * (r ? 0.85 : 0.45), W * 0.16, Hw * 0.28);
      }
    for (const r of [0, 1])
      for (const k of [0, 1, 2])
        win(Rt + D * (0.15 + k * 0.3), yb - Hw * (r ? 0.85 : 0.45) - D * k * 0.02, D * 0.12, Hw * 0.26);
    const dr = [
      [hx - W * 0.09, yb],
      [hx - W * 0.09, yb - Hw * 0.42],
      [hx + W * 0.09, yb - Hw * 0.42],
      [hx + W * 0.09, yb],
    ];
    fillP(c, dr, O.paper);
    poly(P, dr, ok, 0, 3);
    poly(
      P,
      [
        [hx - W * 0.13, yb - Hw * 0.42],
        [hx, yb - Hw * 0.56],
        [hx + W * 0.13, yb - Hw * 0.42],
      ],
      ok,
      1,
      3,
    );
    ell(P, hx, ry0 - pk * 0.42, W * 0.06, W * 0.06, ok);
    const g = sm(a * 1.5 - 0.15),
      sw = U * 0.15,
      b0 = ry0 - pk * 0.55,
      b1 = b0 - U * 0.2 * g,
      b2 = b1 - U * 0.14 * g,
      b3 = b2 - U * 0.1 * g,
      sp = b3 - U * 0.3 * g;
    if (g > 0.02) {
      const tw = [
          [hx - sw / 2, b0],
          [hx - sw / 2, b1],
          [hx + sw / 2, b1],
          [hx + sw / 2, b0],
        ],
        bl = [
          [hx - sw * 0.4, b1],
          [hx - sw * 0.4, b2],
          [hx + sw * 0.4, b2],
          [hx + sw * 0.4, b1],
        ],
        ln = [
          [hx - sw * 0.28, b2],
          [hx - sw * 0.28, b3],
          [hx + sw * 0.28, b3],
          [hx + sw * 0.28, b2],
        ],
        spr = [
          [hx - sw * 0.24, b3],
          [hx, sp],
          [hx + sw * 0.24, b3],
        ];
      for (const q of [tw, bl, ln, spr]) fillP(c, q, O.paper);
      for (const q of [tw, bl, ln]) poly(P, q, ok, 1, 3);
      poly(P, spr, ok, 0, 3);
      seg(P, hx - sw * 0.55, b1, hx + sw * 0.55, b1, ok, 0, 3);
      seg(P, hx - sw * 0.45, b2, hx + sw * 0.45, b2, ok, 0, 3);
      for (let k = -2; k <= 2; k++)
        seg(Hh, hx + k * sw * 0.09, b1, hx + k * sw * 0.09, b1 - U * 0.03 * g, ok, 0, 2);
      ell(P, hx, b1 - (b1 - b2) * 0.45, sw * 0.13, (b1 - b2) * 0.3, ok, PI, TAU);
      seg(P, hx - sw * 0.13, b1 - (b1 - b2) * 0.45, hx - sw * 0.13, b1 - U * 0.02, ok, 0, 2);
      seg(P, hx + sw * 0.13, b1 - (b1 - b2) * 0.45, hx + sw * 0.13, b1 - U * 0.02, ok, 0, 2);
      hatch(Hh, hx - sw / 2, b1, hx + sw / 2, b0, Math.max(1.6, 2 * sc), 0, (x, y) => x > hx + sw * 0.15, ok, 3);
      seg(P, hx, sp, hx, sp - U * 0.07 * g, ok, 0, 2);
      seg(P, hx - U * 0.03, sp - U * 0.05 * g, hx + U * 0.03, sp - U * 0.05 * g, ok, 0, 2);
    }
    // the road below, and the mailboxes
    trace(
      P,
      30,
      (t) => [cx - U * 0.9 + (hx - U * 0.02 - (cx - U * 0.9)) * t * t, h - 14 + (yb + U * 0.02 - (h - 14)) * t],
      ok,
      0,
    );
    trace(
      P,
      30,
      (t) => [cx - U * 0.15 + (hx + U * 0.06 - (cx - U * 0.15)) * t * t, h - 14 + (yb + U * 0.02 - (h - 14)) * t],
      ok,
      0,
    );
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
    for (let k = 0; k < 4; k++) {
      const x = cx - U * (1.75 - k * 0.24),
        y = gy + U * 0.3;
      if (a > 0.3 + k * 0.08) mailbox(c, O, x, y, U * 0.15, k == 2, lw);
    }
    leaves(c, O, 16, 910, cx - U * 2, cy - U * 0.6, xe, gy + U * 0.3, p * U * 0.8);
  }

  /* The Yard: the chain-link fence, the dog's grave, a mailbox at the gate, the mountains past it all */
  function yard(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.35 + d * U * 0.06,
      gy = cy + U * 0.85,
      xe = Math.min(w - 14, xr + U * 0.4),
      hz = cy + U * 0.05,
      P = new Path2D(),
      Hh = new Path2D();
    const ry = mountain(
      c,
      O,
      cx - U * 2.4 + d * U * 0.12,
      Math.min(w - 14, cx + U * 0.9 + d * U * 0.12),
      hz,
      cy - U * 0.8,
      5,
      lw,
      [
        [0.5, U * 0.05],
        [0.62, U * 0.04],
      ],
    );
    mountain(c, O, cx - U * 0.2 + d * U * 0.1, Math.min(w - 14, cx + U * 2.2), hz, cy - U * 0.55, 9, lw, [
      [0.45, U * 0.035],
    ]);
    seg(P, cx - U * 2.6, hz, xe, hz, ok, 0, 6);
    // the farmhouse corner, clapboard
    const hx = cx + U * 0.85,
      hw = [
        [hx, hz + U * 0.1],
        [hx, cy - U * 0.55],
        [hx + U * 0.5, cy - U * 0.82],
        [xe + U, cy - U * 0.82],
        [xe + U, hz + U * 0.1],
      ];
    fillP(c, hw, O.paper);
    poly(P, hw, ok, 0, 4);
    for (let y = hz + U * 0.07; y > cy - U * 0.55; y -= U * 0.035) seg(Hh, hx, y, xe, y, ok, 0, 5);
    const wn = [
      [hx + U * 0.25, cy - U * 0.38],
      [hx + U * 0.45, cy - U * 0.38],
      [hx + U * 0.45, cy - U * 0.08],
      [hx + U * 0.25, cy - U * 0.08],
    ];
    fillP(c, wn, O.paper);
    poly(P, wn, ok, 1, 3);
    seg(P, hx + U * 0.35, cy - U * 0.38, hx + U * 0.35, cy - U * 0.08, ok, 0, 3);
    seg(P, hx + U * 0.25, cy - U * 0.23, hx + U * 0.45, cy - U * 0.23, ok, 0, 3);
    for (let k = 0; k < 3; k++) {
      const y = hz + U * (0.1 + k * 0.06),
        st = [
          [hx - U * 0.12 - k * U * 0.05, y],
          [hx, y],
          [hx, y + U * 0.06],
          [hx - U * 0.12 - k * U * 0.05, y + U * 0.06],
        ];
      fillP(c, st, O.paper);
      poly(P, st, ok, 0, 3);
    }
    // the yard: grass, a bare maple, the grave
    for (let k = 0; k < 80; k++) {
      const x = cx - U * 2.4 + R(k, 920) * (xe - cx + U * 2.4),
        y = hz + U * 0.12 + R(k, 921) * (gy - hz - U * 0.12);
      seg(Hh, x, y, x + U * 0.015, y - U * 0.03, ok, 0, 3);
    }
    const T = new Path2D();
    tree(T, O, cx - U * 0.35, gy - U * 0.32, U * 0.42 * sm(a * 1.3), -PI / 2 - 0.06, 7, 925);
    stroke(c, T, ink, lw * 0.5);
    const gx = cx + U * 0.18,
      gb = gy - U * 0.3;
    ell(P, gx, gb + U * 0.03, U * 0.28, U * 0.06, ok, PI, TAU);
    const st = [
        [gx - U * 0.09, gb],
        [gx - U * 0.1, gb - U * 0.16],
        [gx - U * 0.05, gb - U * 0.22],
        [gx + U * 0.05, gb - U * 0.22],
        [gx + U * 0.1, gb - U * 0.15],
        [gx + U * 0.09, gb],
      ],
      sts = spl(st, 4);
    fillP(c, sts, O.paper);
    poly(P, sts, ok, 0, 3);
    hatch(
      Hh,
      gx,
      gb - U * 0.22,
      gx + U * 0.1,
      gb,
      Math.max(1.5, 1.9 * sc),
      0.4,
      (x, y) => inPoly(sts, x, y),
      ok,
      3,
    );
    const Cl = new Path2D();
    ell(Cl, gx - U * 0.01, gb - U * 0.17, U * 0.085, U * 0.05, ok, -0.2, PI + 0.2);
    stroke(c, Cl, O.acc, lw * 1.6);
    fillE(c, gx - U * 0.01, gb - U * 0.1, U * 0.018, U * 0.018, O.acc);
    for (let k = 0; k < 5; k++) {
      const fx = gx - U * 0.2 + k * U * 0.08;
      seg(Hh, fx, gb + U * 0.02, fx + U * 0.01, gb - U * 0.04, ok, 0, 2);
    }
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
    // the fence, over everything
    const fx0 = cx - U * 2.3,
      fx1 = xe,
      ft = gy - U * 0.58,
      M = new Path2D(),
      F2 = new Path2D(),
      gp = U * 0.065,
      fl = sm(a * 1.3);
    const fxe = fx0 + (fx1 - fx0) * fl;
    hatch(M, fx0, ft, fxe, gy, gp, PI / 4, (x, y) => y > ft && y < gy, ok, 4);
    hatch(M, fx0, ft, fxe, gy, gp, -PI / 4, (x, y) => y > ft && y < gy, ok, 4);
    seg(F2, fx0, ft, fxe, ft, ok, 0, 5);
    for (let x = fx0; x <= fxe; x += U * 0.6) {
      seg(F2, x, gy + U * 0.04, x, ft - U * 0.02, ok, 0, 4);
      ell(F2, x, ft - U * 0.03, U * 0.018, U * 0.012, ok);
    }
    stroke(c, M, ink, lw * 0.35);
    stroke(c, F2, ink, lw * 1.4);
    if (a > 0.4) mailbox(c, O, cx - U * 1.75, gy + U * 0.25, U * 0.17, 1, lw);
    leaves(c, O, 10, 930, cx - U * 2, cy - U * 0.4, xe, gy, p * U * 0.7);
  }

  /* Two Lanterns: the steeple with its two lights, the road out of town past the county line */
  function lanterns(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.25 + d * U * 0.08,
      gy = cy + U * 0.72,
      xe = Math.min(w - 14, xr + U * 0.4),
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D();
    dots(c, O, 46, 940, cx - U * 2.4, cy - U * 1.3, xe, cy - U * 0.1, 0.4, 1, ink);
    const mx = cx + U * 0.95,
      my = cy - U * 0.95,
      mr = U * 0.12,
      M = new Path2D();
    ell(M, mx, my, mr, mr, ok);
    hatch(
      M,
      mx - mr,
      my - mr,
      mx + mr,
      my + mr,
      Math.max(1.8, 2.4 * sc),
      0.6,
      (x, y) =>
        (x - mx) ** 2 + (y - my) ** 2 < mr * mr &&
        (x - mx + mr * 0.5) ** 2 + (y - my + mr * 0.15) ** 2 > mr * mr * 0.8,
      ok,
      3,
    );
    stroke(c, M, ink, lw * 0.6);
    // steeple: brick tower, white stages, spire
    const sx = cx - U * 0.62,
      g = sm(a * 1.3),
      y0 = gy - U * 0.1,
      b1 = y0 - U * 0.7,
      s1 = b1 - U * 0.26,
      s2 = s1 - U * 0.15,
      s3 = s2 - U * 0.13,
      tp = s3 - U * 0.5,
      tw = U * 0.34;
    const rise = (1 - g) * U * 0.4,
      Y = (v) => v + rise;
    const brick = [
        [sx - tw / 2, Y(y0)],
        [sx - tw / 2, Y(b1)],
        [sx + tw / 2, Y(b1)],
        [sx + tw / 2, Y(y0)],
      ],
      st1 = [
        [sx - tw * 0.42, Y(b1)],
        [sx - tw * 0.42, Y(s1)],
        [sx + tw * 0.42, Y(s1)],
        [sx + tw * 0.42, Y(b1)],
      ],
      st2 = [
        [sx - tw * 0.3, Y(s1)],
        [sx - tw * 0.3, Y(s2)],
        [sx + tw * 0.3, Y(s2)],
        [sx + tw * 0.3, Y(s1)],
      ],
      st3 = [
        [sx - tw * 0.21, Y(s2)],
        [sx - tw * 0.21, Y(s3)],
        [sx + tw * 0.21, Y(s3)],
        [sx + tw * 0.21, Y(s2)],
      ],
      spr = [
        [sx - tw * 0.17, Y(s3)],
        [sx, Y(tp)],
        [sx + tw * 0.17, Y(s3)],
      ];
    for (const q of [brick, st1, st2, st3, spr]) fillP(c, q, O.paper);
    for (const q of [brick, st1, st2, st3]) poly(P, q, ok, 1, 4);
    poly(P, spr, ok, 0, 4);
    for (let k = 0, y = Y(y0) - U * 0.035; y > Y(b1) + U * 0.01; y -= U * 0.035, k++) {
      seg(Hh, sx - tw / 2, y, sx + tw / 2, y, ok, 0, 5);
      for (let x = sx - tw / 2 + (k % 2 ? U * 0.03 : U * 0.06); x < sx + tw / 2; x += U * 0.06)
        seg(Hh, x, y, x, y + U * 0.035, ok, 0, 2);
    }
    for (const [yy, ww] of [
      [b1, 0.5],
      [s1, 0.36],
      [s2, 0.26],
      [s3, 0.22],
    ])
      seg(P, sx - tw * ww, Y(yy), sx + tw * ww, Y(yy), ok, 0, 3);
    const aw = tw * 0.14,
      ab = Y(b1) - U * 0.04,
      at = Y(s1) + U * 0.09;
    trace(
      P,
      24,
      (t) => {
        if (t < 0.33) return [sx - aw, ab + ((at - ab) * t) / 0.33];
        if (t < 0.66) {
          const an = PI + ((t - 0.33) / 0.33) * PI;
          return [sx + Math.cos(an) * aw, at + Math.sin(an) * aw];
        }
        return [sx + aw, at + ((ab - at) * (t - 0.66)) / 0.34];
      },
      ok,
      0,
    );
    ell(P, sx, Y(s1) - (s1 - s2) * 0.5, tw * 0.08, tw * 0.08, ok);
    for (const k of [-1, 1])
      ell(P, sx + k * tw * 0.1, Y(s2) - (s2 - s3) * 0.35, tw * 0.04, (s2 - s3) * 0.25, ok, PI, TAU);
    seg(P, sx, Y(tp), sx, Y(tp) - U * 0.06, ok, 0, 2);
    seg(P, sx - U * 0.025, Y(tp) - U * 0.045, sx + U * 0.04, Y(tp) - U * 0.045, ok, 0, 2);
    // the two lanterns, lit
    const lt = sm(a * 1.6 - 0.3);
    for (const k of [-1, 1]) {
      const lx = sx + k * aw * 0.5,
        ly = (ab + at) / 2 + U * 0.01,
        r = U * 0.022;
      c.globalAlpha = ga * 0.25 * lt;
      fillE(c, lx, ly, r * 4, r * 4, O.acc);
      c.globalAlpha = ga;
      fillP(
        c,
        [
          [lx - r * 0.7, ly - r],
          [lx + r * 0.7, ly - r],
          [lx + r * 0.55, ly + r],
          [lx - r * 0.55, ly + r],
        ],
        lt > 0.3 ? O.acc : O.paper,
      );
      const Lp = new Path2D();
      poly(
        Lp,
        [
          [lx - r * 0.7, ly - r],
          [lx + r * 0.7, ly - r],
          [lx + r * 0.55, ly + r],
          [lx - r * 0.55, ly + r],
        ],
        ok,
        1,
        2,
      );
      ell(Lp, lx, ly - r * 1.3, r * 0.3, r * 0.3, ok);
      stroke(c, Lp, ink, lw * 0.6);
    }
    // the town at its foot
    for (let k = 0; k < 6; k++) {
      const x = cx - U * (2.1 - k * 0.36),
        hw = U * (0.15 + R(k, 950) * 0.06),
        ht = U * (0.18 + R(k, 951) * 0.12),
        b = gy;
      if (Math.abs(x - sx) < tw * 0.7) continue;
      const q = [
        [x - hw, b],
        [x - hw, b - ht],
        [x, b - ht - hw * 0.65],
        [x + hw, b - ht],
        [x + hw, b],
      ];
      fillP(c, q, O.paper);
      poly(P, q, ok, 0, 4);
      for (const u of [-0.5, 0.5]) {
        const wx = x + u * hw,
          wy = b - ht * 0.55;
        if (R(k * 3 + u * 2, 952) < 0.6 && ok(wx, wy, 3)) {
          c.fillStyle = O.acc;
          c.fillRect(wx - U * 0.025, wy - U * 0.03, U * 0.05, U * 0.06);
        }
      }
    }
    seg(P, cx - U * 2.5, gy, xe, gy, ok, 0, 6);
    // the road out, the county line
    const hy = gy - U * 0.02,
      vx = Math.min(xe - U * 0.2, cx + U * 1.45);
    seg(P, cx - U * 0.2, h - 14, vx - U * 0.02, hy, ok, 0, 6);
    seg(P, Math.min(w - 14, cx + U * 1.3), h - 14, vx + U * 0.02, hy, ok, 0, 6);
    const sgx = cx + U * 0.95,
      sgy = gy + U * 0.28;
    seg(P, sgx, sgy, sgx, sgy - U * 0.38, ok, 0, 3);
    const sg = [
      [sgx - U * 0.2, sgy - U * 0.5],
      [sgx + U * 0.2, sgy - U * 0.5],
      [sgx + U * 0.2, sgy - U * 0.36],
      [sgx - U * 0.2, sgy - U * 0.36],
    ];
    fillP(c, sg, O.paper);
    poly(P, sg, ok, 1, 3);
    label(c, O, 'COUNTY LINE', sgx, sgy - U * 0.43, U * 0.052, K.MONO, ink, 'center');
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
    const t = cl(0.15 + 0.65 * sm(a) + d * 0.1, 0.05, 0.95),
      zs = 1 - t * 0.88,
      mx2 = cx + U * 0.55,
      carX = vx + (mx2 - vx) * zs,
      carY = hy + (h - 14 - hy) * zs,
      cw = U * 0.55 * zs;
    if (cw > 3) carRear(c, O, carX, carY, cw, lw * 0.8, O.acc2);
  }

  /* ================= WHAT COULD HAVE BEEN ================= */
  /* The Rocket: Zaun's stacks below, the council chamber above, a gem-lit rocket breaking its windows */
  function rocket(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.3 + d * U * 0.06,
      xe = Math.min(w - 14, xr + U * 0.4),
      xl = cx - U * 2.5,
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D(),
      Z = new Path2D();
    // the undercity: blocks, pipes, stacks, smog
    const zb = Math.min(h - 14, cy + U * 1.35);
    let x = xl,
      j = 0;
    const stacks = [];
    while (x < xe) {
      const bw = U * (0.14 + R(j, 960) * 0.22),
        ht = U * (0.3 + R(j, 961) * 0.55),
        q = [
          [x, zb],
          [x, zb - ht],
          [x + bw, zb - ht],
          [x + bw, zb],
        ];
      fillP(c, q, O.paper);
      poly(Z, q, ok, 0, 4);
      hatch(
        Hh,
        x,
        zb - ht,
        x + bw,
        zb,
        Math.max(1.6, 2.2 * sc),
        0.9,
        (u, v) => u > x && u < x + bw && v > zb - ht,
        ok,
        4,
      );
      for (let r = 0; r < 4; r++) {
        if (R(j * 7 + r, 962) < 0.5) continue;
        const wx = x + bw * (0.2 + R(j * 5 + r, 963) * 0.6),
          wy = zb - ht * (0.15 + r * 0.2);
        if (ok(wx, wy, 2)) {
          c.fillStyle = O.acc2;
          c.fillRect(wx - U * 0.015, wy - U * 0.02, U * 0.03, U * 0.04);
        }
      }
      if (R(j, 964) < 0.45) stacks.push([x + bw * 0.6, zb - ht]);
      if (R(j, 965) < 0.5) {
        const py = zb - ht * (0.3 + R(j, 966) * 0.4);
        seg(Z, x + bw, py, x + bw + U * 0.2, py, ok, 0, 4);
        seg(Z, x + bw, py + U * 0.03, x + bw + U * 0.2, py + U * 0.03, ok, 0, 4);
      }
      x += bw;
      j++;
    }
    for (const [sx, sy] of stacks) {
      const st = [
        [sx - U * 0.025, sy],
        [sx - U * 0.02, sy - U * 0.25],
        [sx + U * 0.02, sy - U * 0.25],
        [sx + U * 0.025, sy],
      ];
      fillP(c, st, O.paper);
      poly(Z, st, ok, 0, 3);
      for (let k = 0; k < 4; k++) {
        const r = U * (0.035 + k * 0.025),
          px2 = sx + k * U * 0.06 + Math.sin(p * 2 + k) * U * 0.02,
          py = sy - U * 0.3 - k * U * 0.07;
        fillE(c, px2, py, r, r * 0.8, O.paper);
        ell(Hh, px2, py, r, r * 0.8, ok);
      }
    }
    stroke(c, Hh, O.ink2, lw * 0.4);
    stroke(c, Z, ink, lw * 0.8);
    // the bridge between the cities
    const by = cy + U * 0.32,
      B2 = new Path2D();
    const bk = [
      [xl, by],
      [xe, by],
      [xe, by + U * 0.06],
      [xl, by + U * 0.06],
    ];
    fillP(c, bk, O.paper);
    poly(B2, bk, ok, 0, 5);
    for (let ax = xl; ax < xe; ax += U * 0.5)
      ell(B2, ax + U * 0.25, by + U * 0.3, U * 0.22, U * 0.24, ok, PI, TAU);
    // Piltover: the council chamber, a drum of tall windows under a dome, towers either side
    const rx = cx + U * 0.25,
      rb = by,
      pw = U * 0.95,
      dw = U * 0.62,
      dt = rb - U * 0.25 - U * 0.36,
      dh = U * 0.32;
    for (const [tx, th] of [
      [rx - U * 0.85, 0.95],
      [rx + U * 0.82, 0.8],
    ]) {
      const tw = U * 0.14,
        t0 = rb,
        t1 = rb - U * th,
        q = [
          [tx - tw / 2, t0],
          [tx - tw / 2, t1],
          [tx, t1 - U * 0.22],
          [tx + tw / 2, t1],
          [tx + tw / 2, t0],
        ];
      fillP(c, q, O.paper);
      poly(B2, q, ok, 0, 4);
      for (let k = 1; k < 5; k++)
        seg(B2, tx - tw / 2, t0 - ((t0 - t1) * k) / 5, tx + tw / 2, t0 - ((t0 - t1) * k) / 5, ok, 0, 3);
      ell(B2, tx, t1 - U * 0.03, tw * 0.3, tw * 0.3, ok);
      if (ok(tx, t1 - U * 0.03, 3)) fillE(c, tx, t1 - U * 0.03, tw * 0.12, tw * 0.12, O.acc2);
    }
    const pod = [
      [rx - pw / 2, rb],
      [rx - pw / 2, rb - U * 0.25],
      [rx + pw / 2, rb - U * 0.25],
      [rx + pw / 2, rb],
    ];
    fillP(c, pod, O.paper);
    poly(B2, pod, ok, 0, 4);
    seg(B2, rx - pw * 0.55, rb - U * 0.25, rx + pw * 0.55, rb - U * 0.25, ok, 0, 4);
    for (let k = 0; k < 8; k++) {
      const x2 = rx - pw / 2 + (pw * (k + 0.5)) / 8;
      seg(Hh, x2, rb, x2, rb - U * 0.23, ok, 0, 4);
    }
    const drum = [
      [rx - dw / 2, rb - U * 0.25],
      [rx - dw / 2, dt],
      [rx + dw / 2, dt],
      [rx + dw / 2, rb - U * 0.25],
    ];
    fillP(c, drum, O.paper);
    poly(B2, drum, ok, 0, 4);
    fillE(c, rx, dt, dw / 2, dw * 0.48, O.paper);
    ell(B2, rx, dt, dw / 2, dw * 0.48, ok, PI, TAU);
    for (let k = 1; k < 6; k++) {
      const u = k / 6;
      trace(
        B2,
        16,
        (t) => {
          const an = PI + (t * PI) / 2,
            xx = rx + ((Math.cos(PI * u) * -dw) / 2) * Math.sin(an - PI) * 0;
          return null;
        },
        ok,
        0,
      );
    }
    for (let k = 1; k < 6; k++) {
      const u = -1 + (2 * k) / 6;
      trace(
        B2,
        20,
        (t) => {
          const an = PI * (1 + t * 0.5);
          return [
            rx + ((u * dw) / 2) * Math.cos(an - PI * 1.5) * 1,
            dt + Math.sin(an) * dw * 0.48 * Math.sqrt(1 - u * u),
          ];
        },
        ok,
        0,
      );
    }
    seg(B2, rx, dt - dw * 0.48, rx, dt - dw * 0.48 - U * 0.16, ok, 0, 3);
    if (ok(rx, dt - dw * 0.48 - U * 0.16, 3))
      fillE(c, rx, dt - dw * 0.48 - U * 0.16, U * 0.025, U * 0.025, O.acc2);
    const wins = [];
    for (let k = 0; k < 5; k++) {
      const u = (k - 2) / 2.5,
        wx = rx + (u * dw) / 2,
        ww = dw * 0.07 * Math.sqrt(1 - u * u * 0.9),
        wt = dt + U * 0.05,
        wb = rb - U * 0.29;
      wins.push([wx, wt, wb, ww]);
      trace(
        B2,
        24,
        (t) => {
          if (t < 0.3) return [wx - ww, wb - ((wb - wt - ww) * t) / 0.3];
          if (t < 0.7) {
            const an = PI + ((t - 0.3) / 0.4) * PI;
            return [wx + Math.cos(an) * ww, wt + ww + Math.sin(an) * ww];
          }
          return [wx + ww, wt + ww + ((wb - wt - ww) * (t - 0.7)) / 0.3];
        },
        ok,
        0,
      );
    }
    stroke(c, B2, ink, lw * 0.8);
    // the rocket: up from below, a trail of smoke, a glowing gem at its nose
    const [wx, wt, wb] = wins[1],
      tx = wx,
      ty = (wt + wb) / 2,
      P0 = [cx - U * 1.6, zb - U * 0.1],
      P1 = [cx - U * 1.5, cy - U * 1.1],
      tr = sm(a * 1.25);
    const bz = (t) => [
        (1 - t) * (1 - t) * P0[0] + 2 * t * (1 - t) * P1[0] + t * t * tx,
        (1 - t) * (1 - t) * P0[1] + 2 * t * (1 - t) * P1[1] + t * t * ty,
      ],
      Sm = new Path2D(),
      G = new Path2D();
    for (let u = Math.max(0, tr - 0.75); u < tr - 0.03; u += 0.03) {
      const q = bz(u),
        age = tr - u,
        r = U * (0.02 + 0.09 * age) * (0.8 + 0.4 * R((u * 100) | 0, 970));
      const ox = Math.sin(u * 40 + p) * r * 0.3;
      if (!ok(q[0], q[1], r)) continue;
      fillE(c, q[0] + ox, q[1], r, r, O.paper);
      Sm.moveTo(q[0] + ox + r, q[1]);
      Sm.ellipse(q[0] + ox, q[1], r, r, 0, 0, TAU);
    }
    trace(G, 60, (t) => bz(Math.max(0, tr - 0.75) + t * (tr - Math.max(0, tr - 0.75))), ok, 0);
    stroke(c, Sm, ink, lw * 0.5);
    stroke(c, G, O.acc, lw * 1.3);
    const q = bz(tr),
      q2 = bz(Math.max(0, tr - 0.01)),
      an = Math.atan2(q[1] - q2[1], q[0] - q2[0]),
      ca = Math.cos(an),
      sa = Math.sin(an),
      L = U * 0.18,
      rw = U * 0.035;
    if (tr < 0.985) {
      const body = [
        [q[0] - ca * L - sa * rw, q[1] - sa * L + ca * rw],
        [q[0] - sa * rw, q[1] + ca * rw],
        [q[0] + ca * rw * 1.5, q[1] + sa * rw * 1.5],
        [q[0] + sa * rw, q[1] - ca * rw],
        [q[0] - ca * L + sa * rw, q[1] - sa * L - ca * rw],
      ];
      fillP(c, body, O.paper);
      const Rk = new Path2D();
      poly(Rk, body, ok, 1, 2);
      for (const g of [-1, 1])
        poly(
          Rk,
          [
            [q[0] - ca * L * 0.8 + g * sa * rw, q[1] - sa * L * 0.8 - g * ca * rw],
            [q[0] - ca * L * 1.1 + g * sa * rw * 2.4, q[1] - sa * L * 1.1 - g * ca * rw * 2.4],
            [q[0] - ca * L + g * sa * rw, q[1] - sa * L - g * ca * rw],
          ],
          ok,
          0,
          2,
        );
      stroke(c, Rk, ink, lw * 0.9);
    }
    const hx = q[0] + ca * rw * 0.4,
      hy = q[1] + sa * rw * 0.4,
      hr = U * (tr > 0.985 ? 0.06 : 0.03);
    c.globalAlpha = ga * 0.3;
    fillE(c, hx, hy, hr * 2.4, hr * 2.4, O.acc);
    c.globalAlpha = ga;
    const hex = [];
    for (let k = 0; k < 6; k++)
      hex.push([hx + Math.cos((k * PI) / 3 + p) * hr, hy + Math.sin((k * PI) / 3 + p) * hr]);
    fillP(c, hex, O.acc);
    const Hx = new Path2D();
    poly(Hx, hex, ok, 1, 2);
    stroke(c, Hx, ink, lw * 0.6);
    // the windows give way
    if (tr > 0.9) {
      const k = (tr - 0.9) / 0.1,
        Cr = new Path2D();
      for (let i = 0; i < 9; i++) {
        const an2 = (i / 9) * TAU + R(i, 975),
          l = U * (0.08 + R(i, 976) * 0.12) * k;
        seg(Cr, tx, ty, tx + Math.cos(an2) * l, ty + Math.sin(an2) * l * 0.8, ok, 0, 3);
      }
      for (let i = 0; i < 10; i++) {
        const an2 = PI + R(i, 977) * PI * 0.9 - PI * 0.2,
          l = U * (0.15 + R(i, 978) * 0.4) * k,
          sx = tx + Math.cos(an2) * l,
          sy = ty + Math.sin(an2) * l + U * 0.2 * k * k,
          r = U * (0.012 + R(i, 979) * 0.02);
        if (ok(sx, sy, r))
          poly(
            Cr,
            [
              [sx - r, sy],
              [sx + r * 0.4, sy - r],
              [sx + r, sy + r * 0.6],
            ],
            ok,
            1,
            2,
          );
      }
      stroke(c, Cr, ink, lw * 0.7);
    }
  }

  /* Tea Party: the table and its chairs, ropes on the backs, the cloche lifted off a gem-topped cupcake */
  function teaparty(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.3 + d * U * 0.06,
      yF = cy - U * 0.02,
      yN = cy + U * 0.78,
      wF = U * 0.48,
      wN = U * 0.98,
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D();
    const ex = (t, g) => cx + g * (wF + (wN - wF) * t),
      ey = (t) => yF + (yN - yF) * t;
    // chairs behind and beside the table
    const chairBack = (x, yb, s, tall, crown, rope) => {
      const wd = U * 0.18 * s,
        ht = U * (tall ? 0.85 : 0.55) * s,
        q = [
          [x - wd / 2, yb],
          [x - wd / 2, yb - ht],
          [x + wd / 2, yb - ht],
          [x + wd / 2, yb],
        ];
      fillP(c, q, O.paper);
      poly(P, q, ok, 0, 3);
      for (let k = 1; k < 4; k++)
        seg(Hh, x - wd / 2 + (wd * k) / 4, yb - ht * 0.1, x - wd / 2 + (wd * k) / 4, yb - ht * 0.85, ok, 0, 3);
      seg(P, x - wd / 2, yb - ht * 0.85, x + wd / 2, yb - ht * 0.85, ok, 0, 3);
      if (crown)
        for (let k = 0; k < 5; k++) {
          const u = x - wd / 2 + (wd * k) / 4;
          seg(P, u, yb - ht, u + (k - 2) * wd * 0.04, yb - ht - U * 0.1 * s * (k % 2 ? 1 : 1.7), ok, 0, 2);
        }
      if (rope) {
        const R2 = new Path2D();
        for (let k = 0; k < 3; k++) ell(R2, x, yb - ht * (0.35 + k * 0.12), wd * 0.62, U * 0.025 * s, ok);
        trace(
          R2,
          14,
          (t) => [x + wd * 0.6 + Math.sin(t * 3) * U * 0.03 * s, yb - ht * 0.35 + t * ht * 0.55],
          ok,
          0,
        );
        stroke(c, R2, O.acc2, lw * 1.2);
      }
    };
    chairBack(cx, yF + U * 0.02, 1, 1, 1, 0);
    for (const g of [-1, 1])
      for (const t of [0.18, 0.62]) {
        const s = 0.75 + 0.35 * t;
        chairBack(ex(t, g) + g * U * 0.1 * s, ey(t) + U * 0.02, s, 0, 0, !(g == 1 && t == 0.18));
      }
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.8);
    // the table and its cloth
    const T2 = new Path2D(),
      H2 = new Path2D(),
      top = [
        [cx - wF, yF],
        [cx + wF, yF],
        [cx + wN, yN],
        [cx - wN, yN],
      ],
      dr = [];
    for (let k = 0; k <= 24; k++) {
      const x = cx - wN - U * 0.02 + (k * (wN * 2 + U * 0.04)) / 24;
      dr.push([x, yN + U * 0.2 + (k % 2 ? U * 0.03 : 0)]);
    }
    const cloth = [
      [cx - wN, yN],
      [cx + wN, yN],
    ]
      .concat([[cx + wN + U * 0.02, yN + U * 0.2]])
      .concat(dr.slice().reverse());
    fillP(c, top, O.paper);
    fillP(c, cloth, O.paper);
    poly(T2, top, ok, 1, 5);
    poly(T2, dr, ok, 0, 3);
    seg(T2, cx - wN, yN, cx - wN - U * 0.02, yN + U * 0.2, ok, 0, 3);
    seg(T2, cx + wN, yN, cx + wN + U * 0.02, yN + U * 0.2, ok, 0, 3);
    for (let k = 1; k < 12; k++) {
      const x = cx - wN + (k * wN * 2) / 12;
      seg(H2, x, yN + U * 0.01, x + (k % 2 ? -1 : 1) * U * 0.01, yN + U * 0.21, ok, 0, 4);
    }
    // places, cups, candles
    for (const g of [-1, 1])
      for (const t of [0.18, 0.62]) {
        const s = 0.7 + 0.4 * t,
          x = ex(t, g) - g * U * 0.16 * s,
          y = ey(t);
        ell(H2, x, y, U * 0.1 * s, U * 0.03 * s, ok);
        ell(H2, x, y, U * 0.06 * s, U * 0.018 * s, ok);
        const cx2 = x - g * U * 0.12 * s,
          cy2 = y - U * 0.03 * s;
        poly(
          H2,
          [
            [cx2 - U * 0.03 * s, cy2],
            [cx2 + U * 0.03 * s, cy2],
            [cx2 + U * 0.02 * s, cy2 + U * 0.04 * s],
            [cx2 - U * 0.02 * s, cy2 + U * 0.04 * s],
          ],
          ok,
          1,
          2,
        );
      }
    for (const g of [-1, 1]) {
      const x = cx + g * U * 0.35,
        y = ey(0.32),
        ht = U * 0.26;
      seg(T2, x, y, x, y - ht, ok, 0, 3);
      ell(T2, x, y, U * 0.05, U * 0.015, ok);
      if (ok(x, y - ht - U * 0.03, 3)) {
        const fl = U * 0.03 * (1 + 0.15 * Math.sin(p * 7 + g));
        fillP(
          c,
          [
            [x, y - ht - fl * 1.8],
            [x + fl * 0.45, y - ht - fl * 0.4],
            [x, y - ht],
            [x - fl * 0.45, y - ht - fl * 0.4],
          ],
          O.acc2,
        );
      }
    }
    stroke(c, H2, ink, lw * 0.45);
    stroke(c, T2, ink, lw * 0.85);
    // the cupcake with its gem, and the cloche lifted away
    const px = cx,
      py = ey(0.5),
      C2 = new Path2D(),
      Cs = new Path2D();
    ell(C2, px, py, U * 0.24, U * 0.065, ok);
    ell(Cs, px, py, U * 0.18, U * 0.045, ok);
    const lb = py - U * 0.01,
      lt = lb - U * 0.11,
      lin = [
        [px - U * 0.07, lb],
        [px - U * 0.095, lt],
        [px + U * 0.095, lt],
        [px + U * 0.07, lb],
      ];
    fillP(c, lin, O.paper);
    poly(C2, lin, ok, 1, 2);
    for (let k = 1; k < 7; k++) {
      const u = -1 + (2 * k) / 7;
      seg(Cs, px + u * U * 0.07, lb, px + u * U * 0.095, lt, ok, 0, 2);
    }
    for (let k = 0; k < 3; k++) {
      const rr = U * (0.1 - k * 0.028),
        yy = lt - k * U * 0.035;
      fillE(c, px, yy, rr, U * 0.035, O.paper);
      ell(C2, px, yy, rr, U * 0.035, ok, PI * 0.95, TAU + 0.05);
    }
    const gx = px,
      gy2 = lt - U * 0.16,
      gr = U * 0.045,
      gl = sm(a * 1.5 - 0.2);
    c.globalAlpha = ga * 0.25 * gl;
    fillE(c, gx, gy2, gr * 3.2, gr * 3.2, O.acc);
    c.globalAlpha = ga;
    const Ry = new Path2D();
    for (let k = 0; k < 10; k++) {
      const an = (k / 10) * TAU + p * 0.6;
      seg(
        Ry,
        gx + Math.cos(an) * gr * 1.5,
        gy2 + Math.sin(an) * gr * 1.5,
        gx + Math.cos(an) * gr * (2.2 + gl),
        gy2 + Math.sin(an) * gr * (2.2 + gl),
        ok,
        0,
        2,
      );
    }
    stroke(c, Ry, O.acc, lw * 0.6);
    const hex = [];
    for (let k = 0; k < 6; k++)
      hex.push([gx + Math.cos((k * PI) / 3 + PI / 6) * gr, gy2 + Math.sin((k * PI) / 3 + PI / 6) * gr]);
    fillP(c, hex, O.acc);
    poly(C2, hex, ok, 1, 2);
    seg(Cs, gx, gy2 - gr, gx, gy2 + gr, ok, 0, 2);
    seg(Cs, gx - gr * 0.87, gy2 - gr * 0.5, gx + gr * 0.87, gy2 + gr * 0.5, ok, 0, 2);
    const ly = py - U * (0.45 + 0.22 * sm(a)),
      lx = px + U * (0.32 + 0.1 * sm(a)),
      rot = 0.35 + 0.1 * sm(a),
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      dome = [];
    for (let k = 0; k <= 20; k++) {
      const an = PI + (k / 20) * PI,
        u = Math.cos(an) * U * 0.24,
        v = Math.sin(an) * U * 0.2;
      dome.push([lx + u * cr - v * sr, ly + u * sr + v * cr]);
    }
    fillP(c, dome, O.paper);
    poly(C2, dome, ok, 1, 3);
    const kn = [lx + U * 0.22 * sr, ly - U * 0.22 * cr];
    ell(C2, kn[0], kn[1], U * 0.025, U * 0.02, ok);
    hatch(
      Cs,
      lx - U * 0.25,
      ly - U * 0.25,
      lx + U * 0.25,
      ly + U * 0.1,
      Math.max(1.6, 2 * sc),
      rot + PI / 2,
      (x, y) => inPoly(dome, x, y) && (x - lx) * cr + (y - ly) * sr > U * 0.08,
      ok,
      3,
    );
    stroke(c, Cs, ink, lw * 0.42);
    stroke(c, C2, ink, lw * 0.85);
  }

  /* Violin & Piano: Ray Chen's violin and bow over the keys of the piano the song began on */
  function duet(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.25 + d * U * 0.06,
      xe = Math.min(w - 14, xr + U * 0.3),
      P = new Path2D(),
      Hh = new Path2D();
    // the keyboard, in perspective
    const yf = cy + U * 1.0,
      yb = cy + U * 0.5,
      x0 = cx - U * 2.2,
      x1 = xe,
      n = 26,
      kx = (u, v) => {
        const xf = x0 + (x1 - x0) * u,
          xb = x0 + U * 0.35 + (x1 - x0 - U * 0.35) * u;
        return xb + (xf - xb) * v;
      };
    const kb = [
      [kx(0, 0), yb],
      [kx(1, 0), yb],
      [kx(1, 1), yf],
      [kx(0, 1), yf],
    ];
    fillP(c, kb, O.paper);
    poly(P, kb, ok, 1, 5);
    const lt = sm(a * 1.3);
    for (let k = 1; k < n; k++) {
      const u = k / n;
      if (u > lt) break;
      seg(Hh, kx(u, 0), yb, kx(u, 1), yf, ok, 0, 5);
    }
    c.fillStyle = ink;
    for (let k = 0; k < n; k++) {
      const m = k % 7;
      if (m == 2 || m == 6 || (k + 1) / n > lt) continue;
      const u = (k + 1) / n,
        du = 0.32 / n,
        bq = [
          [kx(u - du, 0), yb],
          [kx(u + du, 0), yb],
          [kx(u + du, 0.6), yb + (yf - yb) * 0.6],
          [kx(u - du, 0.6), yb + (yf - yb) * 0.6],
        ];
      if (ok(bq[2][0], bq[2][1], 2) && ok(bq[0][0], bq[0][1], 2)) fillP(c, bq, ink);
    }
    const fr = [
      [kx(0, 0) - U * 0.05, yb - U * 0.12],
      [kx(1, 0) + U * 0.05, yb - U * 0.12],
      [kx(1, 0), yb],
      [kx(0, 0), yb],
    ];
    fillP(c, fr, O.paper);
    poly(P, fr, ok, 1, 5);
    hatch(Hh, fr[0][0], fr[0][1], fr[1][0], yb, Math.max(1.6, 2.2 * sc), 0, (x, y) => inPoly(fr, x, y), ok, 6);
    stroke(c, Hh, ink, lw * 0.45);
    stroke(c, P, ink, lw * 0.85);
    // the violin, laid above, and the bow across it
    const s = U * 0.95,
      rot = -1.2 + d * 0.05 + (1 - sm(a)) * 0.2,
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      bx = cx + U * 0.45,
      by = cy + U * 0.05,
      f = F(O, bx + 0.5 * sr * s, by - 0.5 * cr * s, s, rot);
    bowed(c, O, f, lw, 0);
    const ba = -0.45 + (1 - sm(a)) * 0.2;
    bow(c, O, cx - U * 0.6, cy + U * 0.38 + Math.sin(ba) * U * 0.3, cx + U * 1.4, cy - U * 0.45, lw);
    // sparks of the gem's blue, drifting up
    const D = new Path2D();
    for (let k = 0; k < 24; k++) {
      if (R(k, 990) > a) continue;
      const H = U * 1.6,
        yy = (((R(k, 991) * H - p * U * 0.5 * (0.6 + R(k, 992))) % H) + H) % H,
        x = cx - U * 1.4 + R(k, 993) * U * 2.6,
        y = cy + U * 0.5 - yy,
        r = U * 0.012 * (1 + R(k, 994));
      if (!ok(x, y, r * 3)) continue;
      for (let i = 0; i < 6; i++) {
        const an = (i * PI) / 3;
        i ? D.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : D.moveTo(x + r, y);
      }
      D.closePath();
    }
    c.fillStyle = O.acc;
    c.fill(D);
  }

  /* ================= SEVENTEEN ================= */
  /* Slushie & Scrunchie: J.D.'s Slurpee, Heather's red scrunchie, Veronica's diary dated 1989 */
  function slushie(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 0.95 + d * U * 0.06,
      xe = Math.min(w - 14, xr + U * 0.4),
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D();
    // the table
    const t0 = cy + U * 0.38,
      t1 = cy + U * 1.0;
    seg(P, cx - U * 2.6, t0, xe, t0, ok, 0, 6);
    for (let k = 0; k < 7; k++) {
      const y0 = t0 + ((t1 - t0) * (k + 0.5)) / 7;
      trace(
        Hh,
        50,
        (t) => {
          const x = cx - U * 2.6 + t * (xe - cx + U * 2.6);
          return [x, y0 + Math.sin((x / U) * 2.2 + k * 1.7) * U * 0.012];
        },
        ok,
        0,
      );
    }
    // the diary, open, 1989
    const dx = cx - U * 1.75,
      dy = cy + U * 0.62,
      pg = (g) => [
        [dx, dy - U * 0.12],
        [dx + g * U * 0.5, dy - U * 0.17],
        [dx + g * U * 0.56, dy + U * 0.1],
        [dx, dy + U * 0.14],
      ];
    for (const g of [-1, 1]) {
      const q = pg(g);
      fillP(c, q, O.paper);
      poly(P, q, ok, 1, 4);
      for (let k = 1; k < 6; k++) {
        const u = k / 6;
        seg(
          Hh,
          dx + g * U * 0.04,
          dy - U * 0.12 + u * U * 0.26,
          dx + g * (U * 0.5 + u * U * 0.06) * 0.92,
          dy - U * 0.17 + u * U * 0.27,
          ok,
          0,
          4,
        );
      }
    }
    label(c, O, '1989', dx + U * 0.25, dy - U * 0.1, U * 0.075, `italic ${O.C.meta}`, O.acc, 'center');
    const pn = new Path2D();
    seg(pn, dx - U * 0.45, dy + U * 0.2, dx + U * 0.15, dy + U * 0.27, ok, 0, 3);
    stroke(c, pn, ink, lw * 2);
    // the red scrunchie
    const sx = cx - U * 0.68,
      sy = cy + U * 0.68,
      S2 = new Path2D(),
      ga2 = ga;
    fillE(c, sx, sy, U * 0.29, U * 0.11, O.paper);
    for (let k = 0; k < 22; k++) {
      const an = (k / 22) * TAU,
        x = sx + Math.cos(an) * U * 0.22,
        y = sy + Math.sin(an) * U * 0.075,
        r = U * 0.055;
      c.globalAlpha = ga2 * 0.75;
      fillE(c, x, y, r, r * 0.75, O.acc);
      c.globalAlpha = ga2;
      ell(S2, x, y, r, r * 0.75, ok, an - 1.6, an + 1.6);
    }
    fillE(c, sx, sy, U * 0.11, U * 0.03, O.paper);
    ell(S2, sx, sy, U * 0.11, U * 0.03, ok);
    stroke(c, S2, ink, lw * 0.55);
    // the Slurpee: tapered cup, stripes, dome lid, spoon straw
    const ch = U * 0.84,
      cb = cy + U * 0.7,
      ct = cb - ch * sm(a * 1.2 + 0.15),
      hb = U * 0.15,
      ht = U * 0.21,
      cup = [
        [cx - hb, cb],
        [cx - ht, ct],
        [cx + ht, ct],
        [cx + hb, cb],
      ],
      hwAt = (y) => hb + ((ht - hb) * (cb - y)) / (cb - ct);
    fillP(c, cup, O.paper);
    [
      [0.32, 0.39, O.acc2],
      [0.4, 0.48, O.acc],
      [0.49, 0.55, O.ink2],
    ].forEach(([u0, u1, col], k) => {
      const yA = cb - (cb - ct) * u0,
        yB = cb - (cb - ct) * u1,
        band = [];
      for (let i = 0; i <= 12; i++) {
        const x = cx - hwAt(yA) + (2 * hwAt(yA) * i) / 12;
        band.push([x, yA + Math.sin(i * 0.9 + k) * U * 0.012]);
      }
      for (let i = 12; i >= 0; i--) {
        const x = cx - hwAt(yB) + (2 * hwAt(yB) * i) / 12;
        band.push([x, yB + Math.sin(i * 0.9 + k + 1) * U * 0.012]);
      }
      c.globalAlpha = ga * 0.8;
      fillP(c, band, col);
      c.globalAlpha = ga;
    });
    poly(P, cup, ok, 0, 4);
    hatch(
      Hh,
      cx,
      ct,
      cx + ht,
      cb,
      Math.max(1.6, 2.1 * sc),
      PI / 2,
      (x, y) => x > cx + hwAt(y) * 0.55 && x < cx + hwAt(y),
      ok,
      4,
    );
    for (let k = 0; k < 9; k++) {
      const x = cx - hb * 0.8 + R(k, 1000) * hb * 1.6,
        y = cb - (cb - ct) * (0.08 + R(k, 1001) * 0.8);
      ell(Hh, x, y, U * 0.008, U * 0.014, ok);
    }
    const dm = ct - U * 0.02;
    fillE(c, cx, ct, ht * 1.08, U * 0.04, O.paper);
    ell(P, cx, ct, ht * 1.08, U * 0.04, ok);
    fillE(c, cx, dm, ht * 0.98, U * 0.2, O.paper);
    c.globalAlpha = ga * 0.35;
    fillE(c, cx, dm + U * 0.02, ht * 0.85, U * 0.13, O.acc);
    c.globalAlpha = ga;
    ell(P, cx, dm, ht * 0.98, U * 0.2, ok, PI, TAU);
    for (let k = 0; k < 5; k++)
      ell(
        Hh,
        cx - ht * 0.6 + k * ht * 0.3,
        dm - U * 0.03 - Math.sin(k * 1.3) * U * 0.02,
        U * 0.06,
        U * 0.04,
        ok,
        PI,
        TAU,
      );
    const s0 = [cx + U * 0.03, dm - U * 0.08],
      s1 = [cx + U * 0.2, dm - U * 0.62],
      st = new Path2D();
    for (const g of [-1, 1]) seg(st, s0[0] + g * U * 0.018, s0[1], s1[0] + g * U * 0.018, s1[1], ok, 0, 4);
    seg(st, s1[0] - U * 0.018, s1[1], s1[0] + U * 0.018, s1[1], ok, 0, 2);
    for (let k = 1; k < 6; k++) {
      const t = k / 6;
      seg(
        Hh,
        s0[0] + (s1[0] - s0[0]) * t - U * 0.018,
        s0[1] + (s1[1] - s0[1]) * t + U * 0.012,
        s0[0] + (s1[0] - s0[0]) * t + U * 0.018,
        s0[1] + (s1[1] - s0[1]) * t - U * 0.012,
        ok,
        0,
        2,
      );
    }
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
    stroke(c, st, O.acc, lw * 1.1);
  }

  /* Double Funeral: two matching stones dated 1989, lilies and a wreath, the folding chairs */
  function funeral(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.25 + d * U * 0.06,
      gy = cy + U * 0.62,
      xe = Math.min(w - 14, xr + U * 0.4),
      P = new Path2D(),
      Hh = new Path2D(),
      ga = c.globalAlpha;
    // a willow over the plot
    const tx = cx + U * 1.05,
      T = new Path2D();
    seg(T, tx, gy, tx - U * 0.05, gy - U * 0.75, ok, 0, 4);
    seg(T, tx + U * 0.06, gy, tx + U * 0.01, gy - U * 0.75, ok, 0, 4);
    for (let k = 0; k < 26; k++) {
      const ax = tx - U * 0.02 + (R(k, 1010) - 0.5) * U * 1.3,
        ay = gy - U * (0.8 + R(k, 1011) * 0.35),
        l = U * (0.4 + R(k, 1012) * 0.45) * sm(a * 1.3),
        sw = Math.sin(p * 1.4 + k) * U * 0.03;
      trace(
        T,
        24,
        (t) => {
          if (t < 0.4) {
            const u = t / 0.4;
            return [
              tx + (ax - tx) * u,
              gy - U * 0.7 + (ay - gy + U * 0.7) * (1 - (1 - u) * (1 - u)) - Math.sin(u * PI) * U * 0.08,
            ];
          }
          const u = (t - 0.4) / 0.6;
          return [ax + (ax - tx) * 0.18 * Math.sin(u * PI * 0.5) + sw * u * u, ay + u * l];
        },
        ok,
        0,
      );
    }
    stroke(c, T, O.ink2, lw * 0.45);
    // distant stones
    for (let k = 0; k < 7; k++) {
      const x = cx - U * 2.3 + k * U * 0.36,
        y = gy - U * 0.32,
        r = U * 0.04;
      if (Math.abs(x - cx) < U * 0.7) continue;
      ell(Hh, x, y - r, r, r, ok, PI, TAU);
      seg(Hh, x - r, y - r, x - r, y, ok, 0, 2);
      seg(Hh, x + r, y - r, x + r, y, ok, 0, 2);
    }
    seg(P, cx - U * 2.6, gy, xe, gy, ok, 0, 6);
    for (let k = 0; k < 70; k++) {
      const x = cx - U * 2.5 + R(k, 1015) * (xe - cx + U * 2.5),
        y = gy + R(k, 1016) * U * 0.5;
      seg(Hh, x, y, x + U * 0.012, y - U * 0.03, ok, 0, 2);
    }
    // the two stones
    const rise = (1 - sm(a * 1.3)) * U * 0.2;
    for (const g of [-1, 1]) {
      const x = cx + g * U * 0.33,
        sw = U * 0.4,
        sh = U * 0.62,
        yb = gy - U * 0.06 + rise,
        ytop = yb - sh + sw / 2,
        st = [[x - sw / 2, yb]];
      for (let k = 0; k <= 16; k++) {
        const an = PI + (k / 16) * PI;
        st.push([x + (Math.cos(an) * sw) / 2, ytop + (Math.sin(an) * sw) / 2]);
      }
      st.push([x + sw / 2, yb]);
      const side = st.map(([u, v]) => [u + U * 0.04, v + U * 0.0]);
      fillP(c, side, O.paper);
      fillP(c, st, O.paper);
      poly(P, st, ok, 1, 3);
      trace(
        P,
        16,
        (t) => {
          const an = PI * 1.5 + t * PI * 0.5;
          return [x + U * 0.04 + (Math.cos(an) * sw) / 2, ytop + (Math.sin(an) * sw) / 2];
        },
        ok,
        0,
      );
      seg(P, x + sw / 2 + U * 0.04, ytop, x + sw / 2 + U * 0.04, yb, ok, 0, 3);
      const inn = st.slice(1, -1).map(([u, v]) => [x + (u - x) * 0.82, ytop + (v - ytop) * 0.82]);
      poly(Hh, inn, ok, 0, 3);
      for (let k = 0; k < 3; k++) {
        const lw2 = sw * (0.5 - k * 0.1);
        seg(Hh, x - lw2 / 2, ytop + U * (0.08 + k * 0.05), x + lw2 / 2, ytop + U * (0.08 + k * 0.05), ok, 0, 3);
      }
      label(c, O, '1989', x, ytop + U * 0.27, U * 0.075, O.C.meta, ink, 'center');
      const sl = [
        [x - sw * 0.62, yb],
        [x + sw * 0.62, yb],
        [x + sw * 0.62, yb + U * 0.06],
        [x - sw * 0.62, yb + U * 0.06],
      ];
      fillP(c, sl, O.paper);
      poly(P, sl, ok, 1, 3);
      // lilies
      const L2 = new Path2D();
      for (let k = 0; k < 4; k++) {
        const fx = x - sw * 0.3 + k * sw * 0.2,
          fy = yb + U * 0.04,
          ht = U * (0.18 + R(k + g, 1020) * 0.08),
          an = -PI / 2 + (k - 1.5) * 0.25;
        seg(L2, fx, fy, fx + Math.cos(an) * ht, fy + Math.sin(an) * ht, ok, 0, 3);
        const bx = fx + Math.cos(an) * ht,
          by = fy + Math.sin(an) * ht,
          bl = [
            [bx, by],
            [bx + Math.cos(an - 0.5) * U * 0.06, by + Math.sin(an - 0.5) * U * 0.06],
            [bx + Math.cos(an) * U * 0.07, by + Math.sin(an) * U * 0.07],
            [bx + Math.cos(an + 0.5) * U * 0.06, by + Math.sin(an + 0.5) * U * 0.06],
          ];
        fillP(c, bl, O.paper);
        poly(L2, bl, ok, 1, 2);
      }
      stroke(c, L2, ink, lw * 0.6);
    }
    // the wreath on its easel, between them
    const wx = cx,
      wy = gy - U * 0.48 + rise,
      wr = U * 0.13,
      W2 = new Path2D();
    seg(W2, wx, wy, wx - U * 0.1, gy, ok, 0, 3);
    seg(W2, wx, wy, wx + U * 0.1, gy, ok, 0, 3);
    seg(W2, wx, wy, wx, gy - U * 0.02, ok, 0, 3);
    fillE(c, wx, wy, wr * 1.2, wr * 1.2, O.paper);
    for (let k = 0; k < 16; k++) {
      const an = (k / 16) * TAU,
        lx = wx + Math.cos(an) * wr,
        ly = wy + Math.sin(an) * wr;
      ell(W2, lx, ly, U * 0.035, U * 0.018, ok);
    }
    fillP(
      c,
      [
        [wx, wy + wr],
        [wx - U * 0.06, wy + wr + U * 0.12],
        [wx - U * 0.02, wy + wr + U * 0.1],
        [wx, wy + wr + U * 0.02],
        [wx + U * 0.02, wy + wr + U * 0.1],
        [wx + U * 0.06, wy + wr + U * 0.12],
      ],
      O.acc,
    );
    stroke(c, W2, ink, lw * 0.6);
    // folding chairs
    for (let k = 0; k < 3; k++) {
      const x = cx - U * (1.75 - k * 0.32),
        y = gy + U * 0.42,
        s = U * 0.22,
        F2 = new Path2D();
      seg(F2, x, y, x + s * 0.55, y - s * 0.9, ok, 0, 3);
      seg(F2, x + s * 0.5, y, x - s * 0.05, y - s * 0.55, ok, 0, 3);
      seg(F2, x - s * 0.12, y - s * 0.5, x + s * 0.42, y - s * 0.5, ok, 0, 3);
      seg(F2, x + s * 0.48, y - s * 0.85, x + s * 0.62, y - s * 1.3, ok, 0, 3);
      seg(F2, x + s * 0.62, y - s * 1.3, x + s * 0.55, y - s * 0.9, ok, 0, 3);
      stroke(c, F2, ink, lw * 0.8);
    }
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
  }

  /* Westerberg: the corridor of lockers, each its own, Heather's scrunchie hung on one */
  function lockers(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      vx = xr - U * 2.3 + d * U * 0.1,
      vy = cy - U * 0.05,
      xN = Math.min(w - 14, xr + U * 0.1),
      yT = cy - U * 1.15,
      yB = cy + U * 1.0,
      P = new Path2D(),
      Hh = new Path2D(),
      ga = c.globalAlpha;
    const X = (z) => vx + (xN - vx) / z,
      YT = (z) => vy + (yT - vy) / z,
      YB = (z) => vy + (yB - vy) / z,
      zmax = 1 + 7.5 * sm(a * 1.2),
      ph = (((d * 0.6) % 1) + 1) % 1;
    seg(P, vx, vy, xN, yB, ok, 0, 6);
    seg(P, vx, vy, xN, yT, ok, 0, 6);
    for (let k = 1; k < 6; k++) {
      const u = k / 6;
      seg(Hh, vx, vy, vx - (vx - (xr - U * 4)) * u * 0.4, yB + U * 0.1, ok, 0, 6);
    }
    for (let k = 0; k < 7; k++) {
      const z = 1.3 + k * 1.1,
        y = YB(z);
      seg(Hh, X(z) - (X(z) - vx) * 2.2, y, X(z), y, ok, 0, 6);
    }
    const banner = [
      [vx - U * 0.95, cy - U * 0.98],
      [vx + U * 0.55, cy - U * 0.98],
      [vx + U * 0.55, cy - U * 0.78],
      [vx - U * 0.95, cy - U * 0.78],
    ];
    fillP(c, banner, O.paper);
    poly(P, banner, ok, 1, 4);
    seg(P, vx - U * 0.85, cy - U * 1.15, vx - U * 0.85, cy - U * 0.98, ok, 0, 3);
    seg(P, vx + U * 0.45, cy - U * 1.15, vx + U * 0.45, cy - U * 0.98, ok, 0, 3);
    label(c, O, 'WESTERBERG', vx - U * 0.2, cy - U * 0.88, U * 0.1, K.MONO, ink, 'center');
    let k = 0;
    for (let z = 1 + ph * 0.55; z < zmax; z += 0.55, k++) {
      const z2 = z + 0.55,
        x1 = X(z),
        x2 = X(z2);
      if (x1 < vx + 2) break;
      const t1 = YT(z),
        t2 = YT(z2),
        b1 = YB(z),
        b2 = YB(z2),
        lt = t1 + (b1 - t1) * 0.02;
      const q = [
        [x1, t1],
        [x2, t2],
        [x2, b2],
        [x1, b1],
      ];
      fillP(c, q, O.paper);
      poly(P, q, ok, 0, 4);
      for (let v = 0; v < 4; v++) {
        const yy1 = t1 + (b1 - t1) * (0.06 + v * 0.025),
          yy2 = t2 + (b2 - t2) * (0.06 + v * 0.025);
        seg(
          Hh,
          x1 - (x1 - x2) * 0.2,
          yy1 + (yy2 - yy1) * 0.2,
          x1 - (x1 - x2) * 0.8,
          yy1 + (yy2 - yy1) * 0.8,
          ok,
          0,
          3,
        );
      }
      const hy1 = t1 + (b1 - t1) * 0.52,
        hy2 = t2 + (b2 - t2) * 0.52,
        hx = x1 - (x1 - x2) * 0.2;
      seg(P, hx, hy1 - (b1 - t1) * 0.04, hx, hy1 + (b1 - t1) * 0.04, ok, 0, 3);
      const ny1 = t1 + (b1 - t1) * 0.22;
      seg(Hh, x1 - (x1 - x2) * 0.35, ny1, x1 - (x1 - x2) * 0.65, ny1 + (hy2 - hy1) * 0.3, ok, 0, 3);
      if (R(k, 1030) < 0.35 && ok(x1 - (x1 - x2) * 0.55, t1 + (b1 - t1) * 0.35, 3)) {
        const sx = x1 - (x1 - x2) * 0.55,
          sy = t1 + (b1 - t1) * (0.3 + R(k, 1031) * 0.1),
          r = (x1 - x2) * 0.12;
        fillE(c, sx, sy, r, r, R(k, 1032) < 0.5 ? O.acc2 : O.ink2);
      }
      if (k == 2) {
        const sr = (b1 - t1) * 0.035,
          S2 = new Path2D();
        for (let i = 0; i < 12; i++) {
          const an = (i / 12) * TAU,
            ux = hx + Math.cos(an) * sr * 1.3,
            uy = hy1 + (b1 - t1) * 0.07 + Math.sin(an) * sr * 2;
          fillE(c, ux, uy, sr * 0.7, sr * 0.6, O.acc);
          ell(S2, ux, uy, sr * 0.7, sr * 0.6, ok);
        }
        stroke(c, S2, ink, lw * 0.45);
      }
    }
    for (let z = 1.5; z < 9; z += 1.6) {
      const y = YT(z) - (yT - vy) * 0.02,
        x = X(z);
      const lq = [
        [x, y],
        [X(z + 0.6), YT(z + 0.6)],
        [X(z + 0.6) - (X(z + 0.6) - vx) * 0.5, YT(z + 0.6)],
        [x - (x - vx) * 0.5, y],
      ];
      c.globalAlpha = ga * 0.25;
      fillP(c, lq, O.acc);
      c.globalAlpha = ga;
      poly(Hh, lq, ok, 1, 4);
    }
    const pn = [
      [vx - U * 0.5, cy - U * 0.45],
      [vx + U * 0.02, cy - U * 0.36],
      [vx - U * 0.5, cy - U * 0.27],
    ];
    fillP(c, pn, O.acc);
    poly(P, pn, ok, 1, 3);
    label(c, O, 'W', vx - U * 0.36, cy - U * 0.36, U * 0.09, `bold ${O.C.meta}`, O.paper, 'center');
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
  }

  /* ================= VERTIGO ================= */
  /* Six Feet Apart: two violins and the double bass at playing height, a mic each, spaced out */
  function trio(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.45 + d * U * 0.06,
      gy = cy + U * 1.02,
      xe = Math.min(w - 14, xr + U * 0.4),
      sp = U * 1.12,
      xs = [cx - sp, cx, cx + sp],
      P = new Path2D();
    seg(P, cx - U * 2.5, gy, xe, gy, ok, 0, 6);
    stroke(c, P, ink, lw * 0.6);
    // dimension lines on the floor
    const D = new Path2D(),
      dy = gy + U * 0.12,
      dl = sm(a * 1.5 - 0.4);
    if (dl > 0)
      for (const k of [0, 1]) {
        const xa = xs[k],
          xb = xa + (xs[k + 1] - xa) * dl;
        seg(D, xa, dy, xb, dy, ok, 0, 4);
        seg(D, xa, dy - U * 0.05, xa, dy + U * 0.05, ok, 0, 2);
        seg(D, xa, dy, xa + U * 0.05, dy - U * 0.025, ok, 0, 2);
        seg(D, xa, dy, xa + U * 0.05, dy + U * 0.025, ok, 0, 2);
        if (dl > 0.98) {
          seg(D, xb, dy - U * 0.05, xb, dy + U * 0.05, ok, 0, 2);
          seg(D, xb, dy, xb - U * 0.05, dy - U * 0.025, ok, 0, 2);
          seg(D, xb, dy, xb - U * 0.05, dy + U * 0.025, ok, 0, 2);
          const mx = (xa + xb) / 2;
          if (ok(mx, dy, U * 0.1)) {
            c.fillStyle = O.paper;
            c.fillRect(mx - U * 0.13, dy - U * 0.04, U * 0.26, U * 0.08);
          }
          label(c, O, '6 FT', mx, dy, U * 0.07, K.MONO, O.acc, 'center');
        }
      }
    stroke(c, D, O.acc, lw * 0.7);
    // the mics, one each: all three sing
    micStand(c, O, xs[0] + U * 0.32, gy, U * 1.38, -1, lw, 1);
    micStand(c, O, xs[1] + U * 0.42, gy, U * 1.62, -1, lw, 1);
    micStand(c, O, xs[2] + U * 0.32, gy, U * 1.38, -1, lw, 1);
    // the double bass: endpin on the floor, a little lean, bow across below the bridge
    const s = U * 1.0,
      rb = -0.1 + Math.sin(p * 1.6) * 0.025,
      bf = F(O, xs[1] - Math.sin(rb) * 1.17 * s * -1, gy - 1.17 * s * Math.cos(rb), s, rb);
    bowed(c, O, bf, lw, 1);
    const bc = bf.T(0, 0.42),
      bs = Math.sin(p * 3.7) * U * 0.12;
    bow(c, O, bc[0] - U * 0.42 + bs, bc[1] - U * 0.03, bc[0] + U * 0.24 + bs, bc[1] + U * 0.02, lw, 1);
    // the violins, held at the shoulder, scrolls out to the right
    for (const k of [0, 2]) {
      const sv = U * 0.42,
        rv = 1.12 + (k ? 0.06 : -0.04) + Math.sin(p * 2 + k) * 0.04,
        vxc = xs[k],
        vyc = gy - U * 1.22 + (1 - sm(a)) * U * 0.2,
        cr = Math.cos(rv),
        sr = Math.sin(rv),
        vf = F(O, vxc + 0.5 * sr * sv, vyc - 0.5 * cr * sv, sv, rv);
      bowed(c, O, vf, lw * 0.85, 0);
      const cp = vf.T(0, 0.5),
        bl = sv * 2.1,
        ba = rv + 0.15 + Math.sin(p * 3 + k) * 0.15,
        ux = Math.cos(ba),
        uy = Math.sin(ba),
        o = 0.35 + 0.2 * Math.sin(p * 2.4 + k);
      bow(
        c,
        O,
        cp[0] - ux * bl * o,
        cp[1] - uy * bl * o,
        cp[0] + ux * bl * (1 - o),
        cp[1] + uy * bl * (1 - o),
        lw * 0.8,
      );
    }
  }

  /* Vertigo: the bass at the centre, the two violins circling it, three harmony lines winding in */
  function spin(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.35 + d * U * 0.05,
      cy0 = cy + U * 0.05,
      R0 = U * 1.3,
      gr = sm(a * 1.2),
      Sp = new Path2D(),
      N = new Path2D();
    for (let v = 0; v < 3; v++) {
      const off = v * 0.1 + p * 0.8;
      trace(
        Sp,
        140,
        (t) => {
          t *= gr;
          const r = R0 * (1 - t * 0.85) * (1 + v * 0.05),
            an = t * PI * 3.4 + off;
          return [cx + Math.cos(an) * r, cy0 + Math.sin(an) * r * 0.42];
        },
        ok,
        0,
      );
      for (let k = 0; k < 9; k++) {
        const t = ((k + 0.5) / 9) * gr,
          r = R0 * (1 - t * 0.85) * (1 + v * 0.05),
          an = t * PI * 3.4 + off,
          x = cx + Math.cos(an) * r,
          y = cy0 + Math.sin(an) * r * 0.42,
          nr = U * 0.03 * (1 - t * 0.5);
        if (R(k + v * 9, 1040) < 0.6 && ok(x, y, nr * 2)) {
          N.moveTo(x + nr, y);
          N.ellipse(x, y, nr, nr * 0.7, -0.4, 0, TAU);
        }
      }
    }
    stroke(c, Sp, ink, lw * 0.5);
    c.fillStyle = O.acc;
    c.fill(N);
    const vio = [0, 1].map((k) => {
      const th = p * 1.15 + k * PI + 0.5;
      return { th, dz: Math.sin(th), x: cx + Math.cos(th) * U * 1.3, y: cy0 - U * 0.2 + Math.sin(th) * U * 0.36 };
    });
    const drawV = (o) => {
      const sv = U * 0.42 * (0.82 + 0.18 * o.dz),
        rv = Math.cos(o.th) * 1.1 + 0.2,
        cr = Math.cos(rv),
        sr = Math.sin(rv);
      bowed(c, O, F(O, o.x + 0.5 * sr * sv, o.y - 0.5 * cr * sv, sv, rv), lw * (0.75 + 0.15 * o.dz), 0);
    };
    vio.filter((o) => o.dz < 0).forEach(drawV);
    const s = U * 0.92,
      rb = Math.sin(p * 1.3) * 0.12 + (1 - sm(a)) * 0.4,
      cr = Math.cos(rb),
      sr = Math.sin(rb);
    bowed(c, O, F(O, cx + 0.42 * sr * s, cy0 - 0.42 * cr * s, s, rb), lw, 1);
    vio.filter((o) => o.dz >= 0).forEach(drawV);
  }

  /* ================= NEBRASKA ================= */
  /* Windshield: the cover, a black-top road under a heavy sky seen over the dash, the red title above */
  function cover(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      Rr = Math.min(w - 14, xr + U * 0.1),
      L = Rr - U * 3.1,
      T = cy - U * 1.12,
      Bt = cy + U * 0.62,
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D(),
      Sk = new Path2D();
    const gl = [
        [L + U * 0.3, T],
        [Rr - U * 0.3, T],
        [Rr, Bt],
        [L, Bt],
      ],
      hy = cy - U * 0.02 + d * U * 0.03,
      vx = L + (Rr - L) * 0.53 + d * U * 0.05;
    fillP(c, gl, O.paper);
    // the sky: cloud banks in hatching, brighter breaks
    const cl2 = (x, y) =>
      Math.sin((x / U) * 1.6 + p * 0.6) +
      Math.sin((x / U) * 0.7 - (y / U) * 3.1 + 1.3) +
      Math.sin((y / U) * 5.2 + (x / U) * 0.3);
    hatch(
      Sk,
      L,
      T,
      Rr,
      hy,
      Math.max(2, 2.5 * sc),
      0,
      (x, y) => inPoly(gl, x, y) && y < hy - 1 && cl2(x, y) > -0.4 - (0.9 * (y - T)) / (hy - T),
      ok,
      5,
    );
    hatch(
      Sk,
      L,
      T,
      Rr,
      hy,
      Math.max(2.6, 3.4 * sc),
      0.25,
      (x, y) => inPoly(gl, x, y) && y < hy - 1 && cl2(x, y) > 0.9,
      ok,
      5,
    );
    stroke(c, Sk, O.ink2, lw * 0.45);
    // fields with snow, the black-top to the horizon
    seg(P, L, hy, Rr, hy, ok, 0, 6);
    const rl = [vx - U * 0.02, hy],
      rL = [vx - U * 1.15, Bt],
      rR = [vx + U * 1.25, Bt],
      road = [rl, [vx + U * 0.02, hy], rR, rL],
      F2 = new Path2D();
    hatch(
      F2,
      L,
      hy,
      Rr,
      Bt,
      Math.max(2.4, 3.2 * sc),
      -0.06,
      (x, y) =>
        inPoly(gl, x, y) &&
        !inPoly(road, x, y) &&
        Math.sin((x / U) * 3 + (y / U) * 9) + Math.sin((x / U) * 1.1 - (y / U) * 4) < 0.6,
      ok,
      5,
    );
    stroke(c, F2, O.ink2, lw * 0.4);
    hatch(
      Hh,
      vx - U * 1.3,
      hy,
      vx + U * 1.3,
      Bt,
      Math.max(1.3, 1.7 * sc),
      0,
      (x, y) => inPoly(road, x, y) && y > hy + 1,
      ok,
      4,
    );
    const ph = (((p * 2) % 1) + 1) % 1;
    c.fillStyle = O.paper;
    c.beginPath();
    for (let k = 0; k < 12; k++) {
      const z1 = 1 + k * 1.1 - ph * 1.1,
        z2 = z1 + 0.45;
      if (z2 < 1) continue;
      const s1 = 1 / Math.max(1, z1),
        s2 = 1 / z2,
        y1 = hy + (Bt - hy) * s1,
        y2 = hy + (Bt - hy) * s2,
        x1 = vx + U * 0.05 * s1,
        x2 = vx + U * 0.05 * s2,
        w1 = U * 0.025 * s1 + 0.4,
        w2 = U * 0.025 * s2 + 0.4;
      if (y1 < Bt) {
        c.moveTo(x1 - w1, y1);
        c.lineTo(x1 + w1, y1);
        c.lineTo(x2 + w2, y2);
        c.lineTo(x2 - w2, y2);
        c.closePath();
      }
    }
    c.fill();
    seg(P, rL[0], rL[1], rl[0], rl[1], ok, 0, 5);
    seg(P, rR[0], rR[1], rl[0] + U * 0.04, rl[1], ok, 0, 5);
    for (let k = 0; k < 8; k++) {
      const z = 1 + k * 0.9,
        x = vx - (U * 1.45) / z,
        y = hy + (Bt - hy) / z;
      seg(P, x, y, x, y - (U * 0.12) / z, ok, 0, 3);
    }
    stroke(c, Hh, ink, lw * 0.5);
    // the red title, top of the frame
    const rt = sm(a * 1.6 - 0.3);
    if (rt > 0) {
      const b1 = [
          [L + U * 0.6, T + U * 0.1],
          [L + U * 0.6 + (Rr - L - U * 1.2) * rt, T + U * 0.1],
          [L + U * 0.6 + (Rr - L - U * 1.2) * rt, T + U * 0.16],
          [L + U * 0.6, T + U * 0.16],
        ],
        b2 = [
          [L + U * 0.95, T + U * 0.22],
          [L + U * 0.95 + (Rr - L - U * 1.9) * rt, T + U * 0.22],
          [L + U * 0.95 + (Rr - L - U * 1.9) * rt, T + U * 0.33],
          [L + U * 0.95, T + U * 0.33],
        ];
      if (ok(b1[0][0], b1[0][1], 1) || 1) {
        fillP(c, b1, O.acc);
        fillP(c, b2, O.acc);
      }
    }
    // the glass edge, pillars, mirror, dash, wiper
    poly(P, gl, ok, 1, 5);
    const pl = [
        [L + U * 0.3, T],
        [L + U * 0.12, T],
        [L - U * 0.2, Bt],
        [L, Bt],
      ],
      pr = [
        [Rr - U * 0.3, T],
        [Rr - U * 0.12, T],
        [Rr + U * 0.2, Bt],
        [Rr, Bt],
      ];
    for (const q of [pl, pr]) {
      fillP(c, q, O.paper);
      poly(P, q, ok, 1, 4);
      hatchPoly(Hh, q, Math.max(1.6, 2 * sc), 1.2, ok);
    }
    const mr = [
      [vx - U * 0.22, T + U * 0.02],
      [vx + U * 0.22, T + U * 0.02],
      [vx + U * 0.2, T + U * 0.14],
      [vx - U * 0.2, T + U * 0.14],
    ];
    fillP(c, mr, O.paper);
    poly(P, mr, ok, 1, 3);
    hatch(
      Hh,
      vx - U * 0.2,
      T + U * 0.03,
      vx + U * 0.2,
      T + U * 0.13,
      Math.max(1.6, 2 * sc),
      0,
      (x, y) => inPoly(mr, x, y),
      ok,
      3,
    );
    const dsh = [];
    for (let k = 0; k <= 20; k++) {
      const x = L - U * 0.25 + (k * (Rr - L + U * 0.5)) / 20;
      dsh.push([x, Bt - U * 0.02 - Math.sin((k / 20) * PI) * U * 0.08]);
    }
    const dash = dsh.concat([
      [Rr + U * 0.25, Bt + U * 0.5],
      [L - U * 0.25, Bt + U * 0.5],
    ]);
    fillP(c, dash, O.paper);
    poly(P, dsh, ok, 0, 4);
    hatch(
      Hh,
      L - U * 0.25,
      Bt - U * 0.12,
      Rr + U * 0.25,
      Bt + U * 0.5,
      Math.max(1.5, 1.9 * sc),
      0,
      (x, y) => inPoly(dash, x, y),
      ok,
      5,
    );
    for (let k = 0; k < 9; k++) {
      const x = vx - U * 0.5 + k * U * 0.12;
      seg(P, x, Bt + U * 0.0, x, Bt + U * 0.06, ok, 0, 2);
    }
    seg(P, vx + U * 0.2, Bt - U * 0.05, vx + U * 1.2, Bt - U * 0.28, ok, 0, 4);
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 1.1);
  }

  /* Colts Neck: the TEAC 144 four-track, two SM57s, the J-200 leaning, a harmonica in its rack, a winter window */
  function bedroom(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.35 + d * U * 0.06,
      ty = cy + U * 0.5,
      fl = cy + U * 1.2,
      xe = Math.min(w - 14, xr + U * 0.3),
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D();
    // the window: January night, snow on the sill
    const wx0 = cx + U * 0.25,
      wx1 = cx + U * 1.2,
      wy0 = cy - U * 1.15,
      wy1 = cy - U * 0.3,
      wn = [
        [wx0, wy0],
        [wx1, wy0],
        [wx1, wy1],
        [wx0, wy1],
      ];
    fillP(c, wn, O.paper);
    poly(P, wn, ok, 1, 4);
    poly(
      P,
      [
        [wx0 - U * 0.04, wy0 - U * 0.04],
        [wx1 + U * 0.04, wy0 - U * 0.04],
        [wx1 + U * 0.04, wy1 + U * 0.04],
        [wx0 - U * 0.04, wy1 + U * 0.04],
      ],
      ok,
      1,
      4,
    );
    seg(P, (wx0 + wx1) / 2, wy0, (wx0 + wx1) / 2, wy1, ok, 0, 4);
    seg(P, wx0, (wy0 + wy1) / 2, wx1, (wy0 + wy1) / 2, ok, 0, 4);
    c.save();
    c.beginPath();
    c.rect(wx0, wy0, wx1 - wx0, wy1 - wy0);
    c.clip();
    const T = new Path2D();
    tree(T, O, wx1 - U * 0.15, wy1 + U * 0.05, U * 0.32, -PI / 2 - 0.3, 6, 1050);
    stroke(c, T, ink, lw * 0.45);
    dots(c, O, 30, 1055, wx0, wy0, wx1, wy1, 0.5, 1.2, ink);
    c.restore();
    trace(
      P,
      24,
      (t) => [wx0 - U * 0.04 + t * (wx1 - wx0 + U * 0.08), wy1 - U * 0.01 - Math.abs(Math.sin(t * 9)) * U * 0.025],
      ok,
      0,
    );
    // the table
    const top = [
      [cx - U * 1.55, ty - U * 0.5],
      [cx + U * 1.05, ty - U * 0.5],
      [cx + U * 1.25, ty],
      [cx - U * 1.75, ty],
    ];
    fillP(c, top, O.paper);
    poly(P, top, ok, 1, 5);
    const ap = [
      [cx - U * 1.75, ty],
      [cx + U * 1.25, ty],
      [cx + U * 1.25, ty + U * 0.08],
      [cx - U * 1.75, ty + U * 0.08],
    ];
    fillP(c, ap, O.paper);
    poly(P, ap, ok, 1, 4);
    for (const x of [cx - U * 1.68, cx + U * 1.18]) seg(P, x, ty + U * 0.08, x, fl, ok, 0, 5);
    // the TEAC 144: four channel strips, cassette well with reels, VU needles, transport keys
    const D0 = cx - U * 1.3,
      D1 = cx + U * 0.05,
      dk = (u, v) => {
        const xl = D0 + (1 - v) * U * 0.12,
          xr2 = D1 - (1 - v) * U * 0.12;
        return [xl + (xr2 - xl) * u, ty - U * 0.44 + v * U * 0.36];
      };
    const tp = [dk(0, 0), dk(1, 0), dk(1, 1), dk(0, 1)],
      fr = [dk(0, 1), dk(1, 1), [dk(1, 1)[0], dk(1, 1)[1] + U * 0.06], [dk(0, 1)[0], dk(0, 1)[1] + U * 0.06]];
    fillP(c, tp, O.paper);
    fillP(c, fr, O.paper);
    poly(P, tp, ok, 1, 4);
    poly(P, fr, ok, 1, 4);
    for (let k = 0; k < 5; k++) {
      const u = 0.05 + k * 0.1;
      for (let j = 0; j < 3; j++) {
        const q = dk(u, 0.1 + j * 0.12);
        ell(Hh, q[0], q[1], U * 0.02, U * 0.012, ok);
      }
      const a1 = dk(u, 0.5),
        a2 = dk(u, 0.92);
      seg(Hh, a1[0], a1[1], a2[0], a2[1], ok, 0, 3);
      const fv = 0.55 + 0.3 * (0.5 + 0.5 * Math.sin(k * 1.9 + 1)),
        fq = dk(u, fv);
      const cap = [
        [fq[0] - U * 0.025, fq[1] - U * 0.012],
        [fq[0] + U * 0.025, fq[1] - U * 0.012],
        [fq[0] + U * 0.025, fq[1] + U * 0.012],
        [fq[0] - U * 0.025, fq[1] + U * 0.012],
      ];
      fillP(c, cap, k == 4 ? O.acc : ink);
    }
    const cs = [dk(0.56, 0.4), dk(0.94, 0.4), dk(0.94, 0.78), dk(0.56, 0.78)];
    poly(P, cs, ok, 1, 3);
    const cw = [dk(0.62, 0.48), dk(0.88, 0.48), dk(0.88, 0.7), dk(0.62, 0.7)];
    poly(Hh, cw, ok, 1, 3);
    for (const u of [0.68, 0.82]) {
      const q = dk(u, 0.59),
        r = U * 0.045;
      ell(P, q[0], q[1], r, r * 0.75, ok);
      ell(Hh, q[0], q[1], r * 0.35, r * 0.26, ok);
      for (let k = 0; k < 3; k++) {
        const an = p * 4 + (k * TAU) / 3;
        seg(Hh, q[0], q[1], q[0] + Math.cos(an) * r * 0.33, q[1] + Math.sin(an) * r * 0.25, ok, 0, 2);
      }
    }
    for (const u of [0.6, 0.79]) {
      const v0 = dk(u, 0.08),
        v1 = dk(u + 0.13, 0.3),
        vq = [v0, [v1[0], v0[1]], v1, [v0[0], v1[1]]];
      fillP(c, vq, O.paper);
      poly(P, vq, ok, 1, 3);
      const nb = [(v0[0] + v1[0]) / 2, v1[1]],
        an = -PI / 2 + Math.sin(p * 5 + u * 9) * 0.5 * sm(a);
      seg(
        Hh,
        nb[0],
        nb[1],
        nb[0] + Math.cos(an) * (v1[1] - v0[1]) * 0.85,
        nb[1] + Math.sin(an) * (v1[1] - v0[1]) * 0.85,
        ok,
        0,
        2,
      );
    }
    for (let k = 0; k < 6; k++) {
      const q0 = dk(0.56 + k * 0.063, 0.83),
        q1 = dk(0.56 + (k + 1) * 0.063 - 0.012, 0.97);
      const key = [q0, [q1[0], q0[1]], q1, [q0[0], q1[1]]];
      fillP(c, key, k == 4 ? O.acc : O.paper);
      poly(Hh, key, ok, 1, 2);
    }
    // the harmonica in its neck rack
    const hx = cx + U * 0.38,
      hy = ty - U * 0.2,
      hm = [
        [hx - U * 0.17, hy - U * 0.035],
        [hx + U * 0.17, hy - U * 0.035],
        [hx + U * 0.17, hy + U * 0.035],
        [hx - U * 0.17, hy + U * 0.035],
      ];
    fillP(c, hm, O.paper);
    poly(P, hm, ok, 1, 3);
    for (let k = 0; k < 10; k++) {
      const x = hx - U * 0.15 + k * U * 0.033;
      seg(Hh, x, hy - U * 0.01, x, hy + U * 0.01, ok, 0, 2);
    }
    trace(
      P,
      30,
      (t) => {
        const an = PI + t * PI;
        return [hx + Math.cos(an) * U * 0.3, hy - U * 0.04 + Math.sin(an) * U * 0.14];
      },
      ok,
      0,
    );
    stroke(c, Hh, ink, lw * 0.42);
    stroke(c, P, ink, lw * 0.85);
    // two SM57s on stands
    micStand(c, O, cx - U * 1.95, fl, U * 1.45, 1, lw, 1);
    micStand(c, O, cx + U * 1.65, fl, U * 1.25, -1, lw, 1);
    // the J-200 leaning on the table
    const s = U * 0.6,
      rot = -0.28,
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      gb = [cx + U * 1.12, fl];
    guitar(c, O, F(O, gb[0] + sr * s, gb[1] - cr * s, s, rot), lw, { jumbo: 1 });
  }

  /* State Trooper: a deserted highway at night across the plains, one car's lights, a trooper far behind */
  function trooper(c, O) {
    const { w, h, cy, a, p, sc, ok } = O,
      { U, d, lw, xr } = B(c, O);
    if (a < 0.01) return;
    const ink = O.ink,
      cx = xr - U * 1.4 + d * U * 0.08,
      hy = cy - U * 0.02,
      xe = Math.min(w - 14, xr + U * 0.4),
      xl = cx - U * 2.6,
      vx = cx + U * 0.25,
      yb = h - 14,
      ga = c.globalAlpha,
      P = new Path2D(),
      Hh = new Path2D();
    dots(c, O, 70, 1060, xl, cy - U * 1.3, xe, hy - U * 0.08, 0.4, 1.1, ink);
    seg(P, xl, hy, xe, hy, ok, 0, 6);
    // grain elevator on the horizon
    const ex = cx - U * 1.15,
      eh = U * 0.42 * sm(a * 1.4);
    if (eh > 2) {
      for (let k = 0; k < 4; k++) {
        const x = ex + k * U * 0.09,
          q = [
            [x, hy],
            [x, hy - eh],
            [x + U * 0.09, hy - eh],
            [x + U * 0.09, hy],
          ];
        fillP(c, q, O.paper);
        poly(P, q, ok, 0, 3);
        ell(Hh, x + U * 0.045, hy - eh, U * 0.045, U * 0.012, ok, PI, TAU);
      }
      const hq = [
        [ex + U * 0.36, hy],
        [ex + U * 0.36, hy - eh * 1.45],
        [ex + U * 0.48, hy - eh * 1.45],
        [ex + U * 0.48, hy],
      ];
      fillP(c, hq, O.paper);
      poly(P, hq, ok, 0, 3);
      poly(
        P,
        [
          [ex + U * 0.34, hy - eh * 1.45],
          [ex + U * 0.42, hy - eh * 1.6],
          [ex + U * 0.5, hy - eh * 1.45],
        ],
        ok,
        0,
        3,
      );
    }
    // the plains, the road
    for (let k = 0; k < 9; k++) {
      const y = hy + (yb - hy) * Math.pow((k + 1) / 10, 1.8);
      seg(Hh, xl, y, vx - (vx - (cx - U * 0.7)) * ((y - hy) / (yb - hy)) - U * 0.03, y, ok, 0, 6);
      seg(Hh, vx + (cx + U * 1.9 - vx) * ((y - hy) / (yb - hy)) + U * 0.03, y, xe, y, ok, 0, 6);
    }
    seg(P, cx - U * 0.7, yb, vx - U * 0.01, hy, ok, 0, 5);
    seg(P, Math.min(w - 14, cx + U * 1.9), yb, vx + U * 0.01, hy, ok, 0, 5);
    const ph = (((p * 2.2) % 1) + 1) % 1;
    c.fillStyle = ink;
    c.beginPath();
    for (let k = 0; k < 12; k++) {
      const z1 = 1 + k * 1.15 - ph * 1.15,
        z2 = z1 + 0.5;
      if (z2 < 1) continue;
      const s1 = 1 / Math.max(1, z1),
        s2 = 1 / z2,
        mx = cx + U * 0.6,
        y1 = hy + (yb - hy) * s1,
        y2 = hy + (yb - hy) * s2,
        x1 = vx + (mx - vx) * s1,
        x2 = vx + (mx - vx) * s2,
        w1 = U * 0.018 * s1,
        w2 = U * 0.018 * s2;
      if (ok(x1, y1, 2) && ok(x2, y2, 2)) {
        c.moveTo(x1 - w1, y1);
        c.lineTo(x1 + w1, y1);
        c.lineTo(x2 + w2, y2);
        c.lineTo(x2 - w2, y2);
        c.closePath();
      }
    }
    c.fill();
    // telephone poles down the right shoulder
    for (let k = 0; k < 9; k++) {
      const z = 1 + k * 0.9 - ((((p * 0.9) % 0.9) + 0.9) % 0.9),
        s = 1 / Math.max(0.7, z),
        x = vx + (cx + U * 2.1 - vx) * s,
        y = hy + (yb - hy) * s,
        ht = U * 1.15 * s;
      if (x > w + 20) continue;
      seg(P, x, y, x, y - ht, ok, 0, 4);
      seg(P, x - ht * 0.14, y - ht * 0.92, x + ht * 0.14, y - ht * 0.92, ok, 0, 3);
    }
    stroke(c, Hh, O.ink2, lw * 0.4);
    stroke(c, P, ink, lw * 0.8);
    // a car coming on, headlights; the trooper's light, far back
    const t = cl(0.3 + 0.45 * sm(a) + d * 0.1, 0.1, 0.9),
      zs = 0.12 + t * 0.5,
      carX = vx + (cx + U * 0.3 - vx) * zs,
      carY = hy + (yb - hy) * zs,
      cw = U * 0.5 * zs;
    c.globalAlpha = ga * 0.14;
    fillP(
      c,
      [
        [carX - cw * 0.35, carY - cw * 0.2],
        [carX + cw * 0.35, carY - cw * 0.2],
        [carX + cw * 2.2, carY + cw * 1.6],
        [carX - cw * 2.2, carY + cw * 1.6],
      ],
      O.acc,
    );
    c.globalAlpha = ga;
    const cb = [
      [carX - cw * 0.5, carY],
      [carX - cw * 0.5, carY - cw * 0.32],
      [carX - cw * 0.3, carY - cw * 0.56],
      [carX + cw * 0.3, carY - cw * 0.56],
      [carX + cw * 0.5, carY - cw * 0.32],
      [carX + cw * 0.5, carY],
    ];
    fillP(c, cb, O.paper);
    const Cp = new Path2D();
    poly(Cp, cb, ok, 1, 2);
    stroke(c, Cp, ink, lw * 0.7);
    for (const g of [-1, 1]) fillE(c, carX + g * cw * 0.33, carY - cw * 0.18, cw * 0.08, cw * 0.06, O.acc);
    const tx = vx + (cx + U * 0.15 - vx) * 0.06,
      tyy = hy + (yb - hy) * 0.06,
      fl = Math.sin(p * 14) > 0;
    fillE(c, tx - U * 0.015, tyy - U * 0.02, U * 0.012, U * 0.008, fl ? O.acc : O.acc2);
    fillE(c, tx + U * 0.015, tyy - U * 0.02, U * 0.012, U * 0.008, fl ? O.acc2 : O.acc);
  }

  K.register('paulrevere', { id: 'townhouse', label: 'Strafford', draw: townhouse });
  K.register('paulrevere', { id: 'yard', label: 'The Yard', draw: yard });
  K.register('paulrevere', { id: 'lanterns', label: 'Two Lanterns', draw: lanterns });
  K.register('whatcouldhavebeen', { id: 'rocket', label: 'The Rocket', draw: rocket });
  K.register('whatcouldhavebeen', { id: 'teaparty', label: 'Tea Party', draw: teaparty });
  K.register('whatcouldhavebeen', { id: 'duet', label: 'Violin & Piano', draw: duet });
  K.register('seventeen', { id: 'slushie', label: 'Slushie & Scrunchie', draw: slushie });
  K.register('seventeen', { id: 'funeral', label: 'Double Funeral', draw: funeral });
  K.register('seventeen', { id: 'lockers', label: 'Westerberg', draw: lockers });
  K.register('vertigo', { id: 'trio', label: 'Six Feet Apart', draw: trio });
  K.register('vertigo', { id: 'spin', label: 'Vertigo', draw: spin });
  K.register('nebraska', { id: 'cover', label: 'Windshield', draw: cover });
  K.register('nebraska', { id: 'bedroom', label: 'Colts Neck', draw: bedroom });
  K.register('nebraska', { id: 'trooper', label: 'State Trooper', draw: trooper });

  K.register('fastcar', { id: 'wembley', label: "Wembley '88", draw: wembley });
  K.register('fastcar', { id: 'capo', label: 'Capo II', draw: capo });
  K.register('fastcar', { id: 'market', label: 'Checkout', draw: market });
})();
