import * as K from '../pen.js';

/* g03: songs (second pass, researched). church, iris, comedownstairs, alwaysawoman, underpressure, amidreaming, rollinginthedeep
   Notes and sources: scripts/research/g03-songs.md */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
  const SYM = K.SYM,
    MONO = K.MONO;

  /* ---------------- shared pen helpers ---------------- */
  const LW = (O, k = 1) => Math.max(0.45, 0.75 * O.sc * k);
  const NP = () => new Path2D();
  const L = (P, x1, y1, x2, y2, ok, r = 0) => seg(P, x1, y1, x2, y2, ok, r, 5);
  const PL = (P, pts, ok, close = false) => {
    const n = pts.length;
    for (let i = 0; i < n - (close ? 0 : 1); i++) {
      const A = pts[i],
        B = pts[(i + 1) % n];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, 5);
    }
  };
  // dense point list, pen lifts where ok refuses
  const CR = (P, pts, ok, close = false) => {
    let pen = 0;
    const n = pts.length;
    for (let i = 0; i <= n - (close ? 0 : 1); i++) {
      const q = pts[i % n];
      if (ok(q[0], q[1], 0)) {
        pen ? P.lineTo(q[0], q[1]) : P.moveTo(q[0], q[1]);
        pen = 1;
      } else pen = 0;
    }
  };
  const shape = (pts) => {
    const P = new Path2D();
    pts.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y)));
    P.closePath();
    return P;
  };
  const ST = (c, P, col, lw) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke(P);
  };
  const KO = (c, O, pts) => {
    c.fillStyle = O.paper;
    c.fill(Array.isArray(pts) ? shape(pts) : pts);
  };
  const ell = (x, y, rx, ry, rot = 0, n = 36, t0 = 0, t1 = TAU) => {
    const o = [],
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n,
        u = Math.cos(t) * rx,
        v = Math.sin(t) * ry;
      o.push([x + u * cr - v * sr, y + u * sr + v * cr]);
    }
    return o;
  };
  const quad = (a, b, cc, n = 14) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = 1 - t;
      o.push([u * u * a[0] + 2 * u * t * b[0] + t * t * cc[0], u * u * a[1] + 2 * u * t * b[1] + t * t * cc[1]]);
    }
    return o;
  };
  const cub = (a, b, cc, d, n = 16) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = 1 - t;
      o.push([
        u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * cc[0] + t * t * t * d[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * cc[1] + t * t * t * d[1],
      ]);
    }
    return o;
  };
  // parallel hatching inside a clip path
  const hatch = (c, clip, x, y, w, h, gap, ang, ok, col, lw) => {
    c.save();
    c.clip(clip);
    const P = NP(),
      ca = Math.cos(ang),
      sa = Math.sin(ang),
      mx = x + w / 2,
      my = y + h / 2,
      Rr = Math.hypot(w, h) / 2;
    for (let t = -Rr; t <= Rr; t += gap) {
      const px = mx - sa * t,
        py = my + ca * t;
      seg(P, px - ca * Rr, py - sa * Rr, px + ca * Rr, py + sa * Rr, ok, 0, 6);
    }
    ST(c, P, col, lw);
    c.restore();
  };
  // halftone dots inside a clip path: f(x,y) -> 0..1 dot size
  const halftone = (c, clip, x, y, w, h, gap, f, ok, col) => {
    c.save();
    c.clip(clip);
    c.fillStyle = col;
    const P = NP();
    for (let j = 0, yy = y; yy < y + h + gap; yy += gap, j++)
      for (let xx = x + ((j % 2) * gap) / 2; xx < x + w + gap; xx += gap) {
        const r = f(xx, yy) * gap * 0.5;
        if (r > 0.3 && ok(xx, yy, r)) {
          P.moveTo(xx + r, yy);
          P.arc(xx, yy, r, 0, TAU);
        }
      }
    c.fill(P);
    c.restore();
  };
  const dotsP = (P, x, y, r, ok) => {
    if (ok(x, y, r)) {
      P.moveTo(x + r, y);
      P.arc(x, y, r, 0, TAU);
    }
  };
  const spark = (P, x, y, r) => {
    P.moveTo(x - r, y);
    P.lineTo(x + r, y);
    P.moveTo(x, y - r);
    P.lineTo(x, y + r);
    const q = r * 0.45;
    P.moveTo(x - q, y - q);
    P.lineTo(x + q, y + q);
    P.moveTo(x - q, y + q);
    P.lineTo(x + q, y - q);
  };
  const txt = (c, O, s, x, y, f, col, al = 'center') => {
    if (!O.ok(x, y, f * 0.4)) return;
    c.font = f + 'px ' + (/[♭♯♮♩]/.test(s) ? SYM : MONO);
    c.fillStyle = col;
    c.textAlign = al;
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };
  // local frame: unit, right anchor, ramp
  const frame = (O) => {
    const U = Math.min(O.S * 0.95, O.w * 0.2),
      d = O.p - O.i;
    return { U, d, xr: O.w - O.g * 0.75, ga: sm(O.a * 1.7), rise: (1 - sm(O.a)) * U * 0.45 };
  };
  // flame tongue: base centre x,y, height, half width, sway
  const tongue = (x, y, hh, ww, sw) => {
    const o = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        b = Math.sin(PI * Math.pow(t, 0.7)) * ww * (1 - t * 0.2);
      o.push([x - b + sw * t * t * hh * 0.4, y - t * hh]);
    }
    for (let i = 12; i >= 0; i--) {
      const t = i / 12,
        b = Math.sin(PI * Math.pow(t, 0.7)) * ww * (1 - t * 0.2);
      o.push([x + b * 0.85 + sw * t * t * hh * 0.4, y - t * hh]);
    }
    return o;
  };
  // chain of links along a segment
  function chain(P, x1, y1, x2, y2, l, ok) {
    const len = Math.hypot(x2 - x1, y2 - y1),
      n = Math.max(2, Math.round(len / (l * 0.78))),
      an = Math.atan2(y2 - y1, x2 - x1),
      ca = Math.cos(an),
      sa = Math.sin(an);
    for (let i = 0; i <= n; i++) {
      const x = x1 + ((x2 - x1) * i) / n,
        y = y1 + ((y2 - y1) * i) / n;
      if (!ok(x, y, l * 0.6)) continue;
      if (i % 2 == 0) CR(P, ell(x, y, l * 0.52, l * 0.27, an, 16), ok);
      else {
        P.moveTo(x - ca * l * 0.48, y - sa * l * 0.48);
        P.lineTo(x + ca * l * 0.48, y + sa * l * 0.48);
      }
    }
  }
  // birds: little m strokes, f = flap 0..1

  // pointed (equilateral-ish) arch outline: jambs from yb up to springline ys, apex on axis ax

  /* =============================== TAKE ME TO CHURCH =============================== */
  // the video: black and white; a bonfire; a box chained, padlocked and buried
  K.register('church', {
    id: 'box',
    label: 'Buried box',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.save();
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const yb = cy + S * 0.88 + rise,
        px = xr - U * 1.85 + d * U * 0.08,
        bw = U * 1.32,
        bh = U * 0.56,
        dx = U * 0.28,
        dy = -U * 0.17,
        bx = px - bw / 2,
        bt = yb + U * 0.23 - bh;
      const fx = xr - U * 0.5 + d * U * 0.15,
        x0 = px - U * 2.15;
      // local helpers: turf contour & forged sagging chain
      const turf = (x) =>
        yb + Math.sin(x * 0.021 + 0.8) * U * 0.022 + Math.sin(x * 0.055) * U * 0.01;
      const catChain = (P, p0, pm, p1, l) => {
        const pts = quad(p0, pm, p1, 36);
        let accLen = 0,
          next = 0,
          idx = 0;
        const step = l * 0.72;
        for (let i = 1; i < pts.length; i++) {
          const ax = pts[i - 1][0],
            ay = pts[i - 1][1],
            bx2 = pts[i][0],
            by2 = pts[i][1],
            ds = Math.hypot(bx2 - ax, by2 - ay);
          while (accLen + ds >= next && idx < 48) {
            const t = ds > 1e-4 ? (next - accLen) / ds : 0,
              lx = ax + (bx2 - ax) * t,
              ly = ay + (by2 - ay) * t,
              an = Math.atan2(by2 - ay, bx2 - ax);
            if (ok(lx, ly, l * 0.6)) {
              if (idx % 2 === 0) {
                const o = ell(lx, ly, l * 0.54, l * 0.3, an, 16),
                  inn = ell(lx, ly, l * 0.3, l * 0.13, an, 12);
                KO(c, O, o);
                CR(P, o, ok, true);
                CR(P, inn, ok, true);
              } else {
                const ca = Math.cos(an),
                  sa = Math.sin(an),
                  nx = -sa * l * 0.13,
                  ny = ca * l * 0.13;
                L(P, lx - ca * l * 0.44 + nx, ly - sa * l * 0.44 + ny, lx + ca * l * 0.44 + nx, ly + sa * l * 0.44 + ny, ok);
                L(P, lx - ca * l * 0.44 - nx, ly - sa * l * 0.44 - ny, lx + ca * l * 0.44 - nx, ly + sa * l * 0.44 - ny, ok);
              }
            }
            next += step;
            idx++;
          }
          accLen += ds;
        }
      };

      // night sky: drypoint horizontal hatching opening smoothly into firelight glow
      const NH = NP(),
        gl = U * 1.15;
      let gy = Math.max(2.6, U * 0.048);
      for (let y = yb - U * 0.08; y > yb - U * 2.05; y -= gy, gy *= 1.095) {
        let pen = 0;
        const fy = (y - yb + U * 0.32) * 1.22;
        for (let x = x0; x <= xr + U * 0.28; x += 6) {
          const dist = Math.hypot(x - fx, fy),
            wave = 0.86 + 0.14 * Math.sin(x * 0.037 + y * 0.065),
            fadeOut = x < x0 + U * 0.28 && y < yb - U * 1.15;
          const keep = dist > gl * wave && !fadeOut && ok(x, y, 0);
          if (keep) {
            pen ? NH.lineTo(x, y) : NH.moveTo(x, y);
            pen = 1;
          } else pen = 0;
        }
      }
      c.save();
      c.globalAlpha = ga * 0.45;
      ST(c, NH, ink2, LW(O, 0.38));
      c.restore();

      // distant soft woodland ridge behind conifers
      const DR = NP(),
        drPts = [];
      for (let k = 0; k <= 36; k++) {
        const t = k / 36,
          x = x0 + t * (xr + U * 0.3 - x0),
          hgt =
            U *
            (0.28 +
              0.12 * Math.sin(t * 14 + 0.5) +
              0.08 * Math.sin(t * 31) +
              0.04 * Math.cos(t * 53)) *
            sm(a * 1.4);
        drPts.push([x, yb - hgt]);
      }
      drPts.push([xr + U * 0.3, yb + U * 0.04], [x0, yb + U * 0.04]);
      KO(c, O, drPts);
      CR(DR, drPts.slice(0, 37), ok);
      c.save();
      c.globalAlpha = ga * 0.55;
      ST(c, DR, ink2, LW(O, 0.55));
      c.restore();

      // organic woodland conifers with curved drooping boughs & fire-facing lit side
      const T = NP(),
        TH = NP(),
        TR = NP();
      for (let i = 0; i < 14; i++) {
        const tx = x0 + (i * (xr - x0 + U * 0.22)) / 13 + (R(i, 3) - 0.5) * U * 0.16,
          distFire = Math.abs(tx - fx);
        if (distFire < U * 0.36 && i > 8) continue;
        const th = U * (0.58 + R(i, 4) * 0.62) * sm(a * 1.4 - 0.08),
          tw = th * (0.26 + R(i, 5) * 0.09),
          ty = turf(tx) - U * 0.01,
          lean = (R(i, 6) - 0.5) * tw * 0.22;
        if (th < 4) continue;
        const tiers = 5 + Math.floor(R(i, 7) * 3),
          leftPts = [[tx - tw * 0.9, ty - th * 0.16]],
          rightPts = [[tx + tw * 0.9, ty - th * 0.16]];
        for (let tI = 0; tI < tiers; tI++) {
          const f0 = 0.16 + (tI / tiers) * 0.78,
            f1 = 0.16 + ((tI + 1) / tiers) * 0.82,
            w0 = tw * Math.pow(1 - f0 * 0.92, 0.92) * (0.88 + 0.22 * R(i * 11 + tI, 2)),
            w1 = tw * Math.pow(1 - f1 * 0.92, 0.92) * 0.42;
          const xL0 = tx + lean * f0 - w0,
            y0 = ty - f0 * th,
            xL1 = tx + lean * f1 - w1,
            y1 = ty - f1 * th;
          leftPts.push(...quad([xL0, y0], [xL0 * 0.5 + xL1 * 0.5 + w0 * 0.22, y0 - (y0 - y1) * 0.35], [xL1, y1], 4).slice(1));
          const xR0 = tx + lean * f0 + w0,
            xR1 = tx + lean * f1 + w1;
          rightPts.push(...quad([xR0, y0], [xR0 * 0.5 + xR1 * 0.5 - w0 * 0.22, y0 - (y0 - y1) * 0.35], [xR1, y1], 4).slice(1));
        }
        const tip = [tx + lean, ty - th * 1.02],
          treePts = leftPts.concat([tip], rightPts.reverse()),
          trSh = shape(treePts);
        // trunk tucked beneath lower boughs
        const twk = Math.max(1.8, tw * 0.12);
        L(TR, tx - twk, ty + U * 0.02, tx - twk * 0.7 + lean * 0.14, ty - th * 0.22, ok);
        L(TR, tx + twk, ty + U * 0.02, tx + twk * 0.7 + lean * 0.14, ty - th * 0.22, ok);
        KO(c, O, treePts);
        CR(T, treePts, ok);
        // shade away from the bonfire (right side of trees left of fire is lit!)
        const litRight = tx < fx;
        hatch(
          c,
          trSh,
          tx - tw * 1.1,
          ty - th * 1.05,
          tw * 2.2,
          th,
          Math.max(2.6, U * 0.032),
          litRight ? -0.35 : 0.35,
          (hx, hy) => ok(hx, hy) && (litRight ? hx < tx + lean * 0.3 + tw * 0.18 : hx > tx + lean * 0.3 - tw * 0.18),
          ink2,
          LW(O, 0.42),
        );
        // cross-hatch deep shadows under lowest boughs on left side
        if (litRight) {
          for (let tI = 0; tI < tiers - 1; tI++) {
            const f = 0.2 + (tI / tiers) * 0.7,
              ww = tw * Math.pow(1 - f * 0.9, 0.92);
            CR(
              TH,
              quad(
                [tx + lean * f - ww * 0.75, ty - f * th + U * 0.01],
                [tx + lean * f, ty - f * th - U * 0.025],
                [tx + lean * f + ww * 0.52, ty - f * th + U * 0.01],
                6,
              ),
              ok,
            );
          }
        }
      }
      ST(c, TR, ink, LW(O, 0.85));
      ST(c, TH, ink2, LW(O, 0.42));
      ST(c, T, ink2, LW(O, 0.72));

      // ground contour and rich geological soil strata
      const G = NP(),
        GD = NP(),
        turfPts = [];
      for (let x = x0 - U * 0.2; x <= xr + U * 0.3; x += 12) turfPts.push([x, turf(x)]);
      CR(G, turfPts, ok);
      // subtle firelight reflection line along turf between chest and bonfire
      const FG = NP();
      L(FG, bx + bw + dx + U * 0.08, yb - U * 0.015, fx - U * 0.25, yb - U * 0.015, ok);
      c.save();
      c.globalAlpha = ga * 0.55;
      ST(c, FG, acc, LW(O, 1.3));
      c.restore();

      const pitL = bx - U * 0.2,
        pitR = bx + bw + dx + U * 0.16,
        pitB = yb + U * 0.34;
      const pit = [
        [pitL, turf(pitL)],
        [pitL + U * 0.06, pitB],
        [pitR - U * 0.05, pitB],
        [pitR, turf(pitR)],
      ];
      // sparse soil strata ticks & clustered clods/pebbles instead of uniform dots
      const E = NP(),
        STrat = NP();
      for (let i = 0; i < 38; i++) {
        const sx = x0 + R(i, 21) * (xr + U * 0.25 - x0),
          sy = yb + U * 0.045 + Math.pow(R(i, 22), 1.5) * U * 0.52,
          sl = U * (0.06 + R(i, 24) * 0.14);
        if (sx + sl > pitL - 4 && sx < pitR + 4 && sy < pitB + 6) continue;
        L(STrat, sx, sy, sx + sl, sy + (R(i, 25) - 0.5) * U * 0.015, ok);
      }
      ST(c, STrat, ink2, LW(O, 0.38));
      for (let i = 0; i < 120; i++) {
        const x = x0 + R(i, 26) * (xr + U * 0.28 - x0),
          y = yb + U * 0.03 + Math.pow(R(i, 27), 1.7) * U * 0.54;
        if (x > pitL - 3 && x < pitR + 3 && y < pitB + 5) continue;
        const r = (0.45 + R(i, 28) * 1.1) * O.sc;
        if (R(i, 29) > 0.72) {
          if (ok(x, y, r * 2)) CR(GD, ell(x, y, r * 1.35, r * 0.72, R(i, 30) * 0.8, 8), ok, true);
        } else dotsP(E, x, y, r, ok);
      }
      c.fillStyle = ink;
      c.fill(E);
      // delicate soil shadow just under turf rim
      const TU = NP();
      for (let x = x0 - U * 0.1; x < xr + U * 0.22; x += Math.max(6, U * 0.05)) {
        if (x > pitL - 4 && x < pitR + 4) continue;
        const ty = turf(x);
        L(TU, x, ty + U * 0.012, x - U * 0.01, ty + U * (0.045 + R(Math.round(x), 19) * 0.05), ok);
      }
      ST(c, TU, ink2, LW(O, 0.45));
      // sparse grass tufts flanking mound and pit rim
      for (const gx of [x0 + U * 0.18, pitL - U * 1.12, pitL - U * 0.06, pitR + U * 0.08, pitR + U * 0.26, fx + U * 0.62]) {
        const ty = turf(gx);
        for (let b = -1; b <= 1; b++)
          CR(
            G,
            quad(
              [gx + b * U * 0.018, ty],
              [gx + b * U * 0.032, ty - U * 0.055],
              [gx + b * U * 0.065, ty - U * (0.08 + (b === 0 ? 0.035 : 0))],
              5,
            ),
            ok,
          );
      }

      // spoil heap of turned earth with ridge contours & spade with T-grip
      const mx = pitL - U * 0.62,
        mw = U * 0.54,
        mh = U * 0.34 * sm(a * 1.5);
      const heap = [];
      for (let k = 0; k <= 26; k++) {
        const t = k / 26,
          xx = mx - mw + t * mw * 2,
          base = turf(xx),
          dome = Math.pow(Math.sin(PI * t), 0.92) * mh * (1 + 0.07 * Math.sin(t * 21) + 0.04 * Math.cos(t * 37));
        heap.push([xx, base - dome]);
      }
      const heapS = shape(heap);
      KO(c, O, heap);
      CR(G, heap, ok);
      // shade left slope facing away from fire
      hatch(
        c,
        heapS,
        mx - mw,
        yb - mh * 1.15,
        mw * 2,
        mh * 1.2,
        Math.max(2.4, U * 0.03),
        0.72,
        (hx, hy) => ok(hx, hy) && hx < mx + mw * 0.12,
        ink2,
        LW(O, 0.44),
      );
      const HD = NP();
      for (let i = 0; i < 45; i++) {
        const t = R(i, 31),
          x = mx - mw + t * mw * 2,
          top = turf(x) - Math.pow(Math.sin(PI * t), 0.92) * mh,
          y = top + R(i, 32) * (turf(x) - top);
        if (R(i, 34) > 0.78) CR(GD, ell(x, y, U * 0.022, U * 0.012, R(i, 35), 7), ok, true);
        else dotsP(HD, x, y, (0.45 + R(i, 33) * 0.75) * O.sc, ok);
      }
      c.fillStyle = ink;
      c.fill(HD);
      // authentic digging spade: forged blade shoulder, socket, ash shaft, T-grip
      const sa = 0.28,
        sx = mx - mw * 0.08,
        sy = yb - mh * 0.76,
        ca = Math.cos(sa),
        sn = Math.sin(sa),
        SPd = (u, v) => [sx + u * ca + v * sn, sy + u * sn - v * ca];
      const SPPath = NP();
      // blade shoulder sunk into mound
      const bl = [SPd(-U * 0.095, -U * 0.05), SPd(-U * 0.085, U * 0.08), SPd(U * 0.085, U * 0.08), SPd(U * 0.095, -U * 0.05)];
      KO(c, O, bl);
      PL(SPPath, bl, ok);
      // riveted iron socket collar
      const soc = [SPd(-U * 0.032, U * 0.08), SPd(-U * 0.022, U * 0.22), SPd(U * 0.022, U * 0.22), SPd(U * 0.032, U * 0.08)];
      KO(c, O, soc);
      PL(SPPath, soc, ok, true);
      dotsP(E, ...SPd(0, U * 0.13), O.sc * 0.85, ok);
      dotsP(E, ...SPd(0, U * 0.18), O.sc * 0.85, ok);
      // tapered ash shaft
      const sl = U * 0.92,
        shf = [SPd(-U * 0.017, U * 0.22), SPd(-U * 0.015, sl), SPd(U * 0.015, sl), SPd(U * 0.017, U * 0.22)];
      KO(c, O, shf);
      PL(SPPath, shf, ok, true);
      L(GD, ...SPd(-U * 0.006, U * 0.24), ...SPd(-U * 0.006, sl - U * 0.02), ok);
      // T-grip forged head
      const tg = [
        SPd(-U * 0.105, sl),
        SPd(-U * 0.105, sl + U * 0.045),
        SPd(U * 0.105, sl + U * 0.045),
        SPd(U * 0.105, sl),
      ];
      KO(c, O, tg);
      PL(SPPath, tg, ok, true);
      L(SPPath, ...SPd(-U * 0.028, sl), ...SPd(-U * 0.028, sl - U * 0.035), ok);
      L(SPPath, ...SPd(U * 0.028, sl), ...SPd(U * 0.028, sl - U * 0.035), ok);
      ST(c, SPPath, ink, LW(O, 0.95));

      // excavated pit cut with deep stepped shadow hatching
      const pitS = shape(pit);
      KO(c, O, pit);
      PL(G, pit, ok);
      hatch(c, pitS, pitL, yb - U * 0.05, pitR - pitL, pitB - yb + U * 0.06, Math.max(2.1, U * 0.028), -0.82, ok, ink2, LW(O, 0.45));
      hatch(
        c,
        pitS,
        pitL,
        yb - U * 0.04,
        U * 0.26,
        pitB - yb + U * 0.06,
        Math.max(2.4, U * 0.035),
        0.55,
        ok,
        ink,
        LW(O, 0.35),
      );

      // buried chest with slight perspective, lid lip overhang, iron straps & rivets
      const fr = [
          [bx, bt],
          [bx + bw, bt],
          [bx + bw, bt + bh],
          [bx, bt + bh],
        ],
        top = [
          [bx - U * 0.015, bt - U * 0.008],
          [bx + dx * 0.92, bt + dy],
          [bx + bw + dx * 0.88, bt + dy],
          [bx + bw + U * 0.015, bt - U * 0.008],
        ],
        side = [
          [bx + bw, bt],
          [bx + bw + dx * 0.88, bt + dy],
          [bx + bw + dx * 0.88, bt + bh + dy * 0.88],
          [bx + bw, bt + bh],
        ];
      for (const s of [side, top, fr]) KO(c, O, s);
      const B = NP(),
        BP = NP(),
        RV = NP();
      PL(B, fr, ok, true);
      PL(B, top, ok, true);
      PL(B, side, ok, true);
      // heavy lid lip band + shadow line directly under overhang
      const lipH = U * 0.07;
      L(B, bx - U * 0.015, bt - U * 0.008, bx - U * 0.015, bt + lipH, ok);
      L(B, bx - U * 0.015, bt + lipH, bx + bw + U * 0.015, bt + lipH, ok);
      L(B, bx + bw + U * 0.015, bt + lipH, bx + bw + U * 0.015, bt - U * 0.008, ok);
      L(B, bx + bw + U * 0.015, bt + lipH, bx + bw + dx * 0.9, bt + dy + lipH * 0.92, ok);
      // shadow tucked under lid overhang
      L(BP, bx, bt + lipH + U * 0.014, bx + bw, bt + lipH + U * 0.014, ok);
      // weathered horizontal timber planks + subtle woodgrain
      for (let k = 1; k < 4; k++) {
        const y = bt + lipH + ((bh - lipH) * k) / 4;
        L(BP, bx, y, bx + bw, y, ok);
        L(BP, bx + bw, y, bx + bw + dx * 0.88, y + dy * (1 - k * 0.06), ok);
      }
      for (let k = 0; k < 6; k++) {
        const gx = bx + bw * (0.16 + R(k, 81) * 0.65),
          gy0 = bt + lipH + U * 0.05 + R(k, 82) * (bh * 0.45);
        L(BP, gx, gy0, gx + U * (0.12 + R(k, 83) * 0.14), gy0 + U * 0.008, ok);
      }
      // forged iron straps wrapping front and top with rivets
      for (const u of [0.11, 0.89]) {
        const sw = U * 0.048,
          sx1 = bx + bw * u - sw / 2,
          sx2 = sx1 + sw;
        const stFront = [
          [sx1, bt - U * 0.008],
          [sx2, bt - U * 0.008],
          [sx2, bt + bh],
          [sx1, bt + bh],
        ];
        const stTop = [
          [sx1, bt - U * 0.008],
          [sx1 + dx * 0.9, bt + dy],
          [sx2 + dx * 0.9, bt + dy],
          [sx2, bt - U * 0.008],
        ];
        PL(B, stFront, ok, true);
        PL(B, stTop, ok, true);
        for (const rvY of [0.07, 0.25, 0.48, 0.62]) {
          dotsP(RV, sx1 + sw / 2, bt + bh * rvY, O.sc * 0.95, ok);
        }
        dotsP(RV, sx1 + sw / 2 + dx * 0.45, bt + dy * 0.48, O.sc * 0.95, ok);
      }
      // side iron carrying handle ring on right face facing the fire
      const hcx = bx + bw + dx * 0.46,
        hcy = bt + bh * 0.38;
      CR(B, ell(hcx, hcy, U * 0.036, U * 0.025, -0.45, 10), ok, true);
      CR(B, ell(hcx, hcy + U * 0.055, U * 0.055, U * 0.068, -0.25, 14), ok, true);
      // chiaroscuro shading: cool shadow on left front & right corner crease; subtle fire rim echo on top-right
      hatch(
        c,
        shape(fr),
        bx,
        bt,
        bw * 0.42,
        bh,
        Math.max(2.3, U * 0.032),
        1.1,
        (hx, hy) => ok(hx, hy) && hx < bx + bw * 0.34,
        ink2,
        LW(O, 0.42),
      );
      hatch(c, shape(side), bx + bw, bt + dy, dx, bh - dy, Math.max(2.2, U * 0.03), PI / 2, ok, ink2, LW(O, 0.42));
      const FRim = NP();
      L(FRim, bx + bw + U * 0.015, bt - U * 0.008, bx + bw + dx * 0.88, bt + dy, ok);
      L(FRim, bx + bw + dx * 0.88, bt + dy, bx + bw + dx * 0.88, bt + bh * 0.6 + dy * 0.88, ok);
      c.fillStyle = ink;
      c.fill(RV);
      ST(c, BP, ink2, LW(O, 0.48));
      ST(c, B, ink, LW(O, 1.1));
      c.save();
      c.globalAlpha = ga * 0.72;
      ST(c, FRim, acc, LW(O, 1.25));
      c.restore();

      // earth shoveled back over the lower front of the chest
      const fill = [];
      for (let k = 0; k <= 18; k++) {
        const t = k / 18;
        fill.push([
          pitL + U * 0.03 + t * (pitR - pitL - U * 0.06),
          bt + bh * (0.64 + 0.065 * Math.sin(t * 11 + 0.6) - 0.03 * Math.cos(t * 23)),
        ]);
      }
      const fillS = fill.concat([
        [pitR - U * 0.05, pitB],
        [pitL + U * 0.06, pitB],
      ]);
      KO(c, O, fillS);
      hatch(
        c,
        shape(fillS),
        pitL,
        bt + bh * 0.58,
        pitR - pitL,
        pitB - bt - bh * 0.55,
        Math.max(2.6, U * 0.035),
        -0.55,
        (hx, hy) => ok(hx, hy) && hx < bx + bw * 0.5,
        ink2,
        LW(O, 0.4),
      );
      const F = NP();
      for (let i = 0; i < 95; i++) {
        const x = pitL + U * 0.06 + R(i, 41) * (pitR - pitL - U * 0.12),
          y = bt + bh * 0.69 + R(i, 42) * (pitB - bt - bh * 0.7);
        dotsP(F, x, y, (0.45 + R(i, 43) * 0.85) * O.sc, ok);
      }
      c.fillStyle = ink;
      c.fill(F);
      const FL = NP();
      CR(FL, fill, ok);
      ST(c, FL, ink, LW(O, 0.9));

      // heavy sagging catenary forged chains draping over lid lip & crossing to padlock
      const ch = sm(a * 1.6 - 0.25),
        l = U * 0.072,
        cx = bx + bw * 0.5,
        cyy = bt + bh * 0.36,
        C = NP();
      const lerpP = (p1, p2, t) => [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
      if (ch > 0.05) {
        catChain(C, [cx, cyy], lerpP([cx, cyy], [bx + bw * 0.24, bt + bh * 0.18], ch), lerpP([cx, cyy], [bx - U * 0.015, bt + U * 0.02], ch), l);
        catChain(C, [cx, cyy], lerpP([cx, cyy], [bx + bw * 0.76, bt + bh * 0.18], ch), lerpP([cx, cyy], [bx + bw + U * 0.015, bt + U * 0.02], ch), l);
        catChain(C, [cx, cyy], lerpP([cx, cyy], [bx + bw * 0.24, bt + bh * 0.54], ch), lerpP([cx, cyy], [bx - U * 0.01, bt + bh * 0.66], ch), l);
        catChain(C, [cx, cyy], lerpP([cx, cyy], [bx + bw * 0.76, bt + bh * 0.54], ch), lerpP([cx, cyy], [bx + bw + U * 0.01, bt + bh * 0.65], ch), l);
      }
      if (ch > 0.55) {
        catChain(
          C,
          [bx + dx * 0.42, bt + dy * 0.48],
          [cx + dx * 0.45, bt + dy * 0.48 + U * 0.02],
          [bx + bw + dx * 0.42, bt + dy * 0.48],
          l * 0.85,
        );
      }
      ST(c, C, ink, LW(O, 0.95));

      // substantial antique forged padlock & hinged hasp
      const ls = U * 0.145 * ch;
      if (ls > 2 && ok(cx, cyy + ls * 0.5, ls * 1.2)) {
        const hasp = [
          [cx - ls * 0.26, cyy - ls * 0.45],
          [cx + ls * 0.26, cyy - ls * 0.45],
          [cx + ls * 0.22, cyy + ls * 0.16],
          [cx - ls * 0.22, cyy + ls * 0.16],
        ];
        KO(c, O, hasp);
        const Lk = NP();
        PL(Lk, hasp, ok, true);
        // rounded-shoulder padlock body
        const body = [
          ...cub([cx - ls * 0.62, cyy + ls * 0.3], [cx - ls * 0.62, cyy + ls * 0.04], [cx - ls * 0.36, cyy + ls * 0.04], [cx, cyy + ls * 0.04], 6),
          ...cub([cx, cyy + ls * 0.04], [cx + ls * 0.36, cyy + ls * 0.04], [cx + ls * 0.62, cyy + ls * 0.04], [cx + ls * 0.62, cyy + ls * 0.3], 6).slice(1),
          [cx + ls * 0.62, cyy + ls * 1.05],
          ...cub([cx + ls * 0.62, cyy + ls * 1.18], [cx + ls * 0.4, cyy + ls * 1.24], [cx - ls * 0.4, cyy + ls * 1.24], [cx - ls * 0.62, cyy + ls * 1.05], 6).slice(1),
        ];
        KO(c, O, body);
        // heavy double-line U-shackle
        CR(Lk, ell(cx, cyy + ls * 0.06, ls * 0.38, ls * 0.48, 0, 14, PI, TAU), ok);
        CR(Lk, ell(cx, cyy + ls * 0.06, ls * 0.24, ls * 0.33, 0, 14, PI, TAU), ok);
        CR(Lk, body, ok, true);
        // inner beveled face shadow & keyhole escutcheon
        hatch(
          c,
          shape(body),
          cx - ls * 0.65,
          cyy,
          ls * 0.55,
          ls * 1.3,
          Math.max(1.8, ls * 0.16),
          0.9,
          ok,
          ink2,
          LW(O, 0.45),
        );
        ST(c, Lk, ink, LW(O, 1.15));
        c.fillStyle = ink;
        c.beginPath();
        c.arc(cx, cyy + ls * 0.55, ls * 0.13, 0, TAU);
        c.fill();
        c.beginPath();
        c.moveTo(cx - ls * 0.08, cyy + ls * 0.6);
        c.lineTo(cx + ls * 0.08, cyy + ls * 0.6);
        c.lineTo(cx + ls * 0.12, cyy + ls * 0.9);
        c.lineTo(cx - ls * 0.12, cyy + ls * 0.9);
        c.closePath();
        c.fill();
        // tiny warm firelight edge echo on padlock right shoulder
        const PLim = NP();
        L(PLim, cx + ls * 0.54, cyy + ls * 0.24, cx + ls * 0.54, cyy + ls * 0.98, ok);
        ST(c, PLim, acc, LW(O, 0.9));
      }

      // bonfire: stone ring, rear logs, layered flames, foreground logs, ember sparks & soft smoke
      const fa = sm(a * 1.5 - 0.1),
        fh = U * 0.58 * fa;
      const drawLog = (LP, x1, y1, x2, y2, w1, w2) => {
        const an = Math.atan2(y2 - y1, x2 - x1),
          nx = -Math.sin(an),
          ny = Math.cos(an);
        const lg = [
          [x1 + nx * w1, y1 + ny * w1],
          [x2 + nx * w2, y2 + ny * w2],
          [x2 - nx * w2, y2 - ny * w2],
          [x1 - nx * w1, y1 - ny * w1],
        ];
        KO(c, O, lg);
        PL(LP, lg, ok, true);
        L(LP, x1 + nx * w1 * 0.25, y1 + ny * w1 * 0.25, x2 + nx * w2 * 0.25, y2 + ny * w2 * 0.25, ok);
        hatch(c, shape(lg), Math.min(x1, x2) - w1, Math.min(y1, y2) - w1, Math.abs(x2 - x1) + w1 * 2, Math.abs(y2 - y1) + w1 * 2, Math.max(2, U * 0.025), an + 0.4, (hx, hy) => ok(hx, hy), ink2, LW(O, 0.36));
      };
      if (fa > 0.05) {
        // glowing ember bed underneath teepee
        const EM = NP();
        for (let k = 0; k < 11; k++) {
          const ex = fx + (R(k, 91) - 0.5) * U * 0.72,
            ey = yb - U * 0.02 + R(k, 92) * U * 0.05;
          if (ok(ex, ey, U * 0.06)) EM.addPath(shape(ell(ex, ey, U * (0.045 + R(k, 93) * 0.03), U * 0.018, 0, 10)));
        }
        c.fillStyle = acc;
        c.fill(EM);

        // rear logs behind flames
        const LgB = NP();
        drawLog(LgB, fx - U * 0.32, yb + U * 0.02, fx + U * 0.08, yb - U * 0.52, U * 0.036, U * 0.02);
        drawLog(LgB, fx + U * 0.3, yb + U * 0.02, fx - U * 0.06, yb - U * 0.5, U * 0.035, U * 0.019);
        drawLog(LgB, fx - U * 0.04, yb + U * 0.02, fx + U * 0.02, yb - U * 0.56, U * 0.032, U * 0.018);
        ST(c, LgB, ink, LW(O, 0.95));

        // expressive layered flames roaring from inside the logs
        const FA = NP(),
          FB = NP(),
          FO = NP();
        const flSpecs = [
          [-0.24, 0.56, 0.11, -0.35],
          [0.24, 0.52, 0.1, 0.32],
          [-0.12, 0.84, 0.14, 0.22],
          [0.11, 0.78, 0.12, -0.18],
          [0.0, 1.08, 0.15, 0.14],
        ];
        flSpecs.forEach(([ox, hMul, wMul, sw], k) => {
          const hh = fh * hMul * (1 + 0.1 * Math.sin(p * 6 + k * 1.9)),
            ww = U * wMul;
          if (hh < 4) return;
          const pts = tongue(fx + ox * U, yb - U * 0.06, hh, ww, sw + Math.sin(p * 2.8 + k) * 0.18);
          if (!ok(fx + ox * U, yb - hh * 0.45, ww)) return;
          FA.addPath(shape(pts));
          CR(FO, pts, ok);
          // bright inner flame core
          const inner = tongue(fx + ox * U * 0.85, yb - U * 0.05, hh * 0.58, ww * 0.56, sw * 0.6);
          FB.addPath(shape(inner));
        });
        c.fillStyle = acc;
        c.fill(FA);
        c.fillStyle = acc2;
        c.fill(FB);
        ST(c, FO, ink, LW(O, 0.65));

        // foreground logs overlapping the base of the flames
        const LgF = NP();
        drawLog(LgF, fx - U * 0.44, yb + U * 0.04, fx - U * 0.03, yb - U * 0.42, U * 0.038, U * 0.022);
        drawLog(LgF, fx + U * 0.44, yb + U * 0.04, fx + U * 0.04, yb - U * 0.4, U * 0.036, U * 0.02);
        ST(c, LgF, ink, LW(O, 1.05));

        // ring of charred campfire stones anchoring the base
        const SR = NP();
        for (let k = 0; k < 6; k++) {
          const sx2 = fx + (k - 2.5) * U * 0.19,
            sy2 = yb + U * 0.04 + (k % 2) * U * 0.012,
            st = ell(sx2, sy2, U * 0.072, U * 0.034, (R(k, 96) - 0.5) * 0.25, 10);
          KO(c, O, st);
          CR(SR, st, ok, true);
        }
        ST(c, SR, ink, LW(O, 0.85));

        // sparse drifting embers rising naturally in the heat column
        const SP = NP();
        for (let i = 0; i < 20; i++) {
          if (R(i, 61) > fa) continue;
          const t = (R(i, 62) + p * 0.35 + i * 0.023) % 1,
            x = fx + (R(i, 63) - 0.5) * U * 0.46 + Math.sin(t * 5.2 + i) * U * 0.16 * t + t * U * 0.18,
            y = yb - fh * 0.72 - t * U * 1.45,
            r = (1.4 - t * 0.9) * O.sc;
          if (ok(x, y, r * 1.5)) spark(SP, x, y, r * 1.25);
        }
        ST(c, SP, acc, LW(O, 0.75));

        // subtle broken smoke wisps drifting right
        const SM = NP();
        for (let k = 0; k < 2; k++) {
          const pts = [];
          for (let j = 0; j <= 28; j++) {
            const t = j / 28;
            if (t < 0.08) continue;
            pts.push([
              fx + (k - 0.5) * U * 0.16 + Math.sin(t * 4.8 + p * 1.3 + k * 1.8) * U * 0.14 * t + t * U * 0.55,
              yb - fh * 0.95 - t * U * 1.15 * fa,
            ]);
          }
          CR(SM, pts, ok);
        }
        c.save();
        c.globalAlpha = ga * 0.5;
        ST(c, SM, ink2, LW(O, 0.45));
        c.restore();
      }

      ST(c, GD, ink2, LW(O, 0.55));
      ST(c, G, ink, LW(O, 1));
      c.restore();
    },
  });

  // opening shot: a flock rising over rooftops under an overcast sky; chimneys, slates, a spire

  // the record's own instrument: Hozier plays the organ; a pipe front under a gothic arch; E minor

  /* =============================== IRIS =============================== */
  // a long-coated figure seen from behind

  // feather: quill with barbs

  // City of Angels: the angels in overcoats gather on the beach to watch the dawn

  // Seth gives up being an angel: the jump from the top of a downtown tower at first light

  // the odd tuning: B D D D D D on the headstock; Tim Pierce's mandolin; verses in 6/8
  K.register('iris', {
    id: 'tuning',
    label: 'B D D D D D',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w, h } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.save();
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const nx = xr - U * 1.75 + d * U * 0.1,
        ny = cy + S * 0.28 + rise,
        ang = 0.42 + d * 0.04,
        ca = Math.cos(ang),
        sa = Math.sin(ang),
        T = (u, v) => [nx + u * ca - v * sa, ny + u * sa + v * ca]; // v up = negative
      const Hl = U * 1.38,
        nw = U * 0.205,
        G = NP(),
        GD = NP(),
        ST2 = NP(),
        SH = NP(),
        TK = NP();
      // smooth sculpted classic 3+3 acoustic headstock (zero polygonal kinks)
      const hsLeft = [
        [-nw, 0],
        ...cub([-nw, 0], [-nw * 1.06, -Hl * 0.14], [-nw * 1.54, -Hl * 0.28], [-nw * 1.62, -Hl * 0.52], 10).slice(1),
        ...cub([-nw * 1.62, -Hl * 0.52], [-nw * 1.66, -Hl * 0.72], [-nw * 1.62, -Hl * 0.88], [-nw * 1.38, -Hl * 1.0], 8).slice(1),
        ...cub([-nw * 1.38, -Hl * 1.0], [-nw * 0.7, -Hl * 1.04], [-nw * 0.35, -Hl * 0.96], [0, -Hl * 0.98], 8).slice(1),
      ];
      const hsRight = hsLeft
        .slice(0, -1)
        .reverse()
        .map(([u, v]) => [-u, v]);
      const hspRaw = hsLeft.concat(hsRight),
        hsp = hspRaw.map((q) => T(...q));
      // beveled headstock side thickness (bottom-right depth)
      const hspEdge = hspRaw.map(([u, v]) => T(u + U * 0.042, v + U * 0.036));
      KO(c, O, hspEdge);
      hatch(
        c,
        shape(hspEdge),
        nx - U * 1.0,
        ny - U * 1.8,
        U * 2.2,
        U * 2.0,
        Math.max(2.2, U * 0.025),
        ang + 0.5,
        ok,
        ink2,
        LW(O, 0.45),
      );
      CR(G, hspEdge, ok, true);

      // neck & fretboard running down-left with solid side edge depth
      const nl = U * 3.4,
        fb = [T(-nw, 0), T(-nw * 1.25, nl), T(nw * 1.25, nl), T(nw, 0)],
        fbSide = [T(nw, 0), T(nw * 1.25, nl), T(nw * 1.25 + U * 0.055, nl), T(nw + U * 0.045, U * 0.01)];
      KO(c, O, fbSide);
      hatch(c, shape(fbSide), nx - U * 2.2, ny - U * 0.2, U * 3.0, U * 3.6, Math.max(2.2, U * 0.026), ang, ok, ink2, LW(O, 0.45));
      PL(G, fbSide, ok, true);
      KO(c, O, fb);
      // subtle rosewood fingerboard grain
      for (let k = 0; k < 7; k++) {
        const u = ((k - 3) / 3.5) * nw * 0.85;
        L(GD, ...T(u, U * 0.12), ...T(u * 1.18, nl * 0.92), ok);
      }
      PL(G, fb, ok);

      // headstock top face, inlaid veneer border, woodgrain & truss-rod bell cover
      KO(c, O, hsp);
      const hspIn = hspRaw.map(([u, v]) => T(u * 0.9, v * 0.94 - Hl * 0.022));
      CR(GD, hspIn, ok, true);
      for (let k = 0; k < 5; k++) {
        const u = (k - 2) * nw * 0.42;
        L(GD, ...T(u * 0.65, -Hl * 0.18), ...T(u * 0.9, -Hl * 0.86), ok);
      }
      CR(G, hsp, ok, true);
      // sculpted bell truss-rod cover with 3 tiny screw dots
      const trPts = [
        ...cub([-nw * 0.34, -Hl * 0.05], [-nw * 0.44, -Hl * 0.12], [-nw * 0.22, -Hl * 0.18], [0, -Hl * 0.26], 6),
        ...cub([0, -Hl * 0.26], [nw * 0.22, -Hl * 0.18], [nw * 0.44, -Hl * 0.12], [nw * 0.34, -Hl * 0.05], 6).slice(1),
      ].map((q) => T(...q));
      KO(c, O, trPts);
      CR(G, trPts, ok, true);
      dotsP(TK, ...T(0, -Hl * 0.21), O.sc * 0.72, ok);
      dotsP(TK, ...T(-nw * 0.22, -Hl * 0.09), O.sc * 0.72, ok);
      dotsP(TK, ...T(nw * 0.22, -Hl * 0.09), O.sc * 0.72, ok);

      // crowned fretwires & ringed pearloid dot markers
      for (let k = 1; k <= 14; k++) {
        const v = nl * 1.9 * (1 - Math.pow(2, -k / 12));
        if (v > nl) break;
        const ww = nw * (1 + (0.25 * v) / nl);
        L(G, ...T(-ww, v), ...T(ww, v), ok);
        L(GD, ...T(-ww, v + U * 0.012), ...T(ww, v + U * 0.012), ok);
        if ([3, 5, 7, 9].includes(k)) {
          const v2 = nl * 1.9 * (1 - Math.pow(2, -(k - 0.5) / 12)),
            D = T(0, v2);
          CR(GD, ell(D[0], D[1], U * 0.028, U * 0.028, 0, 12), ok, true);
          dotsP(TK, D[0], D[1], U * 0.022, ok);
        }
      }
      // carved beveled bone nut with string slots
      const nut = [T(-nw, -U * 0.036), T(nw, -U * 0.036), T(nw, U * 0.004), T(-nw, U * 0.004)];
      KO(c, O, nut);
      PL(G, nut, ok, true);

      // 3+3 tuners with bushings, coiled string posts, tulip/kidney buttons & crisp labels
      const notes = ['B', 'D', 'D', 'D', 'D', 'D'],
        gp2 = sm(a * 1.5 - 0.2);
      for (let s = 0; s < 6; s++) {
        const left = s < 3,
          sd = left ? -1 : 1,
          row = left ? s : 5 - s,
          v = -Hl * (0.33 + row * 0.25),
          u = sd * nw * 0.96,
          post = T(u, v),
          sideEdge = T(sd * nw * 1.6, v),
          key = T(sd * nw * 2.38, v),
          lab = T(sd * nw * 3.34, v);
        // hex bushing washer & inner capstan post
        CR(GD, ell(post[0], post[1], U * 0.062, U * 0.062, ang, 6), ok, true);
        CR(G, ell(post[0], post[1], U * 0.04, U * 0.04, 0, 12), ok, true);
        // coiled string turns wrapping capstan
        for (let wI = -1; wI <= 1; wI++) {
          const coil = T(u + sd * wI * U * 0.007, v + wI * U * 0.014);
          dotsP(TK, coil[0], coil[1], O.sc * 0.55, ok);
        }
        // collared shaft & kidney-bean tuning button with underside shading
        L(G, sideEdge[0], sideEdge[1] - U * 0.012, key[0] - sd * U * 0.02, key[1] - U * 0.012, ok);
        L(G, sideEdge[0], sideEdge[1] + U * 0.012, key[0] - sd * U * 0.02, key[1] + U * 0.012, ok);
        const btnPts = [
          ...cub([sd * nw * 2.02, v], [sd * nw * 2.15, v - U * 0.065], [sd * nw * 2.58, v - U * 0.072], [sd * nw * 2.7, v], 7),
          ...cub([sd * nw * 2.7, v], [sd * nw * 2.58, v + U * 0.072], [sd * nw * 2.15, v + U * 0.065], [sd * nw * 2.02, v], 7).slice(1),
        ].map((q) => T(...q));
        KO(c, O, btnPts);
        CR(G, btnPts, ok, true);
        CR(GD, ell(...T(sd * nw * 2.38, v + U * 0.016), U * 0.048, U * 0.018, ang, 10), ok);
        // graduated string gauge + faint cast shadow on fretboard/headstock
        const sx = ((s - 2.5) / 2.5) * nw * 0.82,
          n0 = T(sx, -U * 0.018),
          e = T(sx * 1.2, nl * gp2),
          n0s = T(sx + U * 0.014, -U * 0.01),
          es = T(sx * 1.2 + U * 0.016, nl * gp2);
        L(SH, post[0] + U * 0.012, post[1] + U * 0.012, n0s[0], n0s[1], ok);
        L(SH, n0s[0], n0s[1], es[0], es[1], ok);
        const strP = NP();
        L(strP, post[0], post[1], n0[0], n0[1], ok);
        L(strP, n0[0], n0[1], e[0], e[1], ok);
        ST(c, strP, ink, LW(O, s === 0 ? 1.15 : s < 2 ? 0.92 : s < 4 ? 0.72 : 0.56));
        if (a > 0.3) {
          c.save();
          c.globalAlpha = ga * sm(a * 2.2 - 0.6);
          // subtle tick linking button to label
          L(GD, ...T(sd * nw * 2.82, v), ...T(sd * nw * 3.04, v), ok);
          txt(c, O, notes[s], lab[0], lab[1], Math.max(10, U * 0.16), s === 0 ? acc : ink);
          if (s === 0) {
            const ul = NP();
            L(ul, lab[0] - U * 0.055, lab[1] + U * 0.088, lab[0] + U * 0.055, lab[1] + U * 0.088, ok);
            ST(c, ul, acc, LW(O, 1.05));
          }
          c.restore();
        }
      }
      c.save();
      c.globalAlpha = ga * 0.25;
      ST(c, SH, ink2, LW(O, 0.7));
      c.restore();
      c.fillStyle = ink;
      c.fill(TK);
      ST(c, GD, ink2, LW(O, 0.5));
      ST(c, ST2, ink, LW(O, 0.55));
      ST(c, G, ink, LW(O, 1.08));

      // Tim Pierce's mandolin, cleanly cleared down-right (zero overlap with lower-right D label!)
      const mx = xr - U * 0.36,
        my = cy + S * 1.24 + rise * 0.5,
        mr = U * 0.34,
        ma = -0.1,
        mc = Math.cos(ma),
        ms = Math.sin(ma),
        M = (u, v) => [mx + u * mc - v * ms, my + u * ms + v * mc],
        MP = NP(),
        MD = NP(),
        MA = NP();
      const mb = [
        ...cub([mr, 0], [mr, -mr * 0.64], [mr * 0.44, -mr * 1.1], [mr * 0.14, -mr * 1.35], 12).map((q) => M(...q)),
        ...cub([-mr * 0.14, -mr * 1.35], [-mr * 0.44, -mr * 1.1], [-mr, -mr * 0.64], [-mr, 0], 12).map((q) => M(...q)),
        ...ell(0, 0, mr, mr * 0.96, 0, 26, PI, 0).map((q) => M(...q)),
      ];
      KO(c, O, mb);
      // subtle curved arch-top shading along right lower rim
      hatch(
        c,
        shape(mb),
        mx - mr * 1.2,
        my - mr * 1.4,
        mr * 2.4,
        mr * 2.5,
        Math.max(2.2, mr * 0.085),
        ma + 0.35,
        (hx, hy) => ok(hx, hy) && hx > mx + mr * 0.36,
        ink2,
        LW(O, 0.4),
      );
      // body purfling border
      const mbIn = mb.map(([qx, qy]) => [mx + (qx - mx) * 0.91, my - mr * 0.18 + (qy - (my - mr * 0.18)) * 0.91]);
      CR(MD, mbIn, ok, true);
      CR(MP, mb, ok, true);
      // tortoiseshell teardrop pickguard right of soundhole
      const pg = [
        ...cub([mr * 0.18, -mr * 0.68], [mr * 0.56, -mr * 0.52], [mr * 0.66, -mr * 0.08], [mr * 0.46, mr * 0.24], 8),
        ...cub([mr * 0.46, mr * 0.24], [mr * 0.32, mr * 0.1], [mr * 0.28, -mr * 0.22], [mr * 0.18, -mr * 0.68], 8).slice(1),
      ].map((q) => M(...q));
      hatch(c, shape(pg), mx - mr, my - mr, mr * 2, mr * 2, Math.max(1.9, mr * 0.06), ma - 0.65, ok, ink2, LW(O, 0.5));
      CR(MP, pg, ok, true);
      // deeply recessed soundhole with double purfling rosette & subtle acc echo ring
      const shPt = M(0, -mr * 0.48),
        shEll = ell(shPt[0], shPt[1], mr * 0.23, mr * 0.23, 0, 22);
      hatch(c, shape(shEll), shPt[0] - mr * 0.25, shPt[1] - mr * 0.25, mr * 0.5, mr * 0.5, Math.max(1.8, mr * 0.055), 0.7, ok, ink, LW(O, 0.42));
      CR(MP, shEll, ok, true);
      CR(MA, ell(shPt[0], shPt[1], mr * 0.285, mr * 0.285, 0, 22), ok, true);
      CR(MD, ell(shPt[0], shPt[1], mr * 0.335, mr * 0.335, 0, 22), ok, true);
      // mandolin neck, frets, bound peghead & 4+4 tuners
      const mn = [
        M(-mr * 0.14, -mr * 1.32),
        M(-mr * 0.115, -mr * 2.1),
        M(mr * 0.115, -mr * 2.1),
        M(mr * 0.14, -mr * 1.32),
      ];
      KO(c, O, mn);
      PL(MP, mn, ok);
      for (let k = 1; k <= 7; k++) {
        const v = -mr * (1.32 + (k / 8) * 0.78);
        L(MD, ...M(-mr * 0.125, v), ...M(mr * 0.125, v), ok);
      }
      const mh = [
        M(-mr * 0.19, -mr * 2.1),
        M(-mr * 0.23, -mr * 2.58),
        M(0, -mr * 2.66),
        M(mr * 0.23, -mr * 2.58),
        M(mr * 0.19, -mr * 2.1),
      ];
      KO(c, O, mh);
      CR(MP, mh, ok, true);
      for (let k = 0; k < 4; k++) {
        const v = -mr * (2.18 + k * 0.11);
        for (const s2 of [-1, 1]) {
          L(MD, ...M(s2 * mr * 0.2, v), ...M(s2 * mr * 0.32, v), ok);
          CR(MP, ell(...M(s2 * mr * 0.35, v), mr * 0.04, mr * 0.025, ma, 8), ok, true);
        }
      }
      // scalloped tailpiece & floating compensated bridge
      const tpPts = [
        M(-mr * 0.22, mr * 0.86),
        M(-mr * 0.12, mr * 0.56),
        M(mr * 0.12, mr * 0.56),
        M(mr * 0.22, mr * 0.86),
      ];
      KO(c, O, tpPts);
      CR(MP, tpPts, ok, true);
      const br = [M(-mr * 0.26, mr * 0.22), M(mr * 0.26, mr * 0.22), M(mr * 0.24, mr * 0.29), M(-mr * 0.24, mr * 0.29)];
      KO(c, O, br);
      PL(MP, br, ok, true);
      for (let k = 0; k < 8; k++) {
        const u = (k - 3.5) * mr * 0.025;
        L(MD, ...M(u * 1.15, mr * 0.56), ...M(u * 1.15, -mr * 2.1), ok);
      }
      ST(c, MD, ink2, LW(O, 0.48));
      ST(c, MA, acc, LW(O, 0.72));
      ST(c, MP, ink, LW(O, 0.96));

      // sweeping 6/8 staff with hand-drawn treble clef, exact aligned beams & slurs
      const sx0 = Math.max(O.r.x + O.r.w + U * 0.2, nx - U * 2.38),
        sx1 = nx - U * 0.18,
        gp = Math.max(3.6, U * 0.062),
        syf = (x) => cy - S * 0.64 + Math.sin(((x - sx0) / U) * 1.15 - p * 0.6) * U * 0.085,
        se = sx0 + (sx1 - sx0) * sm(a * 1.3);
      const SF = NP();
      for (let l = -2; l <= 2; l++) {
        const pts = [];
        for (let x = sx0; x <= se; x += 4) pts.push([x, syf(x) + l * gp]);
        CR(SF, pts, ok);
      }
      ST(c, SF, ink, LW(O, 0.58));
      if (a > 0.35) {
        c.save();
        c.globalAlpha = ga * sm(a * 2 - 0.7);
        // opening & closing barlines
        const BL = NP();
        L(BL, sx0, syf(sx0) - 2 * gp, sx0, syf(sx0) + 2 * gp, ok);
        if (se > sx1 - U * 0.1) L(BL, sx1, syf(sx1) - 2 * gp, sx1, syf(sx1) + 2 * gp, ok);
        // stylized hand-drawn treble clef
        const cxC = sx0 + gp * 1.45,
          cyC = syf(cxC);
        const CLF = [
          ...cub([cxC - gp * 0.35, cyC + gp * 2.9], [cxC + gp * 0.45, cyC + gp * 2.95], [cxC + gp * 0.5, cyC + gp * 2.0], [cxC + gp * 0.18, cyC - gp * 2.9], 10),
          ...cub([cxC + gp * 0.18, cyC - gp * 2.9], [cxC + gp * 0.85, cyC - gp * 2.6], [cxC + gp * 0.72, cyC - gp * 1.1], [cxC - gp * 0.28, cyC - gp * 0.2], 10).slice(1),
          ...cub([cxC - gp * 0.28, cyC - gp * 0.2], [cxC - gp * 0.9, cyC + gp * 0.45], [cxC - gp * 0.45, cyC + gp * 1.55], [cxC + gp * 0.32, cyC + gp * 1.4], 9).slice(1),
          ...cub([cxC + gp * 0.32, cyC + gp * 1.4], [cxC + gp * 0.82, cyC + gp * 1.2], [cxC + gp * 0.7, cyC + gp * 0.35], [cxC + gp * 0.1, cyC + gp * 0.45], 7).slice(1),
        ];
        CR(BL, CLF, ok);
        ST(c, BL, ink, LW(O, 0.88));
        // 6/8 time signature
        const tx0 = sx0 + gp * 3.4;
        txt(c, O, '6', tx0, syf(tx0) - gp * 0.98, gp * 2.35, ink);
        txt(c, O, '8', tx0, syf(tx0) + gp * 0.98, gp * 2.35, ink);
        // 2 compound-duple groups of 3 beamed eighth notes with exact stem-tip beams
        const NF = NP(),
          NA = NP(),
          NS = NP(),
          BM = NP(),
          SLR = NP();
        for (let g = 0; g < 2; g++) {
          const tips = [],
            heads = [];
          for (let q = 0; q < 3; q++) {
            const x = sx0 + (sx1 - sx0) * (0.31 + g * 0.34 + q * 0.1);
            if (x > se - gp * 0.4) continue;
            const y = syf(x) + gp * (1 - q) * 0.5 + gp * 0.45;
            if (!ok(x, y, gp)) continue;
            const hx = x + gp * 0.56,
              hyTip = syf(x) - gp * 2.6 - q * gp * 0.28;
            (g === 0 && q === 0 ? NA : NF).addPath(shape(ell(x, y, gp * 0.62, gp * 0.42, -0.32, 12)));
            L(NS, hx, y, hx, hyTip, ok);
            tips.push([hx, hyTip]);
            heads.push([x, y]);
          }
          if (tips.length >= 2) {
            const tA = tips[0],
              tB = tips[tips.length - 1];
            BM.moveTo(tA[0], tA[1]);
            BM.lineTo(tB[0], tB[1]);
            BM.lineTo(tB[0], tB[1] + gp * 0.46);
            BM.lineTo(tA[0], tA[1] + gp * 0.46);
            BM.closePath();
            const hA = heads[0],
              hB = heads[heads.length - 1];
            CR(SLR, quad([hA[0], hA[1] + gp * 0.9], [(hA[0] + hB[0]) / 2, (hA[1] + hB[1]) / 2 + gp * 1.9], [hB[0], hB[1] + gp * 0.9], 10), ok);
          }
        }
        c.fillStyle = ink;
        c.fill(NF);
        c.fill(BM);
        c.fillStyle = acc;
        c.fill(NA);
        ST(c, NS, ink, LW(O, 0.95));
        ST(c, SLR, ink2, LW(O, 0.62));
        c.restore();
      }
      c.restore();
    },
  });

  /* ---------------- instruments shared by several songs ---------------- */
  // acoustic guitar leaning at angle ang (0 = upright), base of body at (x,y), total length len
  function guitar(c, O, P, PD, x, y, len, ang, ok) {
    const U0 = Math.min(O.S * 0.95, O.w * 0.2);
    const bl = len * 0.5,
      ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + u * ca + v * sa, y + u * sa - v * ca];
    const hw = (t) =>
      Math.max(Math.sqrt(Math.max(0, 0.132 - (t - 0.3) ** 2)), Math.sqrt(Math.max(0, 0.075 - (t - 0.76) ** 2)));
    const Lp = [],
      Rp = [],
      Rside = [];
    for (let k = 0; k <= 40; k++) {
      const t = -0.06 + (k / 40) * 1.09,
        wv = hw(t) * bl;
      Lp.push(T(-wv, t * bl));
      Rp.push(T(wv, t * bl));
      Rside.push(T(wv + bl * 0.055, t * bl - bl * 0.015));
    }
    const out = Lp.concat(Rp.slice().reverse());
    // visible wooden side rim depth
    const sidePoly = Rp.concat(Rside.slice().reverse());
    KO(c, O, sidePoly);
    hatch(
      c,
      shape(sidePoly),
      x - bl * 0.5,
      y - bl * 1.1,
      bl * 1.2,
      bl * 1.3,
      Math.max(2, len * 0.014),
      ang + 0.55,
      ok,
      O.ink2,
      LW(O, 0.42),
    );
    CR(P, Rside, ok);
    // top soundboard
    KO(c, O, out);
    // subtle spruce body edge shading on lower right
    hatch(
      c,
      shape(out),
      x - bl * 0.45,
      y - bl * 1.1,
      bl * 1.1,
      bl * 1.2,
      Math.max(2.2, len * 0.017),
      ang,
      (hx, hy) => ok(hx, hy) && (hx - x) * ca + (hy - y) * sa > bl * 0.18,
      O.ink2,
      LW(O, 0.36),
    );
    CR(P, out, ok, true);
    // tortoiseshell teardrop pickguard
    const pg = [
      ...cub([bl * 0.09, bl * 0.72], [bl * 0.24, bl * 0.66], [bl * 0.25, bl * 0.42], [bl * 0.14, bl * 0.36], 6),
      ...cub([bl * 0.14, bl * 0.36], [bl * 0.1, bl * 0.44], [bl * 0.09, bl * 0.56], [bl * 0.09, bl * 0.72], 5).slice(1),
    ].map((q) => T(...q));
    hatch(c, shape(pg), x - bl * 0.4, y - bl, bl, bl * 1.1, Math.max(1.8, len * 0.012), ang - 0.6, ok, O.ink2, LW(O, 0.46));
    CR(PD, pg, ok, true);
    // soundhole with dark interior hatching & double purfling rosette
    const shPt = T(0, bl * 0.7),
      shEll = ell(shPt[0], shPt[1], bl * 0.105, bl * 0.105, 0, 20);
    hatch(c, shape(shEll), shPt[0] - bl * 0.12, shPt[1] - bl * 0.12, bl * 0.24, bl * 0.24, Math.max(1.8, len * 0.01), 0.75, ok, O.ink, LW(O, 0.42));
    CR(P, shEll, ok, true);
    CR(PD, ell(shPt[0], shPt[1], bl * 0.132, bl * 0.132, 0, 20), ok, true);
    // bridge, saddle & pins
    const br = [
      T(-bl * 0.15, bl * 0.24),
      T(bl * 0.15, bl * 0.24),
      T(bl * 0.135, bl * 0.3),
      T(-bl * 0.135, bl * 0.3),
    ];
    KO(c, O, br);
    PL(P, br, ok, true);
    L(PD, ...T(-bl * 0.11, bl * 0.28), ...T(bl * 0.11, bl * 0.28), ok);
    // neck, fretboard & sculpted headstock
    const nk = [
      T(-len * 0.023, bl * 0.99),
      T(-len * 0.019, len * 0.86),
      T(len * 0.019, len * 0.86),
      T(len * 0.023, bl * 0.99),
    ];
    KO(c, O, nk);
    PL(P, nk, ok);
    const hd = [
      T(-len * 0.027, len * 0.86),
      T(-len * 0.036, len * 0.99),
      T(0, len * 1.005),
      T(len * 0.036, len * 0.99),
      T(len * 0.027, len * 0.86),
    ];
    KO(c, O, hd);
    CR(P, hd, ok, true);
    // strings & frets
    for (let k = 0; k < (len > U0 * 0.9 ? 6 : 4); k++) {
      const nn = len > U0 * 0.9 ? 6 : 4,
        u = ((k - (nn - 1) / 2) * len * 0.034) / nn;
      L(PD, ...T(u, bl * 0.27), ...T(u * 0.6, len * 0.86), ok);
    }
    for (let k = 1; k < 10; k++) {
      const v = bl + ((len * 0.86 - bl) * (1 - Math.pow(0.86, k))) / (1 - Math.pow(0.86, 10));
      L(PD, ...T(-len * 0.021, v), ...T(len * 0.021, v), ok);
    }
    for (let k = 0; k < 3; k++)
      for (const sd of [-1, 1]) {
        const v = len * (0.885 + k * 0.036);
        L(P, ...T(sd * len * 0.035, v), ...T(sd * len * 0.056, v), ok);
        CR(P, ell(...T(sd * len * 0.06, v), len * 0.008, len * 0.005, ang, 8), ok, true);
      }
    return T;
  }
  // a guitar stand: sturdy A-frame with rubber feet & grounded shadow
  function gStand(P, x, y, s, ok) {
    L(P, x - s * 0.29, y, x, y - s * 0.52, ok);
    L(P, x - s * 0.26, y, x, y - s * 0.49, ok);
    L(P, x + s * 0.29, y, x, y - s * 0.52, ok);
    L(P, x + s * 0.26, y, x, y - s * 0.49, ok);
    L(P, x - s * 0.27, y - s * 0.08, x + s * 0.27, y - s * 0.08, ok);
    L(P, x, y - s * 0.52, x, y - s * 1.24, ok);
    // rubber foot tips
    for (const sd of [-1, 1])
      CR(P, ell(x + sd * s * 0.28, y, s * 0.04, s * 0.018, 0, 8), ok, true);
  }
  // a pair of bongos (smaller macho left, larger hembra right) grounded cleanly on floor
  function bongos(c, O, P, PD, x, y, r, ok) {
    const D = [
      [x - r * 1.12, r * 0.84],
      [x + r * 1.05, r],
    ];
    for (const [cx, rr] of D) {
      const hgt = r * 1.26,
        bt = rr * 0.78,
        top = ell(cx, y, rr, rr * 0.31, 0, 28),
        sh = [
          [cx - rr, y],
          [cx - bt, y + hgt],
          [cx + bt, y + hgt],
          [cx + rr, y],
        ];
      KO(c, O, sh.concat(ell(cx, y + hgt, bt, bt * 0.28, 0, 18, 0, PI)));
      KO(c, O, top);
      // wood stave curves & right shadow hatching
      hatch(
        c,
        shape(sh.concat(ell(cx, y + hgt, bt, bt * 0.28, 0, 14, 0, PI))),
        cx - rr,
        y,
        rr * 2,
        hgt + bt * 0.3,
        Math.max(2, rr * 0.14),
        PI / 2,
        (px, py) => ok(px, py) && px > cx + rr * 0.15,
        O.ink2,
        LW(O, 0.44),
      );
      PL(P, sh, ok);
      CR(P, ell(cx, y + hgt, bt, bt * 0.28, 0, 20, 0, PI), ok);
      CR(P, top, ok, true);
      // steel comfort-curve rim hoop
      CR(P, ell(cx, y + rr * 0.08, rr * 1.02, rr * 0.32, 0, 24, 0, PI), ok);
      CR(PD, ell(cx, y + rr * 0.16, rr * 1.01, rr * 0.31, 0, 24, 0, PI), ok);
      // subtle rawhide drumhead toning
      CR(PD, ell(cx, y, rr * 0.84, rr * 0.24, 0, 20), ok, true);
      // tension lugs & tuning hooks
      for (let k = 0; k < 4; k++) {
        const t = (k + 0.5) / 4,
          u = Math.cos(PI - t * PI),
          xx = cx + u * rr * 0.98,
          yy = y + Math.sin(t * PI) * rr * 0.3;
        L(PD, xx, yy + rr * 0.08, cx + u * bt * 0.98, y + hgt * 0.82 + Math.sin(t * PI) * bt * 0.24, ok);
        L(P, xx - rr * 0.06, yy + rr * 0.16, xx + rr * 0.06, yy + rr * 0.16, ok);
      }
    }
    const bk = [
      [x - r * 0.32, y + r * 0.34],
      [x + r * 0.08, y + r * 0.34],
      [x + r * 0.08, y + r * 0.78],
      [x - r * 0.32, y + r * 0.78],
    ];
    KO(c, O, bk);
    PL(P, bk, ok, true);
  }
  // front-view drum kit standing on the floor at y; s = bass drum diameter

  /* =============================== COME DOWNSTAIRS AND SAY HELLO =============================== */
  // the title's staircase: a closed door at the top with light under it; below, the trio's set: two acoustic guitars and the bongos
  K.register('comedownstairs', {
    id: 'stairs',
    label: 'Downstairs',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, h } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.save();
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const yL = cy - S * 0.8,
        yF = cy + S * 0.95 + rise * 0.4,
        lx = xr - U * 0.95 + d * U * 0.05,
        xf = lx - U * 3.1,
        n = 13,
        run = (lx - xf) / n,
        rs = (yF - yL) / n,
        show = sm(a * 1.3);
      const P = NP(),
        PD = NP(),
        SH = NP();

      // under-stair alcove wall shadow (strictly bounded ABOVE yF, zero overhang bug!)
      const underWall = [
        [xf + U * 0.25, yF],
        [lx, yL + U * 0.22],
        [xr + U * 0.28, yL + U * 0.22],
        [xr + U * 0.28, yF],
      ];
      hatch(
        c,
        shape(underWall),
        xf,
        yL,
        xr - xf + U * 0.3,
        yF - yL,
        Math.max(2.6, U * 0.036),
        PI / 2,
        (hx, hy) => ok(hx, hy) && hy < yL + U * 0.5 + (yF - yL) * 0.28 * ((hx - xf) / (xr - xf + U * 0.25)),
        ink2,
        LW(O, 0.34),
      );
      // subtle baseboard skirting along back wall under landing
      L(PD, xf + U * 0.25, yF - U * 0.14, xr + U * 0.3, yF - U * 0.14, ok);
      L(PD, xf + U * 0.25, yF - U * 0.16, xr + U * 0.3, yF - U * 0.16, ok);

      // landing slab & molded edge
      L(P, lx, yL, xr + U * 0.3, yL, ok);
      L(P, lx, yL + U * 0.055, xr + U * 0.3, yL + U * 0.055, ok);
      L(PD, lx, yL + U * 0.22, xr + U * 0.3, yL + U * 0.22, ok);
      hatch(
        c,
        shape([
          [lx, yL + U * 0.055],
          [xr + U * 0.3, yL + U * 0.055],
          [xr + U * 0.3, yL + U * 0.22],
          [lx, yL + U * 0.22],
        ]),
        lx,
        yL,
        xr - lx + U * 0.3,
        U * 0.25,
        Math.max(2.5, U * 0.032),
        0,
        ok,
        ink2,
        LW(O, 0.35),
      );

      // recessed paneled upstairs door with architrave, hinges, brass knob & warm light spill
      const dx0 = lx + U * 0.17,
        dw = U * 0.54,
        dt = yL - U * 0.96,
        door = [
          [dx0, yL],
          [dx0, dt],
          [dx0 + dw, dt],
          [dx0 + dw, yL],
        ];
      KO(c, O, door);
      // outer architrave molding with corner miter lines
      const cw = U * 0.06;
      PL(
        P,
        [
          [dx0 - cw, yL],
          [dx0 - cw, dt - cw],
          [dx0 + dw + cw, dt - cw],
          [dx0 + dw + cw, yL],
        ],
        ok,
      );
      L(PD, dx0 - cw, dt - cw, dx0, dt, ok);
      L(PD, dx0 + dw + cw, dt - cw, dx0 + dw, dt, ok);
      PL(P, door, ok);
      // beveled recessed door panels
      for (const [py, ph] of [
        [dt + U * 0.085, U * 0.35],
        [dt + U * 0.505, U * 0.355],
      ]) {
        const px1 = dx0 + U * 0.075,
          px2 = dx0 + dw - U * 0.075;
        PL(
          P,
          [
            [px1, py],
            [px2, py],
            [px2, py + ph],
            [px1, py + ph],
          ],
          ok,
          true,
        );
        const bi = U * 0.025;
        PL(
          PD,
          [
            [px1 + bi, py + bi],
            [px2 - bi, py + bi],
            [px2 - bi, py + ph - bi],
            [px1 + bi, py + ph - bi],
          ],
          ok,
          true,
        );
        // subtle upper bevel shadow
        L(PD, px1 + bi, py + bi * 1.4, px2 - bi, py + bi * 1.4, ok);
      }
      // hinges on left jamb
      for (const hy of [dt + U * 0.2, dt + U * 0.72])
        L(P, dx0 - U * 0.006, hy - U * 0.032, dx0 - U * 0.006, hy + U * 0.032, ok);
      // brass doorknob & escutcheon plate + keyhole
      const knx = dx0 + dw - U * 0.09,
        kny = dt + U * 0.49;
      PL(
        PD,
        [
          [knx - U * 0.022, kny - U * 0.038],
          [knx + U * 0.022, kny - U * 0.038],
          [knx + U * 0.022, kny + U * 0.056],
          [knx - U * 0.022, kny + U * 0.056],
        ],
        ok,
        true,
      );
      CR(P, ell(knx, kny, U * 0.024, U * 0.024, 0, 12), ok, true);
      // warm glowing light spill fanning softly out under the door
      if (ok(dx0 + dw / 2, yL - U * 0.02, U * 0.06)) {
        const spill = [
          [dx0 + U * 0.015, yL - U * 0.022],
          [dx0 + dw - U * 0.015, yL - U * 0.022],
          [dx0 + dw + U * 0.14, yL + U * 0.052],
          [dx0 - U * 0.16, yL + U * 0.052],
        ];
        c.save();
        c.globalAlpha = ga * 0.34;
        c.fillStyle = acc;
        c.fill(shape(spill));
        c.restore();
        c.fillStyle = acc;
        c.fillRect(dx0 + U * 0.015, yL - U * 0.024, dw - U * 0.03, U * 0.024);
        // crisp bright slit glow
        c.save();
        c.globalAlpha = ga * 0.85;
        c.fillStyle = acc2;
        c.fillRect(dx0 + U * 0.04, yL - U * 0.016, dw - U * 0.08, U * 0.011);
        c.restore();
      }

      // staircase: treads with bullnose overhangs, shaded risers, clipped stringer
      const steps = Math.round(n * show),
        prof = [[lx, yL]],
        nosing = run * 0.13;
      for (let k = 0; k < steps; k++) {
        const x = lx - k * run,
          y = yL + k * rs;
        // riser drop
        prof.push([x, y + rs]);
        // subtle riser shadow hatching
        L(PD, x - run * 0.08, y + rs * 0.2, x - run * 0.08, y + rs * 0.9, ok);
        // projecting tread nosing lip
        prof.push([x - run - nosing, y + rs]);
        L(PD, x - run - nosing, y + rs + U * 0.018, x - run * 0.02, y + rs + U * 0.018, ok);
        prof.push([x - run, y + rs]);
      }
      PL(P, prof, ok);
      if (steps > 0) {
        const ex = lx - steps * run,
          ey = yL + steps * rs;
        // diagonal soffit / stringer fascia clipped cleanly at floor line yF!
        const slope = (ey - yL) / Math.min(-1, ex - lx),
          xHit = Math.max(xf, lx + (yF - (yL + U * 0.22)) / slope);
        if (steps === n) {
          L(P, lx, yL + U * 0.22, xHit, yF, ok);
          L(PD, lx, yL + U * 0.15, xHit - U * 0.09, yF, ok);
          // solid triangular fascia wall end clipped cleanly at yF
          L(P, xHit, yF, xf, yF, ok);
        } else {
          const botY = Math.min(yF, ey + U * 0.22);
          L(P, lx, yL + U * 0.22, ex + U * 0.22, botY, ok);
          L(P, ex + U * 0.22, botY, ex + U * 0.22, yF, ok);
        }
        // handrail (molded double-profile), subtle warm top echo & turned balusters
        const hr = U * 0.56;
        L(P, lx, yL - hr, ex, ey - hr, ok);
        L(P, lx, yL - hr + U * 0.042, ex, ey - hr + U * 0.042, ok);
        L(PD, lx, yL - hr + U * 0.02, ex, ey - hr + U * 0.02, ok);
        for (let k = 0; k < steps; k++) {
          for (const f of [0.28, 0.74]) {
            const bx = lx - (k + f) * run,
              yt = yL + (k + f) * rs - hr + U * 0.042,
              yb2 = yL + (k + 1) * rs,
              ym = (yt + yb2) * 0.5;
            L(PD, bx - U * 0.008, yt, bx - U * 0.008, yb2, ok);
            L(PD, bx + U * 0.008, yt, bx + U * 0.008, yb2, ok);
            // small turned collar ring
            L(P, bx - U * 0.014, ym, bx + U * 0.014, ym, ok);
          }
        }
        if (steps === n) {
          // turned Victorian newel post grounded firmly on yF with plinth & acorn finial
          const nx = xf,
            nt = yF - hr - U * 0.2;
          PL(
            P,
            [
              [nx - U * 0.075, yF],
              [nx - U * 0.075, yF - U * 0.14],
              [nx - U * 0.056, yF - U * 0.16],
              [nx - U * 0.056, nt + U * 0.04],
              [nx - U * 0.072, nt],
              [nx + U * 0.072, nt],
              [nx + U * 0.056, nt + U * 0.04],
              [nx + U * 0.056, yF - U * 0.16],
              [nx + U * 0.075, yF - U * 0.14],
              [nx + U * 0.075, yF],
            ],
            ok,
            true,
          );
          L(PD, nx - U * 0.05, yF - U * 0.15, nx + U * 0.05, yF - U * 0.15, ok);
          L(PD, nx - U * 0.05, nt + U * 0.045, nx + U * 0.05, nt + U * 0.045, ok);
          // acorn finial
          const fin = [
            ...cub([nx - U * 0.055, nt], [nx - U * 0.068, nt - U * 0.08], [nx - U * 0.03, nt - U * 0.14], [nx, nt - U * 0.17], 6),
            ...cub([nx, nt - U * 0.17], [nx + U * 0.03, nt - U * 0.14], [nx + U * 0.068, nt - U * 0.08], [nx + U * 0.055, nt], 6).slice(1),
          ];
          KO(c, O, fin);
          CR(P, fin, ok, true);
        }
      }

      // floorboards & grounded contact shadows
      L(P, xf - U * 0.18, yF, xr + U * 0.3, yF, ok);
      for (let k = 0; k < 12; k++) {
        const x = xf - U * 0.08 + (k * (xr - xf + U * 0.36)) / 11;
        L(PD, x, yF, x - U * 0.1, yF + U * 0.12, ok);
      }

      // under the stair: two guitars on stands & grounded bongos with contact shadows
      const ga2 = sm(a * 1.5 - 0.35);
      if (ga2 > 0.02) {
        c.save();
        c.globalAlpha = ga * ga2;
        const GP = NP(),
          GD = NP(),
          gl = U * 1.08,
          g1x = xr - U * 1.5,
          g2x = xr - U * 0.85,
          bgx = xr - U * 2.3;
        // crisp floor contact shadows beneath all three instruments
        for (const [sx2, rx2] of [
          [g1x, U * 0.24],
          [g2x, U * 0.23],
          [bgx, U * 0.28],
          [xf, U * 0.1],
        ]) {
          const cs = ell(sx2 + U * 0.02, yF + U * 0.018, rx2, U * 0.028, 0, 16);
          hatch(c, shape(cs), sx2 - rx2, yF - U * 0.02, rx2 * 2.2, U * 0.08, Math.max(1.8, U * 0.02), 0.15, ok, ink2, LW(O, 0.48));
        }
        gStand(GP, g1x, yF, U * 0.42, ok);
        gStand(GP, g2x, yF, U * 0.42, ok);
        guitar(c, O, GP, GD, g1x + U * 0.01, yF - U * 0.06, gl, -0.11, ok);
        guitar(c, O, GP, GD, g2x, yF - U * 0.06, gl * 0.96, 0.095, ok);
        bongos(c, O, GP, GD, bgx, yF - U * 0.185, U * 0.135, ok);
        ST(c, GD, ink2, LW(O, 0.5));
        ST(c, GP, ink, LW(O, 0.9));
        c.restore();
      }
      ST(c, SH, ink2, LW(O, 0.4));
      ST(c, PD, ink2, LW(O, 0.56));
      ST(c, P, ink, LW(O, 1.04));
      c.restore();
    },
  });

  // the song's two halves: bare-hand bongos alone, then the kit comes in; a pulse that swells across 5:16

  /* =============================== SHE'S ALWAYS A WOMAN =============================== */
  // vintage laced boxing glove hanging cuff-up; x,y = top of cuff; s = length; f = 1 thumb right, -1 left
  function glove(f, x, y, s) {
    const Q = (u, v) => [x + f * u * s, y + v * s];
    return [
      Q(-0.23, 0),
      Q(0.23, 0),
      Q(0.21, 0.34),
      ...cub(Q(0.21, 0.34), Q(0.49, 0.38), Q(0.58, 0.8), Q(0.22, 0.99), 12).slice(1),
      ...cub(Q(0.22, 0.99), Q(-0.06, 1.09), Q(-0.37, 0.94), Q(-0.35, 0.66), 12).slice(1),
      ...cub(Q(-0.35, 0.66), Q(-0.48, 0.57), Q(-0.41, 0.38), Q(-0.21, 0.34), 10).slice(1),
    ];
  }
  // The Stranger's cover, without the man: the bed, the white mask lying on it, the boxing gloves on the wall
  K.register('alwaysawoman', {
    id: 'stranger',
    label: 'The Stranger',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.save();
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const yF = cy + S * 0.95 + rise * 0.5,
        bx1 = xr - U * 0.2,
        bx0 = bx1 - U * 2.6 + d * U * 0.05,
        mt = yF - U * 0.56,
        mth = U * 0.23,
        P = NP(),
        PD = NP();

      // wall: soft atmospheric raking evening light behind bed & gloves (clean fade, no sharp swooping wedge)
      const wall = [
        [bx0 - U * 1.15, cy - S * 1.2],
        [xr + U * 0.3, cy - S * 1.2],
        [xr + U * 0.3, yF],
        [bx0 - U * 1.15, yF],
      ];
      c.save();
      c.clip(shape(wall));
      const WH = NP();
      for (let x = bx0 - U * 0.6; x < xr + U * 0.3; x += Math.max(3.2, U * 0.044)) {
        const t = cl((x - (bx0 - U * 0.5)) / (xr - bx0 + U * 0.7), 0, 1),
          topY = cy - S * 1.18 + (1 - t * t) * S * 1.4;
        L(WH, x + U * 0.14, topY, x - U * 0.18, yF, ok);
      }
      c.globalAlpha = ga * 0.32;
      ST(c, WH, ink2, LW(O, 0.38));
      c.restore();

      // baseboard molding & wooden floor with shadow underneath the bed
      L(PD, bx0 - U * 1.15, yF - U * 0.13, xr + U * 0.3, yF - U * 0.13, ok);
      L(PD, bx0 - U * 1.15, yF - U * 0.15, xr + U * 0.3, yF - U * 0.15, ok);
      L(P, bx0 - U * 1.15, yF, xr + U * 0.3, yF, ok);
      for (let k = 0; k < 11; k++) {
        const x = bx0 - U * 1.05 + k * U * 0.42;
        L(PD, x, yF, x - U * 0.22, yF + U * 0.24, ok);
      }
      // deep shadow beneath the bed frame
      const bedSh = [
        [bx0 + U * 0.06, mt + mth],
        [bx1 - U * 0.12, mt + mth],
        [bx1 - U * 0.12, yF],
        [bx0 + U * 0.06, yF],
      ];
      hatch(c, shape(bedSh), bx0, mt + mth, bx1 - bx0, yF - (mt + mth), Math.max(2.6, U * 0.032), -0.35, ok, ink2, LW(O, 0.42));

      // paneled wooden headboard (right) with turned finial cap
      const hb = [
        [bx1 - U * 0.13, yF],
        [bx1 - U * 0.13, mt - U * 0.72],
        [bx1 - U * 0.09, mt - U * 0.79],
        [bx1 + U * 0.03, mt - U * 0.79],
        [bx1 + U * 0.07, mt - U * 0.72],
        [bx1 + U * 0.07, yF],
      ];
      KO(c, O, hb);
      PL(P, hb, ok, true);
      PL(
        PD,
        [
          [bx1 - U * 0.08, mt - U * 0.66],
          [bx1 + U * 0.02, mt - U * 0.66],
          [bx1 + U * 0.02, mt + U * 0.08],
          [bx1 - U * 0.08, mt + U * 0.08],
        ],
        ok,
        true,
      );
      hatch(c, shape(hb), bx1 - U * 0.13, mt - U * 0.8, U * 0.2, yF - mt + U * 0.8, Math.max(2.2, U * 0.028), PI / 2, (hx, hy) => ok(hx, hy) && hx > bx1 - U * 0.03, ink2, LW(O, 0.42));
      CR(P, ell(bx1 - U * 0.03, mt - U * 0.835, U * 0.048, U * 0.048, 0, 12), ok, true);

      // paneled low footboard (left) with rounded cap & depth
      const fb = [
        [bx0 - U * 0.05, yF],
        [bx0 - U * 0.05, mt - U * 0.2],
        [bx0 - U * 0.01, mt - U * 0.24],
        [bx0 + U * 0.06, mt - U * 0.24],
        [bx0 + U * 0.09, mt - U * 0.2],
        [bx0 + U * 0.09, yF],
      ];
      KO(c, O, fb);
      PL(P, fb, ok, true);
      PL(
        PD,
        [
          [bx0 - U * 0.01, mt - U * 0.12],
          [bx0 + U * 0.05, mt - U * 0.12],
          [bx0 + U * 0.05, yF - U * 0.14],
          [bx0 - U * 0.01, yF - U * 0.14],
        ],
        ok,
        true,
      );
      hatch(c, shape(fb), bx0 - U * 0.05, mt - U * 0.25, U * 0.15, yF - mt + U * 0.25, Math.max(2.2, U * 0.028), PI / 2, (hx, hy) => ok(hx, hy) && hx > bx0 + U * 0.02, ink2, LW(O, 0.42));

      // wooden bedframe side rail & legs
      L(P, bx0 + U * 0.09, mt + mth + U * 0.075, bx1 - U * 0.13, mt + mth + U * 0.075, ok);
      L(PD, bx0 + U * 0.09, mt + mth + U * 0.035, bx1 - U * 0.13, mt + mth + U * 0.035, ok);

      // mattress, piped seams & rumpled sheet
      const top = [];
      for (let k = 0; k <= 34; k++) {
        const t = k / 34,
          x = bx0 + U * 0.09 + t * (bx1 - bx0 - U * 0.22);
        top.push([x, mt - Math.sin(t * 8.5 + 1.1) * U * 0.022 - Math.sin(t * 3.1) * U * 0.022]);
      }
      const mat = top.concat([
        [bx1 - U * 0.13, mt + mth],
        [bx0 + U * 0.09, mt + mth],
      ]);
      KO(c, O, mat);
      CR(P, top, ok);
      L(P, bx0 + U * 0.09, mt + mth, bx1 - U * 0.13, mt + mth, ok);
      L(PD, bx0 + U * 0.09, mt + mth - U * 0.026, bx1 - U * 0.13, mt + mth - U * 0.026, ok);
      // mattress ticking stripe hints
      for (let k = 1; k < 11; k++) {
        const x = bx0 + U * 0.12 + k * U * 0.21;
        if (x > bx1 - U * 0.18) break;
        L(PD, x, mt + U * 0.06, x - U * 0.03, mt + mth - U * 0.035, ok);
      }

      // draped wool blanket with turned sheet cuff & soft shaded fabric folds
      const blX0 = bx0 + U * 0.11,
        blX1 = bx0 + U * 1.62,
        blTop = [];
      for (let k = 0; k <= 26; k++) {
        const t = k / 26;
        blTop.push([blX0 + t * (blX1 - blX0), mt + U * 0.028 + Math.sin(t * 15 + 0.4) * U * 0.022]);
      }
      const blBot = [];
      for (let k = 26; k >= 0; k--) {
        const t = k / 26;
        blBot.push([blX0 + t * (blX1 - blX0), mt + U * 0.44 + Math.sin(t * 15 + 0.8) * U * 0.034 - Math.sin(PI * t) * U * 0.025]);
      }
      const blk = blTop.concat(blBot);
      KO(c, O, blk);
      // fold valley hatching giving sculptural cloth drape
      const foldXs = [0.16, 0.34, 0.56, 0.78];
      for (const ft of foldXs) {
        const fx0 = blX0 + ft * (blX1 - blX0);
        hatch(
          c,
          shape(blk),
          fx0 - U * 0.06,
          mt,
          U * 0.14,
          U * 0.52,
          Math.max(2.2, U * 0.028),
          PI / 2 - 0.14,
          ok,
          ink2,
          LW(O, 0.38),
        );
        CR(PD, cub([fx0, mt + U * 0.05], [fx0 + U * 0.02, mt + U * 0.2], [fx0 - U * 0.025, mt + U * 0.34], [fx0 + U * 0.01, mt + U * 0.44], 8), ok);
      }
      CR(P, blk, ok, true);
      // soft sheet creases on the right uncovered mattress
      for (let k = 0; k < 4; k++) {
        const t = 0.56 + k * 0.09,
          x = bx0 + t * (bx1 - bx0);
        CR(PD, quad([x, mt - U * 0.006], [x + U * 0.11, mt + U * 0.04], [x + U * 0.25, mt - U * 0.008], 8), ok);
      }

      // plush indented pillow against the headboard
      const pw = U * 0.58,
        pl = bx1 - U * 0.15 - pw,
        pil = [
          ...cub([pl, mt], [pl - U * 0.06, mt - U * 0.2], [pl + pw * 0.28, mt - U * 0.27], [pl + pw * 0.56, mt - U * 0.21], 10),
          ...cub([pl + pw * 0.56, mt - U * 0.21], [pl + pw * 0.96, mt - U * 0.2], [pl + pw + U * 0.05, mt - U * 0.06], [pl + pw, mt], 10).slice(1),
        ];
      KO(c, O, pil);
      hatch(c, shape(pil), pl, mt - U * 0.28, pw, U * 0.3, Math.max(2.3, U * 0.03), 0.35, (hx, hy) => ok(hx, hy) && hy > mt - U * 0.09, ink2, LW(O, 0.36));
      CR(P, pil, ok, true);
      CR(PD, quad([pl + pw * 0.18, mt - U * 0.12], [pl + pw * 0.48, mt - U * 0.18], [pl + pw * 0.8, mt - U * 0.1], 10), ok);

      // the white porcelain mask from The Stranger resting serenely on the bed near the pillow
      const ma = sm(a * 1.4 - 0.2),
        mx = bx0 + U * 1.08,
        my = mt - U * 0.035,
        mr = U * 0.31 * ma,
        rot = -1.16;
      if (mr > 2 && ok(mx, my, mr * 0.9)) {
        const ca = Math.cos(rot),
          sa = Math.sin(rot),
          M = (u, v) => [mx + u * ca - v * sa, my + (u * sa + v * ca) * 0.68];
        // graceful porcelain mask contour (wider brow, tapered jawline & chin)
        const face = [];
        for (let k = 0; k <= 44; k++) {
          const t = (k / 44) * TAU,
            jaw = 1 - 0.28 * Math.pow(Math.max(0, Math.sin(t)), 1.3),
            u = Math.cos(t) * mr * 0.72 * jaw,
            v = Math.sin(t) * mr;
          face.push(M(u, v));
        }
        // soft grounded contact shadow on sheet beneath the mask
        const mSh = face.map(([qx, qy]) => [qx + U * 0.025, qy + U * 0.048]);
        hatch(c, shape(mSh), mx - mr * 1.1, my - mr * 0.8, mr * 2.2, mr * 1.6, Math.max(2, U * 0.024), 0.15, ok, ink2, LW(O, 0.45));
        // thin porcelain shell edge rim
        const mRim = face.map(([qx, qy]) => [qx + U * 0.01, qy + U * 0.018]);
        KO(c, O, mRim);
        const MK = NP();
        CR(MK, mRim, ok, true);
        // porcelain halo fill (stays luminous white on BOTH cream and dark blue paper themes!)
        c.fillStyle = O.halo;
        c.fill(shape(face));
        // subtle tonal cheek modeling on lower half of curved mask
        hatch(c, shape(face), mx - mr, my - mr, mr * 2, mr * 2, Math.max(2.1, U * 0.026), rot + 0.3, (hx, hy) => ok(hx, hy) && hy > my + mr * 0.1, ink2, LW(O, 0.34));
        CR(MK, face, ok, true);
        // hollow almond eye openings (classic serene mask expression)
        const eye = (sx) => {
          const e = [];
          for (let k = 0; k <= 16; k++) {
            const t = (k / 16) * TAU;
            e.push(
              M(
                sx * mr * 0.28 + Math.cos(t) * mr * 0.155,
                -mr * 0.17 + Math.sin(t) * mr * 0.062 * (Math.sin(t) > 0 ? 1.15 : 0.82),
              ),
            );
          }
          return e;
        };
        c.fillStyle = ink;
        c.fill(shape(eye(-1)));
        c.fill(shape(eye(1)));
        // delicate sculpted brows, straight nose ridge & calm closed mouth
        CR(MK, quad(M(-mr * 0.44, -mr * 0.3), M(-mr * 0.28, -mr * 0.39), M(-mr * 0.11, -mr * 0.31), 8), ok);
        CR(MK, quad(M(mr * 0.11, -mr * 0.31), M(mr * 0.28, -mr * 0.39), M(mr * 0.44, -mr * 0.3), 8), ok);
        CR(MK, cub(M(0, -mr * 0.26), M(-mr * 0.03, -mr * 0.04), M(-mr * 0.04, mr * 0.11), M(mr * 0.06, mr * 0.18), 8), ok);
        CR(MK, quad(M(-mr * 0.16, mr * 0.43), M(0, mr * 0.475), M(mr * 0.16, mr * 0.43), 8), ok);
        CR(PD, quad(M(-mr * 0.09, mr * 0.51), M(0, mr * 0.535), M(mr * 0.09, mr * 0.51), 6), ok);
        // silk ribbon ties curling cleanly from the LEFT and RIGHT TEMPLES across the sheet
        const RB = NP();
        const lt = M(-mr * 0.72, -mr * 0.16),
          rt = M(mr * 0.72, -mr * 0.16);
        CR(RB, cub(lt, [lt[0] - U * 0.1, lt[1] + U * 0.04], [lt[0] - U * 0.16, lt[1] - U * 0.04], [lt[0] - U * 0.26, lt[1] + U * 0.05], 10), ok);
        CR(RB, cub(rt, [rt[0] + U * 0.12, rt[1] + U * 0.02], [rt[0] + U * 0.24, rt[1] + U * 0.09], [rt[0] + U * 0.34, rt[1] + U * 0.05], 10), ok);
        ST(c, RB, ink2, LW(O, 0.72));
        ST(c, MK, ink, LW(O, 0.9));
      }

      // vintage laced boxing gloves hanging on a forged nail, with curved leather shading & specular highlight
      const nx = bx1 - U * 1.1,
        ny = mt - U * 1.56,
        gs = U * 0.62,
        sw = Math.sin(p * 1.6) * 0.045,
        ga2 = sm(a * 1.5 - 0.3);
      if (ga2 > 0.02) {
        c.save();
        c.globalAlpha = ga * ga2;
        const GL = NP(),
          GH = NP(),
          HL = NP();
        const rotPt = (pts, cx0, cy0, ang0) => {
          const cs = Math.cos(ang0),
            sn = Math.sin(ang0);
          return pts.map(([x, y]) => [cx0 + (x - cx0) * cs - (y - cy0) * sn, cy0 + (x - cx0) * sn + (y - cy0) * cs]);
        };
        const g1 = rotPt(glove(1, nx - U * 0.24, ny + U * 0.39, gs), nx, ny, sw),
          g2 = rotPt(glove(-1, nx + U * 0.24, ny + U * 0.5, gs * 0.97), nx, ny, -sw);
        // grounded cast shadow on bedroom wall matching raking light direction
        for (const g of [g2, g1]) {
          const sh = g.map(([x, y]) => [x + U * 0.15, y + U * 0.12]);
          hatch(c, shape(sh), nx - U * 0.85, ny + U * 0.2, U * 1.85, U * 1.25, Math.max(2.1, U * 0.028), 0.78, ok, ink2, LW(O, 0.42));
        }
        for (const [g, f] of [
          [g2, -1],
          [g1, 1],
        ]) {
          const P0 = g[0],
            P1 = g[1],
            P2 = g[2],
            P3 = g[g.length - 1];
          const m = [(P2[0] + P3[0]) * 0.5, (P2[1] + P3[1]) * 0.5 + gs * 0.34];
          if (!ok(m[0], m[1], gs * 0.3)) continue;
          const gShape = shape(g);
          c.fillStyle = acc;
          c.fill(gShape);
          // darker underside bounce tone using acc2
          c.save();
          c.clip(gShape);
          c.fillStyle = acc2;
          c.beginPath();
          c.ellipse(m[0] + f * gs * 0.16, m[1] + gs * 0.12, gs * 0.34, gs * 0.28, 0, 0, TAU);
          c.fill();
          c.restore();
          // sculptural leather shadow hatching on right/bottom side
          hatch(
            c,
            gShape,
            m[0] - gs * 0.65,
            P0[1],
            gs * 1.35,
            gs * 1.2,
            Math.max(2.2, U * 0.032),
            0.72,
            (hx, hy) => ok(hx, hy) && ((hx - m[0]) * f > gs * 0.04 || hy > m[1] + gs * 0.14) && hy > P2[1] + gs * 0.06,
            ink,
            LW(O, 0.42),
          );
          CR(GL, g, ok, true);
          // rolled cuff band border & wrist seam
          L(GL, P2[0], P2[1], P3[0], P3[1], ok);
          L(GH, P0[0] + (P3[0] - P0[0]) * 0.12, P0[1] + (P3[1] - P0[1]) * 0.12, P1[0] + (P2[0] - P1[0]) * 0.12, P1[1] + (P2[1] - P1[1]) * 0.12, ok);
          // crisp eyelets + criss-cross laces
          for (let k = 0; k < 4; k++) {
            const t0 = (k + 0.4) / 4.4,
              t1 = (k + 1.0) / 4.4;
            const lxA = P0[0] + (P3[0] - P0[0]) * t0 + (P1[0] - P0[0]) * 0.28,
              lyA = P0[1] + (P3[1] - P0[1]) * t0 + (P1[1] - P0[1]) * 0.28,
              rxA = P0[0] + (P3[0] - P0[0]) * t0 + (P1[0] - P0[0]) * 0.72,
              ryA = P0[1] + (P3[1] - P0[1]) * t0 + (P1[1] - P0[1]) * 0.72,
              lxB = P0[0] + (P3[0] - P0[0]) * t1 + (P1[0] - P0[0]) * 0.28,
              lyB = P0[1] + (P3[1] - P0[1]) * t1 + (P1[1] - P0[1]) * 0.28,
              rxB = P0[0] + (P3[0] - P0[0]) * t1 + (P1[0] - P0[0]) * 0.72,
              ryB = P0[1] + (P3[1] - P0[1]) * t1 + (P1[1] - P0[1]) * 0.72;
            L(GH, lxA, lyA, rxB, ryB, ok);
            L(GH, rxA, ryA, lxB, ryB, ok);
            CR(GL, ell(lxA, lyA, gs * 0.018, gs * 0.018, 0, 6), ok, true);
            CR(GL, ell(rxA, ryA, gs * 0.018, gs * 0.018, 0, 6), ok, true);
          }
          // anatomical thumb crease gusset
          const thStart = g[g.length - 11],
            thEnd = g[g.length - 3];
          CR(GL, quad(thStart, [(thStart[0] + thEnd[0]) * 0.5 + f * gs * 0.06, (thStart[1] + thEnd[1]) * 0.5 + gs * 0.06], thEnd, 8), ok);
          // glossy leather specular highlight crescent along lit upper-left cheek
          CR(
            HL,
            cub(
              [m[0] - f * gs * 0.14, m[1] - gs * 0.14],
              [m[0] - f * gs * 0.27, m[1] - gs * 0.04],
              [m[0] - f * gs * 0.28, m[1] + gs * 0.12],
              [m[0] - f * gs * 0.15, m[1] + gs * 0.2],
              8,
            ),
            ok,
          );
          // twine hanging cord looped cleanly over nail
          L(GL, (P0[0] + P1[0]) * 0.5, P0[1], nx, ny, ok);
        }
        // forged nail head & wrapped knot
        const nailHead = ell(nx, ny, U * 0.032, U * 0.026, 0, 10);
        KO(c, O, nailHead);
        CR(GL, nailHead, ok, true);
        c.save();
        c.globalAlpha = ga * ga2 * 0.72;
        ST(c, HL, O.halo, LW(O, 1.35));
        c.restore();
        ST(c, GH, ink, LW(O, 0.65));
        ST(c, GL, ink, LW(O, 1.02));
        c.restore();
      }
      ST(c, PD, ink2, LW(O, 0.54));
      ST(c, P, ink, LW(O, 1.04));
      c.restore();
    },
  });

  // 6/8 in E-flat: each bar two rising triads, a wave of arpeggios over the keys

  /* =============================== UNDER PRESSURE =============================== */
  const catmull = (pts, n = 6, close = true) => {
    const o = [],
      N = pts.length;
    for (let i = 0; i < (close ? N : N - 1); i++) {
      const p0 = pts[(i - 1 + N) % N],
        p1 = pts[i],
        p2 = pts[(i + 1) % N],
        p3 = pts[(i + 2) % N];
      for (let k = 0; k < n; k++) {
        const t = k / n,
          t2 = t * t,
          t3 = t2 * t;
        o.push([
          0.5 *
            (2 * p1[0] +
              (-p0[0] + p2[0]) * t +
              (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
              (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 *
            (2 * p1[1] +
              (-p0[1] + p2[1]) * t +
              (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
              (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    return o;
  };
  // four-string Precision-style electric bass, body bottom at (x,y), leaning by ang, total length len
  function bass(c, O, P, PD, x, y, len, ang, ok) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + u * len * ca + v * len * sa, y + u * len * sa - v * len * ca],
      TK = NP(),
      TS = NP();
    // authentic offset-waist Precision Bass contour (longer upper bass horn, tighter treble horn)
    const body = [
      [0, 0.0],
      [0.095, 0.008],
      [0.155, 0.05],
      [0.162, 0.115],
      [0.118, 0.165],
      [0.105, 0.205],
      [0.128, 0.25],
      [0.118, 0.286],
      [0.09, 0.292],
      [0.058, 0.262],
      [0.03, 0.252],
      [-0.03, 0.252],
      [-0.052, 0.278],
      [-0.088, 0.342],
      [-0.12, 0.348],
      [-0.132, 0.315],
      [-0.112, 0.255],
      [-0.102, 0.208],
      [-0.13, 0.155],
      [-0.168, 0.098],
      [-0.15, 0.042],
      [-0.09, 0.006],
    ];
    const bodyEdge = catmull(
      body.map(([u, v]) => [u + 0.015, v - 0.012]),
      6,
    ).map((q) => T(...q));
    const out = catmull(body, 6).map((q) => T(...q));
    // visible slab body edge bevel shaded in cool shadow
    KO(c, O, bodyEdge);
    hatch(
      c,
      shape(bodyEdge),
      x - len * 0.25,
      y - len * 0.42,
      len * 0.52,
      len * 0.52,
      Math.max(2, len * 0.009),
      ang + 0.65,
      ok,
      O.ink2,
      LW(O, 0.44),
    );
    CR(P, bodyEdge, ok, true);
    // top body face
    KO(c, O, out);
    // contoured arm-rest bevel hatching near upper-right edge
    hatch(
      c,
      shape(out),
      x - len * 0.2,
      y - len * 0.38,
      len * 0.45,
      len * 0.45,
      Math.max(2.6, len * 0.013),
      ang - 0.55,
      (hx, hy) => ok(hx, hy) && (hx - x) * ca + (hy - y) * sa > len * 0.082,
      O.ink2,
      LW(O, 0.34),
    );
    CR(P, out, ok, true);
    // sculpted pickguard with tiny mounting screws
    const pgRaw = [
      [-0.024, 0.256],
      [-0.05, 0.275],
      [-0.082, 0.325],
      [-0.1, 0.32],
      [-0.085, 0.25],
      [-0.078, 0.195],
      [-0.055, 0.135],
      [-0.005, 0.105],
      [0.068, 0.095],
      [0.102, 0.13],
      [0.095, 0.19],
      [0.082, 0.242],
      [0.05, 0.256],
    ];
    const pg = catmull(pgRaw, 5).map((q) => T(...q));
    CR(PD, pg, ok, true);
    for (const [su, sv] of [
      [-0.09, 0.305],
      [-0.07, 0.215],
      [-0.04, 0.14],
      [0.065, 0.108],
      [0.092, 0.18],
      [0.072, 0.236],
    ])
      dotsP(TK, ...T(su, sv), Math.max(0.7, len * 0.0028), ok);
    // iconic staggered split-coil P-bass pickup with 8 pole pieces aligned cleanly under string pairs
    for (const [u0, v0, strBase] of [
      [-0.042, 0.168, -0.019],
      [0.0, 0.186, 0.018],
    ]) {
      const r = [T(u0, v0), T(u0 + 0.04, v0), T(u0 + 0.04, v0 + 0.019), T(u0, v0 + 0.019)];
      c.fillStyle = O.ink;
      if (ok(...T(u0 + 0.02, v0 + 0.01), len * 0.02)) c.fill(shape(r));
      for (const sd of [-0.006, 0.006]) {
        const dot = T(strBase + sd, v0 + 0.0095);
        dotsP(TS, dot[0], dot[1], Math.max(0.8, len * 0.0032), ok);
      }
    }
    // heavy chrome bridge plate with 4 individual barrel saddles
    const br = [T(-0.046, 0.045), T(0.046, 0.045), T(0.046, 0.082), T(-0.046, 0.082)];
    KO(c, O, br);
    PL(P, br, ok, true);
    for (let k = 0; k < 4; k++) {
      const su = (k - 1.5) * 0.019,
        sv = 0.064 + (k % 2 ? 0.004 : -0.003);
      CR(PD, ell(...T(su, sv), len * 0.0085, len * 0.0045, ang, 8), ok, true);
    }
    // 2 knurled chrome knobs + jack plate nut
    for (const [u0, v0] of [
      [0.062, 0.106],
      [0.095, 0.072],
    ]) {
      CR(P, ell(...T(u0, v0), len * 0.014, len * 0.014, 0, 12), ok, true);
      CR(PD, ell(...T(u0, v0), len * 0.0095, len * 0.0095, 0, 10), ok, true);
    }
    CR(P, ell(...T(0.118, 0.042), len * 0.008, len * 0.008, 0, 8), ok, true);
    // neck with side depth bevel, 20 crowned frets & pearloid dot inlays
    const nk = [T(-0.023, 0.252), T(-0.018, 0.86), T(0.018, 0.86), T(0.023, 0.252)],
      nkSide = [T(0.023, 0.252), T(0.018, 0.86), T(0.027, 0.86), T(0.032, 0.252)];
    KO(c, O, nkSide);
    hatch(c, shape(nkSide), x - len * 0.6, y - len, len * 0.9, len * 1.1, Math.max(2, len * 0.008), ang, ok, O.ink2, LW(O, 0.42));
    PL(P, nkSide, ok, true);
    KO(c, O, nk);
    PL(P, nk, ok);
    for (let k = 1; k <= 20; k++) {
      const v = 0.86 - ((0.86 - 0.27) * (1 - Math.pow(2, -k / 12))) / (1 - Math.pow(2, -20 / 12));
      const ww = 0.018 + (0.005 * (0.86 - v)) / (0.86 - 0.252);
      L(PD, ...T(-ww, v), ...T(ww, v), ok);
      if ([3, 5, 7, 9, 12, 15, 17, 19].includes(k)) {
        const vm =
          0.86 - ((0.86 - 0.27) * (1 - Math.pow(2, -(k - 0.5) / 12))) / (1 - Math.pow(2, -20 / 12));
        if (k === 12) {
          dotsP(TK, ...T(-0.008, vm), len * 0.0036, ok);
          dotsP(TK, ...T(0.008, vm), len * 0.0036, ok);
        } else dotsP(TK, ...T(0, vm), len * 0.0038, ok);
      }
    }
    // carved bone nut
    L(P, ...T(-0.019, 0.86), ...T(0.019, 0.86), ok);
    L(P, ...T(-0.019, 0.866), ...T(0.019, 0.866), ok);
    // authentic 4-in-line Fender headstock with cloverleaf open-gear tuners & string tree
    const hd = catmull(
      [
        [-0.019, 0.866],
        [-0.029, 0.915],
        [-0.036, 0.992],
        [-0.012, 1.006],
        [0.026, 0.992],
        [0.056, 0.955],
        [0.038, 0.92],
        [0.022, 0.89],
        [0.019, 0.866],
      ],
      5,
    ).map((q) => T(...q));
    KO(c, O, hd);
    CR(P, hd, ok, true);
    // string retainer tree
    CR(PD, ell(...T(0.009, 0.942), len * 0.0055, len * 0.0055, 0, 8), ok, true);
    for (let k = 0; k < 4; k++) {
      const v = 0.892 + k * 0.029,
        post = T(-0.016, v),
        shf = T(-0.035, v);
      CR(PD, ell(post[0], post[1], len * 0.007, len * 0.007, 0, 8), ok, true);
      L(P, shf[0], shf[1], ...T(-0.059, v), ok);
      // cloverleaf bass tuner key
      CR(P, ell(...T(-0.068, v), len * 0.011, len * 0.009, ang, 10), ok, true);
    }
    // 4 graduated heavy wound bass strings from bridge saddles over pole pieces to tuner posts
    for (let k = 0; k < 4; k++) {
      const uBr = (k - 1.5) * 0.019,
        uNut = (k - 1.5) * 0.0095,
        SP = NP();
      L(SP, ...T(uBr, 0.065), ...T(uNut, 0.863), ok);
      L(SP, ...T(uNut, 0.863), ...T(-0.016, 0.892 + k * 0.029), ok);
      ST(c, SP, O.ink, LW(O, 0.72 - k * 0.08));
    }
    c.fillStyle = O.ink;
    c.fill(TK);
    c.fillStyle = O.halo;
    c.fill(TS);
  }
  // engraved staff carrying the riff: bass clef, barlines, solid beams, six on one pitch then a fourth below
  function riffStaff(c, O, x0, x1, yc, gp, p, a, ok, hl) {
    const { ink, ink2, acc } = O,
      SF = NP(),
      xe = x0 + (x1 - x0) * sm(a * 1.3);
    for (let l = -2; l <= 2; l++) L(SF, x0, yc + l * gp, xe, yc + l * gp, ok);
    ST(c, SF, ink, LW(O, 0.62));
    // crisp bass clef (F-clef) anchored near left edge if visible
    const cX = x0 + gp * 1.6;
    if (xe > cX + gp * 2 && ok(cX, yc, gp * 2.5)) {
      const CF = NP(),
        CD = NP();
      CR(
        CF,
        [
          ...cub([cX - gp * 0.6, yc - gp * 0.9], [cX - gp * 0.3, yc - gp * 2.1], [cX + gp * 0.9, yc - gp * 2.0], [cX + gp * 0.95, yc - gp * 0.65], 10),
          ...cub([cX + gp * 0.95, yc - gp * 0.65], [cX + gp * 0.95, yc + gp * 0.55], [cX - gp * 0.05, yc + gp * 1.4], [cX - gp * 0.85, yc + gp * 1.85], 10).slice(1),
        ],
        ok,
      );
      dotsP(CD, cX - gp * 0.55, yc - gp * 0.95, gp * 0.32, ok);
      dotsP(CD, cX + gp * 1.45, yc - gp * 1.45, gp * 0.22, ok);
      dotsP(CD, cX + gp * 1.45, yc - gp * 0.55, gp * 0.22, ok);
      c.fillStyle = ink;
      c.fill(CD);
      ST(c, CF, ink, LW(O, 1.05));
    }
    const NF = NP(),
      NA = NP(),
      NS = NP(),
      BM = NP(),
      AR = NP(),
      step = gp * 2.25,
      sh = ((p * 2.4) % 1) * step * 8,
      cnt = Math.floor((x1 - x0) / step) + 9,
      cur = Math.floor(p * 2.4 * 8),
      leftClip = x0 + gp * 3.8;
    for (let k = 0; k < cnt; k++) {
      const x = x0 + gp * 3.5 + k * step - sh;
      if (x < leftClip || x > xe - gp * 0.8) continue;
      const gi = (k + Math.floor(p * 2.4) * 8) % 8;
      if (gi === 7) {
        if (ok(x, yc, gp)) L(NS, x, yc - gp * 2, x, yc + gp * 2, ok);
        continue;
      }
      const isLow = gi === 6,
        y = yc + (isLow ? gp * 2 : -gp * 0.5),
        active = hl && gi === ((cur % 8) + 8) % 8;
      if (!ok(x, y, gp)) continue;
      (active ? NA : NF).addPath(shape(ell(x, y, gp * 0.62, gp * 0.43, -0.32, 12)));
      if (active) CR(AR, ell(x, y, gp * 0.96, gp * 0.72, -0.32, 14), ok, true);
      const sx = x + gp * 0.56,
        syTop = isLow ? yc - gp * 1.1 : yc - gp * 3.5;
      L(NS, sx, y, sx, syTop, ok);
      if (gi % 2 === 0 && gi < 6) {
        const x2 = x + step;
        if (x2 < xe - gp * 0.6 && ok(x2, y, gp)) {
          const sx2 = x2 + gp * 0.56;
          BM.moveTo(sx, syTop);
          BM.lineTo(sx2, syTop);
          BM.lineTo(sx2, syTop + gp * 0.46);
          BM.lineTo(sx, syTop + gp * 0.46);
          BM.closePath();
        }
      }
    }
    c.fillStyle = ink;
    c.fill(NF);
    c.fill(BM);
    c.fillStyle = acc;
    c.fill(NA);
    c.save();
    c.globalAlpha = 0.55;
    ST(c, AR, acc, LW(O, 0.8));
    c.restore();
    ST(c, NS, ink, LW(O, 0.96));
  }
  // the riff and the bass that plays it; five finger snaps, one for each of the five players
  K.register('underpressure', {
    id: 'riff',
    label: 'The riff',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.save();
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const P = NP(),
        PD = NP(),
        len = Math.min(U * 3.45, O.h * 0.73),
        bxx = xr - U * 0.8 + d * U * 0.05,
        byy = cy + S * 1.3 + rise;
      bass(c, O, P, PD, bxx, byy, len, -0.42 + d * 0.03, ok);
      ST(c, PD, ink2, LW(O, 0.52));
      ST(c, P, ink, LW(O, 1.06));
      const gp = Math.max(4, U * 0.1),
        x0 = Math.max(O.r.x + U * 0.12, xr - U * 4.9),
        x1 = xr - U * 1.72;
      riffStaff(c, O, x0, x1, cy + S * 0.56, gp, p, a, ok, 1);
      // five crisp editorial finger-snap impact bursts above the staff
      const SN = NP(),
        SI = NP();
      for (let k = 0; k < 5; k++) {
        const t = (k + 0.5) / 5,
          x = x0 + gp * 2.2 + (x1 - x0 - gp * 2.5) * t,
          y = cy + S * 0.56 - gp * 5.3 - Math.sin(t * PI) * gp * 1.15,
          pulse = Math.pow(Math.max(0, Math.sin(p * 9.6 + k * 1.3)), 4),
          r = gp * (0.95 + 0.65 * pulse) * sm(a * 1.5 - 0.3);
        if (r < 1.5 || !ok(x, y, r * 1.45)) continue;
        // crisp alternating long/short radial snap ticks
        for (let q = 0; q < 5; q++) {
          const an = -PI / 2 + (q - 2) * 0.48,
            inR = r * 0.38,
            outR = r * (q % 2 === 0 ? 1.38 : 0.92);
          L(SN, x + Math.cos(an) * inR, y + Math.sin(an) * inR, x + Math.cos(an) * outR, y + Math.sin(an) * outR, ok);
        }
        // subtle central crisp click diamond
        dotsP(SI, x, y + r * 0.08, Math.max(1.1, gp * 0.14), ok);
      }
      c.fillStyle = ink;
      c.fill(SI);
      ST(c, SN, acc, LW(O, 1.0));
      c.restore();
    },
  });

  // David Mallet's video is all found footage: traffic jams, commuter trains, crushed cars, explosions, Nosferatu

  // Mountain Studios, Montreux, September 1981: the session ran one long evening by Lake Geneva

  /* =============================== AM I DREAMING =============================== */
  // violin-family instrument, tail button at (x,y), body length len, ang tilt (0 upright); cello adds an endpin
  function fiddle(c, O, P, PD, REG, x, y, len, ang, ok, cello) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + u * len * ca + v * len * sa, y + u * len * sa - v * len * ca];
    // refined Stradivari-inspired bout widths with sharper authentic C-bout corners
    const hw = (t) => {
      if (t <= 0.38) return 0.295 * Math.sqrt(Math.max(0, 1 - ((t - 0.25) / 0.25) ** 2));
      if (t >= 0.64) return 0.238 * Math.sqrt(Math.max(0, 1 - ((t - 0.77) / 0.23) ** 2));
      const u = (t - 0.51) / 0.13;
      return 0.155 + 0.088 * u * u;
    };
    const Lp = [],
      Rp = [],
      Li = [],
      Ri = [];
    for (let k = 0; k <= 48; k++) {
      const t = k / 48,
        wv = hw(t);
      Lp.push(T(-wv, t));
      Rp.push(T(wv, t));
      if (t > 0.03 && t < 0.97) {
        Li.push(T(-wv * 0.9, t));
        Ri.push(T(wv * 0.9, t));
      }
    }
    const out = Lp.concat(Rp.slice().reverse()),
      outShape = shape(out);
    KO(c, O, out);
    // sculptural wood/varnish shading strictly along shaded right rim of EACH instrument
    hatch(
      c,
      outShape,
      x - len * 0.45,
      y - len * 1.1,
      len * 0.95,
      len * 1.2,
      Math.max(2.3, len * 0.02),
      ang + 0.45,
      (hx, hy) => ok(hx, hy) && (hx - x) * ca + (hy - y) * sa > len * 0.095,
      O.ink2,
      LW(O, 0.38),
    );
    // subtle fine risograph micro-halftone along lower-right bout
    halftone(
      c,
      outShape,
      x - len * 0.4,
      y - len * 1.05,
      len * 0.85,
      len * 1.1,
      Math.max(3.6, len * 0.044),
      (hx, hy) => {
        const u = ((hx - x) * ca + (hy - y) * sa) / len;
        return cl((u - 0.08) * 2.1, 0, 0.42);
      },
      ok,
      O.ink2,
    );
    CR(P, out, ok, true);
    CR(REG, out, ok, true);
    // delicate double purfling hugging the inner rim
    CR(PD, Li.concat(Ri.slice().reverse()), ok, true);
    // chinrest on violins & viola (lower-left bout)
    if (!cello) {
      const cr = ell(...T(-0.14, 0.12), len * 0.115, len * 0.075, ang - 0.25, 16);
      KO(c, O, cr);
      hatch(c, shape(cr), x - len * 0.35, y - len * 0.25, len * 0.35, len * 0.3, Math.max(1.9, len * 0.016), ang + 0.5, ok, O.ink2, LW(O, 0.45));
      CR(P, cr, ok, true);
    }
    // italicized f-holes with tiny waist nicks & circular eyes
    for (const s of [-1, 1]) {
      const f = cub([s * 0.132, 0.3], [s * 0.072, 0.38], [s * 0.168, 0.47], [s * 0.112, 0.545], 12).map((q) => T(...q));
      CR(P, f, ok);
      const mid = f[6];
      L(P, mid[0] - s * len * 0.015, mid[1], mid[0] + s * len * 0.015, mid[1], ok);
      CR(P, ell(f[0][0], f[0][1], len * 0.014, len * 0.014, 0, 8), ok, true);
      CR(P, ell(f[f.length - 1][0], f[f.length - 1][1], len * 0.012, len * 0.012, 0, 8), ok, true);
    }
    // ebony tailpiece with 4 fine-tuner screw dots
    const tp = [T(-0.072, 0.25), T(-0.032, 0.03), T(0.032, 0.03), T(0.072, 0.25)];
    KO(c, O, tp);
    c.fillStyle = O.ink;
    if (ok(...T(0, 0.14), len * 0.05)) c.fill(shape(tp));
    PL(P, tp, ok, true);
    // arched bridge with delicate inner cutout hints
    const br = [T(-0.112, 0.39), T(-0.07, 0.415), T(0, 0.422), T(0.07, 0.415), T(0.112, 0.39)];
    CR(P, br, ok);
    L(PD, ...T(-0.105, 0.385), ...T(0.105, 0.385), ok);
    // neck, fingerboard, pegbox, ebony pegs & tightly carved spiral scroll
    const nk = [T(-0.05, 1.0), T(-0.044, 1.3), T(0.044, 1.3), T(0.05, 1.0)];
    KO(c, O, nk);
    PL(P, nk, ok);
    const fb = [T(-0.036, 0.44), T(-0.052, 1.24), T(0.052, 1.24), T(0.036, 0.44)];
    c.fillStyle = O.ink;
    if (ok(...T(0, 0.8), len * 0.04)) c.fill(shape(fb));
    const pb = [T(-0.044, 1.3), T(-0.038, 1.465), T(0.038, 1.465), T(0.044, 1.3)];
    KO(c, O, pb);
    PL(P, pb, ok, true);
    // subtle carved spiral scroll
    const sc = [];
    for (let k = 0; k <= 34; k++) {
      const t = k / 34,
        an = t * TAU * 1.75,
        r = 0.062 * (1 - t * 0.72);
      sc.push(T(Math.cos(an) * r, 1.52 + Math.sin(an) * r));
    }
    CR(P, sc, ok);
    for (let k = 0; k < 2; k++)
      for (const s of [-1, 1]) {
        const v = 1.34 + k * 0.072;
        L(P, ...T(s * 0.044, v), ...T(s * 0.112, v + 0.01), ok);
        CR(P, ell(...T(s * 0.125, v + 0.01), len * 0.022, len * 0.015, ang, 8), ok, true);
      }
    // 4 crisp strings
    for (let k = 0; k < 4; k++) {
      const u = (k - 1.5) * 0.018;
      L(PD, ...T(u * 1.25, 0.25), ...T(u * 0.95, 1.3), ok);
    }
    // cello endpin rod with knurled collar & stopper (compact so it clears hi-hat ticks cleanly)
    if (cello) {
      L(P, ...T(-0.02, 0), ...T(0.02, 0), ok);
      L(P, ...T(0, 0), ...T(0, -0.17), ok);
      CR(P, ell(...T(0, -0.18), len * 0.015, len * 0.012, ang, 8), ok, true);
    }
    return T;
  }
  K.register('amidreaming', {
    id: 'quartet',
    label: 'String quartet',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.save();
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const P = NP(),
        PD = NP(),
        REG = NP(),
        sw = Math.sin(p * 2.2) * 0.036;

      // two gracefully cambered pernambuco bows crossed symmetrically behind quartet
      const BW = NP(),
        bg = sm(a * 1.4 - 0.2);
      for (const [bx, by, an, cmb] of [
        [xr - U * 1.85, cy - S * 0.14, 0.36, 0.06],
        [xr - U * 1.32, cy - S * 0.22, -0.44, -0.06],
      ]) {
        const l = U * 2.35 * bg,
          ca = Math.cos(an),
          sa = Math.sin(an),
          nx = -sa,
          ny = ca,
          x1 = bx - (ca * l) / 2,
          y1 = by - (sa * l) / 2,
          x2 = bx + (ca * l) / 2,
          y2 = by + (sa * l) / 2;
        // cambered stick curve
        CR(BW, quad([x1, y1], [bx + nx * U * cmb, by + ny * U * cmb], [x2, y2], 16), ok);
        // taut horsehair ribbon
        L(PD, x1 + nx * U * 0.045, y1 + ny * U * 0.045, x2 + nx * U * 0.036, y2 + ny * U * 0.036, ok);
        if (bg > 0.3) {
          // ebony frog & brass adjusting screw button
          const fr = [
            [x1, y1],
            [x1 + nx * U * 0.055, y1 + ny * U * 0.055],
            [x1 + ca * U * 0.14 + nx * U * 0.055, y1 + sa * U * 0.14 + ny * U * 0.055],
            [x1 + ca * U * 0.14, y1 + sa * U * 0.14],
          ];
          KO(c, O, fr);
          PL(BW, fr, ok, true);
          L(BW, x1 - ca * U * 0.05, y1 - sa * U * 0.05, x1, y1, ok);
          L(BW, x2, y2, x2 + nx * U * 0.042, y2 + ny * U * 0.042, ok);
        }
      }
      ST(c, BW, ink, LW(O, 0.88));

      // quartet arc: two violins, viola, cello (rising in place)
      const g = (k) => sm(a * 1.6 - k * 0.18),
        Q = [
          [xr - U * 2.75, cy + S * 0.48, U * 0.72, -0.14, 0],
          [xr - U * 1.95, cy + S * 0.28, U * 0.72, 0.1, 0],
          [xr - U * 1.18, cy + S * 0.68, U * 0.84, -0.07, 0],
          [xr - U * 0.32, cy + S * 1.0, U * 1.2, 0.045, 1],
        ];
      Q.forEach(([x, y, l, an, ce], k) => {
        if (g(k) < 0.02) return;
        fiddle(
          c,
          O,
          P,
          PD,
          REG,
          x + d * U * 0.05 * (k - 1.5),
          y + rise + (1 - g(k)) * U * 0.4,
          l * (0.7 + 0.3 * g(k)),
          an + sw * (k % 2 ? 1 : -1),
          ok,
          ce,
        );
      });
      ST(c, PD, ink2, LW(O, 0.5));
      ST(c, P, ink, LW(O, 1.02));
      // crisp restrained comic-print / risograph off-register accent pass
      c.save();
      c.translate(1.6 * O.sc, 1.1 * O.sc);
      c.globalAlpha = ga * 0.48;
      ST(c, REG, acc, LW(O, 0.88));
      c.restore();

      // staff: tempo 90, true A minor triad (A4-C5-E5) with treble clef & clean ties
      const sx0 = Math.max(O.r.x + O.r.w + U * 0.25, xr - U * 4.2),
        sx1 = xr - U * 1.58,
        gp = Math.max(3.6, U * 0.062),
        sy = cy - S * 0.9,
        se = sx0 + (sx1 - sx0) * sm(a * 1.3);
      if (sx1 - sx0 > U * 0.6) {
        const SF = NP();
        for (let l = -2; l <= 2; l++) L(SF, sx0, sy + l * gp, se, sy + l * gp, ok);
        ST(c, SF, ink, LW(O, 0.58));
        if (a > 0.38) {
          c.save();
          c.globalAlpha = ga * sm(a * 2 - 0.76);
          const BL = NP();
          L(BL, sx0, sy - 2 * gp, sx0, sy + 2 * gp, ok);
          if (se > sx1 - U * 0.08) L(BL, sx1, sy - 2 * gp, sx1, sy + 2 * gp, ok);
          // crisp treble clef
          const cxC = sx0 + gp * 1.45;
          CR(
            BL,
            [
              ...cub([cxC - gp * 0.3, sy + gp * 2.8], [cxC + gp * 0.45, sy + gp * 2.85], [cxC + gp * 0.5, sy + gp * 1.9], [cxC + gp * 0.16, sy - gp * 2.85], 10),
              ...cub([cxC + gp * 0.16, sy - gp * 2.85], [cxC + gp * 0.8, sy - gp * 2.55], [cxC + gp * 0.7, sy - gp * 1.05], [cxC - gp * 0.26, sy - gp * 0.2], 10).slice(1),
              ...cub([cxC - gp * 0.26, sy - gp * 0.2], [cxC - gp * 0.85, sy + gp * 0.45], [cxC - gp * 0.42, sy + gp * 1.5], [cxC + gp * 0.3, sy + gp * 1.35], 9).slice(1),
              ...cub([cxC + gp * 0.3, sy + gp * 1.35], [cxC + gp * 0.78, sy + gp * 1.15], [cxC + gp * 0.65, sy + gp * 0.32], [cxC + gp * 0.08, sy + gp * 0.44], 7).slice(1),
            ],
            ok,
          );
          ST(c, BL, ink, LW(O, 0.85));
          txt(c, O, '♩ = 90', sx0 + gp * 3.1, sy - gp * 4.2, gp * 2.4, ink);
          txt(c, O, 'Am', sx0 + gp * 3.6, sy + gp * 3.6, gp * 2.25, acc);
          // sustained whole-note A minor triad: A4 (sy+0.5*gp), C5 (sy-0.5*gp), E5 (sy-1.5*gp)
          const NF = NP(),
            TI = NP();
          for (let q = 0; q < 3; q++) {
            const x = sx0 + (sx1 - sx0) * (0.38 + q * 0.23);
            if (x > se - gp) continue;
            for (const st of [0, 1, 2]) {
              const y = sy + gp * 0.5 - st * gp;
              if (ok(x, y, gp)) CR(NF, ell(x, y, gp * 0.72, gp * 0.44, -0.22, 14), ok, true);
            }
            if (q < 2) {
              const xn = sx0 + (sx1 - sx0) * (0.38 + (q + 1) * 0.23);
              if (xn < se - gp) {
                CR(TI, quad([x + gp * 0.75, sy + gp * 0.9], [(x + xn) / 2, sy + gp * 1.75], [xn - gp * 0.75, sy + gp * 0.9], 10), ok);
                CR(TI, quad([x + gp * 0.75, sy - gp * 1.9], [(x + xn) / 2, sy - gp * 2.75], [xn - gp * 0.75, sy - gp * 1.9], 10), ok);
              }
            }
          }
          ST(c, NF, ink, LW(O, 1.15));
          ST(c, TI, ink2, LW(O, 0.7));
          c.restore();
        }
      }

      // trap hi-hat ticks cleanly below cello endpin with subtle triplet beam hints & accent diamond
      const hy = cy + S * 1.44,
        hx0 = Math.max(O.r.x + O.r.w + U * 0.2, xr - U * 4.0),
        st = U * 0.165,
        off = ((p * 1.5) % 1) * st * 8,
        HH = NP(),
        HA = NP(),
        HB = NP();
      for (let k = -8; k * st < xr - hx0; k++) {
        const x = hx0 + k * st + off;
        if (x < hx0 || x > xr) continue;
        const mod = ((k % 8) + 8) % 8,
          roll = mod === 6,
          down = mod === 0,
          n = roll ? 3 : 1;
        for (let q = 0; q < n; q++) {
          const xx = x + (q * st) / 3,
            r = U * 0.028 * (roll ? 0.72 : 1) * sm(a * 1.5 - 0.3);
          if (r > 0.8 && ok(xx, hy, r * 2)) {
            const target = down ? HA : HH;
            target.moveTo(xx - r, hy - r);
            target.lineTo(xx + r, hy + r);
            target.moveTo(xx - r, hy + r);
            target.lineTo(xx + r, hy - r);
          }
        }
        if (roll && ok(x + st * 0.33, hy + U * 0.052, st * 0.5)) {
          L(HB, x - U * 0.015, hy + U * 0.052, x + st * 0.78, hy + U * 0.052, ok);
        }
      }
      ST(c, HH, ink2, LW(O, 0.78));
      ST(c, HB, ink2, LW(O, 0.65));
      ST(c, HA, acc, LW(O, 0.95));
      c.restore();
    },
  });
  // it plays over the opening of the closing credits: the screen, Brooklyn rooftops with water towers, credits rolling, the 808 underneath

  /* =============================== ROLLING IN THE DEEP =============================== */
  // Sam Brown's video: an abandoned house; hundreds of water glasses ripple to the kick drum; Adele seated in a chair
  K.register('rollinginthedeep', {
    id: 'glasses',
    label: 'Water glasses',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.save();
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const vx = xr - U * 1.7 + d * U * 0.15,
        hz = cy - S * 0.25,
        Fy = cy + S * 1.35 - hz,
        Wd = U * 1.6,
        XL = O.r.x + O.r.w + U * 0.1;
      const PX = (u, z) => [vx + (u * Wd) / z, hz + Fy / z],
        P = NP(),
        PD = NP(),
        PT = NP();

      // back wall: molded wainscot rail, recessed panels, baseboard shadow, peeling wallpaper strips
      const zb = 5.2,
        wy = hz + Fy / zb,
        wl = Math.max(XL, PX(-3.4, zb)[0]),
        wr = xr + U * 0.3,
        railY = wy - U * 0.28;
      // baseboard skirting & soft corner shadow along wall-floor joint
      L(P, wl, wy, wr, wy, ok);
      L(PD, wl, wy - U * 0.045, wr, wy - U * 0.045, ok);
      // molded dado rail with shadow line beneath
      L(P, wl, railY, wr, railY, ok);
      L(PD, wl, railY + U * 0.024, wr, railY + U * 0.024, ok);
      L(PD, wl, railY - U * 0.022, wr, railY - U * 0.022, ok);
      // subtle recessed wainscot panels below dado rail
      for (let px = wl + U * 0.14; px < wr - U * 0.25; px += U * 0.52) {
        PL(
          PD,
          [
            [px, railY + U * 0.06],
            [px + U * 0.38, railY + U * 0.06],
            [px + U * 0.38, wy - U * 0.07],
            [px, wy - U * 0.07],
          ],
          ok,
          true,
        );
      }
      // organic curling torn wallpaper strips & fine hairline plaster cracks (no dash static!)
      for (const [sx, topOff, wStrip, curl] of [
        [wl + U * 0.38, 0.92, 0.12, 1],
        [wl + U * 0.96, 0.72, 0.1, -1],
        [vx + U * 1.38, 0.85, 0.13, 1],
      ]) {
        if (sx < XL || sx > wr - U * 0.12) continue;
        const yBot = railY - U * 0.04,
          yTop = yBot - U * topOff,
          sw = U * wStrip;
        const strip = [
          [sx, yTop],
          [sx + sw, yTop + U * 0.05],
          [sx + sw * 0.94, yBot - U * 0.14],
          [sx + sw * (0.6 + curl * 0.48), yBot],
          [sx + sw * 0.12, yBot - U * 0.08],
        ];
        CR(PD, strip, ok);
        // subtle vertical torn edge shading
        L(PT, sx + sw * 0.25, yTop + U * 0.12, sx + sw * 0.25, yBot - U * 0.22, ok);
      }
      // delicate corner ceiling shadow hatching (far from window)
      hatch(
        c,
        shape([
          [wl, cy - S * 1.2],
          [wl + U * 0.85, cy - S * 1.2],
          [wl + U * 0.35, railY - U * 0.25],
          [wl, railY - U * 0.25],
        ]),
        wl,
        cy - S * 1.2,
        U * 0.9,
        S * 1.3,
        Math.max(3.2, U * 0.045),
        -0.4,
        ok,
        ink2,
        LW(O, 0.32),
      );

      // tall abandoned Georgian sash window: outer casing, recessed jambs, sill, mullions & nailed rough planks
      const wx = vx + U * 0.56,
        wt = cy - S * 1.05,
        ww = U * 0.58,
        wh = wy - U * 0.38 - wt,
        trim = U * 0.048,
        win = [
          [wx, wt],
          [wx + ww, wt],
          [wx + ww, wt + wh],
          [wx, wt + wh],
        ];
      KO(c, O, win);
      // outer casing molding
      PL(
        P,
        [
          [wx - trim, wt - trim],
          [wx + ww + trim, wt - trim],
          [wx + ww + trim, wt + wh],
          [wx - trim, wt + wh],
        ],
        ok,
      );
      // recessed inner jamb shadow depth (left & top)
      hatch(
        c,
        shape([
          [wx, wt],
          [wx + U * 0.06, wt + U * 0.05],
          [wx + U * 0.06, wt + wh],
          [wx, wt + wh],
        ]),
        wx,
        wt,
        U * 0.07,
        wh,
        Math.max(2, U * 0.022),
        0,
        ok,
        ink2,
        LW(O, 0.42),
      );
      PL(P, win, ok, true);
      // projecting deep windowsill + underside lip shadow
      const sill = [
        [wx - trim * 1.5, wt + wh],
        [wx + ww + trim * 1.5, wt + wh],
        [wx + ww + trim * 1.3, wt + wh + U * 0.055],
        [wx - trim * 1.3, wt + wh + U * 0.055],
      ];
      KO(c, O, sill);
      PL(P, sill, ok, true);
      L(PD, wx - trim, wt + wh + U * 0.07, wx + ww + trim, wt + wh + U * 0.07, ok);
      // sash cross mullions & subtle angled glass sheen streaks
      L(P, wx + ww / 2, wt, wx + ww / 2, wt + wh, ok);
      L(P, wx, wt + wh * 0.46, wx + ww, wt + wh * 0.46, ok);
      L(PT, wx + U * 0.1, wt + wh * 0.14, wx + U * 0.24, wt + wh * 0.34, ok);
      L(PT, wx + ww * 0.62, wt + wh * 0.56, wx + ww * 0.82, wt + wh * 0.78, ok);
      // 3 nailed rough-sawn planks with woodgrain, cast shadows & iron nail heads
      const NK = NP();
      for (let k = 0; k < 3; k++) {
        const y = wt + wh * (0.18 + k * 0.31),
          tilt = (k === 1 ? -0.045 : 0.055) * U,
          b = [
            [wx - U * 0.07, y - U * 0.025],
            [wx + ww + U * 0.07, y + tilt - U * 0.025],
            [wx + ww + U * 0.07, y + tilt + U * 0.042],
            [wx - U * 0.07, y + U * 0.042],
          ];
        // shadow cast by plank onto glass
        L(PD, b[3][0] + U * 0.04, b[3][1] + U * 0.02, b[2][0] - U * 0.04, b[2][1] + U * 0.02, ok);
        KO(c, O, b);
        PL(P, b, ok, true);
        // subtle plank woodgrain
        L(PT, b[0][0] + U * 0.06, b[0][1] + U * 0.022, b[1][0] - U * 0.08, b[1][1] + U * 0.022, ok);
        // hammered nail heads at both ends
        dotsP(NK, b[0][0] + U * 0.045, (b[0][1] + b[3][1]) * 0.5, O.sc * 0.85, ok);
        dotsP(NK, b[1][0] - U * 0.045, (b[1][1] + b[2][1]) * 0.5, O.sc * 0.85, ok);
      }
      c.fillStyle = ink;
      c.fill(NK);

      // receding floorboards converging to vanishing point + butt-joint seams
      for (let u = -4; u <= 4; u += 0.36) {
        const A = PX(u, 1),
          B = PX(u, zb);
        if (Math.max(A[0], B[0]) < XL) continue;
        L(PD, A[0], A[1], B[0], B[1], ok);
      }
      for (let k = 0; k < 24; k++) {
        const z = 1.15 + R(k, 7) * 3.9,
          u = -3 + R(k, 8) * 6,
          A = PX(u, z),
          B = PX(u + 0.36, z);
        if (A[0] > XL) L(PD, A[0], A[1], B[0], B[1], ok);
      }

      // the empty wooden parlor chair at the back, grounded with cast shadow & beveled seat
      const cz = 4.4,
        [cx, cyb] = PX(0.15, cz),
        cs = ((U * 1.5) / cz) * 1.55,
        CH = NP();
      // soft cast floor shadow beneath chair legs
      const chSh = ell(cx + cs * 0.12, cyb + cs * 0.02, cs * 0.62, cs * 0.12, 0, 16);
      hatch(c, shape(chSh), cx - cs * 0.55, cyb - cs * 0.12, cs * 1.35, cs * 0.3, Math.max(2, cs * 0.05), 0.15, ok, ink2, LW(O, 0.42));
      // back legs & side stiles rising continuously into arched crest rail
      for (const s of [-1, 1]) {
        L(CH, cx + s * cs * 0.46, cyb - cs * 0.72, cx + s * cs * 0.46, cyb, ok);
        L(CH, cx + s * cs * 0.36, cyb - cs * 0.72, cx + s * cs * 0.34, cyb - cs * 0.07, ok);
        L(CH, cx + s * cs * 0.46, cyb - cs * 0.72, cx + s * cs * 0.48, cyb - cs * 1.66, ok);
      }
      // stretcher rails
      L(CH, cx - cs * 0.46, cyb - cs * 0.28, cx + cs * 0.46, cyb - cs * 0.28, ok);
      // gracefully arched crest rail
      const crestTop = quad([cx - cs * 0.5, cyb - cs * 1.68], [cx, cyb - cs * 1.78], [cx + cs * 0.5, cyb - cs * 1.68], 10),
        crestBot = quad([cx + cs * 0.48, cyb - cs * 1.52], [cx, cyb - cs * 1.6], [cx - cs * 0.48, cyb - cs * 1.52], 10),
        crestPoly = crestTop.concat(crestBot);
      KO(c, O, crestPoly);
      CR(CH, crestPoly, ok, true);
      // turned vertical back spindles
      for (let k = 1; k < 4; k++) {
        const sx2 = cx - cs * 0.46 + (cs * 0.92 * k) / 4;
        L(CH, sx2 - cs * 0.015, cyb - cs * 1.54, sx2 - cs * 0.015, cyb - cs * 0.75, ok);
        L(CH, sx2 + cs * 0.015, cyb - cs * 1.54, sx2 + cs * 0.015, cyb - cs * 0.75, ok);
      }
      // beveled plank seat with front apron thickness
      const seatTop = [
          [cx - cs * 0.44, cyb - cs * 0.78],
          [cx + cs * 0.44, cyb - cs * 0.78],
          [cx + cs * 0.52, cyb - cs * 0.7],
          [cx - cs * 0.52, cyb - cs * 0.7],
        ],
        seatApron = [
          [cx - cs * 0.52, cyb - cs * 0.7],
          [cx + cs * 0.52, cyb - cs * 0.7],
          [cx + cs * 0.5, cyb - cs * 0.63],
          [cx - cs * 0.5, cyb - cs * 0.63],
        ];
      KO(c, O, seatTop);
      KO(c, O, seatApron);
      PL(CH, seatTop, ok, true);
      PL(CH, seatApron, ok, true);
      hatch(c, shape(seatApron), cx - cs * 0.55, cyb - cs * 0.72, cs * 1.1, cs * 0.12, Math.max(2, cs * 0.045), 0.3, ok, ink2, LW(O, 0.4));

      ST(c, PT, ink2, LW(O, 0.35));
      ST(c, PD, ink2, LW(O, 0.5));
      ST(c, P, ink, LW(O, 0.94));
      ST(c, CH, ink, LW(O, 0.88));

      // water glasses receding far rows first, with optical thick glass bases, speculars & kick-drum ripples
      const kick = p * 3.2;
      for (let zi = 0; zi < 6; zi++) {
        const z = 4.1 - zi * 0.6,
          n = 9,
          depthK = 0.58 + (zi / 5) * 0.46; // atmospheric line-weight hierarchy!
        const G = NP(),
          GD = NP(),
          GL = NP(),
          WA = NP(),
          WA2 = NP();
        for (let ui = 0; ui < n; ui++) {
          const u = (ui - (n - 1) / 2) * 0.62 + (zi % 2) * 0.31 + (R(zi * 9 + ui, 21) - 0.5) * 0.12,
            id = zi * 9 + ui,
            [gx, gyb] = PX(u, z),
            gs = ((U * 0.95) / z) * sm(a * 1.8 - R(id, 22) * 0.8);
          if (gs < 2.5 || gx - gs * 0.4 < XL || gx > xr + U * 0.25 || Math.abs(u) > 2.7) continue;
          const tw = gs * 0.285,
            bw = gs * 0.22,
            gh = gs * 0.78,
            top = gyb - gh,
            baseH = Math.max(1.5, gs * 0.095);
          // grounded contact shadow ellipse shifted away from window light
          const sh = ell(gx + gs * 0.075, gyb + gs * 0.015, bw * 1.15, bw * 0.28, 0, 12);
          hatch(c, shape(sh), gx - bw * 1.2, gyb - bw * 0.3, bw * 2.7, bw * 0.7, Math.max(1.8, gs * 0.055), 0.1, ok, ink2, LW(O, 0.38 * depthK));

          const body = [
              [gx - tw, top],
              [gx - bw, gyb],
              [gx + bw, gyb],
              [gx + tw, top],
            ],
            rim = ell(gx, top, tw, tw * 0.27, 0, 18),
            base = ell(gx, gyb, bw, bw * 0.25, 0, 14, 0, PI),
            innerBase = ell(gx, gyb - baseH, bw * 0.88, bw * 0.22, 0, 12, 0, PI);
          KO(c, O, body.concat(ell(gx, gyb, bw, bw * 0.25, 0, 10, 0, PI)));
          KO(c, O, rim);
          // thick refractive glass base shading band
          CR(GD, innerBase, ok);
          if (zi >= 2) {
            const bBand = [
              [gx - bw * 0.96, gyb - baseH],
              [gx - bw, gyb],
              [gx + bw, gyb],
              [gx + bw * 0.96, gyb - baseH],
            ];
            hatch(c, shape(bBand), gx - bw, gyb - baseH - 2, bw * 2, baseH + 4, Math.max(2, gs * 0.045), 0.18, ok, ink2, LW(O, 0.34 * depthK));
          }
          // glass walls, rolled rim & outer base
          PL(G, [body[0], body[1]], ok);
          PL(G, [body[2], body[3]], ok);
          CR(G, rim, ok, true);
          CR(G, base, ok);
          // subtle specular glass highlight ribbon (left wall) & darker reflection (right wall)
          L(GL, gx - tw * 0.72, top + gs * 0.09, gx - bw * 0.72, gyb - baseH - gs * 0.04, ok);
          L(GD, gx + tw * 0.68, top + gs * 0.1, gx + bw * 0.66, gyb - baseH - gs * 0.05, ok);

          // water level meniscus & subtle submerged refraction tick
          const lv = 0.56 * sm(a * 1.5 - 0.2),
            wyy = gyb - gh * lv,
            wr2 = bw + (tw - bw) * lv;
          CR(GD, ell(gx, wyy, wr2 * 0.98, wr2 * 0.27, 0, 16), ok, true);
          if (zi >= 2) {
            L(GD, gx - wr2 * 0.5, wyy + gs * 0.045, gx - wr2 * 0.22, wyy + gs * 0.05, ok);
          }
          // pulsing kick-drum concentric water ripples (spot acc + subtle acc2 inner crest)
          const ph = (kick + R(id, 23) * 0.15) % 1;
          for (let r = 0; r < 2; r++) {
            const t = (ph + r * 0.5) % 1,
              rr = wr2 * 0.93 * t;
            if (rr > 1.2) CR(t < 0.35 ? WA2 : WA, ell(gx, wyy, rr, rr * 0.27, 0, 14), ok, true);
          }
        }
        ST(c, GD, ink2, LW(O, 0.48 * depthK));
        c.save();
        c.globalAlpha = ga * 0.7;
        ST(c, GL, O.halo, LW(O, 1.05 * depthK));
        c.restore();
        ST(c, G, ink, LW(O, 0.86 * depthK));
        c.save();
        c.globalAlpha = ga * 0.92;
        ST(c, WA, acc, LW(O, 0.78 * depthK));
        ST(c, WA2, acc2, LW(O, 0.92 * depthK));
        c.restore();
      }
      c.restore();
    },
  });
  // the ending: a white model city set alight by five bursting light bulbs

  // the drummer plays tucked under the stairs; china smashes on a hanging sheet of plywood at their foot; flour in the air

})();
