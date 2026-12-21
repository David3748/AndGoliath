import * as K from '../pen.js';

/* the wire: alternatives to the default 'poles'.
   'pit'  — the season-one low-rise courtyard: brick low-rises, the orange couch, the payphone, sneakers on the line, Franklin Terrace towers behind.
   'code' — "jump the 5": a payphone keypad with each digit leaping across the 5, the pager's 7+2 digit page, the tapped handset cord and a pen-register strip. */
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
  const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  const rrect = (c, x, y, w, h, r) => {
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };

  /* a high-top hung by its laces (kept from the first pass, polished with eyelets, collar & sole tread) */
  function sneaker(c, O, x, y, an, s, flip) {
    c.save();
    c.translate(x, y);
    c.rotate(an);
    c.scale(flip, 1);
    c.translate(-s * 0.28, s * 0.95);
    const body = new Path2D();
    body.moveTo(0, 0);
    body.lineTo(s * 1.02, 0);
    body.quadraticCurveTo(s * 1.18, -0.02 * s, s * 1.12, -s * 0.22);
    body.quadraticCurveTo(s * 0.95, -s * 0.36, s * 0.62, -s * 0.48);
    body.lineTo(s * 0.48, -s * 0.92);
    body.lineTo(s * 0.1, -s * 0.98);
    body.quadraticCurveTo(-s * 0.06, -s * 0.6, -s * 0.04, -s * 0.16);
    body.closePath();
    c.fillStyle = O.paper;
    c.fill(body);
    c.strokeStyle = O.ink;
    c.lineWidth = Math.max(0.65, s * 0.055);
    c.stroke(body);
    // rubber midsole & tread teeth
    const sole = new Path2D();
    sole.moveTo(-s * 0.03, -s * 0.01);
    sole.lineTo(s * 1.06, -s * 0.01);
    sole.quadraticCurveTo(s * 1.16, -s * 0.06, s * 1.14, -s * 0.16);
    sole.lineTo(-s * 0.04, -s * 0.16);
    sole.closePath();
    c.fillStyle = O.ink;
    c.fill(sole);
    // pinstripe foxing line along midsole
    const d = new Path2D();
    d.moveTo(-s * 0.02, -s * 0.085);
    d.lineTo(s * 1.08, -s * 0.085);
    // toe cap curve, ankle collar & star patch circle hint
    d.moveTo(s * 0.62, -s * 0.48);
    d.quadraticCurveTo(s * 0.8, -s * 0.3, s * 1.12, -s * 0.22);
    d.moveTo(s * 0.1, -s * 0.98);
    d.lineTo(s * 0.13, -s * 0.82);
    d.lineTo(s * 0.48, -s * 0.78);
    // ankle patch
    d.moveTo(s * 0.31, -s * 0.66);
    d.arc(s * 0.22, -s * 0.66, s * 0.09, 0, TAU);
    // lace eyelets & criss-cross laces
    for (let k = 0; k < 5; k++) {
      const t = k / 4,
        yy = -s * (0.86 - 0.36 * t);
      d.moveTo(s * (0.37 + 0.2 * t), yy);
      d.lineTo(s * (0.51 + 0.2 * t), yy + s * 0.06);
    }
    // side canvas seam
    d.moveTo(s * 0.04, -s * 0.4);
    d.quadraticCurveTo(s * 0.35, -s * 0.32, s * 0.6, -s * 0.46);
    c.strokeStyle = O.ink;
    c.lineWidth = Math.max(0.45, s * 0.032);
    c.stroke(d);
    c.restore();
  }

  /* ================= the pit ================= */
  function pit(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      ink2 = O.ink2,
      paper = O.paper,
      acc = O.acc,
      acc2 = O.acc2,
      lw = Math.max(0.5, 0.7 * sc),
      d = p - i,
      ga = sm(a * 2);
    const xr = w - 16,
      AW = Math.min(S * 3.7, w * 0.6),
      u = AW / 360,
      gy = Math.min(h - 20, cy + S * 0.95) + (1 - sm(a)) * S * 0.35;
    const xl = xr - AW,
      par = (k) => -d * S * k;
    const U = (x, y, k = 0) => [xl + x * u + par(k), gy + y * u];
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    c.strokeStyle = ink;

    /* --- Franklin Terrace: two brooding 3D slab towers behind with return edges, roof bulkheads, antennas & flickering TV windows --- */
    {
      const P = new Path2D(),
        G = new Path2D(),
        Sh = new Path2D(),
        Gl = new Path2D(),
        Pk = new Path2D(),
        up = sm(a * 1.6);
      for (const [ti, x0, x1, top, sideW] of [
        [0, 38, 118, -262, 13],
        [1, 214, 286, -238, 12],
      ]) {
        const tp = -60 + (top + 60) * up;
        const A = U(x0, -60, 0.12),
          B = U(x1, tp, 0.12),
          S2 = U(x1 + sideW, tp + 4, 0.12),
          S1 = U(x1 + sideW, -60, 0.12);
        // solid paper mass occluding background cleanly
        const body = [[A[0], A[1]], [B[0], A[1]], [B[0], B[1]], [A[0], B[1]]];
        const side = [[B[0], A[1]], [S1[0], S1[1]], [S2[0], S2[1]], [B[0], B[1]]];
        if (okAll(ok, body, 2)) fillPoly(c, body, paper);
        if (okAll(ok, side, 2)) fillPoly(c, side, paper);
        poly(P, body, ok, 0);
        poly(P, side, ok, 0);
        // fine vertical concrete corner ribs & horizontal spandrel bands
        for (let y = -66; y > tp + 6; y -= 12) {
          const Y = U(0, y)[1];
          L(G, A[0], Y, B[0], Y, ok, 8);
          L(Sh, B[0], Y, S1[0], Y + 3 * u, ok, 4);
        }
        // recessed dark window bays with occasional faint flickering cyan TV glow
        let wIdx = 0;
        for (let y = -74; y > tp + 10; y -= 12) {
          for (let x = x0 + 6; x < x1 - 7; x += 10) {
            wIdx++;
            const Q1 = U(x, y, 0.12),
              Q2 = U(x + 5.5, y - 5.5, 0.12);
            if (!ok(Q1[0], Q1[1], 1)) continue;
            const lit = R(wIdx + ti * 131, 611);
            if (lit < 0.085) {
              const flk = 0.65 + 0.35 * Math.sin(p * 3.1 + wIdx);
              if (flk > 0.5) Gl.rect(Q1[0], Q2[1], Q2[0] - Q1[0], Q1[1] - Q2[1]);
            } else if (lit < 0.28) {
              G.rect(Q1[0], Q2[1], Q2[0] - Q1[0], Q1[1] - Q2[1]);
            }
          }
        }
        // rooftop mechanical penthouse, louvers & radio antenna with tiny red/pink warning bead
        if (up > 0.85) {
          const E1 = U(x0 + (x1 - x0) * 0.3, tp, 0.12),
            E2 = U(x0 + (x1 - x0) * 0.64, tp - 13, 0.12);
          poly(P, [[E1[0], E1[1]], [E1[0], E2[1]], [E2[0], E2[1]], [E2[0], E1[1]]], ok, 0);
          for (let lx = 0; lx < 3; lx++) {
            const yy = E1[1] - (E1[1] - E2[1]) * (0.3 + lx * 0.22);
            L(G, E1[0] + 4 * u, yy, E2[0] - 4 * u, yy, ok, 4);
          }
          const antX = E1[0] + (E2[0] - E1[0]) * 0.7;
          L(P, antX, E2[1], antX, E2[1] - 18 * u, ok, 3);
          if (ok(antX, E2[1] - 18 * u, 2)) {
            Pk.moveTo(antX + 1.5 * u, E2[1] - 18 * u);
            Pk.arc(antX, E2[1] - 18 * u, 1.5 * u, 0, TAU);
          }
        }
      }
      c.globalAlpha = ga * 0.62;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.9;
      c.stroke(P);
      c.lineWidth = lw * 0.45;
      c.globalAlpha = ga * 0.32;
      c.stroke(G);
      c.globalAlpha = ga * 0.42;
      c.stroke(Sh);
      c.fillStyle = acc2;
      c.globalAlpha = ga * 0.38;
      c.fill(Gl);
      c.fillStyle = acc;
      c.globalAlpha = ga * (0.55 + 0.3 * Math.sin(p * 2.8));
      c.fill(Pk);
      c.strokeStyle = ink;
      c.globalAlpha = ga;
    }

    /* --- the low-rises: U-shaped brick courtyard in one-point perspective --- */
    const V = [180, -58],
      f1 = 1.62,
      FP = (x, y) => [V[0] + (x - V[0]) * f1, V[1] + (y - V[1]) * f1];
    const bk = { x0: 62, x1: 298, y0: -8, y1: -96 };
    const wallP = new Path2D(),
      brk = new Path2D(),
      aoH = new Path2D(),
      winGl = new Path2D(),
      win = [];
    const quadFace = (A, B, C, D, rows, cols, kpar, doorAt, faceId) => {
      const Q = (s, t) => {
        const bot = lerp(A, B, s),
          top = lerp(D, C, s);
        return U(...lerp(bot, top, t), kpar);
      };
      // occlude towers cleanly behind low-rises
      const qPoly = [Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1)];
      if (okAll(ok, qPoly, 2)) fillPoly(c, qPoly, paper);
      poly(wallP, qPoly, ok);
      // heavy parapet coping cornice with double overhang rule
      {
        const a1 = Q(0, 0.935),
          a2 = Q(1, 0.935),
          b1 = Q(0, 0.968),
          b2 = Q(1, 0.968);
        L(wallP, a1[0], a1[1], a2[0], a2[1], ok, 7);
        L(brk, b1[0], b1[1], b2[0], b2[1], ok, 6);
      }
      // organic staggered running-bond brick clusters (authentic texture without striped-siding chatter!)
      const nC = 22;
      for (let k = 1; k < nC; k++) {
        const t = (k / nC) * 0.92;
        const nSeg = faceId === 0 ? 5 : 3;
        for (let m = 0; m < nSeg; m++) {
          const sd = k * 31 + m * 17 + faceId * 101;
          if (R(sd, 631) > 0.52) continue;
          const s0 = (m + 0.08 + (k % 2) * 0.07) / nSeg,
            s1 = Math.min(0.98, s0 + (0.09 + 0.08 * R(sd, 632)));
          const p1 = Q(s0, t),
            p2 = Q(s1, t);
          L(brk, p1[0], p1[1], p2[0], p2[1], ok, 4);
        }
      }
      // subtle inner-corner ambient occlusion hatching on left & right walls where they meet back wall
      if (faceId === 1) {
        for (let k = 0; k < 10; k++) {
          const t = 0.06 + k * 0.088;
          const p1 = Q(0.84, t),
            p2 = Q(1, t + 0.03);
          L(aoH, p1[0], p1[1], p2[0], p2[1], ok, 3);
        }
      } else if (faceId === 2) {
        for (let k = 0; k < 10; k++) {
          const t = 0.06 + k * 0.088;
          const p1 = Q(0, t + 0.03),
            p2 = Q(0.16, t);
          L(aoH, p1[0], p1[1], p2[0], p2[1], ok, 3);
        }
      }
      for (let r = 0; r < rows; r++)
        for (let q = 0; q < cols; q++) {
          const s0 = (q + 0.28) / cols,
            s1 = (q + 0.72) / cols,
            t0 = 0.09 + r * 0.295 + 0.06,
            t1 = t0 + 0.155;
          if (doorAt && r == 0 && q == doorAt) {
            const e = 0.26 / cols;
            win.push({
              pts: [Q(s0 - e, 0), Q(s1 + e, 0), Q(s1 + e, 0.22), Q(s0 - e, 0.22)],
              door: 1,
              can: [Q(s0 - e * 1.9, 0.245), Q(s1 + e * 1.9, 0.245)],
              stoop: [Q(s0 - e * 1.4, 0), Q(s1 + e * 1.4, 0), Q(s1 + e * 1.4, -0.045), Q(s0 - e * 1.4, -0.045)],
              lamp: Q((s0 + s1) / 2, 0.275),
            });
          } else {
            const seed = faceId * 50 + r * 11 + q;
            const boarded = faceId === 0 && r === 1 && q === 1;
            const hasBlind = !boarded && R(seed, 641) < 0.35;
            const hasGlow = !boarded && !hasBlind && R(seed, 642) < 0.12;
            win.push({
              pts: [Q(s0, t0), Q(s1, t0), Q(s1, t1), Q(s0, t1)],
              sill: [Q(s0 - 0.015, t0 - 0.012), Q(s1 + 0.015, t0 - 0.012)],
              lintel: [Q(s0 - 0.012, t1 + 0.014), Q(s1 + 0.012, t1 + 0.014)],
              m: [Q((s0 + s1) / 2, t0), Q((s0 + s1) / 2, t1)],
              boarded,
              hasBlind,
              hasGlow,
            });
          }
        }
    };
    const rise = sm(a * 1.8 - 0.1),
      Yr = (v) => bk.y0 + (v - bk.y0) * rise,
      by1 = Yr(bk.y1);
    quadFace([bk.x0, bk.y0], [bk.x1, bk.y0], [bk.x1, by1], [bk.x0, by1], 3, 7, 0.3, 3, 0);
    {
      const Fa = FP(bk.x0, bk.y0),
        Fb = FP(bk.x0, by1);
      quadFace(Fa, [bk.x0, bk.y0], [bk.x0, by1], Fb, 3, 4, 0.3, 0, 1);
    }
    {
      const Fa = FP(bk.x1, bk.y0),
        Fb = FP(bk.x1, by1);
      quadFace([bk.x1, bk.y0], Fa, Fb, [bk.x1, by1], 3, 4, 0.3, 0, 2);
    }
    // vertical rain downspouts tucked inside both inner courtyard corners
    L(wallP, ...U(bk.x0 + 3, bk.y0, 0.3), ...U(bk.x0 + 3, by1 + 2, 0.3), ok, 6);
    L(wallP, ...U(bk.x1 - 3, bk.y0, 0.3), ...U(bk.x1 - 3, by1 + 2, 0.3), ok, 6);

    c.globalAlpha = ga * 0.45;
    c.lineWidth = lw * 0.42;
    c.stroke(brk);
    c.globalAlpha = ga * 0.34;
    c.strokeStyle = ink2;
    c.stroke(aoH);
    c.strokeStyle = ink;
    c.globalAlpha = ga;

    for (const W of win) {
      if (!okAll(ok, W.pts, 1)) continue;
      fillPoly(c, W.pts, paper);
      if (W.hasGlow) {
        c.fillStyle = acc2;
        c.globalAlpha = ga * (0.24 + 0.08 * Math.sin(p * 2.5));
        fillPoly(c, W.pts, acc2);
        c.globalAlpha = ga;
      }
    }
    c.lineWidth = lw * 1.05;
    c.stroke(wallP);
    {
      const P = new Path2D(),
        F = new Path2D();
      for (const W of win) {
        if (!okAll(ok, W.pts, 1)) continue;
        poly(P, W.pts, ok);
        if (W.door) {
          // canopy awning with diagonal support struts, steel door & concrete stoop
          L(P, W.can[0][0], W.can[0][1], W.can[1][0], W.can[1][1], ok, 6);
          L(F, W.can[0][0] + 2, W.can[0][1], W.pts[3][0], W.pts[3][1] + 4, ok, 2);
          L(F, W.can[1][0] - 2, W.can[1][1], W.pts[2][0], W.pts[2][1] + 4, ok, 2);
          poly(P, W.stoop, ok);
          const s = W.pts;
          for (let k = 1; k < 4; k++) {
            const t = k / 4,
              A = lerp(s[0], s[3], t),
              B = lerp(s[1], s[2], t);
            L(F, A[0], A[1], B[0], B[1], ok, 5);
          }
          // subtle porch lamp globe above doorway
          if (W.lamp && ok(W.lamp[0], W.lamp[1], 2)) {
            winGl.moveTo(W.lamp[0] + 1.8 * u, W.lamp[1]);
            winGl.arc(W.lamp[0], W.lamp[1], 1.8 * u, 0, TAU);
          }
        } else {
          // stone lintel & projecting sill
          L(P, W.sill[0][0], W.sill[0][1], W.sill[1][0], W.sill[1][1], ok, 4);
          L(P, W.lintel[0][0], W.lintel[0][1], W.lintel[1][0], W.lintel[1][1], ok, 4);
          const s = W.pts;
          if (W.boarded) {
            // abandoned plywood-boarded window with X-bracing
            L(P, s[0][0], s[0][1], s[2][0], s[2][1], ok, 3);
            L(P, s[1][0], s[1][1], s[3][0], s[3][1], ok, 3);
          } else {
            L(F, W.m[0][0], W.m[0][1], W.m[1][0], W.m[1][1], ok, 4);
            const A = lerp(s[0], s[3], 0.5),
              B = lerp(s[1], s[2], 0.5);
            L(F, A[0], A[1], B[0], B[1], ok, 4);
            if (W.hasBlind) {
              for (let b = 1; b <= 3; b++) {
                const tb = 0.5 + b * 0.14;
                const bA = lerp(s[0], s[3], tb),
                  bB = lerp(s[1], s[2], tb);
                L(F, bA[0], bA[1], bB[0], bB[1], ok, 3);
              }
            } else {
              // subtle diagonal glass sheen tick
              const g1 = lerp(s[0], s[3], 0.2),
                g2 = lerp(s[0], s[1], 0.45);
              L(F, g1[0], g1[1], g2[0], g2[1] - (s[0][1] - s[3][1]) * 0.3, ok, 2);
            }
          }
        }
      }
      c.lineWidth = lw * 0.85;
      c.stroke(P);
      c.lineWidth = lw * 0.48;
      c.stroke(F);
      c.fillStyle = acc2;
      c.globalAlpha = ga * 0.85;
      c.fill(winGl);
      c.globalAlpha = ga;
    }

    /* --- courtyard ground: concrete apron seams, worn curving footpath, wall weeds & grit --- */
    {
      const P = new Path2D(),
        D = new Path2D(),
        Wd = new Path2D(),
        A = FP(bk.x0, bk.y0),
        B = FP(bk.x1, bk.y0);
      L(P, ...U(bk.x0, bk.y0, 0.3), ...U(A[0], A[1], 0.3), ok);
      L(P, ...U(bk.x1, bk.y0, 0.3), ...U(B[0], B[1], 0.3), ok);
      // subtle concrete walkway seam near base of back wall
      L(P, ...U(bk.x0 - 8, bk.y0 + 10, 0.3), ...U(bk.x1 + 8, bk.y0 + 10, 0.3), ok, 6);
      // worn footpath curving gently from doorway toward front right
      trace(P, 32, (t) => U(176 + t * 92 + Math.sin(t * 4) * 8, -4 + t * 28, 0.3), ok, 0);
      trace(P, 32, (t) => U(184 + t * 92 + Math.sin(t * 4) * 8, -2 + t * 28, 0.3), ok, 0);
      // tufts of weeds hugging the wall base
      for (let k = 0; k < 14; k++) {
        const wx = bk.x0 + 12 + (bk.x1 - bk.x0 - 24) * R(k, 651),
          wy = bk.y0 + 1.5 + R(k, 652) * 3;
        if (Math.abs(wx - 180) < 26) continue;
        const q = U(wx, wy, 0.3);
        if (ok(q[0], q[1], 2)) {
          L(Wd, q[0], q[1], q[0] - 2 * u, q[1] - 4 * u, ok, 2);
          L(Wd, q[0], q[1], q[0] + 2.2 * u, q[1] - 3.5 * u, ok, 2);
        }
      }
      // fine etched ground gravel stipple
      for (let k = 0; k < 120; k++) {
        const t = R(k, 601),
          s = R(k, 602),
          x = bk.x0 + (bk.x1 - bk.x0) * s + (s - 0.5) * (f1 - 1) * (bk.x1 - bk.x0) * t,
          yy = bk.y0 + (A[1] - bk.y0) * t;
        const q = U(x, yy, 0.3);
        if (ok(q[0], q[1], 1)) {
          const r = (0.32 + R(k, 603) * 0.52) * sc;
          D.moveTo(q[0] + r, q[1]);
          D.arc(q[0], q[1], r, 0, TAU);
        }
      }
      c.lineWidth = lw * 0.55;
      c.globalAlpha = ga * 0.52;
      c.stroke(P);
      c.lineWidth = lw * 0.6;
      c.globalAlpha = ga * 0.62;
      c.stroke(Wd);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.4;
      c.fill(D);
      c.globalAlpha = ga;
    }

    /* --- gooseneck streetlamp (with luminous cyan dusk halo), slack wires & swaying high-top sneakers --- */
    const sw = sm(a * 2 - 0.8);
    {
      const lp = U(28, -2, 0.45),
        lt = U(28, -118, 0.45),
        armEnd = U(44, -120, 0.45),
        hk = U(V[0] + (bk.x1 - V[0]) * 1.25, V[1] + (by1 + 6 - V[1]) * 1.25, 0.3),
        hk2 = U(V[0] + (bk.x1 - V[0]) * 1.25, V[1] + (by1 + 18 - V[1]) * 1.25, 0.3),
        P = new Path2D(),
        P2 = new Path2D();
      // subtle second slack wire in background for authentic urban skyline depth
      const sway = Math.sin(p * 2.1) * 0.12;
      const sag = (14 + Math.sin(p * 2.1) * 0.6) * u,
        mid = (t) => [lt[0] + (hk[0] - lt[0]) * t, lt[1] + (hk[1] - lt[1]) * t + sag * 4 * t * (1 - t)];
      trace(P, 48, mid, ok, 0);
      trace(P2, 36, (t) => [lt[0] + (hk2[0] - lt[0]) * t, lt[1] + 5 * u + (hk2[1] - lt[1]) * t + 11 * u * 4 * t * (1 - t)], ok, 0);
      c.lineWidth = lw * 0.55;
      c.globalAlpha = ga * 0.4;
      c.strokeStyle = ink2;
      c.stroke(P2);
      c.strokeStyle = ink;
      c.globalAlpha = ga;
      c.lineWidth = lw * 1.05;
      c.stroke(P);
      // streetlamp pole + concrete collar + curved gooseneck arm & luminaire hood
      c.lineWidth = Math.max(1.3, 2.2 * sc);
      c.beginPath();
      L(c, lp[0], lp[1], lt[0], lt[1], ok, 5);
      c.stroke();
      c.lineWidth = lw * 1.1;
      c.beginPath();
      c.moveTo(lt[0], lt[1]);
      c.quadraticCurveTo(lt[0] + 6 * u, lt[1] - 6 * u, armEnd[0], armEnd[1]);
      c.stroke();
      // hooded luminaire head + subtle luminous dusk cone
      if (ok(armEnd[0], armEnd[1], 4 * u)) {
        const hood = [
          [armEnd[0] - 5 * u, armEnd[1] + 2 * u],
          [armEnd[0] + 5 * u, armEnd[1] + 2 * u],
          [armEnd[0] + 3 * u, armEnd[1] - 2 * u],
          [armEnd[0] - 3 * u, armEnd[1] - 2 * u],
        ];
        fillPoly(c, hood, ink);
        const cone = [
          [armEnd[0] - 3 * u, armEnd[1] + 2.5 * u],
          [armEnd[0] + 3 * u, armEnd[1] + 2.5 * u],
          [armEnd[0] + 22 * u, armEnd[1] + 44 * u],
          [armEnd[0] - 22 * u, armEnd[1] + 44 * u],
        ];
        c.fillStyle = acc2;
        c.globalAlpha = ga * (0.075 + 0.025 * Math.sin(p * 1.9));
        fillPoly(c, cone, acc2);
        c.globalAlpha = ga;
        c.fillStyle = acc2;
        c.beginPath();
        c.arc(armEnd[0], armEnd[1] + 2.5 * u, 2 * u, 0, PI);
        c.fill();
      }
      // dangling sneakers tied by their laces over the wire
      if (sw > 0.02) {
        const m = mid(0.42),
          s = 17.5 * u * sw;
        if (ok(m[0], m[1] + s * 1.6, s * 1.4)) {
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.78;
          c.beginPath();
          // tiny knot loop wrapped on wire
          c.arc(m[0], m[1], 1.6 * u, 0, TAU);
          c.moveTo(m[0] - 0.5 * u, m[1] + 1 * u);
          c.quadraticCurveTo(m[0] - s * 0.12, m[1] + s * 0.35, m[0] - s * 0.3, m[1] + s * 0.72);
          c.moveTo(m[0] + 0.5 * u, m[1] + 1 * u);
          c.quadraticCurveTo(m[0] + s * 0.15, m[1] + s * 0.3, m[0] + s * 0.35, m[1] + s * 0.62);
          c.stroke();
          sneaker(c, O, m[0] - s * 0.3, m[1] + s * 0.72, 0.25 + sway, s, -1);
          sneaker(c, O, m[0] + s * 0.35, m[1] + s * 0.62, -0.2 + sway, s, 1);
        }
      }
    }

    /* --- the Baltimore payphone in 3D kiosk depth with sloped hood, coin slot, return flap, keypad & coiled cord --- */
    {
      const s = u,
        x = 286,
        yb = 26,
        P = new Path2D(),
        F = new Path2D(),
        pp = 0.55,
        B0 = U(x - 11.5, yb - 86, pp),
        B1 = U(x + 11.5, yb - 50, pp),
        S0 = U(x + 11.5, yb - 86, pp),
        S1 = U(x + 17, yb - 83.5, pp),
        S2 = U(x + 17, yb - 52, pp);
      const g2 = U(x, yb, pp),
        t2 = U(x, yb - 50, pp);
      // ground shadow & concrete collar footing
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.22;
      c.beginPath();
      c.ellipse(g2[0], g2[1] + 1 * s, 9 * s, 2.5 * s, 0, 0, TAU);
      c.fill();
      c.globalAlpha = ga;
      c.lineWidth = Math.max(1.1, 2.5 * sc);
      c.beginPath();
      L(c, g2[0], g2[1], t2[0], t2[1], ok, 5);
      c.stroke();
      const box = [
        [B0[0], B0[1]],
        [B1[0], B0[1]],
        [B1[0], B1[1]],
        [B0[0], B1[1]],
      ];
      const sidePanel = [S0, S1, S2, [B1[0], B1[1]]];
      if (okAll(ok, box, 2)) {
        fillPoly(c, sidePanel, paper);
        fillPoly(c, box, paper);
        // sloped rain-hood roof cap
        const hood = [
          U(x - 16, yb - 92, pp),
          U(x + 16, yb - 92, pp),
          U(x + 18, yb - 85, pp),
          U(x - 14, yb - 85, pp),
        ];
        fillPoly(c, hood, paper);
        poly(P, hood, ok);
        poly(P, box, ok);
        poly(P, sidePanel, ok);
        // shaded hatching on right kiosk return panel
        for (let k = 1; k < 7; k++) {
          const t = k / 7;
          L(F, S0[0], B0[1] + (B1[1] - B0[1]) * t, S1[0], S1[1] + (S2[1] - S1[1]) * t, ok, 2);
        }
        // top signage band
        L(F, B0[0] + 2 * s, B0[1] + 4.5 * s, B1[0] - 2 * s, B0[1] + 4.5 * s, ok, 3);
        // crisp rectangular 4x3 push-button keypad
        for (let r = 0; r < 4; r++)
          for (let q = 0; q < 3; q++) {
            const k = U(x - 6.2 + q * 4.2, yb - 76 + r * 4.2, pp);
            P.rect(k[0], k[1], 2.5 * s, 2.5 * s);
          }
        // coin return pocket flap
        const cr = U(x - 5, yb - 57, pp);
        poly(F, [cr, [cr[0] + 7 * s, cr[1]], [cr[0] + 7 * s, cr[1] + 4.5 * s], [cr[0], cr[1] + 4.5 * s]], ok);
        // curved handset on hook + tight coiled armored cord
        const h0 = U(x - 15.5, yb - 81, pp),
          h1 = U(x - 15.5, yb - 59, pp);
        poly(P, [h0, [h0[0] + 4 * s, h0[1]], [h0[0] + 4 * s, h0[1] + 4.5 * s], [h0[0], h0[1] + 4.5 * s]], ok);
        poly(P, [[h1[0], h1[1] - 4.5 * s], [h1[0] + 4 * s, h1[1] - 4.5 * s], [h1[0] + 4 * s, h1[1]], h1], ok);
        L(P, h0[0] + 2 * s, h0[1] + 4.5 * s, h1[0] + 2 * s, h1[1] - 4.5 * s, ok, 3);
        trace(
          P,
          28,
          (t) => {
            const q = U(x - 13.5, yb - 59 + t * 14, pp);
            return [q[0] + Math.sin(t * TAU * 5) * 1.7 * s, q[1]];
          },
          ok,
          0,
        );
        c.lineWidth = lw * 0.95;
        c.stroke(P);
        c.lineWidth = lw * 0.45;
        c.stroke(F);
        // luminous coin-slot glint
        c.fillStyle = acc;
        const sl = U(x + 6, yb - 79, pp);
        c.fillRect(sl[0], sl[1], 3.2 * s, 1.3 * s);
      }
    }

    /* --- the orange couch: luminous hero spot with deeply modeled upholstery, tufts, sagging seat, torn batting & hatched shadow --- */
    const cs = sm(a * 1.9 - 0.45);
    if (cs > 0.01) {
      const cx = 170,
        cyu = 24,
        W2 = 48,
        P = new Path2D(),
        H = new Path2D(),
        Sh = new Path2D(),
        dy = (1 - cs) * -22,
        pk = 0.6,
        Q = (x, y) => U(cx + x, cyu + y + dy, pk);
      const back = [Q(-W2, -35), Q(W2, -35), Q(W2, -14), Q(-W2, -14)],
        seat = [Q(-W2 + 5, -16), Q(W2 - 5, -16), Q(W2 - 3, -3.5), Q(-W2 + 3, -3.5)],
        armL = [Q(-W2 - 9, -27), Q(-W2 + 6, -27), Q(-W2 + 6, -1.5), Q(-W2 - 9, -1.5)],
        armR = [Q(W2 - 6, -27), Q(W2 + 9, -27), Q(W2 + 9, -1.5), Q(W2 - 6, -1.5)];
      if (okAll(ok, [...back, ...armL, ...armR], 2)) {
        // hatched cast ground shadow beneath the couch (no flat blob)
        const shC = Q(0, 2.2);
        c.globalAlpha = ga * 0.34 * cs;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.6;
        for (let k = -4; k <= 4; k++) {
          const sy = shC[1] + k * 0.9 * u,
            hw = W2 * 1.12 * u * Math.sqrt(Math.max(0.05, 1 - (k / 5.2) ** 2));
          Sh.moveTo(shC[0] - hw, sy);
          Sh.lineTo(shC[0] + hw, sy);
        }
        c.stroke(Sh);

        c.globalAlpha = ga * cs;
        const rnd = (pts, r) => {
          const x0 = pts[0][0],
            y0 = pts[0][1],
            x1 = pts[2][0],
            y1 = pts[2][1];
          rrect(c, x0, y0, x1 - x0, y1 - y0, r * u);
        };
        // rich luminous upholstery fill
        c.fillStyle = acc;
        c.beginPath();
        rnd(back, 6);
        rnd(seat, 3);
        rnd(armL, 5.5);
        rnd(armR, 5.5);
        c.fill();
        // crisp bold dark outer rim + bright ink silhouette line
        c.lineWidth = lw * 1.25;
        c.strokeStyle = ink;
        for (const [q, r] of [
          [back, 6],
          [seat, 3],
          [armL, 5.5],
          [armR, 5.5],
        ]) {
          c.beginPath();
          rnd(q, r);
          c.stroke();
        }
        // cushion divider piping (with subtle worn sag curve in center seat!)
        for (const sx of [-W2 / 3, W2 / 3]) {
          const A = Q(sx, -15.5),
            B = Q(sx, -4),
            C = Q(sx, -34),
            D = Q(sx, -15);
          L(P, A[0], A[1], B[0], B[1], ok, 4);
          L(P, C[0], C[1], D[0], D[1], ok, 4);
        }
        // subtle sag crease across front seat apron & bottom skirt seam
        trace(P, 18, (t) => Q(-W2 + 6 + t * (W2 * 2 - 12), -9.5 + Math.sin(t * PI) * 2.2), ok, 0);
        L(P, ...Q(-W2 + 5, -6.5), ...Q(W2 - 5, -6.5), ok, 5);
        // button-tufted backrest dimples with delicate radial fold ticks
        for (let k = 0; k < 3; k++)
          for (const yy of [-28.5, -21]) {
            const bx = (-W2 * 2) / 3 + (k * W2 * 2) / 3,
              q = Q(bx, yy);
            P.moveTo(q[0] + 1.1 * u, q[1]);
            P.arc(q[0], q[1], 1.1 * u, 0, TAU);
            for (const [dx, dy2] of [
              [-3.2, -1.8],
              [3.2, -1.8],
              [-3, 2],
              [3, 2],
            ]) {
              const e = Q(bx + dx, yy + dy2);
              L(H, q[0], q[1], e[0], e[1], ok, 2);
            }
          }
        // scrolled armrest inner piping curl
        for (const [sx, sgn] of [
          [-W2 - 1.5, -1],
          [W2 + 1.5, 1],
        ]) {
          const cA = Q(sx + sgn * 3, -21);
          trace(
            P,
            10,
            (t) => [cA[0] + Math.cos(t * PI * 1.4) * 3.5 * u * sgn, cA[1] + Math.sin(t * PI * 1.4) * 3 * u],
            ok,
            0,
          );
        }
        // directional etched shadow cross-hatching along right arm & lower cushion undersides
        for (let k = 0; k < 10; k++) {
          const A = Q(W2 - 5.5 + k * 1.4, -26),
            B = Q(W2 - 8.5 + k * 1.4, -2.5);
          L(H, A[0], A[1], B[0], B[1], ok, 4);
        }
        for (let k = 0; k < 16; k++) {
          const A = Q(-W2 + 5 + k * 5.8, -6.2),
            B = Q(-W2 + 8 + k * 5.8, -3.5);
          L(H, A[0], A[1], B[0], B[1], ok, 2);
        }
        c.strokeStyle = paper;
        c.globalAlpha = ga * cs * 0.68;
        c.lineWidth = lw * 0.68;
        c.stroke(P);
        c.lineWidth = lw * 0.48;
        c.globalAlpha = ga * cs * 0.45;
        c.stroke(H);

        // clean ripped-upholstery tear on the left back cushion showing tufted batting/stitching
        const tr = Q(-W2 * 0.46, -24.5);
        c.globalAlpha = ga * cs;
        c.strokeStyle = paper;
        c.lineWidth = lw * 0.85;
        c.beginPath();
        c.moveTo(tr[0] - 5.5 * u, tr[1] - 1.5 * u);
        c.quadraticCurveTo(tr[0], tr[1] + 2.2 * u, tr[0] + 5.5 * u, tr[1] - 0.5 * u);
        c.stroke();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.5;
        c.beginPath();
        for (let k = -2; k <= 2; k++) {
          const sx = tr[0] + k * 2 * u;
          c.moveTo(sx - 0.6 * u, tr[1] - 1.6 * u);
          c.lineTo(sx + 0.6 * u, tr[1] + 1.8 * u);
        }
        c.stroke();

        // tapered dark wooden feet grounded firmly on the hatched shadow
        c.strokeStyle = ink;
        c.lineWidth = Math.max(1.1, 1.8 * sc);
        c.beginPath();
        for (const lx of [-W2 - 4.5, W2 + 4.5]) {
          const A = Q(lx, -1.5),
            B = Q(lx, 2);
          c.moveTo(A[0], A[1]);
          c.lineTo(B[0], B[1]);
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  K.register('wire', { id: 'pit', label: 'The pit', draw: pit });
})();
