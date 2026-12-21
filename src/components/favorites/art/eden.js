import * as K from '../pen.js';

/* East of Eden: alternatives to the default 'botany'.
   'ranges' — the novel's first page: the dark Santa Lucias to the west, the sunlit Gabilans to the east, the Salinas River on its sand, mustard, lupines and poppies.
   'ice'    — Adam's lettuce: ice-bunker reefer cars rolling east from the Salinas ice plant toward a Sierra pass where a snow slide comes down; a cartouche reads timshel. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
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
  const spokedWheel = (P, F, x, y, r, ang, ok, nSpokes = 8) => {
    circ(P, x, y, r, ok);
    circ(F, x, y, r * 0.78, ok);
    circ(P, x, y, r * 0.22, ok);
    for (let k = 0; k < nSpokes; k++) {
      const th = ang + (k * TAU) / nSpokes;
      L(
        F,
        x + Math.cos(th) * r * 0.22,
        y + Math.sin(th) * r * 0.22,
        x + Math.cos(th) * r * 0.78,
        y + Math.sin(th) * r * 0.78,
        ok,
        3,
      );
    }
  };

  /* ================= the two ranges ================= */

  /* ================= lettuce on ice ================= */
  function reefer(c, O, x, y, U, P, F, M, I, id, wheelAng) {
    // side elevation; x,y = left end at rail top; returns body pts
    // P = primary bold outline, M = mid structure, F = fine etching, I = cyan frost accents
    const { ok, paper } = O,
      L2 = U * 1.05,
      Hh = U * 0.48,
      yb = y - U * 0.125,
      yt = yb - Hh;
    const body = [
      [x, yt],
      [x + L2, yt],
      [x + L2, yb],
      [x, yb],
    ];
    if (okAll(ok, body, 2)) fillPoly(c, body, paper);
    // roof fascia & overhanging eaves
    const roof = [
      [x - U * 0.025, yt - U * 0.02],
      [x + L2 + U * 0.025, yt - U * 0.02],
      [x + L2 + U * 0.02, yt],
      [x - U * 0.02, yt],
    ];
    if (okAll(ok, roof, 1)) fillPoly(c, roof, paper);
    poly(P, body, ok);
    poly(P, roof, ok);
    // roofwalk planks + cleats
    L(M, x + U * 0.08, yt - U * 0.036, x + L2 - U * 0.08, yt - U * 0.036, ok, 5);
    for (let k = 0; k < 7; k++) {
      const rx = x + U * 0.12 + ((L2 - U * 0.24) * k) / 6;
      L(F, rx, yt - U * 0.036, rx, yt - U * 0.02, ok, 2);
    }
    // ice hatches at both ends (one propped open revealing cold cyan ice glow)
    for (const hx of [x + U * 0.09, x + L2 - U * 0.21]) {
      const open = id % 2 == 0 && hx > x + L2 / 2;
      if (open) {
        // glowing ice bunker hint inside the open hatch
        const glow = [
          [hx + U * 0.015, yt - U * 0.02],
          [hx + U * 0.105, yt - U * 0.02],
          [hx + U * 0.105, yt - U * 0.06],
          [hx + U * 0.015, yt - U * 0.06],
        ];
        if (okAll(ok, glow, 1)) fillPoly(c, glow, O.acc2);
        // propped hatch lid + brace rod
        const lid = [
          [hx, yt - U * 0.02],
          [hx + U * 0.03, yt - U * 0.115],
          [hx + U * 0.13, yt - U * 0.115],
          [hx + U * 0.12, yt - U * 0.02],
        ];
        poly(P, lid, ok, 0);
        L(M, hx + U * 0.095, yt - U * 0.02, hx + U * 0.085, yt - U * 0.1, ok, 3);
        // subtle cold frost wisp rising from open hatch
        L(I, hx + U * 0.05, yt - U * 0.13, hx + U * 0.035, yt - U * 0.175, ok, 3);
        L(I, hx + U * 0.09, yt - U * 0.135, hx + U * 0.1, yt - U * 0.185, ok, 3);
      } else {
        poly(
          M,
          [
            [hx, yt - U * 0.02],
            [hx, yt - U * 0.052],
            [hx + U * 0.12, yt - U * 0.052],
            [hx + U * 0.12, yt - U * 0.02],
          ],
          ok,
          0,
        );
        L(F, hx + U * 0.02, yt - U * 0.052, hx + U * 0.1, yt - U * 0.052, ok, 3);
      }
    }
    // subtle frost banding along top ice-bunker edge & subtle shadow hatch along bottom edge
    L(F, x + U * 0.015, yt + U * 0.025, x + L2 - U * 0.015, yt + U * 0.025, ok, 5);
    L(F, x + U * 0.015, yb - U * 0.025, x + L2 - U * 0.015, yb - U * 0.025, ok, 5);
    // fine vertical tongue-and-groove sheathing boards (skip inside door)
    const dx = x + L2 * 0.39,
      dw = L2 * 0.22,
      nBoards = 24;
    for (let k = 1; k < nBoards; k++) {
      const bx = x + (L2 * k) / nBoards;
      if (bx > dx + 1 && bx < dx + dw - 1) continue;
      L(F, bx, yt + 1.5, bx, yb - 1.5, ok, 6);
    }
    // diagonal corner bracing hatching near end bunker sections (subtle etching texture)
    for (const sx of [x, x + L2 - U * 0.19]) {
      L(I, sx + U * 0.02, yt + U * 0.035, sx + U * 0.17, yt + U * 0.035, ok, 4);
      for (let k = 0; k < 3; k++) {
        const fx = sx + U * (0.04 + k * 0.05);
        L(I, fx, yt + U * 0.055, fx, yt + U * 0.095, ok, 2);
      }
    }
    // corner iron strap posts & end grab ladders
    for (const ex of [x + U * 0.025, x + L2 - U * 0.025]) {
      L(M, ex, yt + 1, ex, yb - 1, ok, 5);
    }
    const ladX = x + L2 - U * 0.09;
    L(M, ladX, yt + U * 0.05, ladX, yb - U * 0.02, ok, 4);
    L(M, ladX + U * 0.055, yt + U * 0.05, ladX + U * 0.055, yb - U * 0.02, ok, 4);
    for (let k = 0; k < 5; k++) {
      const ly = yt + U * 0.09 + k * U * 0.075;
      L(F, ladX, ly, ladX + U * 0.055, ly, ok, 3);
    }
    // hand-brake wheel protruding at left roof end
    const bwx = x - U * 0.015;
    L(M, bwx, yt - U * 0.02, bwx, yt - U * 0.095, ok, 3);
    L(M, bwx - U * 0.035, yt - U * 0.095, bwx + U * 0.035, yt - U * 0.095, ok, 3);
    // insulated sliding door with iron hinges, recessed bevel & locking bars
    const door = [
      [dx, yt + Hh * 0.07],
      [dx + dw, yt + Hh * 0.07],
      [dx + dw, yb - 1],
      [dx, yb - 1],
    ];
    if (okAll(ok, door, 1)) fillPoly(c, door, paper);
    poly(P, door, ok);
    // recessed inner frame
    poly(
      F,
      [
        [dx + U * 0.02, yt + Hh * 0.14],
        [dx + dw - U * 0.02, yt + Hh * 0.14],
        [dx + dw - U * 0.02, yb - U * 0.035],
        [dx + U * 0.02, yb - U * 0.035],
      ],
      ok,
    );
    // overhead sliding rail track
    L(M, dx - dw * 0.08, yt + Hh * 0.045, dx + dw * 1.48, yt + Hh * 0.045, ok, 5);
    // vertical locking bars & center split seam
    L(M, dx + dw * 0.5, yt + Hh * 0.09, dx + dw * 0.5, yb - U * 0.02, ok, 4);
    for (const f of [0.27, 0.73]) {
      const lx = dx + dw * f;
      L(M, lx, yt + Hh * 0.17, lx, yb - U * 0.055, ok, 4);
      // latch keeper clip
      L(P, lx - U * 0.015, yb - U * 0.16, lx + U * 0.015, yb - U * 0.16, ok, 2);
    }
    // side sill, underframe, truss rods & queen posts
    L(P, x + U * 0.01, yb + U * 0.022, x + L2 - U * 0.01, yb + U * 0.022, ok, 5);
    L(F, x + L2 * 0.28, yb + U * 0.022, x + L2 * 0.36, yb + U * 0.075, ok, 3);
    L(F, x + L2 * 0.36, yb + U * 0.075, x + L2 * 0.64, yb + U * 0.075, ok, 3);
    L(F, x + L2 * 0.64, yb + U * 0.075, x + L2 * 0.72, yb + U * 0.022, ok, 3);
    L(F, x + L2 * 0.36, yb + U * 0.022, x + L2 * 0.36, yb + U * 0.075, ok, 2);
    L(F, x + L2 * 0.64, yb + U * 0.022, x + L2 * 0.64, yb + U * 0.075, ok, 2);
    // two archbar trucks with journal boxes & flanged spoked wheels
    const wr = U * 0.062;
    for (const tx of [x + L2 * 0.17, x + L2 * 0.83]) {
      // shadow mask behind truck
      for (const s of [-1, 1]) {
        const wx = tx + s * U * 0.088;
        spokedWheel(P, F, wx, y - wr, wr, wheelAng + id * 0.7 + s * 0.4, ok, 6);
        // journal box
        poly(
          M,
          [
            [wx - wr * 0.28, y - wr * 1.15],
            [wx + wr * 0.28, y - wr * 1.15],
            [wx + wr * 0.28, y - wr * 0.78],
            [wx - wr * 0.28, y - wr * 0.78],
          ],
          ok,
        );
      }
      // archbar truck side frame
      L(M, tx - U * 0.16, yb + U * 0.026, tx + U * 0.16, yb + U * 0.026, ok, 4);
      L(M, tx - U * 0.14, y - wr * 1.15, tx + U * 0.14, y - wr * 1.15, ok, 4);
      L(M, tx - U * 0.16, yb + U * 0.026, tx - U * 0.06, y - wr * 0.85, ok, 3);
      L(M, tx + U * 0.16, yb + U * 0.026, tx + U * 0.06, y - wr * 0.85, ok, 3);
      // coil spring nest
      L(F, tx - U * 0.025, yb + U * 0.032, tx - U * 0.025, y - wr * 1.15, ok, 2);
      L(F, tx + U * 0.025, yb + U * 0.032, tx + U * 0.025, y - wr * 1.15, ok, 2);
    }
    // couplers & air-brake hose loop
    L(P, x + L2, yb - U * 0.012, x + L2 + U * 0.065, yb - U * 0.012, ok, 3);
    trace(
      F,
      8,
      (t) => [x + L2 + U * 0.015 + t * U * 0.055, yb + U * 0.02 + Math.sin(t * PI) * U * 0.055],
      ok,
      0,
    );
    return body;
  }

  function ice(c, O) {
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
    let xa = Math.max(w * 0.3, Math.min(O.r.x + O.r.w + S * 0.1, w * 0.5));
    if (w - 16 - xa < w * 0.55) xa = O.x0 + S * 0.05;
    const xb = w - 16,
      W = xb - xa,
      ry = cy + S * 0.6,
      U = Math.min(S * 0.72, W / 6.9);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;

    /* ---- the Sierra Nevada, east (right): layered craggy range with directional cross-hatching & snow ridges ---- */
    const up = sm(a * 1.6),
      mx0 = xa + U * 2.9,
      hz = ry - U * 0.12;
    // sculpted multi-peak alpine silhouette (sharper horns & glacial saddles)
    const peakShape = (t, peaks) => {
      let v = 0;
      for (const [cx, ht, wd, skew] of peaks) {
        const dt = t - cx,
          s = dt < 0 ? wd * (1 - skew) : wd * (1 + skew),
          u = Math.abs(dt) / s;
        if (u < 1.35) {
          const ridge = Math.pow(Math.max(0, 1 - u * 0.82), 1.45);
          v = Math.max(v, ht * ridge);
        }
      }
      return v;
    };
    const farPeaks = [
      [0.2, 0.52, 0.18, 0.15],
      [0.44, 0.84, 0.22, -0.18],
      [0.7, 0.76, 0.21, 0.22],
      [0.95, 0.68, 0.22, -0.1],
    ];
    const nearPeaks = [
      [0.25, 0.68, 0.17, 0.2],
      [0.48, 0.96, 0.19, -0.22],
      [0.76, 1.08, 0.22, 0.12],
      [0.98, 0.62, 0.18, -0.15],
    ];
    const yFar = (x) => {
      const t = cl((x - mx0) / (xb - mx0), 0, 1);
      const rough = 0.03 * Math.sin(t * 37 + 0.5) + 0.018 * Math.sin(t * 73);
      return hz - U * 2.15 * up * cl(peakShape(t, farPeaks) + rough * Math.min(1, t * 4), 0, 1.15);
    };
    const yM = (x) => {
      const t = cl((x - mx0) / (xb - mx0), 0, 1);
      if (t <= 0) return hz;
      const edge = sm(t * 3.5);
      const rough =
        0.04 * Math.sin(t * 29 + 1.1) + 0.025 * Math.abs(Math.sin(t * 53 + 0.3)) + 0.012 * Math.sin(t * 97);
      return hz - U * 2.28 * up * edge * cl(peakShape(t, nearPeaks) + rough, 0, 1.18);
    };

    // Distant lavender secondary crest behind for atmospheric depth
    {
      const Pf = new Path2D(),
        Hf = new Path2D();
      trace(
        Pf,
        96,
        (t) => {
          const x = mx0 - U * 0.25 + (xb - mx0 + U * 0.25) * t;
          return [x, yFar(x)];
        },
        ok,
        0,
      );
      const st = Math.max(4.5, 5.2 * sc);
      for (let x = mx0 + U * 0.1; x < xb; x += st) {
        const y0 = yFar(x),
          slp = (yFar(x + 4) - yFar(x - 4)) / 8;
        if (slp > 0.08 && hz - y0 > 8) {
          const y1 = Math.min(hz, y0 + (hz - y0) * 0.65);
          L(Hf, x, y0 + 2, x + (y1 - y0) * 0.32, y1, ok, 5);
        }
      }
      c.globalAlpha = ga * 0.45;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.72;
      c.stroke(Pf);
      c.globalAlpha = ga * 0.28;
      c.lineWidth = lw * 0.36;
      c.stroke(Hf);
    }

    // Foreground sculpted Sierra massif with ridgelines, directional shadow hatching, cross-hatching & snowfields
    {
      const P = new Path2D(),
        H1 = new Path2D(),
        H2 = new Path2D(),
        Sn = new Path2D();
      const massif = [];
      for (let k = 0; k <= 120; k++) {
        const t = k / 120,
          x = mx0 - U * 0.35 + (xb - mx0 + U * 0.35) * t;
        massif.push([x, yM(x)]);
      }
      // occlude far range cleanly behind near range
      const fillPts = [...massif, [xb, hz], [mx0 - U * 0.35, hz]];
      if (okAll(ok, [[mx0, hz], [xb, hz]], 2)) fillPoly(c, fillPts, paper);
      trace(
        P,
        120,
        (t) => {
          const x = mx0 - U * 0.35 + (xb - mx0 + U * 0.35) * t;
          return [x, yM(x)];
        },
        ok,
        0,
      );
      // arete ridgelines descending from the main summits (splits sunlit left vs. shadowed right face)
      const aretes = [0.25, 0.48, 0.76];
      for (const rt of aretes) {
        const px = mx0 + (xb - mx0) * rt,
          py = yM(px);
        if (hz - py < 12) continue;
        trace(
          P,
          24,
          (t) => [
            px - Math.sin(t * 2.7 + rt * 10) * U * 0.14 - t * U * 0.1,
            py + (hz - py) * t,
          ],
          ok,
          0,
        );
      }
      // Directional etched hatching & cross-hatching on shadowed east/right faces + lower cliffs
      const st = Math.max(2.6, 3.2 * sc);
      for (let x = mx0; x < xb; x += st) {
        const y0 = yM(x),
          hCliff = hz - y0;
        if (hCliff < 4) continue;
        const slp = (yM(x + 3) - yM(x - 3)) / 6;
        const snowLine = y0 + Math.min(hCliff * 0.48, U * 0.55 + Math.sin(x * 0.09) * U * 0.09);
        // subtle contour snow flecks on upper sunlit left faces
        if (slp < 0.05 && hCliff > U * 0.45 && R(x | 0, 851) < 0.32) {
          const sy = y0 + (snowLine - y0) * (0.18 + 0.65 * R(x | 0, 852));
          L(Sn, x, sy, x + st * 1.6, sy + st * 0.45, ok, 4);
        }
        // primary slope-aligned rock hatching on shadowed right-facing slopes
        if (slp > -0.05) {
          const ys = slp > 0.12 ? y0 + 2 : Math.max(y0 + 2, snowLine);
          const dxH = Math.min(U * 0.42, (hz - ys) * 0.38);
          L(H1, x, ys, x + dxH, hz, ok, 6);
          // dense secondary cross-hatching on the steepest dark leeward faces
          if (slp > 0.25) {
            for (let yc = ys + st * 2.2; yc < hz - 3; yc += st * 2.4) {
              const frac = (yc - ys) / Math.max(1, hz - ys);
              const xc = x + dxH * frac;
              L(H2, xc - st * 1.1, yc + st * 0.55, xc + st * 1.4, yc - st * 0.4, ok, 3);
            }
          }
        } else {
          // light lower-base strata ticks on sunlit slopes
          const ys = Math.max(y0 + 3, hz - hCliff * 0.32);
          L(H1, x, ys, x - st * 0.9, hz, ok, 4);
        }
      }
      // horizontal rock strata ledges cutting across mid-elevation cliffs
      for (let k = 0; k < 4; k++) {
        const ly = hz - U * (0.3 + k * 0.28) * up;
        trace(
          H2,
          50,
          (t) => {
            const x = mx0 + U * 0.3 + (xb - mx0 - U * 0.35) * t;
            const y0 = yM(x);
            if (y0 > ly - U * 0.18) return null;
            const slp = (yM(x + 4) - yM(x - 4)) / 8;
            if (slp < 0.08 && k > 1) return null;
            return [x, ly + Math.sin(t * 23 + k * 2) * U * 0.035];
          },
          ok,
          1,
        );
      }
      c.strokeStyle = ink;
      c.globalAlpha = ga;
      c.lineWidth = lw * 1.15;
      c.stroke(P);
      c.lineWidth = lw * 0.46;
      c.globalAlpha = ga * 0.72;
      c.stroke(H1);
      c.lineWidth = lw * 0.36;
      c.globalAlpha = ga * 0.52;
      c.stroke(H2);
      c.strokeStyle = acc2;
      c.lineWidth = lw * 0.55;
      c.globalAlpha = ga * 0.65;
      c.stroke(Sn);
      c.strokeStyle = ink;
    }

    /* ---- the snow slide: a dramatic couloir chute fanning toward the rails + timber snowshed portal ---- */
    const sl = sm(a * 2 - 0.65),
      sx = xa + U * 6.56,
      sy = yM(sx) + U * 0.22;
    if (sl > 0.01) {
      const P = new Path2D(),
        Fl = new Path2D(),
        D = new Path2D(),
        yb2 = sy + (ry - sy) * sl,
        drift = Math.sin(p * 1.4) * U * 0.008,
        edge = (sd, t) => [sx + sd * U * (0.055 + 0.36 * t * t) + Math.sin(t * 6 + sd) * U * 0.014, sy + (yb2 - sy) * t];
      const fan = [];
      for (let k = 0; k <= 22; k++) fan.push(edge(-1, k / 22));
      for (let k = 22; k >= 0; k--) fan.push(edge(1, k / 22));
      if (okAll(ok, fan, 1)) fillPoly(c, fan, paper);
      trace(P, 30, (t) => edge(-1, t), ok, 0);
      trace(P, 30, (t) => edge(1, t), ok, 0);
      // flowing striated snow ribbons cascading down the chute
      for (let k = 0; k < 6; k++) {
        const o = (k - 2.5) / 2.8;
        trace(
          Fl,
          22,
          (t) => {
            const q = edge(o, t);
            return [q[0] + Math.sin(t * 10 + k * 1.3 - p * 1.8) * U * 0.016, q[1]];
          },
          ok,
          0,
        );
      }
      // crisp snow clods & scalloped powder puffs near the toe
      for (let k = 0; k < 20; k++) {
        const t = 0.45 + 0.55 * R(k, 861),
          o = R(k, 862) * 2 - 1,
          q = edge(o * 0.8, t),
          r = (1 + R(k, 863) * 1.8) * sc * t;
        if (r > 0.4 && ok(q[0] + drift, q[1], r)) {
          D.moveTo(q[0] + drift + r, q[1]);
          D.arc(q[0] + drift, q[1], r, 0, TAU);
        }
      }
      c.globalAlpha = ga;
      c.lineWidth = lw * 0.9;
      c.stroke(P);
      c.strokeStyle = acc2;
      c.lineWidth = lw * 0.48;
      c.globalAlpha = ga * 0.65;
      c.stroke(Fl);
      c.strokeStyle = ink;
      c.globalAlpha = ga * 0.9;
      c.fillStyle = paper;
      c.fill(D);
      c.lineWidth = lw * 0.5;
      c.stroke(D);
      // heaped snow drift tongue spilling across the far right rails
      if (sl > 0.55) {
        const hd = (sl - 0.55) / 0.45,
          pts = [];
        for (let k = 0; k <= 30; k++) {
          const t = k / 30;
          pts.push([
            sx - U * 0.42 + U * 0.88 * t,
            ry - Math.sin(t * PI) ** 0.72 * U * 0.2 * hd + Math.sin(t * 11) * U * 0.008,
          ]);
        }
        if (okAll(ok, pts, 1)) fillPoly(c, pts, paper);
        const Pd = new Path2D(),
          Sh = new Path2D();
        poly(Pd, pts, ok, 0, 4);
        for (let k = 4; k < 26; k += 3) {
          const q = pts[k];
          L(Sh, q[0], q[1] + 2, q[0] + U * 0.04, ry - 1, ok, 2);
        }
        c.globalAlpha = ga;
        c.lineWidth = lw * 1.05;
        c.stroke(Pd);
        c.strokeStyle = acc2;
        c.lineWidth = lw * 0.4;
        c.globalAlpha = ga * 0.55;
        c.stroke(Sh);
        c.strokeStyle = ink;
      }
    }

    // Timber snowshed framing hint tucked on far right edge
    if (xb - (xa + U * 6.65) > U * 0.08) {
      const shx = Math.min(xb - U * 0.28, xa + U * 6.72),
        shw = xb - shx,
        shh = U * 0.62 * up,
        Ps = new Path2D(),
        Fs = new Path2D();
      poly(
        Ps,
        [
          [shx, ry],
          [shx, ry - shh],
          [shx + shw, ry - shh],
        ],
        ok,
        0,
      );
      L(Ps, shx, ry - shh + U * 0.06, shx + shw, ry - shh + U * 0.06, ok, 4);
      for (let k = 0; k < 3; k++) {
        const bx = shx + (shw * (k + 0.15)) / 3;
        if (bx < xb - 2) {
          L(Fs, bx, ry, bx, ry - shh, ok, 4);
          L(Fs, bx, ry - shh * 0.78, bx + shw * 0.22, ry - shh, ok, 3);
        }
      }
      c.globalAlpha = ga * 0.85;
      c.lineWidth = lw * 0.9;
      c.stroke(Ps);
      c.lineWidth = lw * 0.45;
      c.stroke(Fs);
    }

    /* ---- rails, timber ties & gravel roadbed ---- */
    {
      const P = new Path2D(),
        T = new Path2D(),
        B = new Path2D(),
        x0 = xa - S * 0.2;
      // rail head & base flange
      L(P, x0, ry, xb, ry, ok);
      L(P, x0, ry + U * 0.032, xb, ry + U * 0.032, ok);
      // subtle ballast bed shoulder line
      L(T, x0, ry + U * 0.082, xb, ry + U * 0.082, ok, 8);
      const tsp = U * 0.115,
        off = (((-d * S * 0.4) % tsp) + tsp) % tsp;
      for (let x = x0 + off; x < xb; x += tsp) {
        L(T, x - U * 0.02, ry + U * 0.072, x + U * 0.022, ry + U * 0.032, ok, 4);
        if (R(Math.round((x - off) / tsp), 901) < 0.6)
          L(B, x + U * 0.04, ry + U * 0.068, x + U * 0.065, ry + U * 0.068, ok, 2);
      }
      c.globalAlpha = ga;
      c.lineWidth = lw * 1.1;
      c.stroke(P);
      c.lineWidth = lw * 0.58;
      c.stroke(T);
      c.lineWidth = lw * 0.4;
      c.globalAlpha = ga * 0.5;
      c.stroke(B);
    }

    /* ---- the ice plant platform, west (left): braced timber shed, frosted ice blocks, slatted lettuce crates ---- */
    {
      const P = new Path2D(),
        M = new Path2D(),
        F = new Path2D(),
        I = new Path2D(),
        bx = xa + U * 0.04,
        by = ry - U * 0.015,
        pw = U * 1.24,
        ph = U * 0.23,
        pr = sm(a * 1.8);
      // platform timber deck & pier pilings
      const deck = [
        [bx, by - ph],
        [bx + pw, by - ph],
        [bx + pw, by],
        [bx, by],
      ];
      if (okAll(ok, deck, 2)) fillPoly(c, deck, paper);
      poly(P, deck, ok);
      L(M, bx - U * 0.02, by - ph, bx + pw + U * 0.03, by - ph, ok, 5);
      for (let k = 1; k < 6; k++) L(F, bx + (pw * k) / 6, by - ph + 2, bx + (pw * k) / 6, by, ok, 5);
      // subtle cross-bracing under dock
      L(F, bx + pw * 0.05, by - ph + 3, bx + pw * 0.32, by - 2, ok, 3);
      L(F, bx + pw * 0.68, by - 2, bx + pw * 0.95, by - ph + 3, ok, 3);
      // shed roof on timber posts with diagonal knee braces & corrugated fascia
      const rt = by - ph - U * 0.92 * pr,
        lx1 = bx + U * 0.055,
        lx2 = bx + pw - U * 0.06,
        rtR = rt + U * 0.085;
      L(P, lx1, by - ph, lx1, rt, ok);
      L(P, lx2, by - ph, lx2, rtR, ok);
      // knee braces
      L(M, lx1, rt + U * 0.17, lx1 + U * 0.15, rt + U * 0.05, ok, 3);
      L(M, lx2, rtR + U * 0.17, lx2 - U * 0.15, rtR + U * 0.05, ok, 3);
      const roof = [
        [bx - U * 0.09, rt],
        [bx + pw + U * 0.09, rtR],
        [bx + pw + U * 0.09, rtR + U * 0.055],
        [bx - U * 0.09, rt + U * 0.055],
      ];
      if (okAll(ok, roof, 1)) fillPoly(c, roof, paper);
      poly(P, roof, ok);
      // corrugated edge ribbing
      for (let k = 1; k < 14; k++) {
        const t = k / 14;
        const rx = bx - U * 0.09 + (pw + U * 0.18) * t,
          ryt = rt + U * 0.085 * t;
        L(F, rx, ryt + 1, rx, ryt + U * 0.05, ok, 3);
      }
      // small hanging dock lantern with delicate cyan sheen
      const lanX = bx + pw * 0.5,
        lanY = rt + U * 0.13;
      if (pr > 0.7 && ok(lanX, lanY, U * 0.08)) {
        L(F, lanX, rt + U * 0.085, lanX, lanY - U * 0.02, ok, 2);
        poly(
          M,
          [
            [lanX - U * 0.032, lanY],
            [lanX + U * 0.032, lanY],
            [lanX + U * 0.022, lanY + U * 0.048],
            [lanX - U * 0.022, lanY + U * 0.048],
          ],
          ok,
        );
        L(I, lanX - U * 0.012, lanY + U * 0.016, lanX + U * 0.012, lanY + U * 0.034, ok, 2);
      }

      // stacked translucent ice blocks with cyan glacial sheen facets & side shading
      const bs = U * 0.15,
        cube = (x, y) => {
          const top = [
              [x, y - bs],
              [x + bs, y - bs],
              [x + bs * 1.32, y - bs * 1.28],
              [x + bs * 0.32, y - bs * 1.28],
            ],
            fr = [
              [x, y],
              [x + bs, y],
              [x + bs, y - bs],
              [x, y - bs],
            ],
            sd = [
              [x + bs, y],
              [x + bs * 1.32, y - bs * 0.28],
              [x + bs * 1.32, y - bs * 1.28],
              [x + bs, y - bs],
            ];
          if (!okAll(ok, [...fr, ...top], 1)) return;
          fillPoly(c, [...fr.slice(0, 2), ...sd.slice(1, 3), ...top.slice(3)], paper);
          // delicate cyan glint corner on top/front face
          c.fillStyle = acc2;
          c.globalAlpha = ga * 0.2;
          fillPoly(c, top, acc2);
          c.globalAlpha = ga;
          poly(P, fr, ok);
          poly(P, top, ok);
          poly(P, sd, ok);
          // etched side hatching for cool depth
          for (let k = 1; k < 4; k++) {
            const t = k / 4;
            L(F, x + bs + bs * 0.32 * t, y - bs * 0.28 * t, x + bs + bs * 0.32 * t, y - bs - bs * 0.28 * t, ok, 3);
          }
          // crystalline diagonal glint ticks on front face
          L(I, x + bs * 0.16, y - bs * 0.72, x + bs * 0.44, y - bs * 0.44, ok, 3);
          L(I, x + bs * 0.36, y - bs * 0.82, x + bs * 0.62, y - bs * 0.56, ok, 2);
        };
      c.globalAlpha = ga;
      const nb = Math.round(6 * pr);
      let n = 0;
      for (const [cx, cyy] of [
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [0.5, 2],
      ]) {
        if (n++ >= nb) break;
        cube(bx + U * 0.08 + cx * bs * 1.03, by - ph - cyy * bs * 1.03);
      }

      // lettuce crates: slatted boxes with ruffled pink lettuce heads nestled inside top rims
      const lc = sm(a * 2 - 0.5);
      for (const [k, cx, cyy] of [
        [0, 0.69, 0],
        [1, 0.91, 0],
        [2, 0.8, 1],
      ]) {
        if (lc < 0.02) break;
        const x = bx + pw * cx - U * 0.08,
          y = by - ph - cyy * U * 0.145,
          cw = U * 0.22,
          ch = U * 0.125;
        if (!okAll(ok, [[x, y], [x + cw, y - ch]], 2)) continue;
        // nestled ruffled lettuce heads
        const hdFill = new Path2D(),
          hdLine = new Path2D();
        for (let m = 0; m < 3; m++) {
          const hx = x + cw * (0.22 + m * 0.28),
            hy = y - ch + U * 0.012,
            r = U * 0.048 * lc;
          for (let j = 0; j <= 8; j++) {
            const ang = PI + (j / 8) * PI,
              ruff = 1 + 0.16 * Math.sin(j * 2.6 + m + k * 2);
            const qx = hx + Math.cos(ang) * r * ruff,
              qy = hy + Math.sin(ang) * r * 0.92 * ruff;
            if (j === 0) hdFill.moveTo(qx, qy), hdLine.moveTo(qx, qy);
            else hdFill.lineTo(qx, qy), hdLine.lineTo(qx, qy);
          }
          hdFill.closePath();
          // delicate outer leaf vein curl
          L(hdLine, hx - r * 0.25, hy - r * 0.1, hx + r * 0.15, hy - r * 0.58, ok, 2);
        }
        c.fillStyle = acc;
        c.globalAlpha = ga * 0.88;
        c.fill(hdFill);
        c.globalAlpha = ga;
        c.lineWidth = lw * 0.62;
        c.stroke(hdLine);
        // slatted wooden crate drawn in front so heads sit snugly inside
        const box = [
          [x, y],
          [x + cw, y],
          [x + cw, y - ch],
          [x, y - ch],
        ];
        fillPoly(c, box, paper);
        poly(P, box, ok);
        L(M, x + cw * 0.11, y - ch, x + cw * 0.11, y, ok, 3);
        L(M, x + cw * 0.89, y - ch, x + cw * 0.89, y, ok, 3);
        for (let m = 1; m < 3; m++) L(F, x, y - (ch * m) / 3, x + cw, y - (ch * m) / 3, ok, 4);
      }
      c.globalAlpha = ga;
      c.lineWidth = lw * 1.1;
      c.stroke(P);
      c.lineWidth = lw * 0.72;
      c.stroke(M);
      c.lineWidth = lw * 0.48;
      c.stroke(F);
      c.strokeStyle = acc2;
      c.lineWidth = lw * 0.58;
      c.globalAlpha = ga * 0.78;
      c.stroke(I);
      c.strokeStyle = ink;
    }

    /* ---- the train rolling east: three detailed reefers behind a sculpted etched steam locomotive ---- */
    {
      const roll = (1 - sm(a * 1.4)) * -U * 3.2 + -d * S * 0.25,
        wheelAng = (roll / (U * 0.062)) * 0.5,
        x0 = xa + U * 1.38 + roll,
        P = new Path2D(),
        M = new Path2D(),
        F = new Path2D(),
        I = new Path2D(),
        gap = U * 0.075;
      let x = x0;
      c.globalAlpha = ga;
      for (let k = 0; k < 3; k++) {
        reefer(c, O, x, ry, U, P, F, M, I, k, wheelAng);
        x += U * 1.05 + gap;
      }

      // ---- Steam Engine: coal tender, arched-window cab, cylindrical boiler, domes, diamond stack, headlamp, pilot, spoked drivers ----
      const ex = x,
        eU = U,
        ey = ry;
      // 1) Tender with heaped coal pile
      const tw = eU * 0.42,
        tender = [
          [ex, ey - eU * 0.48],
          [ex + tw, ey - eU * 0.48],
          [ex + tw, ey - eU * 0.13],
          [ex, ey - eU * 0.13],
        ];
      if (okAll(ok, tender, 2)) fillPoly(c, tender, paper);
      // heaped coal mound on top
      const coal = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        coal.push([
          ex + tw * (0.08 + 0.84 * t),
          ey - eU * 0.48 - Math.sin(t * PI) * eU * 0.11 - (k % 2) * eU * 0.015,
        ]);
      }
      if (okAll(ok, coal, 1)) fillPoly(c, coal, ink);
      poly(P, tender, ok);
      poly(M, coal, ok, 0);
      L(M, ex - eU * 0.015, ey - eU * 0.48, ex + tw + eU * 0.015, ey - eU * 0.48, ok, 4);
      L(F, ex + eU * 0.03, ey - eU * 0.31, ex + tw - eU * 0.03, ey - eU * 0.31, ok, 4);
      L(F, ex + eU * 0.03, ey - eU * 0.27, ex + tw - eU * 0.03, ey - eU * 0.27, ok, 4);
      L(M, ex + eU * 0.04, ey - eU * 0.48, ex + eU * 0.04, ey - eU * 0.13, ok, 3);
      for (const s of [0.11, 0.31]) spokedWheel(P, F, ex + eU * s, ey - eU * 0.06, eU * 0.06, wheelAng, ok, 6);
      L(M, ex + eU * 0.03, ey - eU * 0.11, ex + tw - eU * 0.03, ey - eU * 0.11, ok, 3);
      // tender coupler to cab
      L(P, ex + tw, ey - eU * 0.18, ex + eU * 0.46, ey - eU * 0.18, ok, 2);

      // 2) Cab with overhanging curved roof, framed window, sill & running board
      const cabx = ex + eU * 0.45,
        cabw = eU * 0.28,
        cab = [
          [cabx, ey - eU * 0.67],
          [cabx + cabw, ey - eU * 0.67],
          [cabx + cabw, ey - eU * 0.2],
          [cabx, ey - eU * 0.2],
        ];
      if (okAll(ok, cab, 2)) fillPoly(c, cab, paper);
      poly(P, cab, ok);
      // curved roof overhang
      poly(
        P,
        [
          [cabx - eU * 0.045, ey - eU * 0.67],
          [cabx + cabw + eU * 0.03, ey - eU * 0.67],
          [cabx + cabw + eU * 0.02, ey - eU * 0.71],
          [cabx - eU * 0.04, ey - eU * 0.71],
        ],
        ok,
      );
      // arched cab window + mullion + subtle warm/cyan glow edge
      const wx0 = cabx + eU * 0.05,
        wx1 = cabx + eU * 0.23,
        wy0 = ey - eU * 0.59,
        wy1 = ey - eU * 0.42;
      poly(M, [[wx0, wy0], [wx1, wy0], [wx1, wy1], [wx0, wy1]], ok);
      L(F, (wx0 + wx1) / 2, wy0, (wx0 + wx1) / 2, wy1, ok, 2);
      L(I, wx0 + 2, wy0 + 2, wx0 + eU * 0.05, wy1 - 2, ok, 2);
      // cab handrail & step
      L(M, cabx + eU * 0.01, ey - eU * 0.42, cabx + eU * 0.01, ey - eU * 0.14, ok, 3);
      L(F, cabx + cabw * 0.2, ey - eU * 0.2, cabx + cabw * 0.2, ey - eU * 0.13, ok, 2);

      // 3) Cylindrical boiler, firebox, smokebox, boiler bands & etched cylinder curvature
      const bx0 = cabx + cabw,
        bx1 = bx0 + eU * 0.6,
        bt = ey - eU * 0.5,
        bb = ey - eU * 0.25;
      const boil = [
        [bx0, bt],
        [bx1, bt],
        [bx1, bb],
        [bx0, bb],
      ];
      if (okAll(ok, boil, 2)) fillPoly(c, boil, paper);
      poly(P, boil, ok);
      // rounded smokebox door nose
      trace(
        P,
        10,
        (t) => [bx1 + Math.sin(t * PI) * eU * 0.032, bt + (bb - bt) * t],
        ok,
        0,
      );
      // cylindrical shading lines hugging underside of boiler
      L(F, bx0 + 2, bb - eU * 0.04, bx1 - 2, bb - eU * 0.04, ok, 6);
      L(F, bx0 + 2, bb - eU * 0.075, bx1 - 2, bb - eU * 0.075, ok, 6);
      L(F, bx0 + 2, bt + eU * 0.038, bx1 - 2, bt + eU * 0.038, ok, 6);
      // boiler bands & handrail
      for (let k = 1; k < 4; k++) {
        const bxx = bx0 + ((bx1 - bx0) * k) / 4;
        L(M, bxx, bt, bxx, bb, ok, 4);
      }
      L(M, bx0, bt + eU * 0.07, bx1 - eU * 0.06, bt + eU * 0.07, ok, 5);
      // running board shelf
      L(P, bx0, bb + eU * 0.015, bx1 + eU * 0.02, bb + eU * 0.015, ok, 5);

      // 4) Sand dome & steam dome (sculpted rounded silhouettes)
      for (const [dx, dw, dh] of [
        [0.11, 0.11, 0.1],
        [0.27, 0.12, 0.12],
      ]) {
        const dcx = bx0 + eU * dx;
        trace(
          P,
          12,
          (t) => [dcx - eU * dw * 0.5 + eU * dw * t, bt - Math.sin(t * PI) ** 0.7 * eU * dh],
          ok,
          0,
        );
        L(F, dcx - eU * dw * 0.35, bt - eU * dh * 0.28, dcx + eU * dw * 0.35, bt - eU * dh * 0.28, ok, 2);
      }
      // 5) Flared diamond/capped smokestack
      const stx = bx1 - eU * 0.11;
      const stk = [
        [stx - eU * 0.042, bt],
        [stx - eU * 0.075, bt - eU * 0.19],
        [stx - eU * 0.088, bt - eU * 0.215],
        [stx + eU * 0.088, bt - eU * 0.215],
        [stx + eU * 0.075, bt - eU * 0.19],
        [stx + eU * 0.042, bt],
      ];
      if (okAll(ok, stk, 1)) fillPoly(c, stk, paper);
      poly(P, stk, ok);
      L(M, stx - eU * 0.068, bt - eU * 0.165, stx + eU * 0.068, bt - eU * 0.165, ok, 2);

      // 6) Brass-box headlamp + luminous cyan cone beam catching the cold dusk air
      const hlx = bx1 + eU * 0.015,
        hly = bt + eU * 0.035;
      poly(
        P,
        [
          [hlx, hly - eU * 0.055],
          [hlx + eU * 0.055, hly - eU * 0.055],
          [hlx + eU * 0.055, hly + eU * 0.04],
          [hlx, hly + eU * 0.04],
        ],
        ok,
      );
      if (ok(hlx + eU * 0.25, hly, eU * 0.12)) {
        const beam = [
          [hlx + eU * 0.056, hly - eU * 0.04],
          [hlx + eU * 0.42, hly - eU * 0.14],
          [hlx + eU * 0.42, hly + eU * 0.13],
          [hlx + eU * 0.056, hly + eU * 0.03],
        ];
        c.fillStyle = acc2;
        c.globalAlpha = ga * (0.1 + 0.04 * Math.sin(p * 2.5));
        fillPoly(c, beam, acc2);
        c.globalAlpha = ga;
        L(I, hlx + eU * 0.06, hly - eU * 0.035, hlx + eU * 0.36, hly - eU * 0.11, ok, 3);
        L(I, hlx + eU * 0.06, hly + eU * 0.025, hlx + eU * 0.36, hly + eU * 0.1, ok, 3);
      }

      // 7) Steam cylinder chest, pilot/cowcatcher with clean converging iron bars
      const cylX = bx1 - eU * 0.17;
      poly(
        P,
        [
          [cylX, ey - eU * 0.21],
          [cylX + eU * 0.13, ey - eU * 0.21],
          [cylX + eU * 0.13, ey - eU * 0.09],
          [cylX, ey - eU * 0.09],
        ],
        ok,
      );
      const px0 = bx1,
        py0 = bb + eU * 0.02,
        px1 = bx1 + eU * 0.15,
        py1 = ey - eU * 0.02;
      poly(P, [[px0, py0], [px1, py1], [px0, py1]], ok, 0);
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        L(F, px0, py0 + (py1 - py0) * t * 0.15, px0 + (px1 - px0) * t, py1, ok, 3);
      }

      // 8) Spoked driving wheels, counterweight, coupling rod & main rod
      const dr = eU * 0.105,
        d1x = bx0 + eU * 0.13,
        d2x = bx0 + eU * 0.37,
        dY = ey - dr,
        dAng = wheelAng * 0.58;
      for (const dcx of [d1x, d2x]) {
        spokedWheel(P, F, dcx, dY, dr, dAng, ok, 8);
      }
      // animated connecting rod offset
      const pinX = Math.cos(dAng) * dr * 0.45,
        pinY = Math.sin(dAng) * dr * 0.45;
      L(P, d1x + pinX, dY + pinY, d2x + pinX, dY + pinY, ok, 4);
      L(M, d2x + pinX, dY + pinY, cylX + eU * 0.02, ey - eU * 0.145, ok, 4);
      // front pilot pony truck wheel
      spokedWheel(P, F, bx1 - eU * 0.05, ey - eU * 0.052, eU * 0.052, wheelAng * 1.1, ok, 6);

      c.lineWidth = lw * 1.15;
      c.stroke(P);
      c.lineWidth = lw * 0.72;
      c.stroke(M);
      c.lineWidth = lw * 0.46;
      c.stroke(F);
      c.strokeStyle = acc2;
      c.lineWidth = lw * 0.55;
      c.globalAlpha = ga * 0.78;
      c.stroke(I);
      c.strokeStyle = ink;

      // ---- Billowing etched steam smoke drifting back over the cars ----
      const Sm = new Path2D(),
        SmC = new Path2D();
      for (let k = 0; k < 10; k++) {
        const t = k / 10,
          q = (((p * 0.65 + t) % 1) + 1) % 1,
          sx2 = stx - q * U * 2.15,
          sy2 = bt - eU * 0.25 - q * U * 0.52 - Math.sin(q * 6.5 + k * 0.6) * U * 0.045,
          r = U * (0.032 + 0.095 * q ** 0.75);
        const fade = 1 - q * 0.7;
        for (let j = 0; j < 2; j++) {
          const ax = sx2 + (j - 0.5) * r * 0.85,
            ay = sy2 - (j === 1 ? r * 0.28 : 0),
            rr = r * (j === 1 ? 0.88 : 0.7) * fade + U * 0.015;
          if (ok(ax, ay, rr)) {
            trace(
              Sm,
              14,
              (tt) => [
                ax + Math.cos(PI * 0.75 + tt * PI * 1.35) * rr,
                ay + Math.sin(PI * 0.75 + tt * PI * 1.35) * rr * 0.78,
              ],
              ok,
              0,
            );
            if (j === 0 && q < 0.75) {
              trace(
                SmC,
                8,
                (tt) => [
                  ax + Math.cos(PI * 1.1 + tt * PI * 0.8) * rr * 0.55,
                  ay + Math.sin(PI * 1.1 + tt * PI * 0.8) * rr * 0.45,
                ],
                ok,
                0,
              );
            }
          }
        }
      }
      c.globalAlpha = ga * 0.58;
      c.lineWidth = lw * 0.62;
      c.stroke(Sm);
      c.strokeStyle = ink2;
      c.globalAlpha = ga * 0.38;
      c.lineWidth = lw * 0.4;
      c.stroke(SmC);
      c.strokeStyle = ink;
      c.globalAlpha = ga;
    }

    /* ---- engraved cartouche: timshel ---- */
    {
      const inscription = 'תמשל';
      const tf = Math.max(12, S * 0.135),
        tx = xa + U * 2.3,
        ty = ry - U * 1.55,
        ts = sm(a * 2 - 0.9);
      if (ts > 0.01) {
        c.save();
        c.direction = 'rtl';
        c.font = `${tf}px "Frank Ruhl Libre", "Times New Roman", "DejaVu Sans", serif`;
        const tw = c.measureText(inscription).width,
          bw = tw + tf * 1.7,
          bh = tf * 1.55,
          x = tx - bw / 2,
          y = ty - bh / 2;
        if (
          okAll(
            ok,
            [
              [x, y],
              [x + bw, y],
              [x + bw, y + bh],
              [x, y + bh],
            ],
            3,
          )
        ) {
          c.globalAlpha = ga * ts;
          // chamfered engraved plate
          const ch = tf * 0.24,
            plate = [
              [x + ch, y],
              [x + bw - ch, y],
              [x + bw, y + ch],
              [x + bw, y + bh - ch],
              [x + bw - ch, y + bh],
              [x + ch, y + bh],
              [x, y + bh - ch],
              [x, y + ch],
            ];
          fillPoly(c, plate, paper);
          c.strokeStyle = ink;
          c.lineWidth = lw * 1.1;
          c.beginPath();
          plate.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
          c.closePath();
          c.stroke();
          // delicate inner double rule
          const pad = 4;
          c.strokeStyle = ink2;
          c.lineWidth = lw * 0.52;
          c.strokeRect(x + pad, y + pad, bw - pad * 2, bh - pad * 2);
          // scroll finials on left & right with subtle cyan jewel dots
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.65;
          c.beginPath();
          for (const s of [-1, 1]) {
            const ex = tx + (s * bw) / 2;
            c.moveTo(ex, ty);
            c.quadraticCurveTo(ex + s * tf * 0.55, ty - tf * 0.48, ex + s * tf * 0.92, ty);
            c.quadraticCurveTo(ex + s * tf * 0.55, ty + tf * 0.48, ex, ty);
            c.moveTo(ex + s * tf * 0.92, ty);
            c.lineTo(ex + s * tf * 1.12, ty);
          }
          c.stroke();
          c.fillStyle = acc;
          for (const s of [-1, 1]) {
            c.beginPath();
            c.arc(tx + s * (bw / 2 + tf * 0.5), ty, Math.max(1.2, tf * 0.08), 0, TAU);
            c.fill();
          }
          c.fillStyle = ink;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(inscription, tx, ty);
        }
        c.restore();
      }
    }
    c.globalAlpha = 1;
    c.textBaseline = 'alphabetic';
  }

  K.register('eden', { id: 'ice', label: 'Lettuce on ice', draw: ice });
})();
