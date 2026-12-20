import * as K from '../pen.js';

/* movies (group 06), second pass: drawn from the films' own places, props and famous frames (notes: scripts/research/g06-movies.md).
   A Man Called Otto: the snowy Bellevue cul-de-sac with the long-haired stray, and the station platform with the dropped book and the 1964 quarter.
   Eternal Sunshine: lying on the cracked river ice, the bed on Montauk beach, the beach house corner taken by the tide.
   Pride & Prejudice (2005): the dawn walk through the mist, Stanage Edge over the Hope Valley, the Temple of Apollo in the rain.
   When Harry Met Sally: the Washington Square arch framing the Twin Towers, the table at Katz's, the Temple of Dendur at the Met.
   No likenesses: figures are tiny anonymous silhouettes; no text from the films is reproduced. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ---------- pen helpers ---------- */
  const pl = (P, pts, ok, closed, st = 5) => {
    const n = pts.length;
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const A = pts[k],
        B = pts[(k + 1) % n];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const circ = (P, x, y, r, ok, a0 = 0, a1 = TAU, ry = r) =>
    trace(
      P,
      Math.max(8, Math.ceil((Math.abs(a1 - a0) * Math.max(r, ry)) / 4)),
      (t) => {
        const an = a0 + (a1 - a0) * t;
        return [x + Math.cos(an) * r, y + Math.sin(an) * ry];
      },
      ok,
      0,
    );
  const dot = (P, x, y, r) => {
    P.moveTo(x + r, y);
    P.arc(x, y, r, 0, TAU);
  };
  const ST = (c, P, col, al, lw) => {
    c.strokeStyle = col;
    c.globalAlpha = al;
    c.lineWidth = lw;
    c.stroke(P);
  };
  const FL = (c, P, col, al) => {
    c.fillStyle = col;
    c.globalAlpha = al;
    c.fill(P);
  };

  /* where the subject goes: right of the full-size title if there is room, else above or below it.
   Computed from the title at full size so the choice never flips while scrolling. aw,ah: box size in units. */
  function place(O, aw, ah, U0, pref) {
    const { w, h, S, cy, it } = O,
      en = it.en,
      f = 0.5 + 0.5 * en,
      fm = 0.8 + 0.2 * en,
      ms = it.ms / fm;
    const tR = O.x0 + Math.max(it.rs[0].w / f, it.rs[1].w / fm) + S * 0.1,
      bH = it.rs[0].h / f + ms * 1.95,
      tT = cy - bH / 2 - S * 0.05,
      tB = cy + bH / 2 + S * 0.04;
    const xr = w - Math.max(18, O.g * 0.35);
    let U = Math.min(U0, (xr - w * 0.28) / aw);
    const kR = (xr - tR) / (aw * U);
    if (kR >= 0.72) {
      U *= Math.min(1, kR);
      return { bx: xr - aw * U, by: cl(cy - ah * U * 0.5, 16, h - 16 - ah * U), U, side: 'r' };
    }
    const up = tT - 16,
      dn = h - 16 - tB;
    let s;
    if (pref == 'above') s = up >= ah * U * 0.75 || up > dn ? 'a' : 'b';
    else s = dn >= ah * U * 0.75 || dn > up ? 'b' : 'a';
    U = Math.min(U, (s == 'a' ? up : dn) / ah);
    return { bx: xr - aw * U, by: s == 'a' ? tT - ah * U : tB, U, side: s };
  }
  /* unit-space pen: X(u,v) -> screen; dy lets a group rise into place */
  function mk(O, bx, by, U) {
    const ok = O.ok,
      G = { U, bx, by, dy: 0, dx: 0 };
    G.X = (u, v) => [bx + u * U + G.dx, by + v * U + G.dy];
    G.L = (P, u1, v1, u2, v2) =>
      seg(P, bx + u1 * U + G.dx, by + v1 * U + G.dy, bx + u2 * U + G.dx, by + v2 * U + G.dy, ok, 0, 5);
    G.poly = (P, pts, c1) =>
      pl(
        P,
        pts.map((q) => G.X(q[0], q[1])),
        ok,
        c1,
      );
    G.arc = (P, u, v, r, a0 = 0, a1 = TAU, ry = r) =>
      circ(P, bx + u * U + G.dx, by + v * U + G.dy, r * U, ok, a0, a1, ry * U);
    G.cv = (P, n, fn) =>
      trace(
        P,
        n,
        (t) => {
          const q = fn(t);
          return q ? G.X(q[0], q[1]) : null;
        },
        ok,
        0,
      );
    G.shape = (P, pts) => {
      pts.forEach((q, k) => {
        const [x, y] = G.X(q[0], q[1]);
        k ? P.lineTo(x, y) : P.moveTo(x, y);
      });
      P.closePath();
    };
    G.rect = (P, u, v, ww, hh) =>
      G.poly(
        P,
        [
          [u, v],
          [u + ww, v],
          [u + ww, v + hh],
          [u, v + hh],
        ],
        1,
      );
    return G;
  }
  const head = (O) => {
    const d = O.p - O.i;
    return { d, ga: sm(O.a * 1.8), lw: Math.max(0.5, 0.75 * O.sc) };
  };
  const prep = (c) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
  };
  /* snowflakes inside a screen rect, moving with p */
  function flakes(c, O, x0, y0, x1, y1, n, seed, col, al) {
    const { p, ok, sc, S } = O,
      H = y1 - y0,
      P = new Path2D();
    if (H < 5) return;
    for (let j = 0; j < n; j++) {
      const t = ((R(j, seed) * H + p * S * 0.45 * (0.6 + 0.5 * R(j, seed + 1))) % H) / H,
        y = y0 + t * H,
        x = x0 + R(j, seed + 2) * (x1 - x0) + Math.sin(p * 1.7 + j) * S * 0.03,
        r = (0.4 + 0.8 * R(j, seed + 3)) * sc * sm(t * 6) * sm((1 - t) * 6);
      if (r > 0.2 && ok(x, y, r + 1)) dot(P, x, y, r);
    }
    FL(c, P, col, al);
  }

  /* delicate etched cloud: airy scalloped dome with sparse underside hatching */
  function etchCloud(c, O, cx, cy, cw, ch, seed, al, lw) {
    if (al < 0.01) return;
    const ok = O.ok,
      top = new Path2D(),
      fill = new Path2D(),
      sh = new Path2D(),
      base = new Path2D();
    const lobes = 5,
      pts = [];
    for (let k = 0; k < lobes; k++) {
      const t0 = k / lobes,
        t1 = (k + 1) / lobes,
        mx = (t0 + t1) / 2,
        ht = (k === 1 || k === 3 ? 0.85 : k === 2 ? 1.0 : 0.52) * (0.88 + 0.24 * R(k, seed));
      const steps = 12;
      for (let m = k ? 1 : 0; m <= steps; m++) {
        const s = m / steps,
          u = t0 + (t1 - t0) * s,
          x = cx + (u - 0.5) * cw,
          arch = Math.sin(s * PI) ** 0.78,
          y = cy - ht * ch * (0.35 + 0.65 * arch) * Math.sin(u * PI) ** 0.35;
        pts.push([x, y]);
      }
    }
    const yB = cy + ch * 0.04;
    fill.moveTo(pts[0][0], yB);
    for (const q of pts) fill.lineTo(q[0], q[1]);
    fill.lineTo(pts[pts.length - 1][0], yB);
    fill.closePath();
    FL(c, fill, O.paper, al * 0.88);
    // broken airy contour along the top only
    pl(top, pts, ok, 0, 4);
    // subtle base drift line broken softly
    const bx0 = pts[0][0] + cw * 0.04,
      bx1 = pts[pts.length - 1][0] - cw * 0.04;
    seg(base, bx0, yB, bx0 + (bx1 - bx0) * 0.38, yB, ok, 0, 4);
    seg(base, bx0 + (bx1 - bx0) * 0.44, yB, bx1, yB, ok, 0, 4);
    // gentle horizontal underside shading strokes
    for (let j = 0; j < 3; j++) {
      const f = 0.06 + j * 0.14,
        yy = yB - ch * f,
        inset = cw * (0.05 + j * 0.08);
      for (let m = 0; m < 4; m++) {
        const a0 = bx0 + inset + ((bx1 - bx0 - inset * 2) * (m + 0.08 * R(m + j * 5, seed))) / 4,
          a1 = a0 + (bx1 - bx0 - inset * 2) * (0.14 + 0.08 * R(m * 3 + j, seed + 1));
        if (a1 < bx1 - inset) seg(sh, a0, yy, a1, yy, ok, 0, 4);
      }
    }
    ST(c, sh, O.ink2, al * 0.32, lw * 0.48);
    ST(c, base, O.ink2, al * 0.42, lw * 0.52);
    ST(c, top, O.ink2, al * 0.62, lw * 0.65);
  }

  /* a long-haired cat sitting, front view; X0,Y0 = between the front paws on the ground, z = height */
  function longcat(c, O, X0, Y0, z, al, lw) {
    const ok = O.ok,
      P = new Path2D(),
      F = new Path2D(),
      T = new Path2D(),
      fill = new Path2D(),
      sh = new Path2D();
    const at = (u, v) => [X0 + u * z, Y0 - v * z];
    const polyPath = (Q, pts) => {
      pts.forEach((q, k) => (k ? Q.lineTo(q[0], q[1]) : Q.moveTo(q[0], q[1])));
      Q.closePath();
    };
    // soft organic fur outline helper: subtle feathered locks rather than sawtooth spikes
    const tuft = (pts, amp, seed, freq = 1) => {
      const out = [],
        n = pts.length;
      for (let k = 0; k < n; k++) {
        const A = pts[k],
          B = pts[(k + 1) % n],
          dx = B[0] - A[0],
          dy = B[1] - A[1],
          l = Math.hypot(dx, dy) || 1,
          nx = dy / l,
          ny = -dx / l;
        out.push(A);
        if (k % freq === 0) {
          const j = (R(k, seed) - 0.35) * amp;
          out.push([(A[0] + B[0]) * 0.5 + nx * j, (A[1] + B[1]) * 0.5 + ny * j]);
        }
      }
      return out;
    };
    // 1. Contact shadow & subtle snow dimple beneath the cat
    const csh = new Path2D(),
      cshLine = new Path2D();
    csh.ellipse(...at(0.02, -0.006), z * 0.41, z * 0.068, 0, 0, TAU);
    FL(c, csh, O.ink, al * 0.12);
    for (let m = 0; m < 13; m++) {
      const t = (m / 12) * 2 - 1,
        x0 = t * 0.36,
        y0 = -0.01 - 0.032 * Math.sqrt(Math.max(0, 1 - t * t));
      pl(cshLine, [at(x0 - 0.02, y0), at(x0 + 0.055, y0 + 0.004)], ok, 0, 2);
    }
    ST(c, cshLine, O.ink2, al * 0.42, lw * 0.45);

    // 2. Seated fluffy body: broad soft haunches tapering gracefully up into shoulder ruff
    const body = [];
    for (let m = 0; m <= 32; m++) {
      const t = m / 32,
        an = PI * (1 - t),
        s = Math.sin(an),
        v = 0.03 + 0.61 * Math.pow(s, 0.78),
        w = 0.21 + 0.155 * Math.pow(1 - Math.min(1, v / 0.64), 0.72) + 0.025 * Math.sin(v * 11),
        u = Math.cos(an) * w;
      body.push(at(u, v));
    }
    body.push(at(0.28, 0.02), at(-0.28, 0.02));
    const bodyC = tuft(body, z * 0.026, 3, 2);

    // 3. Ears: graceful rounded triangles angled subtly outward
    const earL = [
        [-0.2, 0.85],
        [-0.215, 0.96],
        [-0.185, 1.045],
        [-0.145, 1.04],
        [-0.08, 0.95],
        [-0.05, 0.92],
      ].map(([u, v]) => at(u, v)),
      earR = [
        [0.05, 0.92],
        [0.08, 0.95],
        [0.145, 1.04],
        [0.185, 1.045],
        [0.215, 0.96],
        [0.2, 0.85],
      ].map(([u, v]) => at(u, v));

    // 4. Head: soft broad feline silhouette with lush cheek ruff
    const head = [],
      hx = 0,
      hy = 0.79;
    for (let m = 0; m < 40; m++) {
      const an = (m / 40) * TAU,
        cs = Math.cos(an),
        sn = Math.sin(an),
        cheek = sn < 0 ? 0.05 * Math.pow(Math.abs(cs), 1.4) * Math.pow(-sn, 0.5) : 0,
        rx = 0.215 + cheek,
        ry = sn > 0 ? 0.148 : 0.168;
      head.push(at(hx + cs * rx, hy + sn * ry));
    }
    const headC = tuft(head, z * 0.018, 7, 2);

    // 5. Tail: plump curved plume wrapping from right haunch around the front paws
    const tc = [],
      tailTop = [],
      tailBot = [];
    for (let m = 0; m <= 20; m++) {
      const t = m / 20,
        an = -0.18 + t * PI * 0.82,
        u = Math.cos(an) * 0.34 - 0.025,
        v = 0.11 - 0.072 * Math.sin(an) - 0.025 * t,
        rad = 0.052 + 0.024 * Math.sin(t * PI) - 0.012 * (t > 0.7 ? (t - 0.7) / 0.3 : 0);
      tc.push([u, v, rad]);
      tailTop.push(at(u * (1 - 0.04), v + rad));
      tailBot.unshift(at(u * (1 + 0.04), v - rad * 0.82));
    }
    const tailPts = tuft([...tailTop, ...tailBot], z * 0.016, 11, 2);

    // Fill silhouettes with O.paper to cleanly mask lines behind
    polyPath(fill, bodyC);
    polyPath(fill, earL);
    polyPath(fill, earR);
    polyPath(fill, headC);
    FL(c, fill, O.paper, al);

    // Inner ear shadow recesses
    for (const s of [-1, 1]) {
      const ie = new Path2D();
      polyPath(
        ie,
        [
          [s * 0.175, 0.89],
          [s * 0.17, 1.0],
          [s * 0.105, 0.93],
        ].map(([u, v]) => at(u, v)),
      );
      FL(c, ie, O.ink, al * 0.18);
      // delicate ear furnishings (pale curved hair tufts)
      for (let m = 0; m < 3; m++)
        pl(F, [at(s * (0.115 + m * 0.018), 0.905), at(s * (0.135 + m * 0.016), 0.975 - m * 0.022)], ok, 0, 2);
      // tiny lynx ear-tip tuft
      pl(P, [at(s * 0.165, 1.045), at(s * 0.175, 1.078)], ok, 0, 2);
    }

    // Soft shaded right/rear flank volume wash on body (NW light)
    const flankSh = new Path2D();
    for (let m = 0; m < 10; m++) {
      const v0 = 0.13 + m * 0.044,
        w = 0.21 + 0.145 * Math.pow(1 - Math.min(1, v0 / 0.64), 0.72);
      // right-side curved contour hatching
      pl(sh, [at(w - 0.025, v0), at(w - 0.095, v0 + 0.028), at(w - 0.14, v0 + 0.036)], ok, 0, 3);
      // soft lighter hatch on left flank
      if (m % 2 === 0) pl(T, [at(-w + 0.025, v0), at(-w + 0.085, v0 + 0.022)], ok, 0, 2);
    }
    // mackerel tabby stripes curving organically across flanks & shoulders
    for (const s of [-1, 1]) {
      for (let m = 0; m < 4; m++) {
        const v = 0.18 + m * 0.105,
          w = 0.21 + 0.145 * Math.pow(1 - Math.min(1, v / 0.64), 0.72);
        const stPts = [
          at(s * (w - 0.012), v),
          at(s * (w - 0.075), v + 0.048),
          at(s * (w - 0.135), v + 0.042),
        ];
        pl(F, stPts, ok, 0, 3);
        if (s > 0) pl(flankSh, stPts, ok, 0, 3);
      }
      // cheek mascara lines framing the white muzzle
      pl(F, [at(s * 0.138, 0.79), at(s * 0.195, 0.802), at(s * 0.228, 0.785)], ok, 0, 2);
      pl(F, [at(s * 0.132, 0.758), at(s * 0.185, 0.745), at(s * 0.218, 0.722)], ok, 0, 2);
    }
    // iconic forehead tabby "M" in graceful sweeping curves
    pl(
      F,
      [
        at(-0.075, 0.865),
        at(-0.062, 0.915),
        at(-0.032, 0.86),
        at(0, 0.918),
        at(0.032, 0.86),
        at(0.062, 0.915),
        at(0.075, 0.865),
      ],
      ok,
      0,
      3,
    );
    // soft cheek-ruff shading ticks
    for (const s of [-1, 1])
      for (let m = 0; m < 4; m++) {
        const vv = 0.67 + m * 0.036;
        pl(T, [at(s * (0.14 + m * 0.016), vv), at(s * (0.195 + m * 0.01), vv - 0.025)], ok, 0, 2);
      }
    // 1. Body & head flank shading, tabby markings (drawn before white bib/tail/paws mask)
    ST(c, T, O.ink2, al * 0.62, lw * 0.48);
    ST(c, sh, O.ink, al * 0.42, lw * 0.54);
    ST(c, flankSh, O.ink, al * 0.32, lw * 0.72);
    ST(c, F, O.ink, al * 0.72, lw * 0.54);

    // 2. Plush white chest bib / ruff cleanly over flank shading
    const bib = new Path2D(),
      bibLine = new Path2D();
    polyPath(
      bib,
      [
        [-0.125, 0.648],
        [-0.145, 0.56],
        [-0.115, 0.44],
        [-0.085, 0.3],
        [-0.03, 0.21],
        [0.01, 0.18],
        [0.055, 0.24],
        [0.095, 0.33],
        [0.12, 0.45],
        [0.145, 0.56],
        [0.125, 0.648],
      ].map(([u, v]) => at(u, v)),
    );
    FL(c, bib, O.paper, al);
    for (let m = 0; m < 4; m++) {
      const v = 0.59 - m * 0.088,
        hw = 0.12 - m * 0.018;
      pl(bibLine, [at(-hw, v), at(-hw * 0.48, v - 0.038)], ok, 0, 2);
      pl(bibLine, [at(hw, v), at(hw * 0.48, v - 0.038)], ok, 0, 2);
    }
    pl(bibLine, [at(-0.022, 0.36), at(0, 0.295), at(0.024, 0.36)], ok, 0, 2);
    // under-chin collar shadow so head separates crisply from chest ruff
    const chinSh = new Path2D();
    pl(chinSh, [at(-0.115, 0.645), at(-0.05, 0.618), at(0.03, 0.616), at(0.11, 0.642)], ok, 0, 4);
    ST(c, bibLine, O.ink2, al * 0.58, lw * 0.46);
    ST(c, chinSh, O.ink, al * 0.45, lw * 0.56);

    // Body, ears, and head ink contours
    pl(P, bodyC, ok, 1, 3);
    pl(P, earL, ok, 0, 3);
    pl(P, earR, ok, 0, 3);
    pl(P, headC, ok, 1, 3);
    ST(c, P, O.ink, al, lw * 0.94);

    // 3. Draw plush ringed tail cleanly over lower body
    const tailFill = new Path2D(),
      tailOut = new Path2D(),
      tailRing = new Path2D(),
      tailTick = new Path2D();
    polyPath(tailFill, tailPts);
    FL(c, tailFill, O.paper, al);
    pl(tailOut, tailPts, ok, 1, 3);
    for (let m = 2; m < 19; m += 2) {
      const [u, v, rad] = tc[m];
      if (m % 4 === 0)
        pl(tailRing, [at(u - 0.01, v + rad * 0.72), at(u + 0.008, v + rad * 0.05), at(u + 0.02, v - rad * 0.68)], ok, 0, 2);
      else pl(tailTick, [at(u - 0.028, v + rad * 0.12), at(u + 0.03, v - rad * 0.05)], ok, 0, 2);
    }
    ST(c, tailTick, O.ink2, al * 0.55, lw * 0.45);
    ST(c, tailRing, O.ink, al * 0.68, lw * 0.56);
    ST(c, tailOut, O.ink, al, lw * 0.9);

    // 4. Neat white front paws resting together behind the tail tip
    const pawFill = new Path2D(),
      pawOut = new Path2D(),
      pawToe = new Path2D();
    for (const s of [-0.072, 0.072]) {
      const [px, py] = at(s, 0.036);
      pawFill.moveTo(px + z * 0.056, py);
      pawFill.ellipse(px, py, z * 0.056, z * 0.038, 0, 0, TAU);
      pl(
        pawOut,
        [
          at(s - 0.054, 0.028),
          at(s - 0.048, 0.068),
          at(s, 0.082),
          at(s + 0.048, 0.068),
          at(s + 0.054, 0.028),
          at(s + 0.032, 0.012),
          at(s - 0.032, 0.012),
        ],
        ok,
        1,
        3,
      );
      pl(pawToe, [at(s - 0.018, 0.016), at(s - 0.016, 0.048)], ok, 0, 2);
      pl(pawToe, [at(s + 0.018, 0.016), at(s + 0.016, 0.048)], ok, 0, 2);
    }
    FL(c, pawFill, O.paper, al);
    ST(c, pawToe, O.ink, al * 0.68, lw * 0.5);
    ST(c, pawOut, O.ink, al, lw * 0.85);

    // 5. Expressive face: almond amber eyes, sculpted nose, plump muzzle, sweeping whiskers
    const fc = new Path2D(),
      fcSoft = new Path2D(),
      eyIris = new Path2D(),
      eyDark = new Path2D(),
      eyGlint = new Path2D(),
      noseFill = new Path2D();
    for (const s of [-1, 1]) {
      const ex = s * 0.095,
        ey = 0.785;
      pl(fcSoft, [at(ex - s * 0.045, ey + 0.036), at(ex, ey + 0.045), at(ex + s * 0.042, ey + 0.028)], ok, 0, 2);
      const [ix, iy] = at(ex, ey);
      eyIris.moveTo(ix + z * 0.026, iy);
      eyIris.ellipse(ix, iy, z * 0.026, z * 0.022, s * -0.14, 0, TAU);
      eyDark.moveTo(ix + z * 0.008, iy);
      eyDark.ellipse(ix, iy, z * 0.008, z * 0.018, 0, 0, TAU);
      if (ok(ix - z * 0.009, iy - z * 0.009, 1)) dot(eyGlint, ix - z * 0.009, iy - z * 0.009, Math.max(0.55, z * 0.0075));
      pl(
        fc,
        [
          at(ex - s * 0.04, ey - 0.002),
          at(ex - s * 0.015, ey + 0.024),
          at(ex + s * 0.02, ey + 0.024),
          at(ex + s * 0.044, ey + 0.006),
        ],
        ok,
        0,
        3,
      );
      pl(fcSoft, [at(ex - s * 0.034, ey - 0.005), at(ex, ey - 0.021), at(ex + s * 0.034, ey - 0.002)], ok, 0, 2);
      pl(fcSoft, [at(s * 0.042, 0.78), at(s * 0.028, 0.735)], ok, 0, 2);
      const wh = [
        [
          [s * 0.068, 0.716],
          [s * 0.165, 0.735],
          [s * 0.278, 0.718],
        ],
        [
          [s * 0.07, 0.702],
          [s * 0.175, 0.7],
          [s * 0.29, 0.668],
        ],
        [
          [s * 0.064, 0.688],
          [s * 0.16, 0.668],
          [s * 0.258, 0.625],
        ],
        [
          [s * 0.09, 0.835],
          [s * 0.135, 0.885],
          [s * 0.18, 0.905],
        ],
      ];
      for (const pts of wh) pl(fcSoft, pts.map(([u, v]) => at(u, v)), ok, 0, 3);
    }
    const nosePts = [
      [-0.024, 0.728],
      [0.024, 0.728],
      [0.014, 0.712],
      [0, 0.705],
      [-0.014, 0.712],
    ].map(([u, v]) => at(u, v));
    polyPath(noseFill, nosePts);
    pl(fc, nosePts, ok, 1, 2);
    pl(fc, [at(0, 0.705), at(0, 0.689)], ok, 0, 2);
    pl(
      fc,
      [at(-0.044, 0.678), at(-0.024, 0.672), at(0, 0.689), at(0.024, 0.672), at(0.044, 0.678)],
      ok,
      0,
      2,
    );

    ST(c, fcSoft, O.ink2, al * 0.62, lw * 0.45);
    FL(c, noseFill, O.acc, al * 0.55);
    FL(c, eyIris, O.acc, al * 0.92);
    FL(c, eyDark, O.ink, al);
    FL(c, eyGlint, O.paper, al * 0.95);
    ST(c, fc, O.ink, al, lw * 0.8);
  }

  /* ======================= A MAN CALLED OTTO ======================= */
  /* i. the Bellevue cul-de-sac in snow: attached patio homes with garages, the shovel in the bank,
      boot-prints of his daily rounds, and the long-haired grey-and-white stray sitting in front (as on the poster) */
  function rounds(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.5,
      ah = 1.22,
      pc = place(O, aw, ah, Math.min(S * 1.25, w * 0.25), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    // airy etched winter clouds drifting gently above the neighborhood
    const cg = sm(a * 1.6 - 0.1);
    etchCloud(c, O, ...G.X(1.12 - d * 0.12, 0.2), U * 0.88, U * 0.19, 13, cg * ga * 0.95, lw);
    etchCloud(c, O, ...G.X(2.04 - d * 0.18, 0.14), U * 0.56, U * 0.13, 29, cg * ga * 0.82, lw);
    c.globalAlpha = 1;
    const yG = 0.95;

    // distant bare deciduous trees & snow-dusted evergreens behind the back row
    const gb = sm(a * 2 - 0.25);
    G.dy = (1 - gb) * U * 0.1;
    const btree = new Path2D();
    const drawTwigTree = (u, v0, ht, seed) => {
      const top = v0 - ht;
      G.L(btree, u, v0, u + (R(seed, 1) - 0.5) * 0.02, top + ht * 0.2);
      for (let m = 0; m < 5; m++) {
        const s = m % 2 ? 1 : -1,
          yy = top + ht * (0.18 + m * 0.12),
          ln = ht * (0.18 + 0.16 * R(m, seed));
        G.L(btree, u, yy, u + s * ln * 0.72, yy - ln * 0.55);
        G.L(btree, u + s * ln * 0.38, yy - ln * 0.29, u + s * ln * 0.62, yy - ln * 0.7);
      }
    };
    const pine = (u, v0, ht, wd) => {
      for (let tier = 0; tier < 3; tier++) {
        const t = tier / 3,
          y1 = v0 - ht * (0.28 + t * 0.52),
          y2 = y1 - ht * (0.34 - t * 0.06),
          hw = wd * (0.52 - t * 0.14);
        G.poly(
          btree,
          [
            [u - hw, y1],
            [u, y2],
            [u + hw, y1],
          ],
          0,
        );
      }
    };
    drawTwigTree(0.76, 0.56, 0.26, 41);
    drawTwigTree(1.96, 0.56, 0.28, 53);
    pine(1.22, 0.56, 0.26, 0.16);
    pine(2.38, 0.56, 0.23, 0.14);
    ST(c, btree, O.ink2, ga * gb * 0.42, lw * 0.5);

    // back row: smaller attached patio homes across the bowl of the cul-de-sac
    const back = new Path2D(),
      backF = new Path2D(),
      backSh = new Path2D(),
      bfill = new Path2D(),
      bsnow = new Path2D(),
      bs = [];
    for (let k = 0; k < 6; k++) {
      const u0 = 0.62 + k * 0.29,
        uw = 0.29,
        base = 0.6,
        wh = 0.135,
        rr = 0.072,
        mx = u0 + uw / 2;
      G.shape(bfill, [
        [u0, base],
        [u0, base - wh],
        [mx, base - wh - rr],
        [u0 + uw, base - wh],
        [u0 + uw, base],
      ]);
      // tiny roof vent / chimney
      if (k === 1 || k === 4) {
        G.rect(backF, u0 + uw * 0.22, base - wh - rr * 0.9, 0.025, rr * 0.55);
      }
      // clapboard siding hints
      for (let v = base - wh + 0.028; v < base - 0.01; v += 0.032) G.L(backSh, u0, v, u0 + uw, v);
      G.poly(
        back,
        [
          [u0, base],
          [u0, base - wh],
          [u0 + uw, base - wh],
          [u0 + uw, base],
        ],
        0,
      );
      G.poly(
        back,
        [
          [u0 - 0.016, base - wh + 0.005],
          [mx, base - wh - rr],
          [u0 + uw + 0.016, base - wh + 0.005],
        ],
        0,
      );
      // gable vent dot
      G.arc(backF, mx, base - wh - rr * 0.4, 0.011);
      // recessed garage & window
      const gx = u0 + uw * 0.49,
        gw = uw * 0.41,
        gh = wh * 0.72;
      G.rect(backF, gx, base - gh, gw, gh);
      G.L(backSh, gx, base - gh * 0.5, gx + gw, base - gh * 0.5);
      G.rect(backF, u0 + uw * 0.12, base - wh * 0.7, uw * 0.22, wh * 0.32);
      // rounded snow cap on back gables (no jagged V-notch)
      bs.push([
        [u0 - 0.024, base - wh + 0.006],
        [mx, base - wh - rr - 0.016],
        [u0 + uw + 0.024, base - wh + 0.006],
        [u0 + uw + 0.012, base - wh + 0.018],
        [mx + 0.01, base - wh - rr + 0.004],
        [mx - 0.01, base - wh - rr + 0.004],
        [u0 - 0.012, base - wh + 0.018],
      ]);
      // subtle shaded right eave under-shadow
      G.L(backSh, mx, base - wh - rr + 0.004, u0 + uw + 0.014, base - wh + 0.016);
    }
    FL(c, bfill, O.paper, ga * gb);
    ST(c, backSh, O.ink2, ga * gb * 0.32, lw * 0.42);
    ST(c, backF, O.ink, ga * gb * 0.48, lw * 0.48);
    ST(c, back, O.ink, ga * gb * 0.72, lw * 0.72);
    for (const s of bs) G.shape(bsnow, s);
    FL(c, bsnow, O.paper, ga * gb);
    const bo = new Path2D();
    for (const s of bs) G.poly(bo, s, 1);
    ST(c, bo, O.ink, ga * gb * 0.58, lw * 0.58);

    // front row: three attached patio homes with clapboard siding, paneled garages, porch awnings & warm lit window
    const fr = new Path2D(),
      fine = new Path2D(),
      shF = new Path2D(),
      ffill = new Path2D(),
      snow = [],
      lit = [];
    const gf = sm(a * 2.1 - 0.4);
    G.dy = (1 - gf) * U * 0.12;
    for (let k = 0; k < 3; k++) {
      const u0 = 0.72 + k * 0.56,
        uw = 0.56,
        wh = 0.26,
        rr = 0.145,
        mx = u0 + uw / 2,
        top = yG - wh;
      G.shape(ffill, [
        [u0, yG],
        [u0, top],
        [mx, top - rr],
        [u0 + uw, top],
        [u0 + uw, yG],
      ]);
      // small chimney stack with snow hat on units 0 & 2
      if (k !== 1) {
        const cx = u0 + uw * (k === 0 ? 0.22 : 0.78),
          cy0 = top - rr * 0.52;
        G.rect(fr, cx - 0.02, cy0 - 0.058, 0.04, 0.068);
        G.L(shF, cx + 0.008, cy0 - 0.058, cx + 0.008, cy0 + 0.005);
        G.L(fr, cx - 0.026, cy0 - 0.058, cx + 0.026, cy0 - 0.058);
        snow.push([
          [cx - 0.027, cy0 - 0.058],
          [cx - 0.015, cy0 - 0.07],
          [cx + 0.015, cy0 - 0.07],
          [cx + 0.027, cy0 - 0.058],
        ]);
      }
      // fine horizontal clapboard siding
      for (let v = top + 0.026; v < yG - 0.006; v += 0.024) G.L(fine, u0 + 0.01, v, u0 + uw - 0.01, v);
      // gable siding lines clipped cleanly to triangle
      for (let m = 1; m <= 4; m++) {
        const f = m / 5,
          v = top - rr * (1 - f);
        G.L(fine, mx - (uw / 2) * f + 0.01, v, mx + (uw / 2) * f - 0.01, v);
      }
      // crisp corner boards & dividing party wall trim
      G.L(fine, u0 + 0.014, top, u0 + 0.014, yG);
      G.L(fine, u0 + uw - 0.014, top, u0 + uw - 0.014, yG);
      // downspout on dividing line
      if (k > 0) G.L(fr, u0, top + 0.018, u0, yG - 0.005);
      // main facade outline
      G.poly(
        fr,
        [
          [u0, yG],
          [u0, top],
          [u0 + uw, top],
          [u0 + uw, yG],
        ],
        0,
      );
      G.poly(
        fr,
        [
          [u0 - 0.032, top + 0.014],
          [mx, top - rr],
          [u0 + uw + 0.032, top + 0.014],
        ],
        0,
      );
      // under-eave shadow band along the gable soffit
      G.L(shF, u0 - 0.022, top + 0.024, mx, top - rr + 0.016);
      G.L(shF, mx, top - rr + 0.016, u0 + uw + 0.022, top + 0.024);
      G.L(shF, u0 + 0.012, top + 0.014, u0 + uw - 0.012, top + 0.014);

      // sectional paneled garage door with top window lites
      const gx = u0 + uw * 0.45,
        gw = uw * 0.47,
        gh = wh * 0.74;
      G.rect(fr, gx, yG - gh, gw, gh);
      // top recessed lintel shadow
      G.L(shF, gx + 0.003, yG - gh + 0.007, gx + gw - 0.003, yG - gh + 0.007);
      // 4 horizontal door sections
      for (let m = 1; m < 4; m++) G.L(fr, gx, yG - gh + (gh * m) / 4, gx + gw, yG - gh + (gh * m) / 4);
      // top row of 4 small glass window lites
      const shRow = gh / 4;
      for (let m = 0; m < 4; m++) {
        const px = gx + (gw * m) / 4 + 0.008,
          pw = gw / 4 - 0.016;
        G.rect(fine, px, yG - gh + shRow * 0.25, pw, shRow * 0.5);
        G.L(shF, px + 0.003, yG - gh + shRow * 0.7, px + pw - 0.003, yG - gh + shRow * 0.3);
        // recessed raised-panel boxes in lower 3 rows
        for (let r = 1; r < 4; r++)
          G.rect(fine, px, yG - gh + shRow * (r + 0.22), pw, shRow * 0.56);
      }

      // front entry door with small snow-topped porch awning & stoop step
      const dx = u0 + uw * 0.068,
        dw = uw * 0.145,
        dh = wh * 0.74;
      G.rect(fr, dx, yG - dh, dw, dh);
      G.rect(fine, dx + dw * 0.18, yG - dh * 0.88, dw * 0.64, dh * 0.34);
      G.rect(fine, dx + dw * 0.18, yG - dh * 0.44, dw * 0.64, dh * 0.32);
      G.arc(fr, dx + dw * 0.79, yG - dh * 0.48, 0.0055);
      // awning over door
      G.poly(
        fr,
        [
          [dx - 0.018, yG - dh - 0.012],
          [dx + dw + 0.022, yG - dh - 0.012],
          [dx + dw + 0.014, yG - dh - 0.032],
          [dx - 0.01, yG - dh - 0.032],
        ],
        1,
      );
      G.L(shF, dx - 0.014, yG - dh - 0.004, dx + dw + 0.018, yG - dh - 0.004);
      // coach lantern dot (echo of O.acc on middle house)
      const lx = dx + dw + 0.022,
        ly = yG - dh * 0.64;
      G.rect(fine, lx - 0.006, ly - 0.009, 0.012, 0.018);

      // front window metadata (middle house warmly lit)
      const wx = u0 + uw * 0.258,
        wy = yG - wh * 0.66,
        ww = uw * 0.145,
        whh = wh * 0.36;
      lit.push([wx, wy, ww, whh, k === 1, lx, ly]);

      // round gable louver with horizontal slats
      const lvR = 0.026,
        lvY = top - rr * 0.42;
      G.arc(fr, mx, lvY, lvR);
      G.arc(fine, mx, lvY, lvR * 0.78);
      for (let s = -0.6; s <= 0.61; s += 0.4) {
        const yy = lvY + lvR * 0.78 * s,
          hh = Math.sqrt(Math.max(0, 1 - s * s)) * lvR * 0.78;
        G.L(fine, mx - hh, yy, mx + hh, yy);
      }

      // smooth convex snow blanket on gable roof (thicker rounded eaves, subtle overhang)
      snow.push([
        [u0 - 0.048, top + 0.012],
        [mx - uw * 0.22, top - rr * 0.56],
        [mx, top - rr - 0.032],
        [mx + uw * 0.22, top - rr * 0.56],
        [u0 + uw + 0.048, top + 0.012],
        [u0 + uw + 0.034, top + 0.032],
        [mx + uw * 0.2, top - rr * 0.35],
        [mx, top - rr - 0.004],
        [mx - uw * 0.2, top - rr * 0.35],
        [u0 - 0.034, top + 0.032],
      ]);
      // tiny whisper-thin icicles along left eave overhang
      if (k === 0 || k === 2) {
        G.L(shF, u0 - 0.028, top + 0.032, u0 - 0.028, top + 0.056);
        G.L(shF, u0 - 0.016, top + 0.032, u0 - 0.016, top + 0.048);
      }
    }
    FL(c, ffill, O.paper, ga * gf);
    ST(c, fine, O.ink, ga * gf * 0.34, lw * 0.42);
    ST(c, shF, O.ink2, ga * gf * 0.48, lw * 0.52);

    // Draw windows (warm layered O.acc glow + parted curtains on middle unit!)
    for (const [u, v, ww, hh, on, lx, ly] of lit) {
      const P = new Path2D();
      G.shape(P, [
        [u, v],
        [u + ww, v],
        [u + ww, v + hh],
        [u, v + hh],
      ]);
      FL(c, P, O.paper, ga * gf);
      if (on) {
        FL(c, P, O.acc, ga * gf * 0.52);
        // subtle soft inner glow on window pane & coach lamp echo
        const lamp = new Path2D();
        const [lpx, lpy] = G.X(lx, ly);
        if (ok(lpx, lpy, 3)) dot(lamp, lpx, lpy, Math.max(1.2, U * 0.009));
        FL(c, lamp, O.acc, ga * gf * 0.85);
        // parted curtain drapes framed inside lit window
        const ct = new Path2D();
        G.cv(ct, 10, (t) => [u + ww * (0.34 - 0.16 * Math.sin(t * PI * 0.5)), v + hh * t]);
        G.cv(ct, 10, (t) => [u + ww * (0.66 + 0.16 * Math.sin(t * PI * 0.5)), v + hh * t]);
        ST(c, ct, O.ink, ga * gf * 0.48, lw * 0.48);
        // delicate warm light reflection spilling on the snowbank beneath
        const spill = new Path2D();
        G.shape(spill, [
          [u - 0.01, yG + 0.01],
          [u + ww + 0.01, yG + 0.01],
          [u + ww + 0.045, yG + 0.068],
          [u - 0.045, yG + 0.068],
        ]);
        FL(c, spill, O.acc, ga * gf * 0.14);
      } else {
        // faint diagonal window glass glint
        const gl = new Path2D();
        G.L(gl, u + ww * 0.15, v + hh * 0.38, u + ww * 0.42, v + hh * 0.1);
        G.L(gl, u + ww * 0.58, v + hh * 0.85, u + ww * 0.86, v + hh * 0.54);
        ST(c, gl, O.ink2, ga * gf * 0.35, lw * 0.4);
      }
      G.rect(fr, u, v, ww, hh);
      G.L(fr, u + ww / 2, v, u + ww / 2, v + hh);
      G.L(fr, u, v + hh / 2, u + ww, v + hh / 2);
      // sill line with tiny snow puff
      G.L(fr, u - 0.008, v + hh + 0.006, u + ww + 0.008, v + hh + 0.006);
    }
    ST(c, fr, O.ink, ga * gf, lw * 0.92);

    // Snow blankets & chimney hats with subtle ridge contour shading
    const sn = new Path2D(),
      so = new Path2D();
    for (const s of snow) {
      G.shape(sn, s);
      G.poly(so, s, 1);
    }
    FL(c, sn, O.paper, ga * gf);
    ST(c, so, O.ink, ga * gf * 0.78, lw * 0.74);

    // Trimmed snow-dusted foundation shrubs between front doors and garages
    const shFill = new Path2D(),
      shLine = new Path2D();
    for (let k = 0; k < 3; k++) {
      const su = 0.72 + k * 0.56 + 0.56 * 0.34,
        sr = 0.036;
      const pts = [];
      for (let m = 0; m <= 12; m++) {
        const an = PI + (m / 12) * PI;
        pts.push([su + Math.cos(an) * sr * 1.15, yG + 0.01 + Math.sin(an) * sr * 0.85]);
      }
      G.shape(shFill, pts);
      G.poly(shLine, pts, 0);
      G.L(shLine, su - sr * 0.4, yG - 0.002, su - sr * 0.2, yG - 0.018);
      G.L(shLine, su + sr * 0.25, yG - 0.002, su + sr * 0.45, yG - 0.016);
    }
    FL(c, shFill, O.paper, ga * gf);
    ST(c, shLine, O.ink, ga * gf * 0.68, lw * 0.58);
    G.dy = 0;

    // Snowbank, cleared driveways with side berms, and double-line turning-circle curb
    const gr = new Path2D(),
      gfine = new Path2D(),
      gsh = new Path2D();
    G.cv(gr, 140, (t) => {
      const u = 0.48 + t * 1.98,
        inDrive = [0, 1, 2].some((k) => {
          const gx = 0.72 + k * 0.56 + 0.56 * 0.45;
          return u > gx && u < gx + 0.265;
        });
      return inDrive ? null : [u, yG + 0.022 - 0.024 * Math.abs(Math.sin(u * 8.5))];
    });
    for (const k of [0, 1, 2]) {
      const gx = 0.72 + k * 0.56 + 0.56 * 0.45;
      // plowed driveway edges
      G.L(gr, gx, yG, gx - 0.045, yG + 0.148);
      G.L(gr, gx + 0.265, yG, gx + 0.305, yG + 0.148);
      // subtle asphalt/concrete cross-joints & edge snow shadow hatching
      G.L(gfine, gx - 0.022, yG + 0.072, gx + 0.285, yG + 0.072);
      for (let m = 0; m < 4; m++) {
        const f = 0.14 + m * 0.22;
        G.L(gsh, gx + 0.265 + 0.04 * f, yG + 0.148 * f, gx + 0.305 + 0.04 * f, yG + 0.148 * f - 0.008);
      }
    }
    // turning-circle concrete curb with top and bottom edges
    G.cv(gr, 120, (t) => {
      const an = PI * (1.03 + t * 0.94);
      return [1.52 + Math.cos(an) * 1.08, 1.225 + Math.sin(an) * 0.095];
    });
    G.cv(gfine, 120, (t) => {
      const an = PI * (1.05 + t * 0.9);
      return [1.52 + Math.cos(an) * 1.05, 1.225 + Math.sin(an) * 0.074];
    });
    // subtle vertical curb face ticks
    for (let m = 0; m < 18; m++) {
      const t = 0.08 + (m / 17) * 0.84,
        an = PI * (1.05 + t * 0.9);
      G.L(
        gsh,
        1.52 + Math.cos(an) * 1.05,
        1.225 + Math.sin(an) * 0.074,
        1.52 + Math.cos(an) * 1.08,
        1.225 + Math.sin(an) * 0.095,
      );
    }
    ST(c, gsh, O.ink2, ga * 0.42, lw * 0.48);
    ST(c, gfine, O.ink, ga * 0.42, lw * 0.5);
    ST(c, gr, O.ink, ga * 0.82, lw * 0.82);

    // Snow shovel planted firmly in the snowbank beside the first garage
    const sg = sm(a * 2.4 - 1);
    if (sg > 0.01) {
      const sv = new Path2D(),
        svf = new Path2D(),
        svFill = new Path2D(),
        svSh = new Path2D();
      const u0 = 0.645,
        v0 = yG + 0.025,
        an = -0.2;
      const X2 = (s, t) => [u0 + Math.sin(an) * -s + Math.cos(an) * t, v0 - Math.cos(an) * s + Math.sin(an) * t];
      // subtle cast shadow on snowbank
      G.L(svSh, u0 + 0.015, v0 + 0.008, u0 + 0.14, v0 + 0.032);
      // blade scoop buried at base
      const bladePts = [
        X2(0.095, -0.068),
        X2(0.025, -0.072),
        X2(-0.022, -0.066),
        X2(-0.022, 0.066),
        X2(0.025, 0.072),
        X2(0.095, 0.068),
        X2(0.082, 0),
      ];
      G.shape(svFill, bladePts);
      FL(c, svFill, O.paper, ga * sg);
      G.poly(sv, bladePts, 1);
      // blade ribs & socket collar
      G.poly(svf, [X2(0.08, -0.036), X2(0.01, -0.036)], 0);
      G.poly(svf, [X2(0.08, 0.036), X2(0.01, 0.036)], 0);
      G.poly(sv, [X2(0.082, -0.013), X2(0.118, -0.01), X2(0.118, 0.01), X2(0.082, 0.013)], 1);
      // wooden shaft
      G.poly(sv, [X2(0.118, -0.0065), X2(0.365, -0.0065)], 0);
      G.poly(sv, [X2(0.118, 0.0065), X2(0.365, 0.0065)], 0);
      // D-grip handle with open hole
      const dOuter = [
          X2(0.365, -0.007),
          X2(0.382, -0.028),
          X2(0.432, -0.028),
          X2(0.432, 0.028),
          X2(0.382, 0.028),
          X2(0.365, 0.007),
        ],
        dInner = [X2(0.39, -0.016), X2(0.414, -0.016), X2(0.414, 0.016), X2(0.39, 0.016)];
      G.poly(sv, dOuter, 0);
      G.poly(sv, dInner, 1);
      // small snow mound banked across the buried bottom blade lip
      const mound = new Path2D();
      G.cv(mound, 14, (t) => [u0 - 0.085 + t * 0.17, v0 + 0.014 - 0.022 * Math.sin(t * PI)]);
      mound.closePath();
      FL(c, mound, O.paper, ga * sg);
      ST(c, mound, O.ink, ga * sg * 0.72, lw * 0.65);
      ST(c, svSh, O.ink2, ga * sg * 0.38, lw * 0.7);
      ST(c, svf, O.ink2, ga * sg * 0.52, lw * 0.48);
      ST(c, sv, O.ink, ga * sg, lw * 0.88);
    }

    // Otto's daily rounds: paired boot-prints (sole + separated heel) curving along the curb walk
    const fp = new Path2D(),
      fpSh = new Path2D(),
      nf = 17;
    for (let k = 0; k < nf; k++) {
      if (k / nf > sm(a * 1.5 - 0.3)) break;
      const side = k % 2 ? 1 : -1,
        u = 0.62 + k * 0.105,
        v = yG + 0.082 + side * 0.014 - 0.016 * Math.sin(((u - 0.62) / 1.7) * PI),
        [x, y] = G.X(u, v),
        s = U * 0.01;
      if (ok(x, y, s * 2.5)) {
        // rounded front sole
        fp.moveTo(x + s * 1.05, y);
        fp.ellipse(x + s * 0.42, y, s * 0.64, s * 0.36, side * 0.08, 0, TAU);
        // separated heel
        fp.moveTo(x - s * 0.25, y);
        fp.ellipse(x - s * 0.52, y, s * 0.28, s * 0.3, side * 0.08, 0, TAU);
        // subtle recessed lip line on upper-left edge
        seg(fpSh, x - s * 0.75, y - s * 0.18, x + s * 0.85, y - s * 0.2, ok, 0, 2);
      }
    }
    FL(c, fp, O.ink2, ga * 0.22);
    ST(c, fpSh, O.ink2, ga * 0.45, lw * 0.42);

    // The long-haired stray cat seated firmly bottom-left
    const ca = sm(a * 2.2 - 1);
    if (ca > 0.01) longcat(c, O, ...G.X(0.32, 1.19), U * 0.52, ga * ca, lw);

    // sparse airy snowflakes above the cul-de-sac
    const [sx0, sy0] = G.X(0.08, -0.04),
      [sx1, sy1] = G.X(aw + 0.04, yG);
    flakes(c, O, sx0, sy0, sx1, sy1, Math.round(38 * ga), 121, O.ink2, ga * 0.46);
    c.globalAlpha = 1;
  }

  /* ii. the station platform where he met Sonya: tracks to the vanishing point, canopy posts, a train light far off,
       the book she dropped lying open, and the 1964 quarter he kept as change */

  /* ======================= ETERNAL SUNSHINE ======================= */
  /* i. on the frozen river at night, seen from above: two figures on their backs holding hands beside a long crack,
       subtle frost, clear-ice depth and reflected pinpoints */
  function figTop(c, O, G, u0, v0, L, an, isClem, ga, lw) {
    const cs = Math.cos(an),
      sn = Math.sin(an),
      X = (s, t) => G.X(u0 + (s * cs - t * sn) * L, v0 + (s * sn + t * cs) * L),
      ok = O.ok;
    const polyPath = (Q, pts) => {
      pts.forEach((q, k) => (k ? Q.lineTo(q[0], q[1]) : Q.moveTo(q[0], q[1])));
      Q.closePath();
    };
    const shFill = new Path2D(),
      shLine = new Path2D(),
      fill = new Path2D(),
      P = new Path2D(),
      F = new Path2D(),
      H = new Path2D(),
      A = new Path2D(),
      AF = new Path2D();

    // Rounded anatomical winter silhouette coordinates (s = lateral, t = head-to-boot)
    const coat = isClem
      ? [
          [-0.068, 0.105],
          [-0.125, 0.132],
          [-0.148, 0.195],
          [-0.142, 0.34],
          [-0.15, 0.455],
          [-0.118, 0.492],
          [0.118, 0.492],
          [0.15, 0.455],
          [0.142, 0.34],
          [0.148, 0.195],
          [0.125, 0.132],
          [0.068, 0.105],
        ]
      : [
          [-0.065, 0.105],
          [-0.132, 0.13],
          [-0.152, 0.188],
          [-0.14, 0.35],
          [-0.138, 0.495],
          [-0.11, 0.525],
          [0.11, 0.525],
          [0.138, 0.495],
          [0.14, 0.35],
          [0.152, 0.188],
          [0.132, 0.13],
          [0.065, 0.105],
        ];
    const legL = isClem
      ? [
          [-0.102, 0.48],
          [-0.112, 0.65],
          [-0.104, 0.84],
          [-0.036, 0.845],
          [-0.016, 0.66],
          [-0.006, 0.48],
        ]
      : [
          [-0.104, 0.51],
          [-0.108, 0.68],
          [-0.095, 0.86],
          [-0.028, 0.86],
          [-0.014, 0.67],
          [-0.004, 0.51],
        ];
    const legR = isClem
      ? [
          [0.006, 0.48],
          [0.016, 0.66],
          [0.036, 0.845],
          [0.104, 0.84],
          [0.112, 0.65],
          [0.102, 0.48],
        ]
      : [
          [0.004, 0.51],
          [0.014, 0.67],
          [0.028, 0.86],
          [0.095, 0.86],
          [0.108, 0.68],
          [0.104, 0.51],
        ];
    // Outer resting arms (tucked naturally against hip/ice)
    const outerArm = isClem
      ? [
          [-0.142, 0.16],
          [-0.195, 0.25],
          [-0.21, 0.375],
          [-0.198, 0.445],
          [-0.158, 0.442],
          [-0.162, 0.365],
          [-0.144, 0.275],
          [-0.125, 0.205],
        ]
      : [
          [0.142, 0.16],
          [0.192, 0.255],
          [0.202, 0.38],
          [0.188, 0.452],
          [0.148, 0.448],
          [0.155, 0.368],
          [0.138, 0.275],
          [0.124, 0.205],
        ];
    // Inner reaching arms angled softly across toward their partner
    const innerArm = isClem
      ? [
          [0.128, 0.175],
          [0.178, 0.26],
          [0.215, 0.35],
          [0.228, 0.39],
          [0.186, 0.405],
          [0.16, 0.358],
          [0.126, 0.278],
          [0.115, 0.23],
        ]
      : [
          [-0.128, 0.175],
          [-0.18, 0.262],
          [-0.215, 0.348],
          [-0.228, 0.388],
          [-0.186, 0.404],
          [-0.16, 0.356],
          [-0.126, 0.275],
          [-0.115, 0.23],
        ];

    // 1. Contact shadow anchoring the figure onto the ice (offset gently down-right)
    const addSh = (pts) => polyPath(shFill, pts.map(([s, t]) => X(s + 0.025, t + 0.028)));
    addSh(coat);
    addSh(legL);
    addSh(legR);
    addSh(outerArm);
    addSh(innerArm);
    FL(c, shFill, O.ink, ga * 0.13);
    for (let m = 0; m < 10; m++) {
      const t = 0.18 + m * 0.068;
      pl(shLine, [X(0.11, t), X(0.175, t + 0.03)], ok, 0, 2);
    }
    ST(c, shLine, O.ink2, ga * 0.32, lw * 0.45);

    // 2. Clementine's flowing windswept orange hair fanned out on the ice BELOW her head
    const [hx, hy] = X(0, 0.042),
      hr = L * G.U * 0.062;
    if (isClem) {
      const locks = [
        [-0.145, -0.02, -0.105, -0.06, -0.045, 0.015],
        [-0.158, 0.035, -0.118, -0.012, -0.055, 0.045],
        [-0.128, -0.078, -0.078, -0.092, -0.022, -0.01],
        [-0.072, -0.112, -0.018, -0.102, 0.012, -0.012],
        [0.0, -0.118, 0.048, -0.098, 0.032, -0.01],
        [0.064, -0.1, 0.098, -0.062, 0.052, -0.005],
        [0.102, -0.042, 0.118, 0.005, 0.058, 0.025],
        [0.088, 0.045, 0.112, 0.078, 0.045, 0.07],
        [-0.12, 0.085, -0.098, 0.122, -0.042, 0.092],
      ];
      for (const [x1, y1, x2, y2, xb, yb] of locks) {
        const p0 = X(xb, yb),
          p1 = X(x1, y1),
          p2 = X(x2, y2),
          pm = X((x1 + x2) * 0.5, (y1 + y2) * 0.5 + 0.012);
        polyPath(AF, [p0, p1, pm, p2]);
        pl(A, [p0, p1, pm, p2], ok, 0, 3);
      }
      // soft halo cushion of vivid orange hair tucked around crown
      const hairBase = [];
      for (let m = 0; m < 28; m++) {
        const aa = (m / 28) * TAU,
          rr = 1.0 + 0.18 * Math.sin(aa * 5 + 0.6) + 0.1 * Math.cos(aa * 9);
        hairBase.push(X(Math.cos(aa) * 0.095 * rr - 0.018, 0.028 + Math.sin(aa) * 0.082 * rr));
      }
      polyPath(AF, hairBase);
      FL(c, AF, O.acc, ga * 0.72);
      ST(c, A, O.acc, ga * 0.92, lw * 0.65);
    }

    // 3. Trailing scarf tail echoing O.acc on Clementine, muted ink2 on Joel
    if (isClem) {
      const scPts = [
        [-0.075, 0.118],
        [-0.15, 0.092],
        [-0.228, 0.11],
        [-0.258, 0.132],
        [-0.232, 0.158],
        [-0.145, 0.138],
        [-0.068, 0.145],
      ].map(([s, t]) => X(s, t));
      const scFill = new Path2D();
      polyPath(scFill, scPts);
      FL(c, scFill, O.acc, ga * 0.58);
      pl(P, scPts, ok, 1, 3);
      pl(F, [X(-0.242, 0.122), X(-0.268, 0.128)], ok, 0, 2);
      pl(F, [X(-0.236, 0.142), X(-0.262, 0.15)], ok, 0, 2);
    }

    // 4. Fill clothing shapes cleanly with O.paper
    const addGarment = (pts) => {
      const sp = pts.map(([s, t]) => X(s, t));
      polyPath(fill, sp);
      pl(P, sp, ok, 1, 3);
    };
    addGarment(legL);
    addGarment(legR);
    addGarment(outerArm);
    addGarment(innerArm);
    addGarment(coat);

    // Winter boots splayed slightly naturally outward
    for (const side of [-1, 1]) {
      const bt = isClem ? 0.885 : 0.905,
        [bx, by] = X(side * 0.072, bt),
        rx = L * G.U * 0.036,
        ry = L * G.U * 0.056,
        tilt = an + side * 0.24;
      fill.moveTo(bx + rx, by);
      fill.ellipse(bx, by, rx, ry, tilt, 0, TAU);
      trace(
        P,
        20,
        (t) => {
          const aa = t * TAU,
            ct = Math.cos(tilt),
            st = Math.sin(tilt),
            ex = Math.cos(aa) * rx,
            ey = Math.sin(aa) * ry;
          return [bx + ex * ct - ey * st, by + ex * st + ey * ct];
        },
        ok,
        0,
      );
      // boot lace / welt tick
      pl(F, [X(side * 0.056, bt - 0.025), X(side * 0.088, bt - 0.025)], ok, 0, 2);
      pl(F, [X(side * 0.058, bt - 0.008), X(side * 0.086, bt - 0.008)], ok, 0, 2);
    }

    // Head circle
    fill.moveTo(hx + hr, hy);
    fill.arc(hx, hy, hr, 0, TAU);
    FL(c, fill, O.paper, ga);

    // Head contour
    trace(P, 28, (t) => [hx + Math.cos(t * TAU) * hr, hy + Math.sin(t * TAU) * hr], ok, 0);

    // Subtle anonymous resting profile (closed lashes / soft brow hint, NO likeness)
    const faceDir = isClem ? 1 : -1;
    pl(F, [X(faceDir * 0.015, 0.036), X(faceDir * 0.032, 0.032)], ok, 0, 2);
    pl(F, [X(faceDir * 0.022, 0.056), X(faceDir * 0.036, 0.052)], ok, 0, 2);

    // Clothing seams, quilting, lapels & material hatching
    if (isClem) {
      // Clementine's puffy quilted winter parka with gathered hood collar & horizontal baffle seams
      pl(F, [X(-0.088, 0.118), X(0, 0.155), X(0.088, 0.118)], ok, 0, 3);
      pl(F, [X(0, 0.155), X(0, 0.49)], ok, 0, 3);
      for (const tv of [0.22, 0.305, 0.39, 0.45]) {
        pl(H, [X(-0.142, tv), X(-0.008, tv + 0.008)], ok, 0, 3);
        pl(H, [X(0.008, tv + 0.008), X(0.142, tv)], ok, 0, 3);
      }
      // outer pocket flaps
      pl(F, [X(-0.115, 0.335), X(-0.052, 0.345)], ok, 0, 2);
      pl(F, [X(0.052, 0.345), X(0.115, 0.335)], ok, 0, 2);
      // subtle cuff stripe echo in O.acc on outer hand & mitten rim
      pl(A, [X(-0.198, 0.415), X(-0.16, 0.412)], ok, 0, 2);
      // trouser knee creases & shading
      pl(H, [X(-0.095, 0.65), X(-0.035, 0.635)], ok, 0, 2);
      pl(H, [X(0.035, 0.642), X(0.095, 0.66)], ok, 0, 2);
      pl(H, [X(-0.08, 0.56), X(-0.068, 0.8)], ok, 0, 2);
      pl(H, [X(0.072, 0.55), X(0.082, 0.8)], ok, 0, 2);
    } else {
      // Joel's tailored wool overcoat: wide notched lapels, double-breasted seam, directional wool hatching
      pl(F, [X(-0.065, 0.118), X(-0.092, 0.185), X(-0.032, 0.245), X(0, 0.175)], ok, 0, 3);
      pl(F, [X(0.065, 0.118), X(0.092, 0.185), X(0.032, 0.245), X(0, 0.175)], ok, 0, 3);
      pl(F, [X(0, 0.175), X(0, 0.52)], ok, 0, 3);
      // double-breasted buttons
      for (const bt of [0.275, 0.355]) {
        for (const bs of [-0.034, 0.022]) {
          const [bx, by] = X(bs, bt);
          if (ok(bx, by, 1.5)) dot(F, bx, by, Math.max(0.7, L * G.U * 0.008));
        }
      }
      // fine diagonal wool-texture hatching on shaded right flank & lower coat
      for (let m = 0; m < 10; m++) {
        const tv = 0.2 + m * 0.03;
        pl(H, [X(0.062, tv), X(0.132, tv + 0.024)], ok, 0, 2);
        if (m % 2 === 0) pl(H, [X(-0.128, tv + 0.015), X(-0.078, tv + 0.032)], ok, 0, 2);
      }
      // sleeve crease folds
      pl(H, [X(0.155, 0.27), X(0.19, 0.295)], ok, 0, 2);
      pl(H, [X(-0.155, 0.275), X(-0.188, 0.3)], ok, 0, 2);
      // trouser crease folds
      pl(H, [X(-0.088, 0.67), X(-0.032, 0.658)], ok, 0, 2);
      pl(H, [X(0.032, 0.665), X(0.09, 0.682)], ok, 0, 2);
      for (let m = 0; m < 5; m++) pl(H, [X(0.06, 0.56 + m * 0.055), X(0.094, 0.578 + m * 0.055)], ok, 0, 2);
    }

    // Hair on top of crown (Clem's wispy foreground bangs; Joel's tousled dark locks)
    const up = an - PI / 2;
    if (isClem) {
      // foreground swept fringe over her brow
      const bangs = [
        [
          [-0.055, 0.02],
          [-0.045, -0.028],
          [0.015, -0.038],
          [0.062, 0.004],
          [0.03, 0.008],
          [-0.015, -0.008],
        ],
      ];
      const bFill = new Path2D();
      for (const b of bangs) {
        const bp = b.map(([s, t]) => X(s, t));
        polyPath(bFill, bp);
        pl(A, bp, ok, 0, 3);
      }
      FL(c, bFill, O.acc, ga * 0.78);
      // delicate inner hair separation strokes
      for (let m = 0; m < 7; m++) {
        const aa = up - PI * 0.72 + (m / 6) * PI * 1.44,
          r0 = hr * 0.85,
          r1 = hr * (1.55 + 0.45 * R(m, 9));
        trace(
          A,
          8,
          (t) => {
            const rr = r0 + (r1 - r0) * t,
              an2 = aa + Math.sin(t * 2.8 + m) * 0.14;
            return [hx + Math.cos(an2) * rr, hy + Math.sin(an2) * rr];
          },
          ok,
          0,
        );
      }
    } else {
      // Joel's tousled dark hair cap (organic overlapping waves, no spiky spokes)
      const jHair = [];
      for (let m = 0; m <= 16; m++) {
        const t = m / 16,
          aa = up - PI * 0.62 + t * PI * 1.24,
          rr = hr * (1.06 + 0.12 * Math.sin(m * 1.9));
        jHair.push([hx + Math.cos(aa) * rr, hy + Math.sin(aa) * rr]);
      }
      const jBack = [
        [hx + Math.cos(up + PI * 0.62) * hr * 0.82, hy + Math.sin(up + PI * 0.62) * hr * 0.82],
        [hx + Math.cos(up) * hr * 0.45, hy + Math.sin(up) * hr * 0.45],
        [hx + Math.cos(up - PI * 0.62) * hr * 0.82, hy + Math.sin(up - PI * 0.62) * hr * 0.82],
      ];
      const jf = new Path2D();
      polyPath(jf, [...jHair, ...jBack]);
      FL(c, jf, O.ink, ga * 0.84);
      pl(P, [...jHair, ...jBack], ok, 1, 3);
    }

    ST(c, H, O.ink2, ga * 0.52, lw * 0.46);
    ST(c, F, O.ink, ga * 0.68, lw * 0.54);
    ST(c, P, O.ink, ga, lw * 0.88);
    if (isClem) {
      ST(c, A, O.acc, ga * 0.9, lw * 0.72);
    }
    return X;
  }

  function ice(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.35,
      ah = 1.15,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.24), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;

    // 1. Subtle clear-ice dark water depth pockets beneath the frozen Charles River sheet
    const pools = [
      [
        [0.42, 0.28],
        [1.15, 0.12],
        [1.92, 0.24],
        [2.04, 0.56],
        [1.56, 0.78],
        [0.72, 0.68],
      ],
      [
        [0.82, 0.54],
        [1.62, 0.46],
        [1.82, 0.88],
        [1.1, 0.96],
        [0.64, 0.82],
      ],
    ];
    for (let k = 0; k < pools.length; k++) {
      const Q = new Path2D();
      G.shape(Q, pools[k]);
      FL(c, Q, O.ink, ga * (k === 0 ? 0.045 : 0.035));
    }

    // 2. Wind-scoured snow wisps & curved skate/ice pressure arcs
    const sc1 = new Path2D(),
      fr = new Path2D(),
      snow = new Path2D();
    for (let k = 0; k < 8; k++) {
      const cu = 0.25 + R(k, 3) * (aw - 0.5),
        cv = 0.14 + R(k, 4) * (ah - 0.28),
        rx = 0.34 + 0.52 * R(k, 5),
        ry = rx * 0.19,
        a0 = R(k, 6) * TAU,
        da = 0.55 + 0.85 * R(k, 7);
      G.cv(sc1, 36, (t) => {
        const an = a0 + da * t,
          u = cu + Math.cos(an) * rx - d * 0.04,
          v = cv + Math.sin(an) * ry;
        return u > 0.08 && u < aw - 0.08 && v > 0.08 && v < ah - 0.08 ? [u, v] : null;
      });
    }
    // fine directional wind-scour lines across the ice plane
    for (let k = 0; k < 44; k++) {
      const u = 0.14 + R(k, 11) * (aw - 0.28),
        v = 0.12 + R(k, 12) * (ah - 0.24),
        l = 0.05 + 0.09 * R(k, 13);
      G.L(fr, u, v, u + l, v - l * 0.14);
    }
    // subtle wind-drifted snow patches resting on the ice edges
    const driftPts = [
      [0.32, 0.42, 0.22, 0.045],
      [1.82, 0.28, 0.24, 0.042],
      [0.52, 0.86, 0.26, 0.05],
    ];
    for (const [du, dv, rx, ry] of driftPts) {
      G.cv(snow, 24, (t) => {
        const aa = t * PI;
        return [du + Math.cos(aa) * rx, dv + Math.sin(aa) * ry * 0.4];
      });
    }
    ST(c, sc1, O.ink2, ga * 0.28, lw * 0.48);
    ST(c, fr, O.ink2, ga * 0.24, lw * 0.42);
    ST(c, snow, O.ink2, ga * 0.36, lw * 0.55);

    // 3. Delicate pinpoint star reflections only inside the quiet dark ice (no filler '+' crosses!)
    const st = new Path2D();
    for (let j = 0; j < 26; j++) {
      const u = 0.38 + R(j, 21) * (aw - 0.72),
        v = 0.16 + R(j, 22) * (ah - 0.32),
        [x, y] = G.X(u, v),
        s = (0.45 + 0.9 * R(j, 23) ** 2.6) * sc * (0.78 + 0.22 * Math.sin(p * 2.8 + j * 1.9)) * sm(a * 2.1 - R(j, 24));
      if (s < 0.22 || !ok(x, y, s * 2)) continue;
      dot(st, x, y, s * 0.55);
    }
    FL(c, st, O.ink2, ga * 0.55);

    // 4. Geologically convincing river fissure with 3D ice thickness (frost lip + dark crack + subsurface echo)
    const G0 = sm(a * 1.6 - 0.15) * (0.85 + 0.15 * cl(0.5 - d, 0, 1)),
      ckMain = new Path2D(),
      ckDepth = new Path2D(),
      ckLip = new Path2D(),
      ckSub = new Path2D(),
      ckTick = new Path2D();
    const walkCrack = (u, v, an, len, id, dep, mainBranch) => {
      const raw = [[u, v]];
      const n = Math.ceil(len / 0.032);
      for (let s = 0; s < n; s++) {
        an += (R(id * 37 + s, 71) - 0.5) * (mainBranch ? 0.62 : 0.78);
        u += Math.cos(an) * 0.032;
        v += Math.sin(an) * 0.032;
        if (u < 0.08 || u > aw - 0.08 || v < 0.08 || v > ah - 0.08) break;
        raw.push([u, v]);
        if (dep > 0 && R(id * 37 + s, 72) < (mainBranch ? 0.16 : 0.1))
          walkCrack(
            u,
            v,
            an + (R(id + s, 73) < 0.5 ? -1 : 1) * (0.65 + 0.52 * R(id + s, 74)),
            len * (0.2 + 0.22 * R(id + s, 75)) * (1 - s / n),
            id * 7 + s,
            dep - 1,
            false,
          );
      }
      if (mainBranch) {
        pl(ckMain, raw.map(([pu, pv]) => G.X(pu, pv)), ok, 0, 4);
        pl(ckDepth, raw.map(([pu, pv]) => G.X(pu + 0.014, pv + 0.02)), ok, 0, 4);
        pl(ckLip, raw.map(([pu, pv]) => G.X(pu - 0.005, pv - 0.008)), ok, 0, 4);
        // tiny internal wall fracture ticks indicating thick clear ice
        for (let m = 1; m < raw.length - 1; m += 3) {
          const [pu, pv] = raw[m];
          pl(ckTick, [G.X(pu, pv), G.X(pu + 0.014, pv + 0.02)], ok, 0, 2);
        }
      } else {
        pl(ckSub, raw.map(([pu, pv]) => G.X(pu, pv)), ok, 0, 4);
      }
    };
    if (G0 > 0.01) {
      walkCrack(1.74, 0.49, -PI * 0.34, 1.05 * G0, 1, 2, true);
      walkCrack(1.74, 0.49, PI * 0.72, 1.24 * G0, 2, 2, true);
      walkCrack(1.74, 0.49, PI * 0.12, 0.42 * G0, 3, 1, true);
    }
    ST(c, ckDepth, O.ink2, ga * 0.34, lw * 0.78);
    ST(c, ckTick, O.ink2, ga * 0.4, lw * 0.42);
    ST(c, ckLip, O.paper, ga * 0.9, lw * 0.95);
    ST(c, ckSub, O.ink, ga * 0.62, lw * 0.5);
    ST(c, ckMain, O.ink, ga, lw * 1.15);

    // 5. Joel & Clementine lying on their backs holding hands beside the fissure
    const fg = sm(a * 2.1 - 0.7);
    if (fg > 0.01) {
      const L = 0.65,
        an = -0.17;
      const X1 = figTop(c, O, G, 1.15, 0.28 + (1 - fg) * 0.05, L, an, true, ga * fg, lw),
        X2 = figTop(c, O, G, 1.44, 0.245 + (1 - fg) * 0.05, L, an, false, ga * fg, lw);
      // Clasped hands softly drawn right at their meeting point
      const h1 = X1(0.205, 0.39),
        h2 = X2(-0.205, 0.39),
        mx = (h1[0] + h2[0]) * 0.5,
        my = (h1[1] + h2[1]) * 0.5;
      const handFill = new Path2D(),
        handLine = new Path2D();
      handFill.moveTo(mx + U * 0.028, my);
      handFill.ellipse(mx, my, U * 0.028, U * 0.022, an, 0, TAU);
      FL(c, handFill, O.paper, ga * fg);
      // subtle cuff accents + interlocked finger curves
      const cuff = new Path2D();
      pl(cuff, [X1(0.184, 0.368), X1(0.222, 0.358)], ok, 0, 2);
      ST(c, cuff, O.acc, ga * fg * 0.85, lw * 1.0);
      trace(
        handLine,
        18,
        (t) => {
          const aa = t * TAU;
          return [mx + Math.cos(aa) * U * 0.028, my + Math.sin(aa) * U * 0.022];
        },
        ok,
        0,
      );
      seg(handLine, mx - U * 0.01, my - U * 0.012, mx + U * 0.012, my + U * 0.012, ok, 0, 2);
      seg(handLine, mx - U * 0.012, my + U * 0.008, mx + U * 0.008, my - U * 0.01, ok, 0, 2);
      ST(c, handLine, O.ink, ga * fg * 0.9, lw * 0.72);
    }
    c.globalAlpha = 1;
  }

  /* ii. the bed on the beach at Montauk: a wooden bed with its comforter on the winter sand at night, the surf behind */

  /* iii. the corner of a house built on the beach, the real tide rising round it; boards and windows lift away as it is erased */

  /* ======================= PRIDE & PREJUDICE ======================= */
  /* Regency greatcoat gentleman striding forward out of the mist (wind sweeping cape tails left) */
  const silMan = (stride) => {
    const s = stride;
    return [
      [0.01, -1.0],
      [0.055, -0.985],
      [0.072, -0.93],
      [0.058, -0.87],
      [0.045, -0.84],
      [0.105, -0.81],
      [0.155, -0.735],
      [0.175, -0.61],
      [0.185, -0.45],
      [0.215, -0.29],
      [0.145, -0.255],
      [0.095, -0.255],
      [0.11 + s * 0.04, -0.04],
      [0.145 + s * 0.04, 0.0],
      [0.058 + s * 0.03, 0.0],
      [0.04 + s * 0.01, -0.22],
      [-0.01, -0.22],
      [-0.055 - s * 0.04, -0.04],
      [-0.09 - s * 0.04, 0.0],
      [-0.14 - s * 0.03, -0.01],
      [-0.105 - s * 0.02, -0.23],
      [-0.22, -0.215],
      [-0.315 - s * 0.03, -0.235],
      [-0.365 - s * 0.04, -0.285],
      [-0.265, -0.42],
      [-0.215, -0.57],
      [-0.24, -0.66],
      [-0.195, -0.735],
      [-0.135, -0.81],
      [-0.055, -0.845],
      [-0.068, -0.905],
      [-0.062, -0.965],
      [-0.035, -0.995],
    ];
  };
  /* Graceful Empire-waist Regency woman in 3/4 view turning gently toward the approaching figure */
  const silWoman = [
    [-0.01, -1.0],
    [0.035, -0.985],
    [0.058, -0.935],
    [0.068, -0.88],
    [0.042, -0.855],
    [0.032, -0.82],
    [0.092, -0.785],
    [0.125, -0.695],
    [0.128, -0.575],
    [0.158, -0.37],
    [0.215, -0.15],
    [0.255, 0.0],
    [-0.24, 0.0],
    [-0.225, -0.13],
    [-0.175, -0.35],
    [-0.135, -0.545],
    [-0.165, -0.635],
    [-0.145, -0.74],
    [-0.092, -0.8],
    [-0.04, -0.825],
    [-0.048, -0.86],
    [-0.078, -0.895],
    [-0.088, -0.93],
    [-0.062, -0.97],
  ];
  function silhouette(c, O, G, pts, u0, v0, ht, col, al, lw, rimSide, rimCol) {
    const m = pts.map(([u, v]) => [u0 + u * ht, v0 + v * ht]),
      P = new Path2D();
    G.shape(P, m);
    FL(c, P, col, al);
    const Q = new Path2D();
    G.poly(Q, m, 1);
    ST(c, Q, col, al, lw * 0.55);
    // delicate backlit dawn rim stroke on the sunward contour
    if (rimSide && rimCol) {
      const rm = new Path2D(),
        slice =
          rimSide < 0
            ? m.slice(Math.floor(m.length * 0.72)).concat(m.slice(0, 3))
            : m.slice(0, Math.floor(m.length * 0.3));
      G.poly(rm, slice, 0);
      ST(c, rm, rimCol, al * 0.72, lw * 0.78);
    }
  }
  /* i. dawn: luminous rising sun behind an English oak hedgerow, soft engraving sky lines (NO generic spiky rays),
        layered mist ribbons, Darcy striding out of the fog toward Elizabeth in the dewy meadow */
  function dawn(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.6,
      ah = 1.1,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.23), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const yH = 0.58,
      hedge = (u) =>
        yH -
        0.036 -
        0.02 * Math.abs(Math.sin(u * 10.5 + 0.5)) -
        0.01 * Math.sin(u * 29) -
        0.008 * Math.cos(u * 6.2);
    const su = 1.72,
      sr = 0.115,
      sv = yH + 0.045 - 0.105 * sm(a * 1.4) - d * 0.02;

    // 1. Luminous dawn sky & horizontal engraving modulation clipped cleanly above the hedgerow
    c.save();
    const clp = new Path2D();
    G.shape(clp, [
      [-1, -1],
      [aw + 1, -1],
      ...Array.from({ length: 65 }, (_, m) => {
        const u = aw + 1 - ((aw + 2) * m) / 64;
        return [u, hedge(u)];
      }),
    ]);
    c.clip(clp);
    // layered soft dawn halo washes (warm glowing orb, zero spiky rays!)
    const [scx, scy] = G.X(su, sv);
    for (const [mult, al] of [
      [2.6, 0.055],
      [1.75, 0.095],
      [1.26, 0.14],
      [1.0, 0.28],
    ]) {
      c.fillStyle = O.acc;
      c.globalAlpha = ga * al;
      c.beginPath();
      c.arc(scx, scy, sr * mult * U, 0, TAU);
      c.fill();
    }
    // crisp delicate sun disk rim
    const sunRim = new Path2D();
    G.arc(sunRim, su, sv, sr, 0, TAU);
    ST(c, sunRim, O.acc, ga * 0.65, lw * 0.72);
    // classic wood-engraving horizontal dawn sky lines breaking around the sunlit opening
    const skyWarm = new Path2D(),
      skyCool = new Path2D();
    for (let j = 0; j < 9; j++) {
      const v = yH - 0.055 - j * 0.048,
        target = j < 4 ? skyWarm : skyCool;
      G.cv(target, 96, (t) => {
        const u = 0.08 + t * (aw - 0.16),
          dist = Math.hypot(u - su, (v - sv) * 1.15);
        if (dist < sr * (1.18 + (j < 2 ? 0.35 : 0.12))) return null;
        if (Math.sin(u * 6.5 + j * 1.45 + p * 0.4) < -0.52) return null;
        return [u, v + 0.003 * Math.sin(u * 3 + j)];
      });
    }
    ST(c, skyWarm, O.acc, ga * 0.38, lw * 0.48);
    ST(c, skyCool, O.acc2, ga * 0.34, lw * 0.46);
    c.restore();

    // 2. Very distant misty Derbyshire hill ridge peeking quietly behind the hedgerow
    const ridge = new Path2D();
    G.shape(ridge, [
      [0.08, yH],
      ...Array.from({ length: 48 }, (_, m) => {
        const u = 0.08 + (m / 47) * (aw - 0.16);
        return [u, yH - 0.075 - 0.04 * Math.sin(u * 1.9 + 0.4) - 0.018 * Math.sin(u * 4.8)];
      }),
      [aw - 0.08, yH],
    ]);
    FL(c, ridge, O.ink2, ga * 0.085);

    // 3. Hedgerow & sculpted English oak/hawthorn trees (branching trunks + directional foliage hatching!)
    const hgFill = new Path2D(),
      hgOut = new Path2D(),
      hgSh = new Path2D(),
      trunks = new Path2D();
    G.shape(hgFill, [
      [0.02, yH + 0.005],
      ...Array.from({ length: 91 }, (_, m) => {
        const u = 0.02 + (m / 90) * (aw - 0.04);
        return [u, hedge(u)];
      }),
      [aw - 0.02, yH + 0.005],
    ]);
    // sunlit hedgerow base fill + deeper shaded hatching on lower flanks
    FL(c, hgFill, O.paper, ga);
    FL(c, hgFill, O.ink, ga * 0.18);
    G.cv(hgOut, 110, (t) => {
      const u = 0.02 + t * (aw - 0.04);
      return [u, hedge(u)];
    });
    for (let k = 0; k < 150; k++) {
      const u = 0.04 + R(k, 61) * (aw - 0.08),
        top = hedge(u),
        v = top + 0.006 + R(k, 62) * Math.max(0.01, yH - top - 0.008);
      // heavier shadow further from the rising sun gap
      const nearSun = Math.abs(u - su) < 0.34;
      if (nearSun && R(k, 63) < 0.55) continue;
      G.L(hgSh, u, v, u + 0.016, v - 0.01);
    }

    // Sculptural trees along the hedgerow
    const trees = [
      [0.36, 0.21, 1],
      [0.64, 0.13, 2],
      [1.12, 0.26, 3],
      [1.46, 0.15, 4],
      [2.12, 0.24, 5],
      [2.42, 0.12, 6],
    ];
    const crFill = new Path2D(),
      crOut = new Path2D(),
      crHatch = new Path2D(),
      crRim = new Path2D();
    for (const [u, ht, seed] of trees) {
      const g = sm(a * 2 - 0.28 - u * 0.14);
      if (g < 0.02) continue;
      const r = ht * 0.48 * g,
        base = hedge(u) + 0.006,
        cv = base - r * 1.18;
      // sculpted tapered trunk with subtle forked limbs entering canopy
      G.L(trunks, u - 0.006 * g, base, u - 0.002, cv + r * 0.32);
      G.L(trunks, u + 0.006 * g, base, u + 0.003, cv + r * 0.32);
      G.L(trunks, u, cv + r * 0.62, u - r * 0.42, cv + r * 0.24);
      G.L(trunks, u, cv + r * 0.56, u + r * 0.38, cv + r * 0.18);
      // organic asymmetrical billowing oak canopy
      const pts = [];
      for (let m = 0; m <= 36; m++) {
        const an = (m / 36) * TAU,
          lobe =
            1.0 +
            0.12 * Math.sin(an * 5 + seed * 1.7) +
            0.07 * Math.cos(an * 9 + seed) +
            (Math.sin(an) > 0.2 ? -0.14 : 0);
        pts.push([u + Math.cos(an) * r * 0.96 * lobe, cv + Math.sin(an) * r * 0.86 * lobe]);
      }
      G.shape(crFill, pts);
      G.poly(crOut, pts, 1);
      // directional woodcut foliage hatching: denser on side AWAY from rising sun (su)
      const away = u < su ? -1 : 1;
      for (let m = 0; m < 16; m++) {
        const fu = u + away * r * (0.02 + 0.72 * R(m, seed * 13)),
          fv = cv + r * (-0.45 + 1.05 * R(m, seed * 17));
        if (Math.hypot((fu - u) / (r * 0.92), (fv - cv) / (r * 0.8)) > 0.88) continue;
        G.cv(crHatch, 5, (t) => [fu - away * 0.01 + t * away * 0.036, fv + 0.008 * Math.sin(t * PI)]);
      }
      // delicate sunlit rim stroke facing the dawn sun
      const rimPts = [];
      for (let m = 0; m <= 10; m++) {
        const an = (u < su ? -0.35 : PI - 0.65) + (m / 10) * 1.05,
          lobe = 1.0 + 0.12 * Math.sin(an * 5 + seed * 1.7) + 0.07 * Math.cos(an * 9 + seed);
        rimPts.push([u + Math.cos(an) * r * 0.96 * lobe, cv + Math.sin(an) * r * 0.86 * lobe]);
      }
      G.poly(crRim, rimPts, 0);
    }
    FL(c, crFill, O.paper, ga);
    FL(c, crFill, O.ink, ga * 0.16);
    ST(c, hgSh, O.ink, ga * 0.44, lw * 0.44);
    ST(c, crHatch, O.ink, ga * 0.48, lw * 0.46);
    ST(c, hgOut, O.ink, ga * 0.78, lw * 0.7);
    ST(c, crOut, O.ink, ga * 0.72, lw * 0.65);
    ST(c, crRim, O.acc, ga * 0.62, lw * 0.68);
    // draw visible trunks beneath hedgerow/crown line only (lightly anchored)
    ST(c, trunks, O.ink, ga * 0.72, lw * 0.68);

    // 4. Gently undulating moorland meadow (NO mechanical perspective grid!)
    const land = new Path2D(),
      pathEdge = new Path2D();
    for (let k = 0; k < 8; k++) {
      const t = k / 7,
        v0 = yH + 0.035 + Math.pow(t, 1.48) * 0.44;
      G.cv(land, 68, (s) => {
        const u = 0.06 + s * (aw - 0.12);
        if (Math.sin(u * 4.5 + k * 2.1) < -0.45) return null;
        return [u, v0 + 0.012 * Math.sin(u * 2.4 + k * 0.9) + 0.005 * Math.cos(u * 7 + k)];
      });
    }
    // whisper-subtle dew-darkened footpath winding softly from Darcy toward the lower right
    G.cv(pathEdge, 28, (t) => [1.54 + t * 0.56 + Math.sin(t * PI) * 0.08, yH + 0.04 + t * 0.44]);
    G.cv(pathEdge, 28, (t) => [1.46 + t * 0.42 + Math.sin(t * PI) * 0.07, yH + 0.04 + t * 0.44]);
    ST(c, land, O.ink2, ga * 0.24, lw * 0.45);
    ST(c, pathEdge, O.ink2, ga * 0.2, lw * 0.42);

    // 5. Morning mist veil weaving behind Darcy (between hedgerow and foreground)
    const mistBack = new Path2D();
    for (let m = 0; m < 3; m++) {
      const vm = yH + 0.05 + m * 0.055;
      G.cv(mistBack, 64, (t) => {
        const u = 0.18 + t * (aw - 0.36);
        if (Math.sin(u * 3.1 + m * 1.9 - p * 0.4) < -0.35) return null;
        return [u, vm + 0.008 * Math.sin(u * 4.5 + p * 0.5 + m)];
      });
    }
    ST(c, mistBack, O.ink2, ga * 0.24, lw * 0.5);

    // 6. Mr. Darcy striding out of the dawn mist (with long soft cast shadow toward foreground-left)
    const mg = sm(a * 2.1 - 0.9),
      ws = sm(a * 2.1 - 0.7);
    const mu = 1.49 + 0.03 * Math.sin(p * 0.8),
      mv = 0.81 + 0.05 * cl(-d, 0, 1),
      mh = 0.255 + 0.035 * cl(-d, 0, 1);
    if (mg > 0.01) {
      // soft diagonal cast shadow stretching forward across the dewy grass
      const dSh = new Path2D();
      G.shape(dSh, [
        [mu - 0.04, mv - 0.005],
        [mu + 0.04, mv - 0.005],
        [mu - 0.16, mv + 0.058],
        [mu - 0.26, mv + 0.052],
      ]);
      FL(c, dSh, O.ink, ga * mg * 0.13);
      silhouette(c, O, G, silMan(0.55 + 0.4 * Math.sin(p * 2.2)), mu, mv, mh, O.ink, ga * mg * 0.86, lw, 1, O.acc);
    }

    // 7. Delicate foreground mist ribbon wrapping around Darcy's boots, drifting past Elizabeth
    const mistMid = new Path2D(),
      mistLine = new Path2D();
    for (let m = 0; m < 2; m++) {
      const vc = mv - 0.018 + m * 0.032,
        amp = 0.012;
      const pts = [];
      for (let k = 0; k <= 36; k++) {
        const u = 0.55 + (k / 36) * 1.48;
        pts.push([u, vc + amp * Math.sin(u * 4.2 + m * 1.6 - p * 0.35)]);
      }
      G.poly(mistLine, pts, 0);
      G.shape(mistMid, [
        ...pts,
        ...pts.slice().reverse().map(([u, v]) => [u, v + 0.026]),
      ]);
    }
    FL(c, mistMid, O.paper, ga * 0.42);
    ST(c, mistLine, O.ink2, ga * 0.26, lw * 0.46);

    // 8. Elizabeth waiting in the dewy meadow foreground (turning subtly toward him)
    if (ws > 0.01) {
      const wu = 2.18,
        wv = 1.03,
        wh = 0.33;
      const wSh = new Path2D();
      G.shape(wSh, [
        [wu - 0.06, wv - 0.004],
        [wu + 0.065, wv - 0.004],
        [wu + 0.22, wv + 0.048],
        [wu + 0.08, wv + 0.052],
      ]);
      FL(c, wSh, O.ink, ga * ws * 0.14);
      silhouette(c, O, G, silWoman, wu, wv, wh, O.ink, ga * ws * 0.9, lw, -1, O.acc);
    }

    // 9. Feathered tufts of wind-combed meadow grass overlapping the foreground edge & Elizabeth's hem
    const gsBack = new Path2D(),
      gsFront = new Path2D();
    for (let k = 0; k < 68; k++) {
      const u = 0.1 + R(k, 71) * (aw - 0.16),
        v = ah - 0.015 - R(k, 72) * 0.095,
        ht = 0.045 + 0.085 * R(k, 73),
        sway = -0.025 + (R(k, 74) - 0.5) * 0.045 + 0.016 * Math.sin(p * 1.9 + k),
        target = v > 1.01 ? gsFront : gsBack;
      G.cv(target, 5, (t) => [u + sway * t * t, v - ht * t]);
    }
    ST(c, gsBack, O.ink2, ga * 0.48, lw * 0.48);
    ST(c, gsFront, O.ink, ga * 0.66, lw * 0.58);
    c.globalAlpha = 1;
  }

  /* ii. Stanage Edge: the gritstone escarpment in beds, a small figure on the jutting ledge, the Hope Valley falling away in ridges */

  /* iii. the Temple of Apollo at Stourhead in the pouring rain: round temple, ring of columns, drum and dome, steps,
        the lake below and the Palladian bridge she runs across */

  /* ======================= WHEN HARRY MET SALLY ======================= */
  function leaf(P, x, y, s, an) {
    const cs = Math.cos(an),
      sn = Math.sin(an),
      X = (u, v) => [x + u * s * cs - v * s * sn, y + u * s * sn + v * s * cs];
    const stem = X(-1.25, 0.08),
      a0 = X(-0.85, 0),
      a1 = X(1.05, 0.04),
      q1 = X(-0.1, -0.72),
      q2 = X(0.1, 0.72);
    P.moveTo(stem[0], stem[1]);
    P.lineTo(a0[0], a0[1]);
    P.quadraticCurveTo(q1[0], q1[1], a1[0], a1[1]);
    P.quadraticCurveTo(q2[0], q2[1], a0[0], a0[1]);
  }
  /* etched autumn tree: tapered branching trunk, opaque masked crown, curved cluster shading (no flat horizontal bars) */
  function etchTree(c, O, G, u, yb, v, r, seed, g, ga, lw) {
    if (g < 0.02) return;
    const tr = new Path2D(),
      fl = new Path2D(),
      ot = new Path2D(),
      sh = new Path2D(),
      accDots = new Path2D();
    // sculpted tapered trunk & forked limbs reaching into the crown
    const tw0 = r * 0.09 * g,
      tw1 = r * 0.04 * g,
      cy = v + r * 0.45 * g;
    G.L(tr, u - tw0, yb, u - tw1, cy);
    G.L(tr, u + tw0, yb, u + tw1, cy);
    G.L(tr, u - tw1 * 0.4, cy + r * 0.14 * g, u - r * 0.42 * g, v - r * 0.06 * g);
    G.L(tr, u + tw1 * 0.4, cy + r * 0.18 * g, u + r * 0.36 * g, v + r * 0.02 * g);
    G.L(tr, u, cy, u + r * 0.06 * g, v - r * 0.25 * g);
    // subtle root flare contact shadow
    const rSh = new Path2D();
    const [rx, ry] = G.X(u + r * 0.1, yb);
    rSh.ellipse(rx, ry, r * 0.34 * G.U * g, r * 0.05 * G.U * g, 0, 0, TAU);
    FL(c, rSh, O.ink, ga * g * 0.11);
    ST(c, tr, O.ink, ga * g * 0.85, lw * 0.78);

    // organic multi-lobed autumn foliage silhouette
    const pts = [];
    for (let m = 0; m <= 44; m++) {
      const an = (m / 44) * TAU,
        rr =
          1 +
          0.11 * Math.sin(an * 5 + seed) +
          0.07 * Math.cos(an * 9 + seed * 1.4) +
          (Math.sin(an) > 0.35 ? -0.09 : 0);
      pts.push([u + Math.cos(an) * r * 0.98 * rr * g, v + Math.sin(an) * r * 0.88 * rr * g]);
    }
    G.shape(fl, pts);
    G.poly(ot, pts, 1);
    FL(c, fl, O.paper, ga * g);

    // directional curved leaf-cluster scallops concentrated on shaded lower-right underside (NW light)
    for (let m = 0; m < 18; m++) {
      const aa = -0.35 + R(m, seed * 7) * (PI * 1.2),
        dist = r * g * (0.28 + 0.52 * R(m, seed * 11)),
        cu = u + Math.cos(aa) * dist * 0.9,
        cv = v + Math.sin(aa) * dist * 0.78 + r * 0.1 * g;
      if (Math.hypot((cu - u) / (r * 0.92 * g), (cv - v) / (r * 0.82 * g)) > 0.86) continue;
      const rad = r * g * (0.08 + 0.06 * R(m, seed * 13));
      G.cv(sh, 7, (t) => {
        const ba = 0.25 + t * (PI - 0.5);
        return [cu + Math.cos(ba) * rad, cv + Math.sin(ba) * rad * 0.72];
      });
    }
    // subtle sparse autumn foliage echoes in O.acc
    for (let m = 0; m < 7; m++) {
      const aa = R(m, seed * 19) * TAU,
        dist = r * g * (0.2 + 0.6 * R(m, seed * 23)),
        [ax, ay] = G.X(u + Math.cos(aa) * dist * 0.85, v + Math.sin(aa) * dist * 0.7);
      if (O.ok(ax, ay, 2)) dot(accDots, ax, ay, Math.max(0.85, G.U * 0.0085));
    }
    ST(c, sh, O.ink2, ga * g * 0.44, lw * 0.48);
    FL(c, accDots, O.acc, ga * g * 0.34);
    ST(c, ot, O.ink, ga * g * 0.78, lw * 0.72);
  }

  /* i. Washington Square: Beaux-Arts marble arch framing the Twin Towers in atmospheric perspective,
        autumn park trees properly occluded, classic sedan pulled up at the curb, drifting autumn leaves */
  function arch(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.0,
      ah = 1.22,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.25), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const xc = 1.32,
      yb = 1.08,
      AW = 0.64,
      AH = 0.86,
      hw = AW / 2,
      r = 0.17,
      ys = yb - 0.43,
      e1 = yb - 0.66,
      e2 = yb - 0.71,
      tp = yb - AH;
    const gA = sm(a * 2.1 - 0.15),
      tgr = sm(a * 2 - 0.5),
      tg = sm(a * 2 - 0.4);

    // 1. Background trees (back-left & right side) drawn BEHIND the marble arch
    etchTree(c, O, G, 0.26, yb, 0.62, 0.18, 7, tgr, ga, lw);
    etchTree(c, O, G, 1.82, yb, 0.58, 0.165, 5, tgr, ga, lw);
    // Front-left autumn elm cleanly masking the back-left tree
    etchTree(c, O, G, 0.56, yb, 0.5, 0.24, 3, tgr, ga, lw);

    // 2. Twin Towers standing cleanly in distant atmospheric perspective inside the arch opening
    const inOpen = (u, v) =>
      Math.abs(u - xc) < r - 0.008 && (v > ys || Math.hypot(u - xc, v - ys) < r - 0.008) && v < yb - 0.005;
    c.save();
    const openClip = new Path2D();
    const [ox, oy] = G.X(xc, ys);
    openClip.moveTo(...G.X(xc - r, yb));
    openClip.lineTo(...G.X(xc - r, ys));
    openClip.arc(ox, oy, r * U, PI, TAU);
    openClip.lineTo(...G.X(xc + r, yb));
    openClip.closePath();
    c.clip(openClip);
    // crisp paper sky mask inside arch opening so tree shadows never confuse the towers
    FL(c, openClip, O.paper, ga * 0.92);
    const drawTower = (u0, wd, ht, hasSpire) => {
      const top = yb - 0.055 - ht * tg,
        bot = yb - 0.055;
      const body = new Path2D(),
        side = new Path2D(),
        lines = new Path2D();
      // sunlit main face
      G.shape(body, [
        [u0, bot],
        [u0, top],
        [u0 + wd, top],
        [u0 + wd, bot],
      ]);
      FL(c, body, O.paper, ga * tg);
      // delicate distant shaded right flank
      G.shape(side, [
        [u0 + wd * 0.68, bot],
        [u0 + wd * 0.68, top],
        [u0 + wd, top],
        [u0 + wd, bot],
      ]);
      FL(c, side, O.ink2, ga * tg * 0.14);
      // crisp parallel vertical facade mullions
      for (let k = 0; k <= 6; k++) {
        const u = u0 + (wd * k) / 6;
        G.L(lines, u, bot, u, top);
      }
      // mechanical sky-lobby bands (signature WTC horizontal dark bands!)
      for (const frac of [0.34, 0.68]) {
        const vy = bot - (bot - top) * frac;
        G.L(lines, u0, vy, u0 + wd, vy);
      }
      G.L(lines, u0, top, u0 + wd, top);
      if (hasSpire) {
        G.L(lines, u0 + wd * 0.48, top, u0 + wd * 0.48, top - 0.072 * tg);
      }
      ST(c, lines, O.ink2, ga * tg * 0.56, lw * 0.46);
    };
    drawTower(xc - 0.095, 0.068, 0.455, true); // North Tower (1 WTC) with spire framed clearly below vault
    drawTower(xc + 0.015, 0.068, 0.422, false); // South Tower (2 WTC) slightly staggered
    // low distant Greenwich Village horizon treeline inside the opening
    const vil = new Path2D();
    G.cv(vil, 28, (t) => {
      const u = xc - r + t * 2 * r;
      return [u, yb - 0.048 - 0.016 * Math.abs(Math.sin(u * 38)) - 0.008 * Math.cos(u * 19)];
    });
    ST(c, vil, O.ink2, ga * 0.42, lw * 0.46);
    // inner right barrel vault reveal shadow inside the opening
    const vault = new Path2D(),
      vaultH = new Path2D();
    const rv = r - 0.022;
    G.cv(vault, 30, (t) => {
      const an = PI * 1.12 + t * PI * 0.88;
      return [xc + 0.01 + Math.cos(an) * r, ys + Math.sin(an) * r];
    });
    G.L(vault, xc + r - 0.024, ys, xc + r - 0.024, yb);
    for (let k = 0; k < 14; k++) {
      const an = PI * 1.32 + (k / 13) * PI * 0.68;
      G.L(
        vaultH,
        xc + Math.cos(an) * (r - 0.024),
        ys + Math.sin(an) * (r - 0.024),
        xc + Math.cos(an) * r,
        ys + Math.sin(an) * r,
      );
    }
    for (let vy = ys + 0.02; vy < yb - 0.01; vy += 0.032) G.L(vaultH, xc + r - 0.024, vy, xc + r, vy);
    ST(c, vaultH, O.ink2, ga * gA * 0.42, lw * 0.44);
    ST(c, vault, O.ink, ga * gA * 0.56, lw * 0.52);
    c.restore();

    // 3. Washington Square Arch — solid opaque marble body with cutout opening
    const archMask = new Path2D();
    G.shape(archMask, [
      [xc - hw, yb],
      [xc - hw, tp],
      [xc + hw, tp],
      [xc + hw, yb],
      [xc + r, yb],
      [xc + r, ys],
      ...Array.from({ length: 29 }, (_, m) => {
        const an = TAU - (m / 28) * PI;
        return [xc + Math.cos(an) * r, ys + Math.sin(an) * r];
      }),
      [xc - r, yb],
    ]);
    FL(c, archMask, O.paper, ga * gA);

    // Subtle plaza ground line & soft fading flagstone perspective lines (kept well inside the frame!)
    const plaza = new Path2D(),
      plazaFine = new Path2D();
    G.L(plaza, 0.06, yb, aw - 0.06, yb);
    for (let k = -4; k <= 4; k++) {
      G.L(plazaFine, xc + k * 0.11, yb, xc + k * 0.21, yb + 0.1);
    }
    // subtle cast shadow stretching right from the arch base
    const aSh = new Path2D();
    G.shape(aSh, [
      [xc + hw, yb],
      [xc + hw + 0.18, yb + 0.048],
      [xc + r + 0.08, yb + 0.048],
      [xc + r, yb],
    ]);
    FL(c, aSh, O.ink, ga * gA * 0.09);
    ST(c, plazaFine, O.ink2, ga * gA * 0.36, lw * 0.45);
    ST(c, plaza, O.ink, ga * gA * 0.78, lw * 0.75);

    // Crisp Beaux-Arts architectural drafting
    const P = new Path2D(),
      F = new Path2D(),
      Sh = new Path2D();
    const L = (Q, u1, v1, u2, v2) => {
      const f = sm(gA * 1.6 - ((yb - Math.min(v1, v2)) / AH) * 0.55);
      if (f < 0.01) return;
      G.L(Q, u1, v1, u1 + (u2 - u1) * f, v1 + (v2 - v1) * f);
    };
    const rect = (Q, u, v, ww, hh) => {
      L(Q, u, v + hh, u, v);
      L(Q, u + ww, v + hh, u + ww, v);
      L(Q, u, v, u + ww, v);
      L(Q, u, v + hh, u + ww, v + hh);
    };

    // Piers, rusticated ashlar courses, plinth pedestals & fluted pilasters
    for (const s of [-1, 1]) {
      const xo = xc + s * hw,
        xi = xc + s * r,
        minX = Math.min(xo, xi),
        pierW = hw - r;
      L(P, xo, yb, xo, e1);
      L(P, xi, yb, xi, ys);
      // shaded right edge on both outer piers (NW light)
      if (s === 1) {
        for (let vy = tp + 0.02; vy < yb; vy += 0.028) L(Sh, xo - 0.022, vy, xo, vy);
      }
      // molded plinth base
      L(P, xo + s * 0.022, yb, xo + s * 0.022, yb - 0.068);
      L(P, xo + s * 0.022, yb - 0.068, xi, yb - 0.068);
      L(F, xo + s * 0.016, yb - 0.056, xi, yb - 0.056);
      // pedestal panel with subtle classical drapery relief suggestion (no likeness, no text)
      const pdX = minX + pierW * 0.16,
        pdW = pierW * 0.68;
      rect(F, pdX, yb - 0.34, pdW, 0.03);
      rect(F, pdX + 0.008, yb - 0.31, pdW - 0.016, 0.232);
      L(Sh, pdX + pdW * 0.5, yb - 0.28, pdX + pdW * 0.5, yb - 0.1);
      L(Sh, pdX + pdW * 0.34, yb - 0.26, pdX + pdW * 0.38, yb - 0.1);
      L(Sh, pdX + pdW * 0.66, yb - 0.26, pdX + pdW * 0.62, yb - 0.1);
      // fluted pilasters flanking each pier face
      for (const frac of [0.1, 0.9]) {
        const px = xi + (xo - xi) * frac;
        L(F, px - 0.011, yb - 0.36, px - 0.011, e1);
        L(F, px + 0.011, yb - 0.36, px + 0.011, e1);
        L(Sh, px, yb - 0.35, px, e1 + 0.024);
        // tiered pilaster capital
        L(P, px - 0.018, e1 + 0.026, px + 0.018, e1 + 0.026);
        L(F, px - 0.015, e1 + 0.038, px + 0.015, e1 + 0.038);
      }
      // crisp horizontal stone ashlar courses on the pier face
      for (let vy = yb - 0.36; vy > ys + 0.012; vy -= 0.034) L(F, minX + 0.005, vy, minX + pierW - 0.005, vy);
      // spandrel circular wreath medallions
      const wx = xc + s * (r + pierW * 0.5),
        wy = ys - r * 0.64;
      G.arc(F, wx, wy, 0.034);
      G.arc(Sh, wx, wy, 0.023);
    }

    // Arch rings, voussoir stone joints & stepped projecting keystone
    G.arc(P, xc, ys, r, PI, TAU);
    G.arc(P, xc, ys, r + 0.044, PI, TAU);
    G.arc(F, xc, ys, r + 0.012, PI, TAU);
    for (let k = 1; k < 13; k++) {
      const an = PI + (k / 13) * PI;
      L(
        F,
        xc + Math.cos(an) * r,
        ys + Math.sin(an) * r,
        xc + Math.cos(an) * (r + 0.044),
        ys + Math.sin(an) * (r + 0.044),
      );
    }
    rect(P, xc - 0.022, ys - r - 0.052, 0.044, 0.058);
    L(F, xc - 0.016, ys - r - 0.042, xc + 0.016, ys - r - 0.042);

    // Entablature, dentil molding, overhanging cornice & deep under-cornice shadow
    L(P, xc - hw - 0.024, e1, xc + hw + 0.024, e1);
    L(P, xc - hw - 0.036, e2, xc + hw + 0.036, e2);
    L(Sh, xc - hw - 0.02, e1 + 0.008, xc + hw + 0.02, e1 + 0.008);
    for (let u = xc - hw - 0.015; u < xc + hw + 0.01; u += 0.022) rect(F, u, e1 - 0.024, 0.011, 0.016);
    // Attic panel & roof parapet
    L(P, xc - hw + 0.02, e2, xc - hw + 0.02, tp);
    L(P, xc + hw - 0.02, e2, xc + hw - 0.02, tp);
    L(P, xc - hw - 0.012, tp, xc + hw + 0.012, tp);
    L(P, xc - hw - 0.006, tp + 0.014, xc + hw + 0.006, tp + 0.014);
    L(Sh, xc - hw + 0.02, tp + 0.024, xc + hw - 0.02, tp + 0.024);
    // blank recessed frieze panel (NO invented text!)
    rect(F, xc - hw * 0.64, e2 - 0.105, hw * 1.28, 0.072);
    rect(Sh, xc - hw * 0.58, e2 - 0.095, hw * 1.16, 0.052);

    ST(c, Sh, O.ink2, ga * 0.48, lw * 0.46);
    ST(c, F, O.ink, ga * 0.62, lw * 0.5);
    ST(c, P, O.ink, ga, lw * 0.92);

    // 4. Classic late-70s/80s sedan grounded cleanly at the curb dropping Harry off
    const cg = sm(a * 2.2 - 0.8);
    if (cg > 0.01) {
      const L0 = 0.72,
        cu = 0.28 - cl(d, -1, 1) * 0.06,
        cv = 1.145,
        sy = 0.235,
        Pc = new Path2D(),
        Fc = new Path2D(),
        Shc = new Path2D(),
        cf = new Path2D(),
        tl = new Path2D();

      // grounded dark contact shadow directly underneath the tires & chassis
      const cSh = new Path2D();
      const [csx, csy] = G.X(cu + L0 * 0.5, cv + 0.064);
      cSh.ellipse(csx, csy, L0 * 0.54 * U, 0.022 * U, 0, 0, TAU);
      FL(c, cSh, O.ink, ga * cg * 0.16);

      const body = [
        [0, -0.02],
        [0, -0.32],
        [0.03, -0.4],
        [0.24, -0.44],
        [0.34, -0.72],
        [0.67, -0.72],
        [0.77, -0.44],
        [0.97, -0.4],
        [1.0, -0.3],
        [1.0, -0.02],
      ].map(([s, t]) => [cu + s * L0, cv + t * sy]);
      G.shape(cf, body);
      FL(c, cf, O.paper, ga * cg);
      // subtle rocker panel & lower-body shade hatching
      for (let m = 0; m < 10; m++) {
        const uu = cu + (0.04 + m * 0.09) * L0;
        if (Math.abs(uu - (cu + 0.19 * L0)) < 0.085 || Math.abs(uu - (cu + 0.81 * L0)) < 0.085) continue;
        G.L(Shc, uu, cv - 0.15 * sy, uu + 0.015, cv - 0.05 * sy);
      }
      G.poly(Pc, body, 1);
      // front & rear side windows with delicate diagonal glass glare
      const wL = [
          [0.36, -0.44],
          [0.43, -0.66],
          [0.54, -0.66],
          [0.54, -0.44],
        ].map(([s, t]) => [cu + s * L0, cv + t * sy]),
        wR = [
          [0.57, -0.44],
          [0.57, -0.66],
          [0.65, -0.66],
          [0.73, -0.44],
        ].map(([s, t]) => [cu + s * L0, cv + t * sy]);
      G.poly(Pc, wL, 1);
      G.poly(Pc, wR, 1);
      // window glass reflection diagonal lines
      G.L(Shc, cu + 0.42 * L0, cv - 0.47 * sy, cu + 0.49 * L0, cv - 0.63 * sy);
      G.L(Shc, cu + 0.61 * L0, cv - 0.47 * sy, cu + 0.67 * L0, cv - 0.62 * sy);
      // door seams, rub strip molding, chrome handles & wing mirror
      G.L(Fc, cu + 0.01 * L0, cv - 0.22 * sy, cu + 0.99 * L0, cv - 0.22 * sy);
      G.L(Fc, cu + 0.345 * L0, cv - 0.44 * sy, cu + 0.345 * L0, cv - 0.03 * sy);
      G.L(Fc, cu + 0.555 * L0, cv - 0.44 * sy, cu + 0.555 * L0, cv - 0.03 * sy);
      G.L(Fc, cu + 0.745 * L0, cv - 0.44 * sy, cu + 0.745 * L0, cv - 0.16 * sy);
      G.L(Pc, cu + 0.49 * L0, cv - 0.38 * sy, cu + 0.525 * L0, cv - 0.38 * sy);
      G.L(Pc, cu + 0.68 * L0, cv - 0.38 * sy, cu + 0.715 * L0, cv - 0.38 * sy);
      G.rect(Pc, cu + 0.745 * L0, cv - 0.47 * sy, 0.022, 0.012);
      // projecting chrome bumpers
      G.rect(Pc, cu - 0.018, cv - 0.15 * sy, 0.068, 0.02);
      G.rect(Pc, cu + L0 - 0.05, cv - 0.15 * sy, 0.068, 0.02);
      // warm O.acc rear taillight lens echo
      G.shape(tl, [
        [cu, cv - 0.34 * sy],
        [cu + 0.024, cv - 0.34 * sy],
        [cu + 0.024, cv - 0.26 * sy],
        [cu, cv - 0.26 * sy],
      ]);
      FL(c, tl, O.acc, ga * cg * 0.85);
      // sculpted wheel arches & recessed tires + hubcaps
      for (const s of [0.19, 0.81]) {
        const [wx, wy] = G.X(cu + s * L0, cv),
          wr = 0.068 * U;
        // upper wheel-well mask
        const well = new Path2D();
        well.arc(wx, wy, wr * 1.18, PI, TAU);
        FL(c, well, O.ink, ga * cg * 0.18);
        c.fillStyle = O.paper;
        c.globalAlpha = ga * cg;
        c.beginPath();
        c.arc(wx, wy, wr, 0, TAU);
        c.fill();
        G.arc(Pc, cu + s * L0, cv, 0.068);
        G.arc(Pc, cu + s * L0, cv, 0.044);
        G.arc(Fc, cu + s * L0, cv, 0.016);
      }
      ST(c, Shc, O.ink2, ga * cg * 0.42, lw * 0.45);
      ST(c, Fc, O.ink, ga * cg * 0.62, lw * 0.54);
      ST(c, Pc, O.ink, ga * cg, lw * 0.88);
    }

    // 5. Drifting autumn leaves sweeping gracefully from the left trees across the arch opening
    const lfAcc = new Path2D(),
      lfMuted = new Path2D(),
      lg = sm(a * 2 - 0.6),
      [x0, y0] = G.X(0.08, 0.22),
      [x1, y1] = G.X(aw - 0.06, yb),
      H = y1 - y0;
    for (let j = 0; j < 28; j++) {
      if (R(j, 111) > lg) continue;
      const t = ((R(j, 112) * H + p * S * 0.5 * (0.6 + 0.55 * R(j, 113))) % H) / H,
        y = y0 + t * H,
        x = x0 + R(j, 114) * (x1 - x0) + Math.sin(p * 1.9 + j * 1.3 + t * 5) * U * 0.075,
        s = U * (0.013 + 0.008 * R(j, 115));
      if (ok(x, y, s * 1.8)) leaf(j % 5 === 0 ? lfMuted : lfAcc, x, y, s, p * 2.8 + j * 0.9);
    }
    // resting fallen leaves gathered gently along the tree bases & curb
    for (let j = 0; j < 10; j++) {
      const lx = 0.22 + R(j, 121) * 1.68,
        ly = yb + 0.012 + R(j, 122) * 0.032,
        [sx, sy] = G.X(lx, ly);
      if (ok(sx, sy, 4)) leaf(lfAcc, sx, sy, U * 0.011, (R(j, 123) - 0.5) * 0.8);
    }
    FL(c, lfMuted, O.ink2, ga * 0.42);
    FL(c, lfAcc, O.acc, ga * 0.78);
    c.globalAlpha = 1;
  }

  /* ii. Katz's: the table for two under its hanging sign, a pastrami on rye piled high, pickles, the numbered ticket;
       salamis hanging over the counter, the walls full of framed photographs */

  /* iii. the Temple of Dendur at the Met: the gate with its winged sun disk, the temple with two plant columns,
        the pool in front standing for the Nile, the glass wall onto the park behind */

  K.register('otto', { id: 'rounds', label: 'Daily rounds', draw: rounds });

  K.register('eternalsunshine', { id: 'ice', label: 'Frozen river', draw: ice });

  K.register('prideprejudice', { id: 'dawn', label: 'Dawn walk', draw: dawn });

  K.register('harrysally', { id: 'arch', label: 'Washington Square', draw: arch });

})();
