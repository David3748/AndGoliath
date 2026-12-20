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

  /* a long-haired cat sitting, front view; X0,Y0 = between the front paws on the ground, z = height */
  function longcat(c, O, X0, Y0, z, al, lw) {
    const ok = O.ok,
      P = new Path2D(),
      F = new Path2D(),
      T = new Path2D(),
      fill = new Path2D();
    const at = (u, v) => [X0 + u * z, Y0 - v * z];
    // fur along a closed outline: little tufts pointing outward
    const furry = (pts, amp, seed) => {
      const out = [];
      for (let k = 0; k < pts.length; k++) {
        const A = pts[k],
          B = pts[(k + 1) % pts.length],
          nx = B[1] - A[1],
          ny = -(B[0] - A[0]),
          l = Math.hypot(nx, ny) || 1;
        out.push(A);
        const m = [
          (A[0] + B[0]) / 2 + (nx / l) * amp * (0.6 + 0.8 * R(k, seed)),
          (A[1] + B[1]) / 2 + (ny / l) * amp * (0.6 + 0.8 * R(k, seed)),
        ];
        out.push(m);
      }
      return out;
    };
    // body: bell shape
    const body = [];
    for (let m = 0; m <= 28; m++) {
      const t = m / 28,
        an = PI * (1 - t);
      const v = 0.62 * Math.sin(an) ** 0.7,
        hw = 0.17 + 0.17 * (1 - Math.sin(an)) ** 0.5;
      body.push(at(Math.cos(an) * (0.2 + 0.17 * (1 - v / 0.62)), v));
    }
    const bodyC = furry(
      body.map((q) => q),
      -z * 0.03,
      3,
    );
    // tail: thick fluffy band curling round the front from the right
    const tc = [];
    for (let m = 0; m <= 24; m++) {
      const t = m / 24,
        an = -0.25 + t * PI * 0.95;
      tc.push([0.3 * Math.cos(an) * 1.05 - 0.02, 0.05 + 0.05 * Math.sin(an) - 0.02 * t]);
    }
    const tailO = [
      ...tc.map(([u, v]) => at(u, v + 0.055)),
      ...tc
        .slice()
        .reverse()
        .map(([u, v]) => at(u, v - 0.045)),
    ];
    // head with cheek ruff and ears
    const hx = 0,
      hy = 0.78,
      head = [];
    for (let m = 0; m < 40; m++) {
      const an = (m / 40) * TAU,
        rx = 0.21 * (1 + 0.18 * Math.max(0, Math.sin(an)) * Math.abs(Math.cos(an))),
        ry = 0.17;
      head.push(at(hx + Math.cos(an) * rx, hy - Math.sin(an) * ry * (Math.sin(an) < 0 ? 1.05 : 1)));
    }
    const headC = furry(head, -z * 0.022, 7);
    const ears = [
      [
        [-0.19, 0.86],
        [-0.17, 1.06],
        [-0.05, 0.93],
      ],
      [
        [0.05, 0.93],
        [0.17, 1.06],
        [0.19, 0.86],
      ],
    ].map((e) => e.map(([u, v]) => at(u, v)));
    for (const pts of [bodyC, tailO, headC, ...ears]) {
      pts.forEach((q, k) => (k ? fill.lineTo(q[0], q[1]) : fill.moveTo(q[0], q[1])));
      fill.closePath();
    }
    c.fillStyle = O.paper;
    c.globalAlpha = al;
    c.fill(fill);
    pl(P, bodyC, ok, 1, 3);
    pl(P, headC, ok, 1, 3);
    for (const e of ears) pl(P, e, ok, 0, 3);
    // ear tufts
    for (const s of [-1, 1])
      for (let m = 0; m < 3; m++)
        pl(F, [at(s * (0.12 + m * 0.015), 0.9), at(s * (0.14 + m * 0.012), 0.99 - m * 0.02)], ok, 0, 2);
    // tail drawn over the body, fur strokes along it
    c.fillStyle = O.paper;
    c.beginPath();
    tailO.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fill();
    pl(P, furry(tailO, z * 0.018, 11), ok, 1, 3);
    for (let m = 1; m < 12; m++) {
      const [u, v] = tc[m * 2];
      pl(T, [at(u, v - 0.03), at(u - 0.02, v + 0.03)], ok, 0, 2);
    }
    // grey tabby: hatched flanks with stripes, the M on the brow; bib and muzzle left white
    for (let m = 0; m < 12; m++) {
      const v = 0.1 + m * 0.045;
      for (const s of [-1, 1]) {
        const hw = 0.2 + 0.15 * (1 - v / 0.62);
        for (let n = 0; n < 3; n++) {
          const u = s * (hw - 0.03 - n * 0.045);
          if (Math.abs(u) < 0.1) continue;
          pl(T, [at(u, v), at(u + s * 0.02, v + 0.03)], ok, 0, 2);
        }
      }
    }
    for (const s of [-1, 1])
      for (let m = 0; m < 4; m++)
        pl(F, [at(s * 0.28, 0.18 + m * 0.1), at(s * 0.2, 0.24 + m * 0.1), at(s * 0.16, 0.22 + m * 0.1)], ok, 0, 2);
    pl(F, [at(-0.07, 0.9), at(-0.035, 0.84), at(0, 0.89), at(0.035, 0.84), at(0.07, 0.9)], ok, 0, 2);
    for (const s of [-1, 1]) pl(F, [at(s * 0.13, 0.82), at(s * 0.19, 0.8)], ok, 0, 2);
    // the ruff: chevrons of fur down the chest
    for (let m = 0; m < 5; m++) {
      const v = 0.58 - m * 0.07;
      pl(F, [at(-0.09 + m * 0.008, v), at(0, v - 0.04), at(0.09 - m * 0.008, v)], ok, 0, 2);
    }
    // face
    const fc = new Path2D();
    for (const s of [-1, 1]) {
      pl(
        fc,
        [at(s * 0.1 - 0.035, 0.775), at(s * 0.1, 0.795), at(s * 0.1 + 0.035, 0.775), at(s * 0.1, 0.762)],
        ok,
        1,
        2,
      );
      for (let m = 0; m < 3; m++) pl(F, [at(s * 0.07, 0.71 - m * 0.012), at(s * 0.24, 0.73 - m * 0.03)], ok, 0, 2);
    }
    pl(fc, [at(-0.018, 0.725), at(0.018, 0.725), at(0, 0.705)], ok, 1, 2);
    pl(fc, [at(0, 0.705), at(0, 0.69)], ok, 0, 2);
    pl(fc, [at(-0.03, 0.675), at(0, 0.69), at(0.03, 0.675)], ok, 0, 2);
    // paws
    for (const s of [-0.07, 0.07]) {
      fc.moveTo(...at(s + 0.05, 0.02));
      fc.ellipse(...at(s, 0.02), z * 0.05, z * 0.028, 0, PI, TAU);
    }
    ST(c, T, O.ink2, al * 0.65, lw * 0.5);
    ST(c, F, O.ink, al * 0.7, lw * 0.5);
    ST(c, P, O.ink, al, lw * 0.9);
    ST(c, fc, O.ink, al, lw * 0.75);
    const ey = new Path2D();
    for (const s of [-1, 1]) {
      const [x, y] = at(s * 0.1, 0.778);
      if (ok(x, y, 2)) dot(ey, x, y, Math.max(0.7, z * 0.012));
    }
    FL(c, ey, O.acc, al);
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
    const cg = sm(a * 1.6 - 0.1);
    K.cloud(c, O, G.X(1.15 - d * 0.12, 0)[0], G.X(0, 0.2)[1], U * 0.95, U * 0.2, 13, cg * ga);
    K.cloud(c, O, G.X(2.05 - d * 0.2, 0)[0], G.X(0, 0.12)[1], U * 0.6, U * 0.14, 29, cg * ga * 0.9);
    c.globalAlpha = 1;
    const yG = 0.95;
    // back row: smaller homes across the bowl of the cul-de-sac
    const back = new Path2D(),
      backF = new Path2D(),
      bfill = new Path2D(),
      bsnow = new Path2D(),
      bs = [];
    const gb = sm(a * 2 - 0.25);
    G.dy = (1 - gb) * U * 0.1;
    for (let k = 0; k < 6; k++) {
      const u0 = 0.62 + k * 0.29,
        uw = 0.29,
        base = 0.6,
        wh = 0.13,
        rr = 0.07,
        mx = u0 + uw / 2;
      G.shape(bfill, [
        [u0, base],
        [u0, base - wh],
        [mx, base - wh - rr],
        [u0 + uw, base - wh],
        [u0 + uw, base],
      ]);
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
          [u0 - 0.015, base - wh + 0.005],
          [mx, base - wh - rr],
          [u0 + uw + 0.015, base - wh + 0.005],
        ],
        0,
      );
      G.rect(backF, u0 + uw * 0.5, base - wh * 0.72, uw * 0.4, wh * 0.72);
      G.rect(backF, u0 + uw * 0.12, base - wh * 0.7, uw * 0.22, wh * 0.32);
      bs.push([
        [u0 - 0.022, base - wh + 0.006],
        [mx, base - wh - rr - 0.016],
        [u0 + uw + 0.022, base - wh + 0.006],
        [u0 + uw + 0.01, base - wh + 0.016],
        [mx, base - wh - rr + 0.006],
        [u0 - 0.01, base - wh + 0.016],
      ]);
    }
    c.fillStyle = O.paper;
    c.globalAlpha = ga * gb;
    c.fill(bfill);
    ST(c, back, O.ink, ga * gb * 0.75, lw * 0.75);
    ST(c, backF, O.ink, ga * gb * 0.5, lw * 0.5);
    for (const s of bs) G.shape(bsnow, s);
    c.fillStyle = O.paper;
    c.fill(bsnow);
    const bo = new Path2D();
    for (const s of bs) G.poly(bo, s, 1);
    ST(c, bo, O.ink, ga * gb * 0.6, lw * 0.6);
    // front row: three attached units, gable to the street, garage + door + window each
    const fr = new Path2D(),
      fine = new Path2D(),
      ffill = new Path2D(),
      snow = [],
      lit = [];
    const gf = sm(a * 2.1 - 0.4);
    G.dy = (1 - gf) * U * 0.12;
    for (let k = 0; k < 3; k++) {
      const u0 = 0.72 + k * 0.56,
        uw = 0.56,
        wh = 0.25,
        rr = 0.14,
        mx = u0 + uw / 2,
        top = yG - wh;
      G.shape(ffill, [
        [u0, yG],
        [u0, top],
        [mx, top - rr],
        [u0 + uw, top],
        [u0 + uw, yG],
      ]);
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
          [u0 - 0.03, top + 0.012],
          [mx, top - rr],
          [u0 + uw + 0.03, top + 0.012],
        ],
        0,
      );
      for (let v = top + 0.03; v < yG - 0.005; v += 0.028) G.L(fine, u0, v, u0 + uw, v);
      const gx = u0 + uw * 0.46,
        gw = uw * 0.46,
        gh = wh * 0.74;
      G.rect(fr, gx, yG - gh, gw, gh);
      for (let m = 1; m < 4; m++) G.L(fr, gx, yG - gh + (gh * m) / 4, gx + gw, yG - gh + (gh * m) / 4);
      for (let m = 1; m < 4; m++) G.L(fine, gx + (gw * m) / 4, yG - gh, gx + (gw * m) / 4, yG);
      G.rect(fr, u0 + uw * 0.08, yG - wh * 0.74, uw * 0.14, wh * 0.74);
      G.arc(fr, u0 + uw * 0.19, yG - wh * 0.38, 0.006);
      const wx = u0 + uw * 0.25,
        wy = yG - wh * 0.68;
      lit.push([wx, wy, uw * 0.16, wh * 0.34, k == 1]);
      G.arc(fr, mx, top - rr * 0.42, 0.024);
      snow.push([
        [u0 - 0.045, top + 0.014],
        [mx, top - rr - 0.03],
        [u0 + uw + 0.045, top + 0.014],
        [u0 + uw + 0.03, top + 0.03],
        [mx + 0.08, top - rr * 0.45],
        [mx, top - rr - 0.004],
        [mx - 0.1, top - rr * 0.4],
        [u0 - 0.03, top + 0.03],
      ]);
    }
    c.fillStyle = O.paper;
    c.globalAlpha = ga * gf;
    c.fill(ffill);
    ST(c, fine, O.ink, ga * gf * 0.4, lw * 0.45);
    for (const [u, v, ww, hh, on] of lit) {
      const P = new Path2D();
      G.shape(P, [
        [u, v],
        [u + ww, v],
        [u + ww, v + hh],
        [u, v + hh],
      ]);
      c.fillStyle = O.paper;
      c.globalAlpha = ga * gf;
      c.fill(P);
      if (on) {
        FL(c, P, O.acc, ga * gf * 0.55);
      }
      G.rect(fr, u, v, ww, hh);
      G.L(fr, u + ww / 2, v, u + ww / 2, v + hh);
      G.L(fr, u, v + hh / 2, u + ww, v + hh / 2);
    }
    ST(c, fr, O.ink, ga * gf, lw);
    const sn = new Path2D(),
      so = new Path2D();
    for (const s of snow) {
      G.shape(sn, s);
      G.poly(so, s, 1);
    }
    FL(c, sn, O.paper, ga * gf);
    ST(c, so, O.ink, ga * gf * 0.8, lw * 0.75);
    G.dy = 0;
    // snowbank with shovelled driveways, the curb of the turning circle
    const gr = new Path2D(),
      gfine = new Path2D();
    G.cv(gr, 140, (t) => {
      const u = 0.5 + t * 1.95,
        inDrive = [0, 1, 2].some((k) => {
          const gx = 0.72 + k * 0.56 + 0.56 * 0.46;
          return u > gx && u < gx + 0.26;
        });
      return inDrive ? null : [u, yG + 0.02 - 0.022 * Math.abs(Math.sin(u * 9))];
    });
    for (const k of [0, 1, 2]) {
      const gx = 0.72 + k * 0.56 + 0.56 * 0.46;
      G.L(gfine, gx, yG, gx - 0.04, yG + 0.14);
      G.L(gfine, gx + 0.26, yG, gx + 0.3, yG + 0.14);
    }
    G.cv(gr, 120, (t) => {
      const an = PI * (1.04 + t * 0.92);
      return [1.55 + Math.cos(an) * 1.05, 1.22 + Math.sin(an) * 0.1];
    });
    G.cv(gfine, 120, (t) => {
      const an = PI * (1.06 + t * 0.88);
      return [1.55 + Math.cos(an) * 1.0, 1.22 + Math.sin(an) * 0.08];
    });
    ST(c, gr, O.ink, ga * 0.8, lw * 0.8);
    ST(c, gfine, O.ink, ga * 0.45, lw * 0.5);
    // the shovel stuck in the bank beside the first garage
    const sg = sm(a * 2.4 - 1),
      sv = new Path2D();
    if (sg > 0.01) {
      const u0 = 0.66,
        v0 = yG + 0.01,
        an = -0.22;
      const X2 = (s, t) => [u0 + Math.sin(an) * -s + Math.cos(an) * t, v0 - Math.cos(an) * s + Math.sin(an) * t];
      G.poly(sv, [X2(0.04, -0.006), X2(0.36, -0.006)], 0);
      G.poly(sv, [X2(0.04, 0.006), X2(0.36, 0.006)], 0);
      G.poly(
        sv,
        [X2(0.36, -0.006), X2(0.37, -0.03), X2(0.43, -0.03), X2(0.43, 0.03), X2(0.37, 0.03), X2(0.36, 0.006)],
        0,
      );
      G.poly(sv, [X2(0.39, -0.018), X2(0.41, -0.018), X2(0.41, 0.018), X2(0.39, 0.018)], 1);
      G.poly(
        sv,
        [
          X2(0.06, -0.07),
          X2(0.02, -0.075),
          X2(-0.05, -0.07),
          X2(-0.05, 0.07),
          X2(0.02, 0.075),
          X2(0.06, 0.07),
          X2(0.04, 0),
          X2(0.06, -0.07),
        ],
        0,
      );
      ST(c, sv, O.ink, ga * sg, lw);
    }
    // boot-prints along the walk: his rounds, laid down as the entry arrives
    const fp = new Path2D(),
      nf = 22;
    for (let k = 0; k < nf; k++) {
      if (k / nf > sm(a * 1.5 - 0.3)) break;
      const u = 0.6 + k * 0.08,
        v = yG + 0.07 + (k % 2 ? 0.014 : -0.004) + Math.sin(k * 0.7) * 0.008,
        [x, y] = G.X(u, v),
        r = U * 0.008;
      if (ok(x, y, r * 2)) {
        fp.moveTo(x + r * 1.5, y);
        fp.ellipse(x, y, r * 1.5, r * 0.7, 0, 0, TAU);
      }
    }
    FL(c, fp, O.ink2, ga * 0.3);
    // the cat: sits bottom-left as on the poster, long fur, white bib and ruff, grey tabby markings, tail round the paws
    const ca = sm(a * 2.2 - 1);
    if (ca > 0.01) longcat(c, O, ...G.X(0.34, 1.2), U * 0.5, ga * ca, lw);
    const [sx0, sy0] = G.X(0.1, -0.05),
      [sx1, sy1] = G.X(aw + 0.05, yG);
    flakes(c, O, sx0, sy0, sx1, sy1, Math.round(55 * ga), 121, O.ink2, ga * 0.5);
    c.globalAlpha = 1;
  }

  /* ii. the station platform where he met Sonya: tracks to the vanishing point, canopy posts, a train light far off,
       the book she dropped lying open, and the 1964 quarter he kept as change */
  function platform(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.4,
      ah = 1.22,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.24), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const VP = [0.95, 0.46],
      near = 1.22,
      lerp = (A, z) => [VP[0] + (A[0] - VP[0]) / z, VP[1] + (A[1] - VP[1]) / z];
    const gd = sm(a * 1.7),
      zs = (z) => 1 + (z - 1) * Math.max(0.05, gd);
    const hz = new Path2D();
    G.L(hz, 0.05, VP[1], aw, VP[1]);
    G.cv(hz, 120, (t) => {
      const u = 0.05 + t * (aw - 0.05);
      if (Math.abs(u - VP[0]) < 0.05) return null;
      return [
        u,
        VP[1] -
          0.02 -
          0.025 * Math.abs(Math.sin(u * 13)) * (u < VP[0] ? 1 : 0.6) -
          0.01 * R(Math.floor(u * 40), 3),
      ];
    });
    ST(c, hz, O.ink, ga * 0.55, lw * 0.6);
    const tr = new Path2D(),
      sl = new Path2D(),
      rails = [
        [0.0, near],
        [0.36, near],
        [0.62, near],
        [0.98, near],
      ],
      EDGE = [1.55, near],
      IN = [2.3, near];
    for (const R0 of rails) G.poly(tr, [R0, lerp(R0, zs(14))], 0);
    const off = (((p * 0.9) % 1) + 1) % 1;
    for (let k = 0; k < 26; k++) {
      const z = 1 + (k + off) * 0.32;
      if (z > zs(14)) break;
      for (const [A, B] of [
        [rails[0], rails[1]],
        [rails[2], rails[3]],
      ]) {
        const a1 = lerp([A[0] - 0.06, A[1]], z),
          b1 = lerp([B[0] + 0.06, B[1]], z);
        G.L(sl, a1[0], a1[1], b1[0], b1[1]);
      }
    }
    ST(c, tr, O.ink, ga * 0.9, lw * 0.9);
    ST(c, sl, O.ink, ga * 0.5, lw * 0.55);
    const pf = new Path2D(),
      pj = new Path2D(),
      ts = new Path2D();
    G.poly(pf, [EDGE, lerp(EDGE, zs(14))], 0);
    G.poly(
      pf,
      [
        [EDGE[0], EDGE[1]],
        [EDGE[0] - 0.04, EDGE[1] + 0.1],
      ],
      0,
    );
    for (let k = 0; k < 12; k++) {
      const z = 1 + k * 0.5;
      if (z > zs(14)) break;
      const A = lerp(EDGE, z),
        B = lerp(IN, z);
      G.L(pj, A[0], A[1], B[0], B[1]);
    }
    const T0 = [1.64, near];
    G.poly(pj, [T0, lerp(T0, zs(14))], 0);
    for (let k = 0; k < 60; k++) {
      const z = 1 + k * 0.18;
      if (z > zs(14)) break;
      const A = lerp([1.585, near], z),
        r = (U * 0.008) / z;
      const [x, y] = G.X(A[0], A[1]);
      if (ok(x, y, r + 1)) {
        ts.moveTo(x + r, y);
        ts.arc(x, y, r, 0, TAU);
      }
    }
    ST(c, pf, O.ink, ga, lw);
    ST(c, pj, O.ink, ga * 0.35, lw * 0.5);
    FL(c, ts, O.acc, ga * 0.7);
    const cp = new Path2D(),
      cr = new Path2D(),
      PB = [2.1, near - 0.02],
      PH = 0.95;
    let last = null;
    for (let k = 0; k < 9; k++) {
      const z = 1 + k * 0.55;
      if (z > zs(14)) break;
      const B = lerp(PB, z),
        T = [B[0], B[1] - PH / z],
        gk = sm(a * 2.3 - 0.12 * k - 0.2);
      if (gk < 0.02) continue;
      G.L(cp, B[0], B[1], B[0], B[1] - (PH / z) * gk);
      if (gk > 0.98) {
        G.L(cp, B[0], T[1] + 0.04 / z, B[0] - 0.12 / z, T[1] + 0.01 / z);
        if (last) G.L(cr, last[0], last[1], T[0], T[1]);
        last = T;
      }
    }
    if (last) {
      const E1 = lerp([PB[0] - 0.5, near - 0.02 - PH], 1),
        E2 = lerp([PB[0] - 0.5, near - 0.02 - PH], zs(14));
      G.poly(cr, [E1, E2], 0);
      G.poly(cr, [[PB[0], near - 0.02 - PH], E1], 0);
      G.poly(
        cr,
        [
          [PB[0], near - 0.02 - PH],
          [aw, near - 0.02 - PH - 0.04],
        ],
        0,
      );
    }
    ST(c, cp, O.ink, ga * 0.85, lw * 0.85);
    ST(c, cr, O.ink, ga * 0.7, lw * 0.7);
    const tg = sm(a * 2 - 0.8);
    if (tg > 0.02) {
      const z = 7 - 2.2 * cl(-d, 0, 1),
        C0 = lerp([0.49, near], z),
        fw = (0.5 / z) * 1.1,
        fh = 0.62 / z,
        tp = new Path2D();
      G.rect(tp, C0[0] - fw / 2, C0[1] - fh, fw, fh);
      G.rect(tp, C0[0] - fw * 0.35, C0[1] - fh * 0.85, fw * 0.7, fh * 0.3);
      ST(c, tp, O.ink, ga * tg * 0.8, lw * 0.7);
      const [lx, ly] = G.X(C0[0], C0[1] - fh * 0.3),
        lr = Math.max(1.4, (U * 0.06) / z);
      if (ok(lx, ly, lr)) {
        c.globalAlpha = ga * tg * 0.25;
        c.fillStyle = O.acc;
        c.beginPath();
        c.arc(lx, ly, lr * 3, 0, TAU);
        c.fill();
        c.globalAlpha = ga * tg;
        c.beginPath();
        c.arc(lx, ly, lr, 0, TAU);
        c.fill();
      }
    }
    const bg = sm(a * 2.3 - 0.9);
    if (bg > 0.01) {
      const bk = new Path2D(),
        bt = new Path2D(),
        bfill = new Path2D();
      G.dy = (1 - bg) * -U * 0.06;
      const c0 = [1.78, 1.06],
        pw = 0.3,
        pdp = 0.13,
        sk = 0.08;
      const pageL = [],
        pageR = [];
      for (let m = 0; m <= 12; m++) {
        const s = m / 12;
        pageR.push([c0[0] + s * pw, c0[1] - 0.018 * Math.sin(s * PI) * 0.9 - 0.012 * (1 - s)]);
        pageL.push([c0[0] - s * pw, c0[1] - 0.018 * Math.sin(s * PI) * 0.9 - 0.012 * (1 - s)]);
      }
      const R1 = pageR.map((q) => [q[0] - sk, q[1] - pdp]),
        L1 = pageL.map((q) => [q[0] - sk, q[1] - pdp]);
      G.shape(bfill, [...pageR, ...R1.slice().reverse()]);
      G.shape(bfill, [...pageL, ...L1.slice().reverse()]);
      c.fillStyle = O.paper;
      c.globalAlpha = ga * bg;
      c.fill(bfill);
      G.poly(bk, pageR, 0);
      G.poly(bk, R1, 0);
      G.poly(bk, pageL, 0);
      G.poly(bk, L1, 0);
      G.poly(bk, [pageR[12], R1[12]], 0);
      G.poly(bk, [pageL[12], L1[12]], 0);
      G.poly(bk, [c0, [c0[0] - sk, c0[1] - pdp]], 0);
      G.poly(
        bk,
        [
          [c0[0] - pw - 0.01, c0[1] + 0.012],
          [c0[0] + pw + 0.01, c0[1] + 0.012],
          [c0[0] + pw + 0.01 - sk, c0[1] - pdp + 0.004],
        ],
        0,
      );
      for (let m = 1; m < 8; m++) {
        const t = m / 8.5;
        for (const sg2 of [-1, 1]) {
          const a0 = 0.12,
            a1 = 0.9 - 0.25 * R(m, sg2 + 5);
          G.L(
            bt,
            c0[0] + sg2 * pw * a0 - t * sk,
            c0[1] - 0.012 - t * pdp,
            c0[0] + sg2 * pw * a1 - t * sk,
            c0[1] - 0.012 - t * pdp,
          );
        }
      }
      ST(c, bt, O.ink, ga * bg * 0.4, lw * 0.45);
      ST(c, bk, O.ink, ga * bg, lw * 0.85);
      G.dy = 0;
    }
    const qg = sm(a * 2.4 - 1.2);
    if (qg > 0.01) {
      const [qx, qy] = G.X(2.2, 1.04),
        qr = U * 0.13,
        qy2 = 0.55,
        q = new Path2D(),
        qd = new Path2D(),
        rot = d * 0.4;
      c.globalAlpha = ga * qg;
      c.fillStyle = O.paper;
      c.beginPath();
      c.ellipse(qx, qy, qr, qr * qy2, 0, 0, TAU);
      c.fill();
      circ(q, qx, qy, qr, ok, 0, TAU, qr * qy2);
      circ(q, qx, qy, qr * 0.86, ok, 0, TAU, qr * 0.86 * qy2);
      trace(
        q,
        40,
        (t) => {
          const an = t * PI;
          return [qx + Math.cos(an) * qr, qy + Math.sin(an) * qr * qy2 + qr * 0.12];
        },
        ok,
        0,
      );
      for (let m = 0; m < 44; m++) {
        const an = (m / 44) * TAU + rot;
        if (Math.sin(an) < -0.2) continue;
        const x = qx + Math.cos(an) * qr,
          y = qy + Math.sin(an) * qr * qy2;
        q.moveTo(x, y);
        q.lineTo(x, y + qr * 0.12 * (Math.sin(an) > 0 ? 1 : 0.4));
      }
      const E = (u, v) => {
        const cs = Math.cos(rot),
          sn = Math.sin(rot),
          x = u * cs - v * sn,
          y = u * sn + v * cs;
        return [qx + x * qr * 0.7, qy + y * qr * 0.7 * qy2];
      };
      const wing = (sg) => {
        const pts = [];
        for (let m = 0; m <= 10; m++) {
          const t = m / 10;
          pts.push(E(sg * (0.12 + 0.78 * t), -0.1 - 0.55 * Math.sin(t * PI * 0.9) + 0.2 * t));
        }
        for (let m = 10; m >= 0; m--) {
          const t = m / 10;
          pts.push(E(sg * (0.12 + 0.72 * t), 0.1 - 0.1 * Math.sin(t * PI) + 0.25 * t * t));
        }
        return pts;
      };
      pl(qd, wing(-1), ok, 1, 2);
      pl(qd, wing(1), ok, 1, 2);
      pl(qd, [E(-0.1, -0.3), E(0.1, -0.3), E(0.13, 0.35), E(0, 0.5), E(-0.13, 0.35)], ok, 1, 2);
      const eh = E(0, -0.42);
      circ(qd, eh[0], eh[1], qr * 0.07, ok, 0, TAU, qr * 0.07 * qy2);
      for (const sg of [-1, 1])
        for (let m = 1; m < 5; m++) {
          const t = m / 5;
          pl(
            qd,
            [
              E(sg * (0.15 + 0.7 * t), -0.05 - 0.4 * Math.sin(t * PI * 0.9) + 0.2 * t),
              E(sg * (0.15 + 0.65 * t), 0.05 + 0.2 * t * t),
            ],
            ok,
            0,
            2,
          );
        }
      pl(qd, [E(-0.5, 0.6), E(0.5, 0.45)], ok, 0, 2);
      ST(c, q, O.ink, ga * qg, lw * 0.8);
      ST(c, qd, O.ink, ga * qg * 0.75, lw * 0.55);
      const [tx, ty] = G.X(2.2, 1.17);
      if (ok(tx, ty, U * 0.05)) {
        c.globalAlpha = ga * qg * 0.8;
        c.fillStyle = O.ink2;
        c.font = `${Math.max(8, U * 0.065)}px ${K.MONO}`;
        c.textAlign = 'center';
        c.fillText('1964', tx, ty);
        c.textAlign = 'left';
      }
    }
    c.globalAlpha = 1;
  }

  /* ======================= ETERNAL SUNSHINE ======================= */
  /* i. on the frozen river at night, seen from above: two figures on their backs holding hands beside a long crack,
       stars reflected in the ice */
  function figTop(c, O, G, u0, v0, L, an, hair, ga, lw) {
    const cs = Math.cos(an),
      sn = Math.sin(an),
      X = (s, t) => G.X(u0 + (s * cs - t * sn) * L, v0 + (s * sn + t * cs) * L),
      ok = O.ok;
    const fill = new Path2D(),
      P = new Path2D(),
      F = new Path2D(),
      A = new Path2D();
    const coat = [
        [-0.11, 0.1],
        [-0.13, 0.16],
        [-0.12, 0.42],
        [-0.1, 0.5],
        [0.1, 0.5],
        [0.12, 0.42],
        [0.13, 0.16],
        [0.11, 0.1],
      ],
      legL = [
        [-0.085, 0.5],
        [-0.09, 0.86],
        [-0.03, 0.86],
        [-0.01, 0.5],
      ],
      legR = [
        [0.01, 0.5],
        [0.03, 0.86],
        [0.09, 0.86],
        [0.085, 0.5],
      ];
    const shp = (pts) => {
      pts.forEach((q, k) => {
        const [x, y] = X(q[0], q[1]);
        k ? fill.lineTo(x, y) : fill.moveTo(x, y);
      });
      fill.closePath();
      pl(
        P,
        pts.map((q) => X(q[0], q[1])),
        ok,
        1,
        3,
      );
    };
    shp(legL);
    shp(legR);
    shp(coat);
    for (const s of [-0.06, 0.06]) {
      const [x, y] = X(s, 0.89),
        r = L * G.U * 0.04;
      fill.moveTo(x + r, y);
      fill.ellipse(x, y, r * 0.9, r * 1.2, an, 0, TAU);
      trace(
        P,
        20,
        (t) => [
          x + Math.cos(t * TAU) * r * 0.9 * cs - Math.sin(t * TAU) * r * 1.2 * sn,
          y + Math.cos(t * TAU) * r * 0.9 * sn + Math.sin(t * TAU) * r * 1.2 * cs,
        ],
        ok,
        0,
      );
    }
    const [hx, hy] = X(0, 0.035),
      hr = L * G.U * 0.06;
    fill.moveTo(hx + hr, hy);
    fill.arc(hx, hy, hr, 0, TAU);
    c.fillStyle = O.paper;
    c.globalAlpha = ga;
    c.fill(fill);
    trace(P, 30, (t) => [hx + Math.cos(t * TAU) * hr, hy + Math.sin(t * TAU) * hr], ok, 0);
    pl(F, [X(-0.05, 0.12), X(0, 0.2), X(0.05, 0.12)], ok, 0, 3);
    pl(F, [X(0, 0.2), X(0, 0.5)], ok, 0, 3);
    pl(F, [X(-0.09, 0.3), X(-0.05, 0.38)], ok, 0, 3);
    pl(F, [X(0.08, 0.26), X(0.05, 0.34)], ok, 0, 3);
    pl(F, [X(-0.07, 0.6), X(-0.06, 0.78)], ok, 0, 3);
    pl(F, [X(0.06, 0.62), X(0.055, 0.8)], ok, 0, 3);
    const up = an - PI / 2;
    if (hair)
      for (let m = 0; m < 14; m++) {
        const a0 = up - PI * 0.55 + (m / 13) * PI * 1.1,
          ra = hr * (1.35 + 0.55 * R(m, 5));
        trace(
          A,
          8,
          (t) => {
            const r = hr * 0.9 + (ra - hr * 0.9) * t,
              aa = a0 + Math.sin(t * 3 + m) * 0.15;
            return [hx + Math.cos(aa) * r, hy + Math.sin(aa) * r];
          },
          ok,
          0,
        );
      }
    else {
      trace(
        P,
        20,
        (t) => {
          const aa = up - PI / 2 + t * PI;
          return [hx + Math.cos(aa) * hr * 1.04, hy + Math.sin(aa) * hr * 1.04];
        },
        ok,
        0,
      );
      for (let m = 0; m < 5; m++) {
        const aa = up - PI * 0.4 + m * PI * 0.2;
        pl(
          F,
          [
            [hx + Math.cos(aa) * hr * 0.3, hy + Math.sin(aa) * hr * 0.3],
            [hx + Math.cos(aa) * hr, hy + Math.sin(aa) * hr],
          ],
          ok,
          0,
          2,
        );
      }
    }
    ST(c, F, O.ink, ga * 0.6, lw * 0.5);
    ST(c, P, O.ink, ga, lw * 0.85);
    if (hair) ST(c, A, O.acc, ga * 0.9, lw * 0.9);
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
    const sc1 = new Path2D(),
      fr = new Path2D();
    for (let k = 0; k < 9; k++) {
      const cu = R(k, 3) * aw,
        cv = 0.1 + R(k, 4) * (ah - 0.2),
        rx = 0.4 + 0.6 * R(k, 5),
        ry = rx * 0.22,
        a0 = R(k, 6) * TAU,
        da = 0.6 + 0.9 * R(k, 7);
      G.cv(sc1, 40, (t) => {
        const an = a0 + da * t,
          u = cu + Math.cos(an) * rx - d * 0.05,
          v = cv + Math.sin(an) * ry;
        return u > 0 && u < aw && v > 0 && v < ah ? [u, v] : null;
      });
    }
    for (let k = 0; k < 70; k++) {
      const u = R(k, 11) * aw,
        v = R(k, 12) * ah,
        l = 0.03 + 0.05 * R(k, 13);
      G.L(fr, u, v, u + l, v + l * 0.35);
    }
    ST(c, sc1, O.ink, ga * 0.3, lw * 0.5);
    ST(c, fr, O.ink2, ga * 0.35, lw * 0.45);
    const st = new Path2D(),
      gl = new Path2D();
    for (let j = 0; j < 55; j++) {
      const u = R(j, 21) * aw,
        v = R(j, 22) * ah,
        [x, y] = G.X(u, v),
        s = (0.7 + 1.6 * R(j, 23) ** 3) * sc * (0.7 + 0.3 * Math.sin(p * 3.2 + j * 1.7)) * sm(a * 2.2 - R(j, 24));
      if (s < 0.2 || !ok(x, y, s * 3)) continue;
      if (R(j, 25) < 0.16) {
        gl.moveTo(x - s * 3.2, y);
        gl.lineTo(x + s * 3.2, y);
        gl.moveTo(x, y - s * 3.2);
        gl.lineTo(x, y + s * 3.2);
      } else dot(st, x, y, s * 0.6);
    }
    FL(c, st, O.ink, ga * 0.75);
    ST(c, gl, O.acc, ga * 0.85, lw * 0.6);
    const G0 = sm(a * 1.6 - 0.15) * (0.85 + 0.15 * cl(0.5 - d, 0, 1)),
      ck = new Path2D(),
      cf = new Path2D();
    const walk = (Q, u, v, an, len, id, dep) => {
      const pts = [G.X(u, v)];
      const n = Math.ceil(len / 0.03);
      for (let s = 0; s < n; s++) {
        an += (R(id * 37 + s, 71) - 0.5) * 0.75;
        u += Math.cos(an) * 0.03;
        v += Math.sin(an) * 0.03;
        if (u < 0 || u > aw || v < 0 || v > ah) break;
        pts.push(G.X(u, v));
        if (dep > 0 && R(id * 37 + s, 72) < 0.12)
          walk(
            cf,
            u,
            v,
            an + (R(id + s, 73) < 0.5 ? -1 : 1) * (0.7 + 0.5 * R(id + s, 74)),
            len * (0.18 + 0.18 * R(id + s, 75)) * (1 - s / n),
            id * 7 + s,
            dep - 1,
          );
      }
      pl(Q, pts, ok, 0, 4);
    };
    if (G0 > 0.01) {
      walk(ck, 1.72, 0.52, -PI * 0.32, 1.1 * G0, 1, 2);
      walk(ck, 1.72, 0.52, PI * 0.68, 1.25 * G0, 2, 2);
      walk(ck, 1.72, 0.52, PI * 0.1, 0.35 * G0, 3, 1);
    }
    ST(c, ck, O.ink, ga, lw * 1.1);
    ST(c, cf, O.ink, ga * 0.7, lw * 0.55);
    const fg = sm(a * 2.1 - 0.7);
    if (fg > 0.01) {
      const L = 0.62,
        an = -0.18;
      const X1 = figTop(c, O, G, 1.18, 0.3 + (1 - fg) * 0.05, L, an, true, ga * fg, lw),
        X2 = figTop(c, O, G, 1.42, 0.27 + (1 - fg) * 0.05, L, an, false, ga * fg, lw);
      const hd = new Path2D();
      const a1 = X1(0.12, 0.17),
        h1 = X1(0.2, 0.42),
        a2 = X2(-0.12, 0.17),
        h2 = X2(-0.2, 0.42);
      pl(hd, [a1, h1], ok, 0, 3);
      pl(hd, [a2, h2], ok, 0, 3);
      const mx = (h1[0] + h2[0]) / 2,
        my = (h1[1] + h2[1]) / 2;
      pl(hd, [h1, [mx, my], h2], ok, 0, 3);
      const ou = X1(-0.12, 0.17),
        oh = X1(-0.17, 0.45),
        ou2 = X2(0.12, 0.17),
        oh2 = X2(0.17, 0.45);
      pl(hd, [ou, oh], ok, 0, 3);
      pl(hd, [ou2, oh2], ok, 0, 3);
      ST(c, hd, O.ink, ga * fg, lw * 0.85);
      const hh = new Path2D();
      if (ok(mx, my, 3)) dot(hh, mx, my, Math.max(1.2, U * 0.014));
      FL(c, hh, O.acc, ga * fg);
    }
    c.globalAlpha = 1;
  }

  /* ii. the bed on the beach at Montauk: a wooden bed with its comforter on the winter sand at night, the surf behind */
  function bed(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.4,
      ah = 1.15,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.24), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const yH = 0.36,
      shore = (u) => 0.66 + 0.035 * Math.sin(u * 2.6 + 0.8) + 0.015 * Math.sin(u * 7 + p * 1.2);
    const st = new Path2D();
    for (let j = 0; j < 40; j++) {
      const u = R(j, 31) * aw,
        v = R(j, 32) * (yH - 0.05),
        [x, y] = G.X(u, v),
        s = (0.6 + 1.4 * R(j, 33) ** 3) * sc * sm(a * 2.2 - R(j, 34));
      if (s > 0.2 && ok(x, y, s * 2)) dot(st, x, y, s * 0.6);
    }
    FL(c, st, O.ink, ga * 0.7);
    const [mx, my] = G.X(0.55 - d * 0.08, 0.12),
      mr = U * 0.055;
    if (ok(mx, my, mr)) {
      c.globalAlpha = ga * 0.85;
      c.fillStyle = O.acc2;
      c.beginPath();
      c.arc(mx, my, mr, 0, TAU);
      c.fill();
      c.fillStyle = O.paper;
      c.beginPath();
      c.arc(mx + mr * 0.4, my - mr * 0.15, mr * 0.9, 0, TAU);
      c.fill();
    }
    const sea = new Path2D();
    G.L(sea, 0, yH, aw, yH);
    for (let j = 1; j < 11; j++) {
      const t = Math.pow(j / 11, 1.45);
      G.cv(sea, 90, (s) => {
        const u = s * aw,
          ys = shore(u),
          v = yH + (ys - yH) * t;
        return v > ys - 0.01 || Math.sin(u / (0.06 * (1 + t * 2.6)) + j * 1.7 - p * (1 + t) * 1.4) > 0.4
          ? null
          : [u, v];
      });
    }
    ST(c, sea, O.ink, ga * 0.55, lw * 0.55);
    const sf = new Path2D();
    G.cv(sf, 140, (s) => [s * aw, shore(s * aw)]);
    G.cv(sf, 140, (s) => {
      const u = s * aw;
      return Math.sin(u * 9 - p * 2.2) > 0.75
        ? null
        : [u, shore(u) - 0.045 + 0.012 * Math.abs(Math.sin(u * 14 - p * 2))];
    });
    ST(c, sf, O.ink, ga * 0.85, lw * 0.8);
    const fo = new Path2D();
    G.cv(fo, 140, (s) => {
      const u = s * aw;
      return Math.sin(u * 5 + p * 1.6) > 0.2 ? null : [u, shore(u) + 0.03];
    });
    ST(c, fo, O.acc, ga * 0.6, lw * 0.7);
    const sd = new Path2D();
    for (let j = 0; j < 170; j++) {
      const u = R(j, 41) * aw,
        v0 = shore(u) + 0.03,
        v = v0 + Math.pow(R(j, 42), 0.8) * (ah - v0),
        [x, y] = G.X(u, v);
      if (ok(x, y, 1)) dot(sd, x, y, Math.max(0.45, 0.65 * sc));
    }
    FL(c, sd, O.ink2, ga * 0.5);
    const sp = new Path2D();
    for (let k = 0; k < 5; k++) {
      const u = 0.2 + k * 0.5 + R(k, 43) * 0.2,
        v = 0.85 + R(k, 44) * 0.22,
        rx = 0.1 + 0.08 * R(k, 45);
      G.cv(sp, 30, (t) => {
        const an = t * TAU;
        return [u + Math.cos(an) * rx * (1 + 0.15 * Math.sin(an * 3 + k)), v + Math.sin(an) * rx * 0.18];
      });
    }
    ST(c, sp, O.ink, ga * 0.4, lw * 0.5);
    const bg = sm(a * 2.1 - 0.45);
    if (bg < 0.01) {
      c.globalAlpha = 1;
      return;
    }
    G.dy = (1 - bg) * U * 0.12;
    const FLc = [1.05, 1.02],
      FR = [1.82, 1.06],
      BR = [2.08, 0.84],
      BL = [1.32, 0.81],
      hgt = 0.1,
      mt = 0.065;
    const up = (q, hh) => [q[0], q[1] - hh],
      lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    const fill = new Path2D(),
      P = new Path2D(),
      F = new Path2D(),
      Q = new Path2D();
    G.shape(fill, [FLc, FR, BR, up(BR, 0.36), up(BL, 0.36), up(BL, hgt + mt), up(FLc, hgt + mt)]);
    G.shape(fill, [up(FLc, 0.0), up(FLc, 0.2), up(FR, 0.2), up(FR, 0.0)]);
    c.globalAlpha = ga * bg;
    c.fillStyle = O.paper;
    c.fill(fill);
    for (const q of [FLc, FR]) G.L(P, q[0], q[1] + 0.02, q[0], q[1] - 0.2);
    for (const q of [BR, BL]) G.L(P, q[0], q[1] + 0.02, q[0], q[1] - 0.36);
    for (const q of [FLc, FR, BR, BL]) {
      G.arc(P, q[0], q[1] - (q == FLc || q == FR ? 0.2 : 0.36) - 0.012, 0.012);
    }
    G.L(P, FLc[0], FLc[1] - 0.2, FR[0], FR[1] - 0.2);
    G.L(P, FLc[0], FLc[1] - 0.03, FR[0], FR[1] - 0.03);
    for (let m = 1; m < 9; m++) {
      const t = m / 9,
        x = FLc[0] + (FR[0] - FLc[0]) * t,
        y = FLc[1] + (FR[1] - FLc[1]) * t;
      G.L(F, x, y - 0.2, x, y - 0.03);
    }
    G.L(P, BL[0], BL[1] - 0.36, BR[0], BR[1] - 0.36);
    G.L(P, BL[0], BL[1] - 0.31, BR[0], BR[1] - 0.31);
    for (let m = 1; m < 10; m++) {
      const t = m / 10,
        x = BL[0] + (BR[0] - BL[0]) * t,
        y = BL[1] + (BR[1] - BL[1]) * t;
      G.L(F, x, y - 0.31, x, y - hgt - mt);
    }
    G.L(P, FR[0], FR[1] - 0.05, BR[0], BR[1] - 0.05);
    const pil = (t0) => {
      const A = lerp(BL, BR, t0),
        B = lerp(BL, BR, t0 + 0.4),
        pts = [],
        cx = (A[0] + B[0]) / 2 + 0.02,
        cy = (A[1] + B[1]) / 2 - hgt - mt + 0.025;
      for (let m = 0; m <= 24; m++) {
        const an = (m / 24) * TAU;
        pts.push([
          cx + Math.cos(an) * 0.15 * (1 + 0.06 * Math.cos(an * 4)),
          cy + Math.sin(an) * 0.04 * (1 + 0.15 * Math.cos(an * 4)),
        ]);
      }
      return pts;
    };
    const pf = new Path2D();
    for (const t0 of [0.06, 0.52]) {
      const pts = pil(t0);
      G.shape(pf, pts);
      G.poly(Q, pts, 1);
    }
    const cf = [],
      wav = (t, k) => 0.012 * Math.sin(t * 19 + k) + 0.008 * Math.sin(t * 7 + k * 2);
    for (let m = 0; m <= 20; m++) {
      const t = m / 20,
        q = lerp(up(BL, hgt + mt), up(FLc, hgt + mt), t);
      cf.push([q[0] - 0.03, q[1] + 0.07 * t + wav(t, 1)]);
    }
    for (let m = 0; m <= 20; m++) {
      const t = m / 20,
        q = lerp(up(FLc, hgt + mt), up(FR, hgt + mt), t);
      cf.push([q[0], q[1] + 0.075 + wav(t, 2)]);
    }
    for (let m = 0; m <= 14; m++) {
      const t = m / 14,
        q = lerp(up(FR, hgt + mt), up(BR, hgt + mt), t);
      cf.push([q[0] + 0.02, q[1] + 0.07 * (1 - t) + wav(t, 3)]);
    }
    const ctop = [0, 1, 2, 3, 4, 5, 6].map((m) => {
      const q = lerp(up(BL, hgt + mt), up(BR, hgt + mt), m / 6);
      return [q[0], q[1] + 0.06];
    });
    const comf = new Path2D();
    G.shape(comf, [...cf, [BR[0] + 0.02, BR[1] - hgt - mt + 0.06], [BL[0] - 0.03, BL[1] - hgt - mt + 0.06]]);
    c.fillStyle = O.paper;
    c.fill(comf);
    FL(c, comf, O.acc, ga * bg * 0.18);
    c.fillStyle = O.paper;
    c.globalAlpha = ga * bg;
    c.fill(pf);
    G.poly(P, cf, 0);
    G.poly(
      P,
      [cf[cf.length - 1], [BR[0] + 0.02, BR[1] - hgt - mt + 0.06], [BL[0] - 0.03, BL[1] - hgt - mt + 0.06], cf[0]],
      0,
    );
    for (let m = 0; m < 7; m++) {
      const t = 0.15 + m * 0.11,
        q = lerp(up(FLc, hgt + mt), up(FR, hgt + mt), t);
      G.cv(F, 10, (s) => [
        q[0] + 0.01 * Math.sin(s * 3 + m),
        q[1] + 0.075 + wav(t, 2) - s * 0.12 + (m % 2 ? 0.02 * s : 0),
      ]);
    }
    for (let m = 0; m < 4; m++) {
      const t = 0.2 + m * 0.2,
        q = lerp(up(FLc, hgt + mt), up(BL, hgt + mt), t);
      G.cv(F, 10, (s) => [q[0] + s * 0.25, q[1] + 0.03 + s * 0.02 * Math.sin(m + s * 3)]);
    }
    G.poly(P, ctop, 0);
    ST(c, F, O.ink, ga * bg * 0.55, lw * 0.5);
    ST(c, P, O.ink, ga * bg, lw * 0.9);
    ST(c, Q, O.ink, ga * bg * 0.85, lw * 0.75);
    const mh = new Path2D();
    for (const q of [FLc, FR, BR])
      G.cv(mh, 12, (t) => [q[0] - 0.05 + t * 0.1, q[1] + 0.02 - 0.018 * Math.sin(t * PI)]);
    ST(c, mh, O.ink, ga * bg * 0.6, lw * 0.55);
    G.dy = 0;
    c.globalAlpha = 1;
  }

  /* iii. the corner of a house built on the beach, the real tide rising round it; boards and windows lift away as it is erased */
  function house(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.4,
      ah = 1.15,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.24), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const yH = 0.32,
      wl = 1.0 - 0.11 * sm(a * 1.6 - 0.2) - 0.03 * cl(d, 0, 1);
    const sea = new Path2D();
    G.L(sea, 0, yH, aw, yH);
    for (let j = 1; j < 10; j++) {
      const t = Math.pow(j / 10, 1.4),
        v = yH + (wl - yH) * t;
      G.cv(sea, 90, (s) => {
        const u = s * aw;
        return Math.sin(u / (0.055 * (1 + t * 2.4)) + j * 1.9 - p * (1 + t) * 1.3) > 0.4
          ? null
          : [u, v + 0.008 * Math.sin(u * 6 + j)];
      });
    }
    ST(c, sea, O.ink, ga * 0.5, lw * 0.55);
    const C0 = [1.3, 1.02],
      LW = [0.78, 0.86],
      RW = [2.02, 0.88],
      H0 = 0.5,
      H1 = 0.42,
      Ls = [];
    const Lp = (A, B) => Ls.push([A[0], A[1], B[0], B[1]]);
    const wallPt = (A, B, hA, hB, t, s) => [
      A[0] + (B[0] - A[0]) * t,
      A[1] + (B[1] - A[1]) * t - (hA + (hB - hA) * t) * s,
    ];
    for (const B of [LW, RW]) {
      Lp(C0, B);
      Lp([B[0], B[1]], [B[0], B[1] - H1]);
      for (let m = 1; m < 14; m++) {
        const s = m / 14;
        Lp(wallPt(C0, B, H0, H1, 0, s), wallPt(C0, B, H0, H1, 1, s));
      }
      Lp(wallPt(C0, B, H0, H1, 0, 1), wallPt(C0, B, H0, H1, 1, 1));
    }
    Lp(C0, [C0[0], C0[1] - H0]);
    Lp([C0[0] + 0.012, C0[1]], [C0[0] + 0.012, C0[1] - H0]);
    const win = (B, t0, t1, s0, s1) => {
      const q = [
        wallPt(C0, B, H0, H1, t0, s0),
        wallPt(C0, B, H0, H1, t1, s0),
        wallPt(C0, B, H0, H1, t1, s1),
        wallPt(C0, B, H0, H1, t0, s1),
      ];
      Lp(q[0], q[1]);
      Lp(q[1], q[2]);
      Lp(q[2], q[3]);
      Lp(q[3], q[0]);
      const tm = (t0 + t1) / 2,
        s2 = (s0 + s1) / 2;
      Lp(wallPt(C0, B, H0, H1, tm, s0), wallPt(C0, B, H0, H1, tm, s1));
      Lp(wallPt(C0, B, H0, H1, t0, s2), wallPt(C0, B, H0, H1, t1, s2));
    };
    win(LW, 0.3, 0.65, 0.42, 0.82);
    win(RW, 0.18, 0.42, 0.42, 0.82);
    const dq = [
      wallPt(C0, RW, H0, H1, 0.58, 0),
      wallPt(C0, RW, H0, H1, 0.78, 0),
      wallPt(C0, RW, H0, H1, 0.78, 0.78),
      wallPt(C0, RW, H0, H1, 0.58, 0.78),
    ];
    Lp(dq[0], dq[3]);
    Lp(dq[3], dq[2]);
    Lp(dq[2], dq[1]);
    const eL = wallPt(C0, LW, H0, H1, 1, 1),
      eC = [C0[0], C0[1] - H0],
      eR = wallPt(C0, RW, H0, H1, 1, 1),
      ov = 0.04,
      rg = [1.42, eC[1] - 0.3],
      rL = [1.0, eL[1] - 0.28],
      rR = [1.9, eR[1] - 0.26];
    Lp([eC[0], eC[1] + ov * 0.3], rg);
    Lp([eL[0] - ov, eL[1] + 0.01], rL);
    Lp(rL, rg);
    Lp(rg, rR);
    Lp(rR, [eR[0] + ov, eR[1] + 0.01]);
    Lp([eL[0] - ov, eL[1] + 0.01], [eC[0], eC[1] + ov * 0.3]);
    Lp([eC[0], eC[1] + ov * 0.3], [eR[0] + ov, eR[1] + 0.01]);
    for (let m = 1; m < 7; m++) {
      const t = m / 7;
      Lp(
        [eL[0] - ov + (eC[0] - eL[0] + ov) * t, eL[1] + 0.01 + (eC[1] - eL[1]) * t],
        [rL[0] + (rg[0] - rL[0]) * t, rL[1] + (rg[1] - rL[1]) * t],
      );
      Lp(
        [eC[0] + (eR[0] + ov - eC[0]) * t, eC[1] + (eR[1] - eC[1]) * t],
        [rg[0] + (rR[0] - rg[0]) * t, rg[1] + (rR[1] - rg[1]) * t],
      );
    }
    const q = cl(0.25 + d * 0.45, 0, 0.95),
      ue = 2.15 - 1.5 * q,
      pcL = 0.032;
    const keep = new Path2D(),
      fr1 = new Path2D(),
      fr2 = new Path2D(),
      dots = new Path2D(),
      hfill = new Path2D();
    G.shape(hfill, [
      C0,
      LW,
      [LW[0], LW[1] - H1],
      [eL[0] - ov, eL[1] + 0.01],
      rL,
      rg,
      rR,
      [eR[0] + ov, eR[1] + 0.01],
      [RW[0], RW[1] - H1],
      RW,
    ]);
    c.globalAlpha = ga * 0.9 * (1 - q * 0.6);
    c.fillStyle = O.paper;
    c.fill(hfill);
    const gh = sm(a * 2 - 0.2);
    Ls.forEach(([u1, v1, u2, v2], n) => {
      const len = Math.hypot(u2 - u1, v2 - v1),
        m = Math.max(1, Math.ceil(len / pcL));
      for (let k = 0; k < m; k++) {
        const t0 = k / m,
          t1 = (k + 1) / m,
          su = u1 + (u2 - u1) * t0,
          sv = v1 + (v2 - v1) * t0,
          eu = u1 + (u2 - u1) * t1,
          ev = v1 + (v2 - v1) * t1,
          cu = (su + eu) / 2,
          cv = (sv + ev) / 2,
          id = n * 131 + k;
        if (cv > wl + 0.004 && R(id, 40) < 0.7) continue;
        if ((1.05 - cv) / 0.6 > gh * 1.3) continue;
        const e = sm((cu - ue + (1.05 - cv) * 0.3 + (R(id, 41) - 0.5) * 0.3) / 0.45);
        const [sx, sy] = G.X(su, sv),
          [ex, ey] = G.X(eu, ev),
          cx = (sx + ex) / 2,
          cy2 = (sy + ey) / 2;
        if (e < 0.03) {
          if (ok(cx, cy2, 1)) {
            keep.moveTo(sx, sy);
            keep.lineTo(ex, ey);
          }
          continue;
        }
        const dx = e * U * (0.3 + 1.1 * R(id, 42)),
          dy = -e * U * (0.15 + 0.75 * R(id, 43)),
          rt = e * (R(id, 45) - 0.5) * 4,
          X = cx + dx,
          Y = cy2 + dy;
        if (!ok(X, Y, 2)) continue;
        if (e > 0.7) {
          if (R(id, 46) < 1.3 - e) dot(dots, X, Y, Math.max(0.5, 0.9 * sc * (1.4 - e)));
        } else {
          const hx2 = (ex - sx) / 2,
            hy2 = (ey - sy) / 2,
            cs = Math.cos(rt),
            sn = Math.sin(rt),
            ux = hx2 * cs - hy2 * sn,
            uy = hx2 * sn + hy2 * cs,
            Qp = e < 0.35 ? fr1 : fr2;
          Qp.moveTo(X - ux, Y - uy);
          Qp.lineTo(X + ux, Y + uy);
        }
      }
    });
    ST(c, keep, O.ink, ga, lw * 0.85);
    ST(c, fr1, O.ink, ga * 0.8, lw * 0.8);
    ST(c, fr2, O.acc, ga * 0.85, lw * 0.8);
    FL(c, dots, O.acc, ga * 0.7);
    const wt = new Path2D(),
      rf = new Path2D();
    for (let j = 0; j < 6; j++) {
      const v = wl + j * 0.028;
      G.cv(wt, 120, (s) => {
        const u = s * aw;
        return Math.sin(u * (8 + j * 2) - p * 2 - j) > 0.55 ? null : [u, v + 0.006 * Math.sin(u * 10 + p * 2 + j)];
      });
    }
    for (const [u1, v1, u2, v2] of Ls) {
      const r1 = 2 * wl - v1,
        r2 = 2 * wl - v2;
      if (Math.min(r1, r2) > wl + 0.16 || u1 > ue + 0.2) continue;
      G.cv(rf, Math.max(2, Math.ceil((Math.hypot(u2 - u1, r2 - r1) * U) / 4)), (t) => {
        const v = r1 + (r2 - r1) * t;
        if (v < wl + 0.01 || v > wl + 0.16 || Math.sin((v * U) / (2.4 * sc) + p * 2.4) > 0.35) return null;
        return [u1 + (u2 - u1) * t + 0.006 * Math.sin(v * 90 + p * 3), v];
      });
    }
    ST(c, rf, O.ink, ga * 0.3, lw * 0.55);
    ST(c, wt, O.ink, ga * 0.7, lw * 0.65);
    const fm = new Path2D();
    G.cv(fm, 40, (t) => [C0[0] - 0.25 + t * 0.5, wl - 0.004 - 0.012 * Math.abs(Math.sin(t * 12 - p * 2.5))]);
    ST(c, fm, O.acc, ga * 0.8, lw * 0.8);
    const bd = new Path2D();
    for (let k = 0; k < 4; k++) {
      const u = (R(k, 51) * aw + p * 0.25 * (1 + R(k, 52))) % aw,
        v = wl + 0.03 + R(k, 53) * 0.08,
        l = 0.08 + 0.06 * R(k, 54),
        an = (R(k, 55) - 0.5) * 0.5;
      G.L(
        bd,
        u - (Math.cos(an) * l) / 2,
        v - ((Math.sin(an) * l) / 2) * 0.3,
        u + (Math.cos(an) * l) / 2,
        v + ((Math.sin(an) * l) / 2) * 0.3,
      );
    }
    ST(c, bd, O.ink, ga * sm(a * 2 - 0.8) * 0.8, lw * 1.2);
    c.globalAlpha = 1;
  }

  /* ======================= PRIDE & PREJUDICE ======================= */
  const silMan = (s) =>
    [
      [0, -1],
      [0.06, -0.98],
      [0.08, -0.92],
      [0.07, -0.86],
      [0.13, -0.82],
      [0.17, -0.74],
      [0.2, -0.5],
      [0.25, -0.36],
      [0.31, -0.28],
      [0.22, -0.27],
      [0.12, -0.24],
      [0.1, 0],
      [0.04, 0],
      [0.02, -0.22],
      [-0.02, -0.22],
      [-0.04, 0],
      [-0.1, 0],
      [-0.12, -0.24],
      [-0.24, -0.27],
      [-0.34, -0.3],
      [-0.25, -0.38],
      [-0.19, -0.52],
      [-0.17, -0.74],
      [-0.13, -0.82],
      [-0.07, -0.86],
      [-0.08, -0.92],
      [-0.06, -0.98],
    ].map(([u, v]) => [u * (1 + 0.15 * s * (v > -0.5 ? 1 : 0)), v]);
  const silWoman = [
    [0, -1],
    [0.06, -0.97],
    [0.07, -0.9],
    [0.05, -0.85],
    [0.12, -0.8],
    [0.15, -0.7],
    [0.16, -0.5],
    [0.2, -0.3],
    [0.27, -0.08],
    [0.3, 0],
    [-0.26, 0],
    [-0.24, -0.1],
    [-0.18, -0.3],
    [-0.16, -0.5],
    [-0.15, -0.7],
    [-0.12, -0.8],
    [-0.05, -0.85],
    [-0.07, -0.9],
    [-0.06, -0.97],
  ];
  function silhouette(c, O, G, pts, u0, v0, ht, col, al, lw) {
    const m = pts.map(([u, v]) => [u0 + u * ht, v0 + v * ht]),
      P = new Path2D();
    G.shape(P, m);
    c.fillStyle = col;
    c.globalAlpha = al;
    c.fill(P);
    const Q = new Path2D();
    G.poly(Q, m, 1);
    ST(c, Q, col, al, lw * 0.6);
  }
  /* i. dawn: the sun just off the horizon behind a hedge line, mist in bands, a coated figure striding out of the fog
      toward a figure waiting in the field */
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
      hedge = (u) => yH - 0.035 - 0.022 * Math.abs(Math.sin(u * 11 + 0.5)) - 0.01 * Math.sin(u * 31);
    const su = 1.72,
      sr = 0.13,
      sv = yH + 0.04 - 0.1 * sm(a * 1.4) - d * 0.02,
      above = (u, v) => v < hedge(u) - 0.004;
    const sun = new Path2D(),
      ray = new Path2D(),
      sky = new Path2D();
    for (const f of [1, 0.7, 0.42])
      G.cv(sun, 60, (t) => {
        const u = su + Math.cos(t * TAU) * sr * f,
          v = sv + Math.sin(t * TAU) * sr * f;
        return above(u, v) ? [u, v] : null;
      });
    for (let k = 0; k < 34; k++) {
      const an = PI + (k / 33) * PI,
        l0 = sr * 1.3,
        l1 = sr * (2.2 + 1.4 * R(k, 81)) * sm(a * 1.5 - 0.2);
      if (l1 < l0) continue;
      G.cv(ray, 6, (t) => {
        const l = l0 + (l1 - l0) * t,
          u = su + Math.cos(an) * l,
          v = sv + Math.sin(an) * l;
        return above(u, v) ? [u, v] : null;
      });
    }
    c.save();
    const clp = new Path2D();
    G.shape(clp, [
      [-1, -1],
      [aw + 1, -1],
      ...Array.from({ length: 61 }, (_, m) => {
        const u = aw + 1 - ((aw + 2) * m) / 60;
        return [u, hedge(u)];
      }),
    ]);
    c.clip(clp);
    const [scx, scy] = G.X(su, sv);
    c.globalAlpha = ga * 0.22;
    c.fillStyle = O.acc;
    c.beginPath();
    c.arc(scx, scy, sr * U, 0, TAU);
    c.fill();
    c.restore();
    for (let j = 0; j < 7; j++) {
      const v = yH - 0.08 - j * 0.055;
      G.cv(sky, 90, (t) => {
        const u = t * aw;
        return Math.hypot(u - su, v - sv) < sr * 1.25 || Math.sin(u * 9 + j * 1.3 + p) < -0.55
          ? null
          : [u, v + 0.004 * Math.sin(u * 3 + j)];
      });
    }
    ST(c, sun, O.acc, ga * 0.9, lw * 0.85);
    ST(c, ray, O.acc, ga * 0.55, lw * 0.55);
    ST(c, sky, O.acc2, ga * 0.45, lw * 0.5);
    const hg = new Path2D(),
      hl = new Path2D(),
      trees = [
        [0.35, 0.2],
        [0.62, 0.13],
        [1.12, 0.24],
        [1.48, 0.15],
        [2.12, 0.22],
        [2.4, 0.12],
      ];
    G.shape(hg, [
      [0, yH + 0.004],
      ...Array.from({ length: 91 }, (_, m) => {
        const u = (m / 90) * aw;
        return [u, hedge(u)];
      }),
      [aw, yH + 0.004],
    ]);
    for (const [u, t] of trees) {
      const g = sm(a * 2 - 0.3 - u * 0.15);
      if (g < 0.02) continue;
      const r = t * 0.5 * g,
        cv = hedge(u) - r * 0.85;
      const pts = [];
      for (let m = 0; m <= 40; m++) {
        const an = (m / 40) * TAU,
          rr = 1 + 0.1 * Math.sin(an * 6 + u * 9) + 0.06 * Math.sin(an * 11);
        pts.push([u + Math.cos(an) * r * 0.85 * rr, cv + Math.sin(an) * r * rr]);
      }
      G.shape(hg, pts);
      G.poly(hl, pts, 1);
      G.L(hl, u, hedge(u), u, cv + r * 0.6);
    }
    G.cv(hl, 120, (t) => {
      const u = t * aw;
      return [u, hedge(u)];
    });
    FL(c, hg, O.paper, ga);
    FL(c, hg, O.ink, ga * 0.32);
    ST(c, hl, O.ink, ga * 0.8, lw * 0.7);
    const hh = new Path2D();
    for (let k = 0; k < 160; k++) {
      const u = R(k, 61) * aw,
        v = hedge(u) + 0.004 + R(k, 62) * (yH - hedge(u) - 0.006);
      G.L(hh, u, v, u + 0.02, v - 0.012);
    }
    ST(c, hh, O.ink, ga * 0.5, lw * 0.45);
    const fd = new Path2D();
    for (let k = -10; k <= 12; k++) {
      const u1 = su + k * 0.32;
      G.L(fd, su + k * 0.01, yH + 0.01, u1, ah);
    }
    for (let k = 0; k < 5; k++) {
      const v = yH + 0.03 + Math.pow(k / 5, 1.6) * 0.5;
      G.L(fd, 0, v, aw, v);
    }
    ST(c, fd, O.ink, ga * 0.22, lw * 0.45);
    const mg = sm(a * 2.1 - 0.9),
      ws = sm(a * 2.1 - 0.7);
    const mu = 1.5 + 0.04 * Math.sin(p * 0.8),
      mv = 0.82 + 0.06 * cl(-d, 0, 1),
      mh = 0.24 + 0.04 * cl(-d, 0, 1);
    if (mg > 0.01)
      silhouette(c, O, G, silMan(0.6 + 0.4 * Math.sin(p * 2.2)), mu, mv, mh, O.ink, ga * mg * 0.85, lw);
    if (ws > 0.01) silhouette(c, O, G, silWoman, 2.22, 1.04, 0.3, O.ink, ga * ws * 0.88, lw);
    const mi = new Path2D();
    for (let m = 0; m < 9; m++) {
      const v = yH + 0.04 + m * 0.045;
      G.cv(mi, 110, (t) => {
        const u = t * aw;
        return Math.sin(u * (5 + m) + m * 2 - p * 1.3 * (1 + m * 0.1)) > -0.2
          ? [u, v + 0.008 * Math.sin(u * 3 + p + m)]
          : null;
      });
    }
    c.setLineDash([U * 0.05, U * 0.02]);
    ST(c, mi, O.ink2, ga * 0.55, lw * 0.6);
    c.setLineDash([]);
    const gs = new Path2D();
    for (let k = 0; k < 70; k++) {
      const u = R(k, 71) * aw,
        v = ah - 0.02 - R(k, 72) * 0.08,
        l = 0.05 + 0.08 * R(k, 73),
        b = (R(k, 74) - 0.5) * 0.06 + 0.02 * Math.sin(p * 2 + k);
      G.cv(gs, 5, (t) => [u + b * t * t, v - l * t]);
    }
    ST(c, gs, O.ink, ga * 0.6, lw * 0.55);
    c.globalAlpha = 1;
  }

  /* ii. Stanage Edge: the gritstone escarpment in beds, a small figure on the jutting ledge, the Hope Valley falling away in ridges */
  function edge(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.4,
      ah = 1.18,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.24), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    K.cloud(c, O, G.X(1.9 - d * 0.15, 0)[0], G.X(0, 0.2)[1], U * 0.85, U * 0.17, 41, sm(a * 1.6) * ga);
    c.globalAlpha = 1;
    const wd = new Path2D();
    for (let k = 0; k < 6; k++) {
      const v = 0.08 + k * 0.06,
        u0 = ((R(k, 3) * 2.4 + p * 0.5) % 2.6) - 0.2;
      G.cv(wd, 20, (t) => [u0 + t * 0.5, v + 0.015 * Math.sin(t * 5 + k)]);
    }
    ST(c, wd, O.ink2, ga * 0.4, lw * 0.5);
    const rid = (k) => (u) =>
      0.36 +
      k * 0.085 +
      0.04 * Math.sin(u * (2.2 - 0.3 * k) + k * 1.7 + d * 0.15 * (k + 1)) +
      0.02 * Math.sin(u * 5.3 + k * 2);
    for (let k = 0; k < 4; k++) {
      const f = rid(k),
        nf = k < 3 ? rid(k + 1) : (u) => 1.2,
        P = new Path2D(),
        Q = new Path2D(),
        g = sm(a * 1.8 - k * 0.12);
      if (g < 0.01) continue;
      G.cv(P, 100, (t) => {
        const u = 0.6 + t * (aw - 0.6);
        return f(u) < nf(u) ? [u, f(u)] : null;
      });
      for (let j = 1; j < 5; j++)
        G.cv(Q, 80, (t) => {
          const u = 0.6 + t * (aw - 0.6),
            v = f(u) + j * 0.016;
          return v < nf(u) - 0.005 && Math.sin(u * 14 + j * 2 + k) > -0.3 ? [u, v] : null;
        });
      ST(c, P, O.ink, ga * g * (0.4 + 0.12 * k), lw * (0.6 + 0.1 * k));
      ST(c, Q, O.ink, ga * g * 0.25, lw * 0.45);
    }
    const fl = new Path2D(),
      fv0 = rid(3)(1.6) + 0.03;
    for (let k = 0; k < 9; k++) {
      const v = fv0 + k * 0.03 * (1 + k * 0.12);
      G.L(fl, 1.1, v, aw, v + 0.01 * Math.sin(k));
    }
    for (let k = 0; k < 14; k++) {
      const u = 1.2 + k * 0.1;
      G.L(fl, u, fv0, u + (u - 1.6) * 0.25, ah);
    }
    ST(c, fl, O.ink, ga * 0.22, lw * 0.45);
    const topE = (u) => 0.6 + 0.05 * Math.sin(u * 2.4 + 0.8),
      P = new Path2D(),
      bed = new Path2D(),
      sh = new Path2D(),
      fill = new Path2D();
    const prow = [1.52, 0.565],
      tip = [1.66, 0.59],
      foot = [1.42, ah];
    const outline = [
      [-0.05, ah],
      ...Array.from({ length: 31 }, (_, m) => {
        const u = -0.05 + (m / 30) * (prow[0] + 0.05);
        return [u, topE(u) - (u > 1.2 ? (u - 1.2) * 0.12 : 0)];
      }),
      tip,
      [1.6, 0.64],
      [1.62, 0.7],
      [1.5, 0.74],
      [1.54, 0.86],
      [1.46, 0.92],
      [1.48, 1.04],
      foot,
    ];
    G.shape(fill, outline);
    FL(c, fill, O.paper, ga);
    G.poly(P, outline, 0);
    const faceTop = (u) => topE(u) - (u > 1.2 ? (u - 1.2) * 0.12 : 0) + 0.05;
    for (let k = 0; k < 9; k++) {
      const vb = k * 0.065;
      G.cv(bed, 90, (t) => {
        const u = t * 1.5,
          v = faceTop(u) + vb + 0.01 * Math.sin(u * 7 + k * 3) + 0.006 * Math.sin(u * 23 + k);
        return v < ah && u < 1.5 - (v > 0.86 ? 0.04 : 0) ? [u, v] : null;
      });
      for (let m = 0; m < 9; m++) {
        const u = (m + 0.5 * (k % 2) + R(k * 9 + m, 5) * 0.3) * 0.17;
        if (u > 1.45) continue;
        const v = faceTop(u) + vb;
        G.L(bed, u, v, u + 0.005, v + 0.06);
      }
    }
    for (let u = 0; u < 1.5; u += 0.08) G.L(sh, u, faceTop(u) - 0.045, u + 0.04, faceTop(u) - 0.03);
    for (let k = 0; k < 40; k++) {
      const u = 0.9 + R(k, 8) * 0.6,
        v = faceTop(u) + R(k, 9) * 0.5;
      if (v < ah) G.L(sh, u, v, u + 0.03, v + 0.03);
    }
    ST(c, bed, O.ink, ga * 0.55, lw * 0.55);
    ST(c, sh, O.ink, ga * 0.35, lw * 0.45);
    ST(c, P, O.ink, ga, lw);
    const bl = new Path2D(),
      bfl = new Path2D();
    for (const [u, r] of [
      [0.25, 0.07],
      [0.42, 0.045],
      [0.95, 0.06],
      [1.1, 0.035],
    ]) {
      const v = topE(u) - r * 0.55,
        pts = [];
      for (let m = 0; m <= 24; m++) {
        const an = (m / 24) * TAU;
        pts.push([u + Math.cos(an) * r * 1.3, v + Math.sin(an) * r * (an > PI ? 1 : 0.6)]);
      }
      G.shape(bfl, pts);
      G.poly(bl, pts, 1);
    }
    FL(c, bfl, O.paper, ga);
    ST(c, bl, O.ink, ga * 0.8, lw * 0.7);
    const ht = new Path2D();
    for (let k = 0; k < 40; k++) {
      const u = R(k, 11) * 1.3,
        v = topE(u) + 0.01;
      G.L(ht, u, v, u + (R(k, 12) - 0.5) * 0.03, v - 0.02 - 0.02 * R(k, 13));
    }
    ST(c, ht, O.ink, ga * 0.5, lw * 0.5);
    const fg = sm(a * 2.2 - 1);
    if (fg > 0.01) {
      const fl2 = 0.6 + 0.4 * Math.sin(p * 3),
        ht2 = 0.13;
      silhouette(
        c,
        O,
        G,
        silWoman.map(([u, v]) => [u + (v > -0.35 && u > 0 ? 0.12 * fl2 : 0), v]),
        tip[0] - 0.06,
        tip[1] - 0.005,
        ht2,
        O.ink,
        ga * fg,
        lw,
      );
      const sc2 = new Path2D();
      G.cv(sc2, 10, (t) => [
        tip[0] - 0.06 + 0.012 + t * 0.1,
        tip[1] - 0.005 - ht2 * 0.8 + 0.01 * Math.sin(t * 6 + p * 4),
      ]);
      ST(c, sc2, O.acc, ga * fg, lw * 0.9);
    }
    c.globalAlpha = 1;
  }

  /* iii. the Temple of Apollo at Stourhead in the pouring rain: round temple, ring of columns, drum and dome, steps,
        the lake below and the Palladian bridge she runs across */
  function temple(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.2,
      ah = 1.2,
      pc = place(O, aw, ah, Math.min(S * 1.25, w * 0.25), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const cld = new Path2D();
    for (let j = 0; j < 6; j++) {
      const v = 0.03 + j * 0.03;
      G.cv(cld, 80, (t) => {
        const u = 0.3 + t * (aw - 0.3);
        return Math.sin(u * 7 + j * 1.4 - d * 0.5) > 0.1 ? [u, v + 0.01 * Math.sin(u * 4 + j)] : null;
      });
    }
    ST(c, cld, O.ink2, ga * 0.4, lw * 0.5);
    const hill = (u) => 0.6 - 0.18 * Math.exp(-(((u - 1.5) / 0.45) ** 2)) + 0.03 * Math.sin(u * 5),
      hl = new Path2D(),
      yL = 0.86;
    G.cv(hl, 100, (t) => {
      const u = 0.55 + t * (aw - 0.55);
      return [u, Math.min(yL, hill(u))];
    });
    ST(c, hl, O.ink, ga * 0.8, lw * 0.75);
    const trp = new Path2D(),
      trl = new Path2D(),
      trh = new Path2D();
    for (const [u, r, s] of [
      [0.9, 0.12, 3],
      [1.05, 0.09, 5],
      [2.0, 0.13, 7],
      [2.15, 0.1, 9],
      [1.1, 0.07, 11],
    ]) {
      const g = sm(a * 2 - 0.3);
      if (g < 0.02) continue;
      const v = hill(u) - r * 0.9 * g,
        pts = [];
      for (let m = 0; m <= 40; m++) {
        const an = (m / 40) * TAU,
          rr = 1 + 0.1 * Math.sin(an * 7 + s) + 0.05 * Math.sin(an * 13 + s);
        pts.push([u + Math.cos(an) * r * 0.9 * rr * g, v + Math.sin(an) * r * rr * g]);
      }
      G.shape(trp, pts);
      G.poly(trl, pts, 1);
      for (let m = 0; m < 9; m++) {
        const vv = v - r * 0.8 + m * r * 0.2,
          hw = r * 0.85 * Math.sqrt(Math.max(0, 1 - ((vv - v) / r) ** 2));
        G.L(trh, u - hw * 0.2, vv, u + hw * 0.8, vv + 0.01);
      }
    }
    FL(c, trp, O.paper, ga);
    ST(c, trh, O.ink, ga * 0.45, lw * 0.45);
    ST(c, trl, O.ink, ga * 0.8, lw * 0.7);
    const tg = sm(a * 2 - 0.35);
    G.dy = (1 - tg) * U * 0.08;
    const cx = 1.5,
      base = hill(1.5) + 0.005,
      R0 = 0.21,
      ey = 0.05,
      ch = 0.26,
      P = new Path2D(),
      F = new Path2D(),
      fill = new Path2D();
    const E = (r, an, v) => [cx + Math.cos(an) * r, v + (Math.sin(an) * r * ey) / 0.21];
    G.shape(fill, [
      ...Array.from({ length: 25 }, (_, m) => E(R0 + 0.04, (m / 24) * PI, base)),
      ...Array.from({ length: 25 }, (_, m) => E(R0 + 0.04, PI - (m / 24) * PI, base - 0.06)),
    ]);
    const vt = base - 0.06 - ch,
      dr = 0.16;
    G.shape(fill, [
      E(dr, 0, base - 0.06),
      E(dr, 0, vt - 0.1),
      ...Array.from({ length: 25 }, (_, m) => {
        const an = (m / 24) * PI;
        return [cx + Math.cos(an) * dr, vt - 0.1 - Math.sin(an) * 0.14];
      }),
      E(dr, PI, vt - 0.1),
      E(dr, PI, base - 0.06),
    ]);
    c.globalAlpha = ga * tg;
    c.fillStyle = O.paper;
    c.fill(fill);
    for (const v of [base, base - 0.06])
      G.poly(
        P,
        Array.from({ length: 25 }, (_, m) => E(R0 + 0.04, (m / 24) * PI, v)),
        0,
      );
    G.poly(P, [E(R0 + 0.04, 0, base), E(R0 + 0.04, 0, base - 0.06)], 0);
    G.poly(P, [E(R0 + 0.04, PI, base), E(R0 + 0.04, PI, base - 0.06)], 0);
    for (let m = 0; m < 5; m++) {
      const v = base + 0.012 + m * 0.016,
        hw = 0.07 + m * 0.018;
      G.L(F, cx - hw, v, cx + hw, v);
    }
    G.L(F, cx - 0.07, base, cx - 0.15, base + 0.075);
    G.L(F, cx + 0.07, base, cx + 0.15, base + 0.075);
    G.L(P, cx - dr, base - 0.06, cx - dr, vt);
    G.L(P, cx + dr, base - 0.06, cx + dr, vt);
    for (let k = 0; k < 12; k++) {
      const an = ((k + 0.5) / 12) * TAU;
      if (Math.sin(an) < 0.15) continue;
      const x = cx + Math.cos(an) * dr * 0.95;
      G.L(F, x - 0.014, base - 0.08, x - 0.014, base - 0.18);
      G.L(F, x + 0.014, base - 0.08, x + 0.014, base - 0.18);
      G.arc(F, x, base - 0.18, 0.014, PI, TAU);
    }
    for (let k = 0; k < 12; k++) {
      const an = (k / 12) * TAU + 0.13,
        s = Math.sin(an),
        x = cx + Math.cos(an) * R0,
        cw = 0.012;
      if (s < 0) {
        if (Math.abs(Math.cos(an)) * R0 > dr + 0.01) {
          G.L(F, x, base - 0.06, x, vt);
        }
        continue;
      }
      const cf = new Path2D();
      G.shape(cf, [
        [x - cw, base - 0.07],
        [x - cw, vt],
        [x + cw, vt],
        [x + cw, base - 0.07],
      ]);
      c.fillStyle = O.paper;
      c.fill(cf);
      G.L(P, x - cw, base - 0.07, x - cw, vt + 0.012);
      G.L(P, x + cw, base - 0.07, x + cw, vt + 0.012);
      G.L(F, x, base - 0.07, x, vt + 0.012);
      G.poly(
        P,
        [
          [x - cw * 1.7, vt + 0.012],
          [x - cw * 1.2, vt],
          [x + cw * 1.2, vt],
          [x + cw * 1.7, vt + 0.012],
        ],
        0,
      );
      G.L(P, x - cw * 1.5, base - 0.07, x + cw * 1.5, base - 0.07);
      G.rect(P, x - cw * 1.7, vt - 0.022, cw * 3.4, 0.022);
    }
    for (const v of [vt - 0.022, vt - 0.045])
      G.poly(
        P,
        Array.from({ length: 25 }, (_, m) => E(R0 - 0.01, (m / 24) * PI, v)),
        0,
      );
    G.L(P, cx - dr, vt - 0.045, cx - dr, vt - 0.1);
    G.L(P, cx + dr, vt - 0.045, cx + dr, vt - 0.1);
    G.poly(
      P,
      Array.from({ length: 25 }, (_, m) => E(dr, (m / 24) * PI, vt - 0.1)),
      0,
    );
    for (const an of [0.5, 1.1, 1.57, 2.04, 2.64]) {
      const x = cx + Math.cos(an) * dr * 0.92;
      G.arc(F, x, vt - 0.06, 0.016, PI, TAU);
    }
    G.cv(P, 40, (t) => {
      const an = t * PI;
      return [cx + Math.cos(an) * dr, vt - 0.1 - Math.sin(an) * 0.14];
    });
    for (const k of [-0.66, -0.33, 0, 0.33, 0.66])
      G.cv(F, 20, (t) => {
        const an = (t * PI) / 2;
        return [cx + k * dr * Math.cos(an), vt - 0.1 - Math.sin(an) * 0.14];
      });
    G.rect(P, cx - 0.012, vt - 0.27, 0.024, 0.03);
    ST(c, F, O.ink, ga * tg * 0.6, lw * 0.5);
    ST(c, P, O.ink, ga * tg, lw * 0.85);
    G.dy = 0;
    const lk = new Path2D(),
      br = new Path2D(),
      bf = new Path2D(),
      rf = new Path2D();
    G.L(lk, 0, yL, aw, yL);
    const bu0 = 0.1,
      bu1 = 1.15,
      bv = 0.93,
      bt = 0.86,
      bg = sm(a * 2 - 0.5);
    G.shape(bf, [
      [bu0, bv],
      [bu0, bt],
      [bu1, bt],
      [bu1, bv],
    ]);
    FL(c, bf, O.paper, ga * bg);
    G.L(br, bu0 - 0.05, bt, bu1 + 0.05, bt);
    G.L(br, bu0 - 0.05, bt + 0.012, bu1 + 0.05, bt + 0.012);
    G.L(br, bu0 - 0.05, bt, bu0 - 0.05, bv);
    G.L(br, bu1 + 0.05, bt, bu1 + 0.05, bv);
    for (let k = 0; k < 5; k++) {
      const uc = bu0 + ((k + 0.5) * (bu1 - bu0)) / 5,
        r = ((bu1 - bu0) / 5) * 0.36 * (k == 2 ? 1.15 : 1);
      G.arc(br, uc, bv, r, PI, TAU, r * 0.9);
      G.arc(rf, uc, bv, r, 0, PI, r * 0.9);
      for (let m = 0; m < 5; m++) {
        const an = PI + ((m + 0.5) / 5) * PI;
        G.L(
          br,
          uc + Math.cos(an) * r,
          bv + Math.sin(an) * r * 0.9,
          uc + Math.cos(an) * r * 1.25,
          bv + Math.sin(an) * r * 1.12,
        );
      }
    }
    G.L(br, bu0 - 0.06, bv, bu1 + 0.06, bv);
    ST(c, br, O.ink, ga * bg, lw * 0.85);
    ST(c, rf, O.ink, ga * bg * 0.4, lw * 0.6);
    for (let j = 1; j < 10; j++) {
      const v = yL + j * 0.035;
      G.cv(lk, 90, (t) => {
        const u = t * aw;
        return Math.sin(u * (6 + j) + j * 2 - p * 1.5) > 0.3 ? null : [u, v];
      });
    }
    ST(c, lk, O.ink, ga * 0.45, lw * 0.5);
    const spl = new Path2D();
    for (let k = 0; k < 14; k++) {
      const ph = (((p * 1.8 + R(k, 91)) % 1) + 1) % 1,
        u = R(k, 92) * aw,
        v = yL + 0.04 + R(k, 93) * (ah - yL - 0.06),
        [x, y] = G.X(u, v),
        r = U * (0.01 + 0.04 * ph);
      if (ok(x, y, r)) {
        spl.moveTo(x + r, y);
        spl.ellipse(x, y, r, r * 0.28, 0, 0, TAU);
      }
    }
    ST(c, spl, O.acc, ga * 0.5, lw * 0.55);
    const [rx0, ry0] = G.X(0.2, 0),
      [rx1, ry1] = G.X(aw, ah);
    K.rain(
      c,
      Object.assign({}, O, { a: ga, ink: O.ink2, acc: O.acc }),
      rx0,
      rx1,
      ry0,
      ry1,
      Math.round(150 * ga),
      777,
      0.28,
    );
    c.globalAlpha = 1;
  }

  /* ======================= WHEN HARRY MET SALLY ======================= */
  function leaf(P, x, y, s, an) {
    const cs = Math.cos(an),
      sn = Math.sin(an),
      X = (u, v) => [x + u * s * cs - v * s * sn, y + u * s * sn + v * s * cs];
    const a0 = X(-1, 0),
      a1 = X(1, 0),
      q1 = X(0, -0.62),
      q2 = X(0, 0.62);
    P.moveTo(a0[0], a0[1]);
    P.quadraticCurveTo(q1[0], q1[1], a1[0], a1[1]);
    P.quadraticCurveTo(q2[0], q2[1], a0[0], a0[1]);
  }
  function crownAt(G, P, F, u, v, r, s, g) {
    const pts = [];
    for (let m = 0; m <= 44; m++) {
      const an = (m / 44) * TAU,
        rr = 1 + 0.1 * Math.sin(an * 6 + s) + 0.06 * Math.sin(an * 11 + s);
      pts.push([u + Math.cos(an) * r * rr * g, v + Math.sin(an) * r * 0.9 * rr * g]);
    }
    G.shape(F, pts);
    G.poly(P, pts, 1);
    return pts;
  }
  /* i. Washington Square: the arch with the Twin Towers standing in its opening, the car pulled up to drop him off, autumn trees */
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
    const tw = new Path2D(),
      tg = sm(a * 2 - 0.4),
      inOpen = (u, v) =>
        Math.abs(u - xc) < r - 0.006 && (v > ys || Math.hypot(u - xc, v - ys) < r - 0.006) && v < yb - 0.005;
    const tower = (u0, wd) => {
      const top = yb - 0.9;
      for (let k = 0; k <= 8; k++) {
        const u = u0 + (wd * k) / 8;
        G.cv(tw, 40, (t) => {
          const v = yb - 0.05 - (yb - 0.05 - top) * t * tg;
          return inOpen(u, v) ? [u, v] : null;
        });
      }
      G.cv(tw, 6, (t) => {
        const u = u0 + wd * t,
          v = yb - 0.05;
        return inOpen(u, v) ? [u, v] : null;
      });
    };
    tower(xc - 0.085, 0.055);
    tower(xc + 0.02, 0.055);
    const gnd = new Path2D();
    G.cv(gnd, 30, (t) => {
      const u = xc - r + t * 2 * r,
        v = yb - 0.05 - 0.01 * Math.abs(Math.sin(u * 40));
      return inOpen(u, v) ? [u, v] : null;
    });
    ST(c, tw, O.ink2, ga * 0.75, lw * 0.5);
    ST(c, gnd, O.ink2, ga * 0.5, lw * 0.5);
    const P = new Path2D(),
      F = new Path2D(),
      gA = sm(a * 2.1 - 0.15),
      L = (Q, u1, v1, u2, v2) => {
        const f = sm(gA * 1.6 - ((yb - Math.min(v1, v2)) / AH) * 0.6);
        if (f < 0.01) return;
        G.L(Q, u1, v1, u1 + (u2 - u1) * f, v1 + (v2 - v1) * f);
      };
    const rect = (Q, u, v, ww, hh) => {
      L(Q, u, v + hh, u, v);
      L(Q, u + ww, v + hh, u + ww, v);
      L(Q, u, v, u + ww, v);
      L(Q, u, v + hh, u + ww, v + hh);
    };
    L(P, xc - AW * 1.6, yb, xc + AW * 0.8, yb);
    for (let k = -4; k <= 4; k++) L(F, xc + k * 0.12, yb, xc + k * 0.26, yb + 0.12);
    for (const s of [-1, 1]) {
      const xo = xc + s * hw,
        xi = xc + s * r;
      L(P, xo, yb, xo, e1);
      L(P, xi, yb, xi, ys);
      L(P, xo + s * 0.015, yb, xo + s * 0.015, yb - 0.07);
      L(P, xo + s * 0.015, yb - 0.07, xi, yb - 0.07);
      rect(F, Math.min(xo, xi) + (hw - r) * 0.18, yb - 0.33, (hw - r) * 0.64, 0.03);
      rect(F, Math.min(xo, xi) + (hw - r) * 0.22, yb - 0.3, (hw - r) * 0.56, 0.22);
      for (const u of [0.12, 0.88]) {
        const x = xi + (xo - xi) * u;
        L(F, x - 0.008, yb - 0.36, x - 0.008, e1);
        L(F, x + 0.008, yb - 0.36, x + 0.008, e1);
      }
      for (let v = yb - 0.36; v > ys + 0.01; v -= 0.032) L(F, Math.min(xo, xi), v, Math.max(xo, xi), v);
      const wx = xc + s * (r + (hw - r) * 0.5),
        wy = ys - r * 0.62;
      G.arc(F, wx, wy, 0.035);
      G.arc(F, wx, wy, 0.024);
    }
    G.arc(P, xc, ys, r, PI, TAU);
    G.arc(P, xc, ys, r + 0.045, PI, TAU);
    for (let k = 1; k < 13; k++) {
      const an = PI + (k / 13) * PI;
      L(
        F,
        xc + Math.cos(an) * r,
        ys + Math.sin(an) * r,
        xc + Math.cos(an) * (r + 0.045),
        ys + Math.sin(an) * (r + 0.045),
      );
    }
    rect(P, xc - 0.022, ys - r - 0.05, 0.044, 0.055);
    L(P, xc - hw - 0.02, e1, xc + hw + 0.02, e1);
    L(P, xc - hw - 0.03, e2, xc + hw + 0.03, e2);
    for (let u = xc - hw; u < xc + hw; u += 0.025) L(F, u, e1, u, e1 - 0.02);
    L(P, xc - hw + 0.02, e2, xc - hw + 0.02, tp);
    L(P, xc + hw - 0.02, e2, xc + hw - 0.02, tp);
    L(P, xc - hw, tp, xc + hw, tp);
    L(P, xc - hw - 0.01, tp + 0.012, xc + hw + 0.01, tp + 0.012);
    rect(F, xc - hw * 0.6, e2 - 0.105, hw * 1.2, 0.075);
    ST(c, F, O.ink, ga * 0.6, lw * 0.5);
    ST(c, P, O.ink, ga, lw * 0.9);
    const tp1 = new Path2D(),
      tf = new Path2D(),
      th = new Path2D(),
      tgr = sm(a * 2 - 0.5);
    if (tgr > 0.02)
      for (const [u, v, rr, s] of [
        [0.55, 0.52, 0.24, 3],
        [0.25, 0.62, 0.18, 7],
        [1.86, 0.58, 0.17, 5],
      ]) {
        crownAt(G, tp1, tf, u, v, rr, s, tgr);
        G.L(tp1, u, yb, u, v + rr * 0.5 * tgr);
        G.L(tp1, u, v + rr * 0.6 * tgr, u - 0.06, v + rr * 0.2 * tgr);
        for (let m = 0; m < 10; m++) {
          const vv = v - rr * 0.7 + m * rr * 0.15,
            hw2 = rr * 0.9 * Math.sqrt(Math.max(0, 1 - ((vv - v) / rr) ** 2));
          G.L(th, u - hw2 * 0.1, vv, u + hw2 * 0.85, vv + 0.008);
        }
      }
    FL(c, tf, O.paper, ga * tgr);
    ST(c, th, O.ink, ga * 0.4, lw * 0.45);
    ST(c, tp1, O.ink, ga * 0.8, lw * 0.75);
    const cg = sm(a * 2.2 - 0.8);
    if (cg > 0.01) {
      const L0 = 0.72,
        cu = 0.3 - cl(d, -1, 1) * 0.08,
        cv = 1.17,
        sy = 0.24,
        Pc = new Path2D(),
        Fc = new Path2D(),
        cf = new Path2D();
      const body = [
        [0, 0],
        [0, -0.33],
        [0.03, -0.4],
        [0.24, -0.44],
        [0.33, -0.72],
        [0.66, -0.72],
        [0.75, -0.44],
        [0.97, -0.4],
        [1, -0.3],
        [1, 0],
      ].map(([s, t]) => [cu + s * L0, cv + t * sy]);
      G.shape(cf, body);
      FL(c, cf, O.paper, ga * cg);
      G.poly(Pc, body, 1);
      G.poly(
        Pc,
        [
          [0.35, -0.44],
          [0.42, -0.67],
          [0.53, -0.67],
          [0.53, -0.44],
        ].map(([s, t]) => [cu + s * L0, cv + t * sy]),
        1,
      );
      G.poly(
        Pc,
        [
          [0.56, -0.44],
          [0.56, -0.67],
          [0.64, -0.67],
          [0.71, -0.44],
        ].map(([s, t]) => [cu + s * L0, cv + t * sy]),
        1,
      );
      G.L(Fc, cu, cv - 0.2 * sy, cu + L0, cv - 0.2 * sy);
      G.L(Fc, cu + 0.545 * L0, cv - 0.44 * sy, cu + 0.545 * L0, cv - 0.03 * sy);
      G.L(Pc, cu - 0.012, cv - 0.12 * sy, cu + 0.06, cv - 0.12 * sy);
      G.L(Pc, cu + L0 - 0.05, cv - 0.12 * sy, cu + L0 + 0.012, cv - 0.12 * sy);
      for (const s of [0.18, 0.8]) {
        const [wx, wy] = G.X(cu + s * L0, cv),
          wr = 0.075 * U;
        c.fillStyle = O.paper;
        c.globalAlpha = ga * cg;
        c.beginPath();
        c.arc(wx, wy, wr, 0, TAU);
        c.fill();
        G.arc(Pc, cu + s * L0, cv, 0.075);
        G.arc(Fc, cu + s * L0, cv, 0.04);
      }
      ST(c, Fc, O.ink, ga * cg * 0.6, lw * 0.55);
      ST(c, Pc, O.ink, ga * cg, lw * 0.85);
    }
    const lf = new Path2D(),
      lg = sm(a * 2 - 0.6),
      [x0, y0] = G.X(0.0, 0.2),
      [x1, y1] = G.X(aw, yb),
      H = y1 - y0;
    for (let j = 0; j < 40; j++) {
      if (R(j, 111) > lg) continue;
      const t = ((R(j, 112) * H + p * S * 0.55 * (0.6 + 0.6 * R(j, 113))) % H) / H,
        y = y0 + t * H,
        x = x0 + R(j, 114) * (x1 - x0) + Math.sin(p * 2 + j * 1.3 + t * 5) * U * 0.08,
        s = U * (0.014 + 0.008 * R(j, 115));
      if (ok(x, y, s * 1.5)) leaf(lf, x, y, s, p * 3 + j);
    }
    FL(c, lf, O.acc, ga * 0.75);
    c.globalAlpha = 1;
  }

  /* ii. Katz's: the table for two under its hanging sign, a pastrami on rye piled high, pickles, the numbered ticket;
       salamis hanging over the counter, the walls full of framed photographs */
  function katz(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.2,
      ah = 1.2,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.24), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const fw = new Path2D(),
      fg = sm(a * 1.8 - 0.1);
    for (let k = 0; k < 26; k++) {
      const u = 0.75 + (k % 9) * 0.16 + R(k, 5) * 0.03,
        v = 0.13 + Math.floor(k / 9) * 0.13 + R(k, 6) * 0.02,
        ww = 0.09 + 0.04 * R(k, 7),
        hh = 0.08 + 0.03 * R(k, 8);
      if (R(k, 9) > fg * 1.2) continue;
      G.rect(fw, u, v, ww, hh);
      G.rect(fw, u + 0.012, v + 0.012, ww - 0.024, hh - 0.024);
    }
    ST(c, fw, O.ink, ga * 0.45, lw * 0.5);
    const ct = new Path2D(),
      cf = new Path2D();
    G.L(ct, 0, 0.62, 1.0, 0.62);
    G.L(ct, 0, 0.66, 1.0, 0.66);
    G.L(ct, 1.0, 0.62, 1.0, 0.92);
    for (let k = 0; k < 8; k++) G.L(cf, 0.06 + k * 0.12, 0.68, 0.06 + k * 0.12, 0.9);
    G.L(ct, 0, 0.92, 1.0, 0.92);
    G.rect(cf, 0.08, 0.5, 0.8, 0.12);
    for (let k = 1; k < 6; k++) G.L(cf, 0.08 + (k * 0.8) / 6, 0.5, 0.08 + (k * 0.8) / 6, 0.62);
    ST(c, cf, O.ink, ga * 0.4, lw * 0.5);
    ST(c, ct, O.ink, ga * 0.75, lw * 0.75);
    const sr = new Path2D(),
      sa = new Path2D(),
      sfill = new Path2D();
    G.L(sr, 0.02, 0.06, 1.02, 0.06);
    for (let k = 0; k < 9; k++) {
      const u = 0.08 + k * 0.11,
        sw = 0.02 * Math.sin(p * 1.6 + k * 0.9),
        len = 0.22 + 0.08 * R(k, 21),
        g = sm(a * 2.2 - 0.1 * k - 0.2);
      if (g < 0.02) continue;
      const top = 0.08,
        bot = top + len * g,
        uu = u + sw;
      G.L(sr, u, 0.06, uu, top);
      const cap = (v0, v1) => [
        ...Array.from({ length: 9 }, (_, m) => {
          const an = PI + (m / 8) * PI;
          return [uu + Math.cos(an) * 0.022, v0 + Math.sin(an) * 0.015];
        }),
        ...Array.from({ length: 9 }, (_, m) => {
          const an = (m / 8) * PI;
          return [uu + Math.cos(an) * 0.024, v1 + Math.sin(an) * 0.02];
        }),
      ];
      const s = cap(top + 0.02, bot);
      G.shape(sfill, s);
      G.poly(sa, s, 1);
      for (let m = 1; m < 5; m++) {
        const v = top + 0.02 + ((bot - top - 0.02) * m) / 5;
        G.L(sa, uu - 0.022, v, uu + 0.022, v + 0.008);
      }
    }
    FL(c, sfill, O.paper, ga);
    FL(c, sfill, O.acc, ga * 0.3);
    ST(c, sa, O.ink, ga * 0.85, lw * 0.7);
    ST(c, sr, O.ink, ga * 0.8, lw * 0.8);
    const tg = sm(a * 2 - 0.4);
    G.dy = (1 - tg) * U * 0.1;
    const TFL = [1.08, 0.98],
      TFR = [2.1, 0.98],
      TBR = [1.94, 0.76],
      TBL = [1.25, 0.76],
      T = new Path2D(),
      Tf = new Path2D(),
      tfill = new Path2D();
    G.shape(tfill, [TFL, TFR, [TFR[0], TFR[1] + 0.03], [TFL[0], TFL[1] + 0.03]]);
    G.shape(tfill, [TFL, TFR, TBR, TBL]);
    c.fillStyle = O.paper;
    c.globalAlpha = ga * tg;
    c.fill(tfill);
    G.poly(T, [TFL, TFR, TBR, TBL], 1);
    G.poly(
      T,
      [
        [TFL[0], TFL[1] + 0.03],
        [TFR[0], TFR[1] + 0.03],
      ],
      0,
    );
    G.L(T, TFL[0], TFL[1], TFL[0], TFL[1] + 0.03);
    G.L(T, TFR[0], TFR[1], TFR[0], TFR[1] + 0.03);
    for (const u of [TFL[0] + 0.05, TFR[0] - 0.05]) G.L(T, u, 1.01, u, 1.2);
    for (const u of [TBL[0] + 0.05, TBR[0] - 0.05]) G.L(Tf, u, 0.76, u, 0.9);
    for (const u of [1.35, 1.82]) {
      G.L(Tf, u - 0.1, 0.76, u - 0.1, 0.6);
      G.L(Tf, u + 0.1, 0.76, u + 0.1, 0.6);
      G.cv(Tf, 12, (t) => [u - 0.1 + t * 0.2, 0.6 - 0.025 * Math.sin(t * PI)]);
      G.L(Tf, u - 0.1, 0.66, u + 0.1, 0.66);
    }
    ST(c, Tf, O.ink, ga * tg * 0.55, lw * 0.55);
    ST(c, T, O.ink, ga * tg, lw * 0.85);
    const plate = (u, v, r) => {
      const P = new Path2D(),
        pf = new Path2D();
      G.shape(
        pf,
        Array.from({ length: 33 }, (_, m) => {
          const an = (m / 32) * TAU;
          return [u + Math.cos(an) * r, v + Math.sin(an) * r * 0.32];
        }),
      );
      c.fillStyle = O.paper;
      c.globalAlpha = ga * tg;
      c.fill(pf);
      G.arc(P, u, v, r, 0, TAU, r * 0.32);
      G.arc(P, u, v, r * 0.72, 0, TAU, r * 0.72 * 0.32);
      return P;
    };
    const sand = (u, v, s, high) => {
      const P = new Path2D(),
        M = new Path2D(),
        fm = new Path2D(),
        seeds = new Path2D(),
        hm = high ? 0.16 : 0.09;
      for (const du of [-0.09, 0.06]) {
        const x0 = u + du * s,
          wd = 0.13 * s,
          b = 0.025 * s;
        const vb = v,
          vm1 = v - b,
          vm2 = v - b - hm * s,
          vt = vm2 - b,
          outl = [
            [x0 - wd / 2, vb],
            [x0 + wd / 2, vb],
            [x0 + wd / 2 + 0.004 * s, vm2],
            [x0 + wd * 0.35, vt - 0.01 * s],
            [x0 - wd * 0.35, vt - 0.01 * s],
            [x0 - wd / 2 - 0.004 * s, vm2],
          ];
        const all = new Path2D();
        G.shape(all, outl);
        c.fillStyle = O.paper;
        c.globalAlpha = ga * tg;
        c.fill(all);
        G.shape(fm, [
          [x0 - wd / 2, vm1],
          [x0 + wd / 2, vm1],
          [x0 + wd / 2 + 0.004 * s, vm2],
          [x0 - wd / 2 - 0.004 * s, vm2],
        ]);
        G.poly(P, outl, 1);
        G.L(P, x0 - wd / 2, vm1, x0 + wd / 2, vm1);
        G.L(P, x0 - wd / 2 - 0.004 * s, vm2, x0 + wd / 2 + 0.004 * s, vm2);
        const nl = high ? 7 : 4;
        for (let m = 1; m < nl; m++) {
          const vv = vm1 - ((vm1 - vm2) * m) / nl;
          G.cv(M, 14, (t) => [x0 - wd / 2 + wd * t, vv + 0.004 * s * Math.sin(t * 12 + m * 2)]);
        }
        for (let m = 0; m < 5; m++) {
          const [x, y] = G.X(x0 - wd * 0.3 + R(m, du * 100 + 3) * wd * 0.6, vt + 0.006 * s + R(m, 7) * 0.01 * s);
          if (ok(x, y, 1)) dot(seeds, x, y, Math.max(0.5, 0.6 * sc));
        }
      }
      FL(c, fm, O.acc, ga * tg * 0.35);
      ST(c, M, O.acc, ga * tg * 0.8, lw * 0.55);
      ST(c, P, O.ink, ga * tg, lw * 0.75);
      FL(c, seeds, O.ink, ga * tg * 0.7);
    };
    const p1 = plate(1.42, 0.92, 0.2);
    ST(c, p1, O.ink, ga * tg, lw * 0.7);
    sand(1.42, 0.93, 1.05, true);
    const p2 = plate(1.75, 0.79, 0.14);
    ST(c, p2, O.ink, ga * tg * 0.85, lw * 0.65);
    sand(1.75, 0.8, 0.75, false);
    const pk = new Path2D(),
      pd = plate(1.98, 0.88, 0.07);
    for (const [u, v, an] of [
      [1.96, 0.87, 0.3],
      [2.0, 0.885, -0.4],
    ]) {
      const pts = [];
      for (let m = 0; m <= 20; m++) {
        const t = (m / 20) * TAU,
          rr = 1 + 0.12 * Math.sin(t * 9);
        pts.push([
          u + Math.cos(t) * 0.04 * rr * Math.cos(an) - Math.sin(t) * 0.014 * rr * Math.sin(an),
          v + Math.cos(t) * 0.04 * rr * Math.sin(an) * 0.4 + Math.sin(t) * 0.014 * rr,
        ]);
      }
      G.poly(pk, pts, 1);
    }
    ST(c, pd, O.ink, ga * tg * 0.8, lw * 0.6);
    ST(c, pk, O.acc2, ga * tg, lw * 0.75);
    const gl = new Path2D();
    for (const [u, v] of [
      [1.2, 0.86],
      [1.6, 0.74],
    ]) {
      G.L(gl, u - 0.03, v, u - 0.035, v - 0.13);
      G.L(gl, u + 0.03, v, u + 0.035, v - 0.13);
      G.arc(gl, u, v - 0.13, 0.035, 0, TAU, 0.01);
      G.arc(gl, u, v, 0.03, 0, PI, 0.009);
      G.L(gl, u + 0.01, v - 0.12, u + 0.04, v - 0.2);
    }
    ST(c, gl, O.ink, ga * tg * 0.75, lw * 0.6);
    const tk = new Path2D(),
      kx = 1.2,
      ky = 0.95;
    G.poly(
      tk,
      [
        [kx - 0.06, ky],
        [kx + 0.04, ky - 0.015],
        [kx + 0.055, ky + 0.025],
        [kx - 0.045, ky + 0.04],
      ],
      1,
    );
    for (let m = 1; m < 4; m++) {
      G.L(tk, kx - 0.05 + m * 0.003, ky + 0.01 * m, kx + 0.04 + m * 0.003, ky - 0.012 + 0.01 * m);
    }
    ST(c, tk, O.ink, ga * tg * 0.8, lw * 0.55);
    G.dy = 0;
    const sgg = sm(a * 2.3 - 1);
    if (sgg > 0.01) {
      const sw = 0.015 * Math.sin(p * 1.3),
        su = 1.6 + sw,
        sv = 0.32 + (1 - sgg) * -0.08,
        Sg = new Path2D(),
        sf = new Path2D(),
        sl = new Path2D();
      G.L(Sg, su - 0.18, 0, su - 0.18, sv);
      G.L(Sg, su + 0.18, 0, su + 0.18, sv);
      const box = [
        [su - 0.24, sv],
        [su + 0.24, sv],
        [su + 0.24, sv + 0.12],
        [su + 0.04, sv + 0.12],
        [su, sv + 0.17],
        [su - 0.04, sv + 0.12],
        [su - 0.24, sv + 0.12],
      ];
      G.shape(sf, box);
      FL(c, sf, O.paper, ga * sgg);
      G.poly(Sg, box, 1);
      for (let m = 0; m < 3; m++)
        G.cv(sl, 30, (t) => {
          const u = su - 0.19 + t * 0.38;
          return Math.sin(u * 80 + m * 3) > 0.85 ? null : [u, sv + 0.03 + m * 0.03 + 0.002 * Math.sin(u * 120)];
        });
      ST(c, sl, O.acc, ga * sgg * 0.8, lw * 0.6);
      ST(c, Sg, O.ink, ga * sgg, lw * 0.75);
    }
    c.globalAlpha = 1;
  }

  /* iii. the Temple of Dendur at the Met: the gate with its winged sun disk, the temple with two plant columns,
        the pool in front standing for the Nile, the glass wall onto the park behind */
  function dendur(c, O) {
    const { w, h, S, p, a, ok, sc } = O;
    if (a < 0.01) return;
    const { d, ga, lw } = head(O);
    prep(c);
    const aw = 2.3,
      ah = 1.18,
      pc = place(O, aw, ah, Math.min(S * 1.2, w * 0.24), 'mid'),
      G = mk(O, pc.bx, pc.by, pc.U),
      U = pc.U;
    const yS = 0.8;
    const gw = new Path2D(),
      gt = new Path2D(),
      gg = sm(a * 1.6);
    for (let k = 0; k <= 16; k++) {
      const u = 0.35 + k * 0.12;
      G.L(gw, u, 0.18 - k * 0.006, u, yS - 0.08);
    }
    for (let k = 1; k < 5; k++) {
      const v = 0.18 + k * 0.11;
      G.L(gw, 0.35, v, 0.35 + 16 * 0.12, v);
    }
    G.L(gw, 0.35, 0.18, 2.27, 0.084);
    G.L(gw, 0.35, 0.18, 0.2, 0.02);
    G.L(gw, 2.27, 0.084, 2.3, 0);
    for (let k = 0; k < 12; k++) {
      const u = 0.45 + k * 0.15 + R(k, 3) * 0.05 - d * 0.04,
        r = 0.06 + 0.04 * R(k, 4),
        v = yS - 0.1 - r * 0.6;
      G.cv(gt, 30, (t) => {
        const an = t * TAU,
          rr = 1 + 0.12 * Math.sin(an * 6 + k);
        return [u + Math.cos(an) * r * rr, v + Math.sin(an) * r * 0.8 * rr];
      });
    }
    ST(c, gt, O.ink2, ga * gg * 0.35, lw * 0.45);
    ST(c, gw, O.ink, ga * gg * 0.45, lw * 0.5);
    const pfm = new Path2D();
    G.L(pfm, 0.1, yS, aw, yS);
    G.L(pfm, 0.1, yS + 0.025, aw, yS + 0.025);
    for (let k = 0; k < 14; k++) G.L(pfm, 0.15 + k * 0.16, yS, 0.15 + k * 0.16, yS + 0.025);
    ST(c, pfm, O.ink, ga * 0.7, lw * 0.65);
    const lines = [],
      gb = sm(a * 2.1 - 0.25),
      Lb = (u1, v1, u2, v2, fine) => {
        const f = sm(gb * 1.7 - ((yS - Math.min(v1, v2)) / 0.7) * 0.7);
        if (f < 0.01) return;
        lines.push([u1, v1, u1 + (u2 - u1) * f, v1 + (v2 - v1) * f, fine]);
      };
    const gx = 0.78,
      gw2 = 0.26,
      gh = 0.62,
      gtp = yS - gh,
      tap = 0.02;
    Lb(gx - gw2 / 2, yS, gx - gw2 / 2 + tap, gtp + 0.06);
    Lb(gx + gw2 / 2, yS, gx + gw2 / 2 - tap, gtp + 0.06);
    Lb(gx - gw2 / 2 + tap - 0.012, gtp + 0.06, gx + gw2 / 2 - tap + 0.012, gtp + 0.06);
    Lb(gx - gw2 / 2 + tap - 0.012, gtp + 0.06, gx - gw2 / 2 - 0.01, gtp);
    Lb(gx + gw2 / 2 - tap + 0.012, gtp + 0.06, gx + gw2 / 2 + 0.01, gtp);
    Lb(gx - gw2 / 2 - 0.01, gtp, gx + gw2 / 2 + 0.01, gtp);
    Lb(gx - gw2 / 2 + tap - 0.006, gtp + 0.075, gx + gw2 / 2 - tap + 0.006, gtp + 0.075, 1);
    const dw = 0.09,
      dh = 0.36;
    Lb(gx - dw / 2, yS, gx - dw / 2, yS - dh);
    Lb(gx + dw / 2, yS, gx + dw / 2, yS - dh);
    Lb(gx - dw / 2 - 0.01, yS - dh, gx + dw / 2 + 0.01, yS - dh);
    for (let k = 1; k < 6; k++) {
      const v = yS - dh + k * 0.06;
      Lb(gx - gw2 / 2 + 0.012, v, gx - dw / 2 - 0.01, v, 1);
      Lb(gx + dw / 2 + 0.01, v, gx + gw2 / 2 - 0.012, v, 1);
    }
    const tx0 = 1.12,
      tx1 = 2.05,
      th = 0.4,
      tt = yS - th;
    Lb(tx0, yS, tx0 + 0.012, tt + 0.04);
    Lb(tx1, yS, tx1 - 0.012, tt + 0.04);
    Lb(tx0 + 0.006, tt + 0.04, tx1 - 0.006, tt + 0.04);
    Lb(tx0 + 0.012, tt + 0.04, tx0, tt);
    Lb(tx1 - 0.012, tt + 0.04, tx1, tt);
    Lb(tx0, tt, tx1, tt);
    Lb(tx0 + 0.012, tt + 0.052, tx1 - 0.012, tt + 0.052, 1);
    const pr = tx0 + 0.34;
    Lb(pr, yS, pr, tt + 0.052);
    for (const u of [tx0 + 0.1, tx0 + 0.22]) {
      Lb(u - 0.022, yS, u - 0.022, tt + 0.13);
      Lb(u + 0.022, yS, u + 0.022, tt + 0.13);
      Lb(u - 0.022, tt + 0.13, u - 0.045, tt + 0.07);
      Lb(u + 0.022, tt + 0.13, u + 0.045, tt + 0.07);
      Lb(u - 0.045, tt + 0.07, u + 0.045, tt + 0.07);
      for (let m = 1; m < 4; m++) Lb(u - 0.022 - 0.008 * m, tt + 0.13 - 0.02 * m, u, tt + 0.07, 1);
    }
    Lb(tx0 + 0.012, yS - 0.16, tx0 + 0.06, yS - 0.16);
    Lb(tx0 + 0.26, yS - 0.16, pr, yS - 0.16);
    for (let k = 0; k < 3; k++) {
      const u0 = pr + 0.05 + k * 0.18;
      for (let m = 0; m < 2; m++) {
        const v0 = tt + 0.08 + m * 0.13;
        Lb(u0, v0, u0 + 0.13, v0, 1);
        Lb(u0, v0 + 0.11, u0 + 0.13, v0 + 0.11, 1);
        Lb(u0, v0, u0, v0 + 0.11, 1);
        Lb(u0 + 0.13, v0, u0 + 0.13, v0 + 0.11, 1);
        Lb(u0 + 0.04, v0 + 0.1, u0 + 0.04, v0 + 0.03, 1);
        Lb(u0 + 0.09, v0 + 0.1, u0 + 0.09, v0 + 0.04, 1);
      }
    }
    const kf = new Path2D();
    G.shape(kf, [
      [gx - gw2 / 2, yS],
      [gx - gw2 / 2 - 0.01, gtp],
      [gx + gw2 / 2 + 0.01, gtp],
      [gx + gw2 / 2, yS],
    ]);
    G.shape(kf, [
      [tx0, yS],
      [tx0, tt],
      [tx1, tt],
      [tx1, yS],
    ]);
    FL(c, kf, O.paper, ga * gb);
    const P = new Path2D(),
      F = new Path2D();
    for (const [u1, v1, u2, v2, fi] of lines) G.L(fi ? F : P, u1, v1, u2, v2);
    ST(c, F, O.ink, ga * 0.55, lw * 0.5);
    ST(c, P, O.ink, ga, lw * 0.85);
    const sg = sm(a * 2.3 - 1);
    if (sg > 0.01) {
      const su = gx,
        sv = gtp + 0.11,
        wg = new Path2D();
      for (const s of [-1, 1])
        for (let m = 0; m < 4; m++) {
          const l = (0.05 + 0.025 * m) * sg;
          G.cv(wg, 10, (t) => [
            su + s * (0.022 + l * t),
            sv - 0.012 + m * 0.009 + 0.012 * Math.sin(t * PI) * (1 - m * 0.2),
          ]);
        }
      ST(c, wg, O.ink, ga * sg, lw * 0.6);
      const [x, y] = G.X(su, sv),
        r = U * 0.018;
      if (ok(x, y, r)) {
        c.globalAlpha = ga * sg;
        c.fillStyle = O.acc;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
      }
    }
    const pl1 = new Path2D(),
      rf = new Path2D(),
      rp = new Path2D(),
      py0 = yS + 0.06,
      py1 = ah - 0.02;
    G.poly(
      pl1,
      [
        [0.3, py0],
        [2.25, py0],
        [2.3, py1],
        [0.22, py1],
      ],
      1,
    );
    G.poly(
      pl1,
      [
        [0.33, py0 + 0.02],
        [2.23, py0 + 0.02],
      ],
      0,
    );
    const yw = py0 + 0.02;
    for (const [u1, v1, u2, v2] of lines) {
      const r1 = 2 * yw - v1 + 0.03,
        r2 = 2 * yw - v2 + 0.03;
      if (Math.min(r1, r2) > py1 - 0.01) continue;
      G.cv(rf, Math.max(2, Math.ceil((Math.hypot(u2 - u1, r2 - r1) * U) / 4)), (t) => {
        const v = r1 + (r2 - r1) * t;
        if (
          v < yw + 0.005 ||
          v > py1 - 0.01 ||
          Math.sin((v * U) / (2.6 * sc) + p * 2.4) + 0.4 * Math.sin((v * U) / (7 * sc) - p) > 0.5
        )
          return null;
        return [u1 + (u2 - u1) * t + 0.004 * Math.sin(v * 80 + p * 3), v];
      });
    }
    for (let j = 0; j < 7; j++) {
      const v = yw + 0.02 + j * 0.045,
        u = 0.4 + R(j, 91) * 1.6 - d * 0.05,
        l = 0.08 + 0.15 * R(j, 92);
      G.L(rp, u - l, v, u + l, v);
    }
    ST(c, rf, O.ink, ga * 0.32, lw * 0.55);
    ST(c, pl1, O.ink, ga * 0.7, lw * 0.7);
    ST(c, rp, O.acc, ga * 0.55, lw * 0.6);
    c.globalAlpha = 1;
  }

  K.register('otto', { id: 'rounds', label: 'Daily rounds', draw: rounds });
  K.register('otto', { id: 'platform', label: 'The platform', draw: platform });
  K.register('eternalsunshine', { id: 'ice', label: 'Frozen river', draw: ice });
  K.register('eternalsunshine', { id: 'bed', label: 'Bed on the beach', draw: bed });
  K.register('eternalsunshine', { id: 'house', label: 'Beach house', draw: house });
  K.register('prideprejudice', { id: 'dawn', label: 'Dawn walk', draw: dawn });
  K.register('prideprejudice', { id: 'edge', label: 'Stanage Edge', draw: edge });
  K.register('prideprejudice', { id: 'temple', label: 'Temple of Apollo', draw: temple });
  K.register('harrysally', { id: 'arch', label: 'Washington Square', draw: arch });
  K.register('harrysally', { id: 'katz', label: "Katz's", draw: katz });
  K.register('harrysally', { id: 'dendur', label: 'Temple of Dendur', draw: dendur });
})();
