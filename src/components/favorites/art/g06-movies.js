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

  /* iii. the corner of a house built on the beach, the real tide rising round it; boards and windows lift away as it is erased */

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

  /* iii. the Temple of Apollo at Stourhead in the pouring rain: round temple, ring of columns, drum and dome, steps,
        the lake below and the Palladian bridge she runs across */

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

  /* iii. the Temple of Dendur at the Met: the gate with its winged sun disk, the temple with two plant columns,
        the pool in front standing for the Nile, the glass wall onto the park behind */

  K.register('otto', { id: 'rounds', label: 'Daily rounds', draw: rounds });

  K.register('eternalsunshine', { id: 'ice', label: 'Frozen river', draw: ice });

  K.register('prideprejudice', { id: 'dawn', label: 'Dawn walk', draw: dawn });

  K.register('harrysally', { id: 'arch', label: 'Washington Square', draw: arch });

})();
