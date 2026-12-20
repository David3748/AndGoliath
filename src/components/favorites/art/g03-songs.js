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
  const gull = (P, x, y, s, f) => {
    const lift = (f - 0.5) * s * 0.9;
    P.moveTo(x - s, y - lift);
    P.quadraticCurveTo(x - s * 0.45, y - s * 0.55 - lift * 0.3, x, y);
    P.quadraticCurveTo(x + s * 0.45, y - s * 0.55 - lift * 0.3, x + s, y - lift);
  };
  // pointed (equilateral-ish) arch outline: jambs from yb up to springline ys, apex on axis ax
  const archPts = (ax, yb, ys, hw, r) => {
    const cxl = ax - hw + r,
      v = (ax - cxl) / r,
      a1 = TAU - Math.acos(v),
      Lp = [[ax - hw, yb]];
    for (let k = 0; k <= 20; k++) {
      const an = PI + ((a1 - PI) * k) / 20;
      Lp.push([cxl + r * Math.cos(an), ys + r * Math.sin(an)]);
    }
    const Rp = Lp.slice()
      .reverse()
      .map(([x, y]) => [2 * ax - x, y]);
    return Lp.concat(Rp.slice(1));
  };

  /* =============================== TAKE ME TO CHURCH =============================== */
  // the video: black and white; a bonfire; a box chained, padlocked and buried
  K.register('church', {
    id: 'box',
    label: 'Buried box',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const yb = cy + S * 0.88 + rise,
        px = xr - U * 1.85 + d * U * 0.08,
        bw = U * 1.3,
        bh = U * 0.56,
        dx = U * 0.24,
        dy = -U * 0.16,
        bx = px - bw / 2,
        bt = yb + U * 0.24 - bh;
      const fx = xr - U * 0.5 + d * U * 0.15,
        x0 = px - U * 2.2;
      // night: horizontal hatching over the sky, opening into a glow round the fire
      const NH = NP(),
        gl = U * 1.1;
      let gy = Math.max(2.4, U * 0.045);
      for (let y = yb - U * 0.04; y > yb - U * 2.1; y -= gy, gy *= 1.07) {
        let pen = 0;
        for (let x = x0; x <= xr + U * 0.3; x += 5) {
          const g =
            Math.hypot(x - fx, (y - yb + U * 0.25) * 1.2) < gl * (0.9 + 0.1 * Math.sin(x * 0.05 + y * 0.1));
          if (!g && ok(x, y, 0)) {
            pen ? NH.lineTo(x, y) : NH.moveTo(x, y);
            pen = 1;
          } else pen = 0;
        }
      }
      c.globalAlpha = ga * 0.6;
      ST(c, NH, ink2, LW(O, 0.4));
      c.globalAlpha = ga;
      // treeline behind (countryside), lighter
      const T = NP(),
        TH = NP();
      for (let i = 0; i < 15; i++) {
        const tx = x0 + (i * (xr - x0 + U * 0.3)) / 14 + (R(i, 3) - 0.5) * U * 0.15,
          th = U * (0.55 + R(i, 4) * 0.6) * sm(a * 1.4 - 0.1),
          tw = th * 0.32,
          ty = yb - U * 0.02;
        if (th < 2) continue;
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8,
            ww = tw * (1 - t) * (k % 2 ? 0.7 : 1);
          pts.push([tx - ww, ty - t * th]);
        }
        for (let k = 8; k >= 0; k--) {
          const t = k / 8,
            ww = tw * (1 - t) * (k % 2 ? 0.7 : 1);
          pts.push([tx + ww, ty - t * th]);
        }
        KO(c, O, pts);
        CR(T, pts, ok);
        for (let k = 1; k < 15; k++) {
          const t = k / 16;
          L(
            TH,
            tx - tw * (1 - t) * 0.85,
            ty - t * th + tw * 0.18,
            tx + tw * (1 - t) * 0.85,
            ty - t * th + tw * 0.18,
            ok,
          );
        }
      }
      ST(c, TH, ink2, LW(O, 0.45));
      ST(c, T, ink2, LW(O, 0.7));
      const SK = NP();
      for (let i = 0; i < 26; i++) {
        if (R(i, 8) > a) continue;
        dotsP(SK, x0 + R(i, 9) * (xr - x0), cy - S * 1.1 + R(i, 10) * S * 1.1, (0.5 + R(i, 11)) * O.sc, ok);
      }
      c.fillStyle = ink2;
      c.fill(SK);
      // ground and earth section
      const G = NP();
      L(G, x0 - U * 0.2, yb, xr + U * 0.3, yb, ok);
      const pitL = bx - U * 0.18,
        pitR = bx + bw + dx + U * 0.15,
        pitB = yb + U * 0.3;
      const pit = [
        [pitL, yb],
        [pitL + U * 0.06, pitB],
        [pitR - U * 0.04, pitB],
        [pitR, yb],
      ];
      const E = NP();
      for (let i = 0; i < 260; i++) {
        const x = x0 + R(i, 21) * (xr + U * 0.3 - x0),
          y = yb + U * 0.03 + Math.pow(R(i, 22), 1.4) * U * 0.6;
        if (x > pitL - 2 && x < pitR + 2 && y < pitB + 3) continue;
        dotsP(E, x, y, (0.4 + R(i, 23) * 0.9) * O.sc, ok);
      }
      c.fillStyle = ink;
      c.fill(E);
      // spoil heap and spade
      const mx = pitL - U * 0.6,
        mw = U * 0.5,
        mh = U * 0.32 * sm(a * 1.5);
      const heap = [];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        heap.push([mx - mw + t * mw * 2, yb - Math.sin(PI * t) * mh * (1 + 0.08 * Math.sin(t * 19))]);
      }
      KO(c, O, heap);
      CR(G, heap, ok);
      const HD = NP();
      for (let i = 0; i < 60; i++) {
        const t = R(i, 31),
          x = mx - mw + t * mw * 2,
          top = yb - Math.sin(PI * t) * mh,
          y = top + R(i, 32) * (yb - top);
        dotsP(HD, x, y, (0.4 + R(i, 33) * 0.7) * O.sc, ok);
      }
      c.fillStyle = ink;
      c.fill(HD);
      const sa = 0.3,
        sx = mx - mw * 0.1,
        sy = yb - mh * 0.75,
        sl = U * 0.95,
        ex = sx + Math.sin(sa) * sl,
        ey = sy - Math.cos(sa) * sl;
      L(G, sx, sy, ex, ey, ok);
      L(G, sx + U * 0.025, sy, ex + U * 0.025, ey, ok);
      L(G, ex - U * 0.08, ey - U * 0.03, ex + U * 0.1, ey + U * 0.03, ok);
      // pit cut
      KO(c, O, pit);
      PL(G, pit, ok);
      hatch(c, shape(pit), pitL, yb, pitR - pitL, pitB - yb, Math.max(2.2, U * 0.035), -0.9, ok, ink2, LW(O, 0.4));
      // the box (front face + lid top + side), sunk in the pit
      const fr = [
          [bx, bt],
          [bx + bw, bt],
          [bx + bw, bt + bh],
          [bx, bt + bh],
        ],
        top = [
          [bx, bt],
          [bx + dx, bt + dy],
          [bx + bw + dx, bt + dy],
          [bx + bw, bt],
        ],
        side = [
          [bx + bw, bt],
          [bx + bw + dx, bt + dy],
          [bx + bw + dx, bt + bh + dy],
          [bx + bw, bt + bh],
        ];
      for (const s of [side, top, fr]) KO(c, O, s);
      const B = NP();
      PL(B, fr, ok, true);
      PL(B, top, ok, true);
      PL(B, side, ok, true);
      const BP = NP();
      for (let k = 1; k < 4; k++) {
        const y = bt + (bh * k) / 4;
        L(BP, bx, y, bx + bw, y, ok);
        L(BP, bx + bw, y, bx + bw + dx, y + dy, ok);
      }
      for (const u of [0.1, 0.9]) {
        L(B, bx + bw * u, bt, bx + bw * u, bt + bh, ok);
        L(B, bx + bw * u + U * 0.03, bt, bx + bw * u + U * 0.03, bt + bh, ok);
        L(B, bx + bw * u, bt, bx + bw * u + dx, bt + dy, ok);
      }
      hatch(c, shape(side), bx + bw, bt + dy, dx, bh - dy, Math.max(2, U * 0.03), PI / 2, ok, ink2, LW(O, 0.45));
      ST(c, BP, ink2, LW(O, 0.5));
      ST(c, B, ink, LW(O, 1.05));
      // earth pushed back over the lower part of the box
      const fill = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14;
        fill.push([pitL + U * 0.03 + t * (pitR - pitL - U * 0.06), bt + bh * (0.66 + 0.06 * Math.sin(t * 13))]);
      }
      const fillS = fill.concat([
        [pitR - U * 0.04, pitB],
        [pitL + U * 0.06, pitB],
      ]);
      KO(c, O, fillS);
      const F = NP();
      for (let i = 0; i < 120; i++) {
        const x = pitL + U * 0.06 + R(i, 41) * (pitR - pitL - U * 0.1),
          y = bt + bh * 0.72 + R(i, 42) * (pitB - bt - bh * 0.72);
        dotsP(F, x, y, (0.4 + R(i, 43) * 0.8) * O.sc, ok);
      }
      c.fillStyle = ink;
      c.fill(F);
      const FL = NP();
      CR(FL, fill, ok);
      ST(c, FL, ink, LW(O, 0.8));
      // chains: an X over the front and a band over the lid; padlock at the crossing
      const ch = sm(a * 1.6 - 0.25),
        l = U * 0.075,
        cx = bx + bw / 2,
        cyy = bt + bh * 0.4,
        C = NP();
      const end = (x, y) => [cx + (x - cx) * ch, cyy + (y - cyy) * ch];
      for (const [ex2, ey2] of [
        [bx - U * 0.02, bt - U * 0.02],
        [bx + bw + U * 0.02, bt + bh * 0.66],
        [bx + bw + U * 0.02, bt - U * 0.02],
        [bx - U * 0.02, bt + bh * 0.66],
      ]) {
        const e = end(ex2, ey2);
        chain(C, cx, cyy, e[0], e[1], l, ok);
      }
      if (ch > 0.6) chain(C, bx + dx * 0.5, bt + dy * 0.5, bx + bw + dx * 0.5, bt + dy * 0.5, l * 0.85, ok);
      ST(c, C, ink, LW(O, 0.9));
      const ls = U * 0.12 * ch;
      if (ls > 2 && ok(cx, cyy + ls * 0.6, ls)) {
        const body = [
          [cx - ls * 0.6, cyy + ls * 0.1],
          [cx + ls * 0.6, cyy + ls * 0.1],
          [cx + ls * 0.6, cyy + ls * 1.15],
          [cx - ls * 0.6, cyy + ls * 1.15],
        ];
        KO(c, O, body);
        const Lk = NP();
        PL(Lk, body, ok, true);
        CR(Lk, ell(cx, cyy + ls * 0.1, ls * 0.38, ls * 0.55, 0, 14, PI, TAU), ok);
        Lk.moveTo(cx, cyy + ls * 0.55);
        Lk.lineTo(cx, cyy + ls * 0.85);
        ST(c, Lk, ink, LW(O, 1.1));
        c.fillStyle = ink;
        c.beginPath();
        c.arc(cx, cyy + ls * 0.52, ls * 0.12, 0, TAU);
        c.fill();
      }
      // bonfire: teepee of logs, tongues of flame, sparks and smoke
      const fa = sm(a * 1.5 - 0.1),
        Lg = NP(),
        fh = U * 0.5 * fa;
      if (fa > 0.05)
        for (let k = 0; k < 6; k++) {
          const bx2 = fx + (k / 5 - 0.5) * U * 0.95,
            tx2 = fx + (k / 5 - 0.5) * U * 0.12,
            ty2 = yb - U * 0.62;
          L(Lg, bx2, yb + U * 0.02, tx2, ty2, ok);
          L(Lg, bx2 + U * 0.035, yb + U * 0.02, tx2 + U * 0.01, ty2, ok);
        }
      const FA = NP(),
        FB = NP(),
        FO = NP();
      for (let k = 0; k < 7; k++) {
        const u = k / 6 - 0.5,
          hh = fh * (1 - Math.abs(u) * 1.1) * (1 + 0.14 * Math.sin(p * 7 + k * 2.1)) * (0.7 + R(k, 51) * 0.5),
          ww = U * (0.09 + R(k, 52) * 0.06);
        if (hh < 3) continue;
        const pts = tongue(fx + u * U * 0.6, yb - U * 0.1, hh, ww, Math.sin(p * 3 + k) * 0.25);
        if (!ok(fx + u * U * 0.7, yb - hh * 0.5, ww)) continue;
        (k % 2 ? FB : FA).addPath(shape(pts));
        CR(FO, pts, ok);
      }
      c.fillStyle = acc;
      c.fill(FA);
      c.fillStyle = acc2;
      c.fill(FB);
      ST(c, FO, ink, LW(O, 0.6));
      ST(c, Lg, ink, LW(O, 1.05));
      const SP = NP();
      for (let i = 0; i < 46; i++) {
        if (R(i, 61) > fa) continue;
        const t = (R(i, 62) + p * 0.35 + i * 0.013) % 1,
          x = fx + (R(i, 63) - 0.5) * U * 0.6 + Math.sin(t * 7 + i) * U * 0.15 * t,
          y = yb - fh * 0.6 - t * U * 1.7,
          r = (1.6 - t) * O.sc;
        if (ok(x, y, r)) spark(SP, x, y, r * 1.2);
      }
      ST(c, SP, acc, LW(O, 0.7));
      const SM = NP();
      for (let k = 0; k < 3; k++) {
        const pts = [];
        for (let j = 0; j <= 30; j++) {
          const t = j / 30;
          pts.push([
            fx + (k - 1) * U * 0.08 + Math.sin(t * 6 + p * 1.5 + k) * U * 0.14 * t + t * U * 0.5,
            yb - fh - t * U * 1.4 * fa,
          ]);
        }
        CR(SM, pts, ok);
      }
      ST(c, SM, ink2, LW(O, 0.5));
      ST(c, G, ink, LW(O, 1));
    },
  });

  // opening shot: a flock rising over rooftops under an overcast sky; chimneys, slates, a spire
  K.register('church', {
    id: 'rooftops',
    label: 'Birds over rooftops',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, cy, w } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const x0 = Math.max(O.x0 + U * 0.4, xr - U * 4.2),
        ye = cy + S * 0.72 + rise,
        yB = O.h;
      const CL = NP();
      for (let k = 0; k < 9; k++) {
        const y = cy - S * 1.05 + k * S * 0.17 + Math.sin(k * 1.7) * S * 0.03,
          len = (xr - x0) * (0.35 + R(k, 71) * 0.5),
          xs = x0 + R(k, 72) * (xr - x0 - len) + d * U * 0.3 * (k % 2 ? 1 : -1);
        const pts = [];
        for (let j = 0; j <= 40; j++) {
          const t = j / 40;
          pts.push([xs + t * len, y + Math.sin(t * 9 + k) * U * 0.025 - Math.sin(PI * t) * U * 0.08]);
        }
        CR(CL, pts, ok);
        for (let j = 0; j < 7; j++) {
          const t = 0.08 + j * 0.13,
            xx = xs + t * len,
            yy = y + U * 0.02 + Math.sin(j) * U * 0.01;
          L(CL, xx, yy, xx + len * 0.1, yy, ok);
          if (j % 2) L(CL, xx + len * 0.03, yy + U * 0.03, xx + len * 0.09, yy + U * 0.03, ok);
        }
      }
      c.globalAlpha = ga * 0.8;
      ST(c, CL, ink2, LW(O, 0.5));
      c.globalAlpha = ga;
      // spire behind the terrace
      const spx = x0 + (xr - x0) * 0.62,
        spB = ye - U * 0.2,
        spT = ye - U * 2.25 * sm(a * 1.3),
        stw = U * 0.32;
      const tow = [
          [spx - stw / 2, spB],
          [spx - stw / 2, spB - U * 0.7],
          [spx + stw / 2, spB - U * 0.7],
          [spx + stw / 2, spB],
        ],
        spi = [
          [spx - stw * 0.55, spB - U * 0.7],
          [spx, spT],
          [spx + stw * 0.55, spB - U * 0.7],
        ];
      KO(c, O, tow);
      KO(c, O, spi);
      const SPR = NP();
      PL(SPR, tow, ok);
      PL(SPR, spi, ok);
      L(SPR, spx, spT, spx, spT - U * 0.2, ok);
      L(SPR, spx - U * 0.07, spT - U * 0.13, spx + U * 0.07, spT - U * 0.13, ok);
      for (const u of [-1, 1])
        PL(
          SPR,
          [
            [spx + u * stw * 0.18, spB - U * 0.4],
            [spx + u * stw * 0.18, spB - U * 0.58],
            [spx + u * stw * 0.08, spB - U * 0.63],
            [spx - u * stw * 0.02, spB - U * 0.58],
            [spx - u * stw * 0.02, spB - U * 0.4],
          ],
          ok,
        );
      ST(c, SPR, ink, LW(O, 1));
      hatch(
        c,
        shape([
          [spx, spT],
          [spx + stw * 0.55, spB - U * 0.7],
          [spx, spB - U * 0.7],
        ]),
        spx,
        spT,
        stw,
        spB - spT,
        Math.max(2, U * 0.04),
        0.3,
        ok,
        ink2,
        LW(O, 0.45),
      );
      // the terrace: stepped roofs, slates, chimney stacks with pots, sash windows
      const H = NP(),
        HS = NP(),
        WN = NP(),
        lit = NP();
      let x = x0,
        i = 0,
        yy = ye;
      while (x < xr - 2) {
        const hw = U * (0.55 + R(i, 81) * 0.25),
          xe = Math.min(xr, x + hw),
          rh = U * 0.34,
          ey = yy,
          ry = ey - rh;
        const roof = [
            [x, ey],
            [x + U * 0.05, ry],
            [xe - U * 0.05, ry],
            [xe, ey],
          ],
          fac = [
            [x, ey],
            [xe, ey],
            [xe, yB],
            [x, yB],
          ];
        KO(c, O, fac);
        KO(c, O, roof);
        PL(H, roof, ok);
        L(H, x, ey, x, yB, ok);
        L(H, x - U * 0.02, ey, xe + U * 0.02, ey, ok);
        for (let k = 1; k < 6; k++) {
          const y = ry + (rh * k) / 6;
          L(HS, x + U * 0.05 * (1 - k / 6), y, xe - U * 0.05 * (1 - k / 6), y, ok);
        }
        for (let k = 0; k < 2; k++) {
          const wx = x + hw * (0.2 + k * 0.42),
            wy = ey + U * 0.18,
            ww = hw * 0.22,
            wh = U * 0.38;
          if (wy > yB) break;
          const wr = [
            [wx, wy],
            [wx + ww, wy],
            [wx + ww, wy + wh],
            [wx, wy + wh],
          ];
          PL(WN, wr, ok, true);
          L(WN, wx, wy + wh / 2, wx + ww, wy + wh / 2, ok);
          L(WN, wx + ww / 2, wy, wx + ww / 2, wy + wh, ok);
          if (R(i * 3 + k, 82) < 0.0 && ok(wx + ww / 2, wy + wh / 2, ww))
            lit.rect(wx + 1, wy + 1, ww - 2, wh / 2 - 2);
        }
        {
          const dw = hw * 0.2,
            dxx = x + hw * (i % 2 ? 0.66 : 0.12),
            dy0 = ey + U * 0.72,
            dh = U * 0.42;
          if (dy0 < yB) {
            PL(
              WN,
              [
                [dxx, dy0 + dh],
                [dxx, dy0],
                [dxx + dw, dy0],
                [dxx + dw, dy0 + dh],
              ],
              ok,
            );
            CR(WN, ell(dxx + dw / 2, dy0, dw / 2, dw * 0.45, 0, 12, PI, TAU), ok);
            for (let q = 1; q < 4; q++) {
              const an = PI + (q / 4) * PI;
              L(WN, dxx + dw / 2, dy0, dxx + dw / 2 + Math.cos(an) * dw * 0.5, dy0 + Math.sin(an) * dw * 0.45, ok);
            }
            L(WN, dxx + dw / 2, dy0, dxx + dw / 2, dy0 + dh, ok);
          }
        }
        const cx = xe - U * 0.02,
          cw = U * 0.16,
          chh = U * (0.28 + R(i, 83) * 0.12),
          cb = ry + rh * 0.15,
          ct = ry - chh;
        if (xe < xr - 1) {
          const st = [
            [cx - cw / 2, cb],
            [cx - cw / 2, ct],
            [cx + cw / 2, ct],
            [cx + cw / 2, cb],
          ];
          KO(c, O, st);
          PL(H, st, ok);
          L(H, cx - cw * 0.62, ct, cx + cw * 0.62, ct, ok);
          const np = 2 + Math.floor(R(i, 84) * 3);
          for (let k = 0; k < np; k++) {
            const qx = cx - cw * 0.4 + (k * cw * 0.8) / (np - 1 || 1),
              ph = U * 0.07;
            PL(
              H,
              [
                [qx - U * 0.022, ct],
                [qx - U * 0.016, ct - ph],
                [qx + U * 0.016, ct - ph],
                [qx + U * 0.022, ct],
              ],
              ok,
            );
          }
          for (let k = 1; k < 4; k++)
            L(HS, cx - cw / 2, ct + ((cb - ct) * k) / 4, cx + cw / 2, ct + ((cb - ct) * k) / 4, ok);
        }
        x = xe;
        i++;
        yy += U * 0.06;
      }
      c.fillStyle = acc;
      c.fill(lit);
      ST(c, HS, ink2, LW(O, 0.45));
      ST(c, WN, ink, LW(O, 0.6));
      ST(c, H, ink, LW(O, 1));
      // the flock lifts off the ridge and climbs up and right
      const B = NP(),
        BA = NP(),
        n = Math.round(70 * sm(a * 1.2)),
        ox = x0 + (xr - x0) * 0.3,
        oy = ye - U * 0.45;
      for (let k = 0; k < n; k++) {
        const t = cl(R(k, 91) * 0.9 + sm(a) * 0.25 + d * 0.18, 0, 1.2),
          sp = R(k, 92) - 0.5,
          x = ox + t * U * 3.1 + sp * U * (0.6 + t * 1.4) + Math.sin(t * 5 + k) * U * 0.15,
          y = oy - t * U * 2.2 + (R(k, 93) - 0.5) * U * (0.4 + t * 0.9);
        const s = U * (0.09 - 0.045 * cl(t, 0, 1)) * (0.8 + R(k, 94) * 0.5);
        if (x > w - 16 || !ok(x, y, s * 1.2)) continue;
        gull(k % 9 == 4 ? BA : B, x, y, s, 0.5 + 0.5 * Math.sin(p * 9 + k * 1.7));
      }
      ST(c, B, ink, LW(O, 1));
      ST(c, BA, acc, LW(O, 1.1));
    },
  });

  // the record's own instrument: Hozier plays the organ; a pipe front under a gothic arch; E minor
  K.register('church', {
    id: 'organ',
    label: 'Organ in E minor',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const ax = xr - U * 1.1 + d * U * 0.06,
        W = U * 1.85,
        yb = cy + S * 0.95 + rise,
        ys = yb - U * 1.3,
        ar = W * 0.8,
        hi = W / 2 - U * 0.09,
        ri = ar - U * 0.09;
      const A1 = archPts(ax, yb, ys, W / 2, ar),
        A2 = archPts(ax, yb, ys, hi, ri);
      KO(c, O, A1);
      const AR = NP();
      CR(AR, A1, ok);
      CR(AR, A2, ok);
      const archY = (x) => {
        const u = Math.abs(x - ax),
          cxl = hi - ri;
        return ys - Math.sqrt(Math.max(0, ri * ri - (u - cxl) ** 2));
      };
      hatch(
        c,
        shape(A2),
        ax - hi,
        ys - W,
        hi * 2,
        yb - ys + W,
        Math.max(2, U * 0.03),
        PI / 2,
        ok,
        ink2,
        LW(O, 0.35),
      );
      // pipe front: three towers and two flats
      const P = NP(),
        PH = NP(),
        M = NP(),
        Mf = NP(),
        base = ys + U * 0.55,
        inner = W / 2 - U * 0.17,
        n = 25,
        pw = (inner * 2) / n;
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n) * 2 - 1,
          tw = Math.abs(u),
          prof =
            tw < 0.28
              ? 1.2 - tw * 0.8
              : tw > 0.7
                ? 1 - (1 - tw) * 0.5
                : 0.58 + 0.06 * Math.cos(((tw - 0.49) / 0.21) * PI),
          x = ax + u * inner,
          hh =
            Math.min(U * (0.5 + 0.95 * prof), base - archY(x + (u < 0 ? -1 : 1) * pw * 0.45) - U * 0.06) *
            sm(a * 1.6 - 0.15 - tw * 0.2);
        if (hh < 4) continue;
        const mw = pw * 0.42,
          top = base - hh,
          mouth = base - U * 0.05,
          foot = base + U * 0.26;
        const body = [
          [x - mw, mouth],
          [x - mw, top],
          [x + mw, top],
          [x + mw, mouth],
          [x + mw * 0.25, foot],
          [x - mw * 0.25, foot],
        ];
        KO(c, O, body);
        PL(P, body, ok, true);
        L(PH, x + mw * 0.35, top + 2, x + mw * 0.35, mouth, ok);
        L(PH, x + mw * 0.7, top + 2, x + mw * 0.7, mouth, ok);
        PL(
          M,
          [
            [x - mw * 0.6, mouth - U * 0.03],
            [x - mw * 0.6, mouth - U * 0.09],
            [x + mw * 0.6, mouth - U * 0.09],
            [x + mw * 0.6, mouth - U * 0.03],
          ],
          ok,
        );
        if (j % 4 == 2 && ok(x, mouth - U * 0.06, mw))
          Mf.rect(x - mw * 0.55, mouth - U * 0.085, mw * 1.1, U * 0.05);
      }
      c.fillStyle = acc;
      c.fill(Mf);
      // case and console: two manuals, stop knobs
      const cs = NP(),
        ky = base + U * 0.4,
        kw = W * 0.66;
      L(cs, ax - inner - U * 0.06, base + U * 0.26, ax + inner + U * 0.06, base + U * 0.26, ok);
      L(cs, ax - inner - U * 0.06, base + U * 0.3, ax + inner + U * 0.06, base + U * 0.3, ok);
      const KB = NP(),
        KF = NP();
      for (let m = 0; m < 2; m++) {
        const y = ky + m * U * 0.16,
          x1 = ax - kw / 2 + m * U * 0.05,
          x2 = ax + kw / 2 - m * U * 0.05;
        PL(
          cs,
          [
            [x1, y],
            [x2, y],
            [x2, y + U * 0.12],
            [x1, y + U * 0.12],
          ],
          ok,
          true,
        );
        const nk = 35,
          kq = (x2 - x1) / nk;
        for (let q = 0; q <= nk; q++) {
          const xx = x1 + kq * q;
          L(KB, xx, y + U * 0.05, xx, y + U * 0.12, ok);
          const t = q % 7;
          if (q < nk && (t == 0 || t == 1 || t == 3 || t == 4 || t == 5) && ok(xx, y, 2))
            KF.rect(xx + kq * 0.62, y + U * 0.005, kq * 0.72, U * 0.065);
        }
      }
      for (const s of [-1, 1])
        for (let q = 0; q < 6; q++) {
          const x = ax + s * (kw / 2 + U * 0.1 + (q % 2) * U * 0.085),
            y = ky + U * 0.03 + Math.floor(q / 2) * U * 0.1;
          if (!ok(x, y, 4)) continue;
          CR(cs, ell(x, y, U * 0.03, U * 0.03, 0, 12), ok);
          if (R(q + s * 7, 7) < 0.5) KF.rect(x - U * 0.013, y - U * 0.013, U * 0.026, U * 0.026);
        }
      c.fillStyle = ink;
      c.fill(KF);
      ST(c, KB, ink2, LW(O, 0.45));
      ST(c, PH, ink2, LW(O, 0.4));
      ST(c, M, ink, LW(O, 0.6));
      ST(c, P, ink, LW(O, 0.85));
      ST(c, cs, ink, LW(O, 0.9));
      ST(c, AR, ink, LW(O, 1.1));
      // ribbon of staff: one sharp (E minor), the chord E G B, slow tempo
      const sx0 = ax - W / 2 - U * 2.2,
        sx1 = ax - W / 2 - U * 0.15,
        gp = Math.max(3.4, U * 0.065),
        sy = (x) => cy - S * 0.52 + Math.sin(((x - sx0) / U) * 1.6 + p * 0.8) * U * 0.12,
        se = sx0 + (sx1 - sx0) * sm(a * 1.4);
      const SF = NP();
      for (let l = -2; l <= 2; l++) {
        const pts = [];
        for (let x = sx0; x <= se; x += 4) pts.push([x, sy(x) + l * gp]);
        CR(SF, pts, ok);
      }
      ST(c, SF, ink, LW(O, 0.6));
      if (a > 0.35) {
        c.globalAlpha = ga * sm(a * 2 - 0.7);
        txt(c, O, '♯', sx0 + gp * 2.2, sy(sx0 + gp * 2.2) - gp * 2, gp * 3.4, ink);
        const NO = NP();
        for (let q = 0; q < 3; q++) {
          const x = sx0 + (sx1 - sx0) * (0.3 + q * 0.24);
          if (x > se) break;
          const y0 = sy(x);
          for (const st of [1, 0, -1]) {
            const y = y0 + st * gp;
            if (ok(x, y, gp)) CR(NO, ell(x, y, gp * 0.72, gp * 0.48, -0.35, 14), ok);
          }
        }
        ST(c, NO, ink, LW(O, 1.3));
        txt(c, O, '♩ = 63', sx0 + U * 0.15, sy(sx0) - gp * 5, gp * 2.4, ink2, 'left');
      }
    },
  });

  /* =============================== IRIS =============================== */
  // a long-coated figure seen from behind
  function coatFig(c, P, x, y, H, lean = 0) {
    const hw = H * 0.1,
      sh = H * 0.125;
    P.moveTo(x + H * 0.068, y - H * 0.915);
    P.arc(x, y - H * 0.915, H * 0.068, 0, TAU);
    const o = [
      [x - sh * 0.4, y - H * 0.86],
      [x - sh * 0.95, y - H * 0.8],
      [x - sh * 1.05, y - H * 0.62],
      [x - hw * 1.3 + lean, y - H * 0.12],
      [x - hw * 0.15 + lean, y - H * 0.1],
      [x - hw * 0.12 + lean, y],
      [x - hw * 0.45 + lean, y],
      [x - hw * 0.5 + lean, y - H * 0.1],
      [x + hw * 0.5 + lean, y - H * 0.1],
      [x + hw * 0.45 + lean, y],
      [x + hw * 0.12 + lean, y],
      [x + hw * 0.15 + lean, y - H * 0.1],
      [x + hw * 1.3 + lean, y - H * 0.12],
      [x + sh * 1.05, y - H * 0.62],
      [x + sh * 0.95, y - H * 0.8],
      [x + sh * 0.4, y - H * 0.86],
    ];
    P.moveTo(o[0][0], o[0][1]);
    for (const q of o) P.lineTo(q[0], q[1]);
    P.closePath();
  }
  // feather: quill with barbs
  function feather(P, x, y, len, ang, ok) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      pt = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
    const A = pt(0, 0),
      B = pt(len, 0);
    if (!ok(A[0], A[1], len * 0.3) || !ok(B[0], B[1], len * 0.3)) return;
    P.moveTo(A[0], A[1]);
    P.lineTo(B[0], B[1]);
    for (let i = 2; i <= 12; i++) {
      const u = (len * i) / 13,
        wv = len * 0.2 * Math.sin(PI * Math.min(1, (i / 12) * 1.05)),
        s1 = pt(u, 0),
        e1 = pt(u + len * 0.12, -wv),
        e2 = pt(u + len * 0.12, wv);
      P.moveTo(s1[0], s1[1]);
      P.lineTo(e1[0], e1[1]);
      P.moveTo(s1[0], s1[1]);
      P.lineTo(e2[0], e2[1]);
    }
  }
  // City of Angels: the angels in overcoats gather on the beach to watch the dawn
  K.register('iris', {
    id: 'dawn',
    label: 'Angels at dawn',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w, h } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const x0 = Math.max(O.r.x + O.r.w + U * 0.3, xr - U * 4.3),
        hz = cy + S * 0.12,
        yb = hz + U * 0.62,
        sx = xr - U * 1.55 + d * U * 0.2,
        sr = U * 0.42,
        sy = hz + sr * 0.9 - sm(a) * sr * 1.25;
      // rays and sun above the horizon
      c.save();
      c.beginPath();
      c.rect(0, 0, w, hz);
      c.clip();
      const RY = NP();
      for (let k = 0; k < 26; k++) {
        const an = PI + (k / 25) * PI,
          l = sr * (k % 2 ? 1.7 : 2.4) * sm(a * 1.4 - 0.2);
        L(
          RY,
          sx + Math.cos(an) * sr * 1.2,
          sy + Math.sin(an) * sr * 1.2,
          sx + Math.cos(an) * (sr * 1.2 + l),
          sy + Math.sin(an) * (sr * 1.2 + l),
          ok,
        );
      }
      ST(c, RY, ink2, LW(O, 0.55));
      if (ok(sx, sy - sr * 0.3, sr * 0.6)) {
        c.fillStyle = acc;
        c.beginPath();
        c.arc(sx, sy, sr, 0, TAU);
        c.fill();
      }
      const SR = NP();
      CR(SR, ell(sx, sy, sr, sr, 0, 48), ok);
      CR(SR, ell(sx, sy, sr * 1.12, sr * 1.12, 0, 48), ok);
      ST(c, SR, ink, LW(O, 0.8));
      c.restore();
      // sea: strokes widen toward the shore, glitter under the sun
      const SE = NP(),
        GL = NP();
      L(SE, x0, hz, xr + U * 0.2, hz, ok);
      for (let k = 1; k < 11; k++) {
        const t = k / 11,
          y = hz + (yb - hz - U * 0.12) * t * t;
        for (let j = 0; j < 10; j++) {
          const xx = x0 + (xr - x0) * R(k * 13 + j, 3),
            ln = U * (0.08 + 0.3 * t) * R(k * 7 + j, 4);
          if (Math.abs(xx - sx) < sr * (0.6 + t)) continue;
          L(SE, xx, y, xx + ln, y, ok);
        }
        const gw = sr * (0.5 + t * 0.9);
        for (let j = 0; j < 3; j++) {
          const xx = sx + (R(k * 5 + j, 6) - 0.5) * gw * 2,
            ln = U * 0.03 + t * U * 0.08;
          L(GL, xx, y, xx + ln, y, ok);
        }
      }
      ST(c, SE, ink2, LW(O, 0.55));
      ST(c, GL, acc, LW(O, 1.1));
      // the breaker rolling in, foam scallops at the shore
      const WV = NP(),
        wy = yb - U * 0.1,
        ph = p * 2.2;
      const crest = [];
      for (let x = x0; x <= xr + U * 0.2; x += 4) {
        const t = (x - x0) / U;
        crest.push([x, wy - U * 0.05 * Math.sin(t * 2.4 + ph) - U * 0.03 * Math.sin(t * 5.1 - ph)]);
      }
      CR(WV, crest, ok);
      for (let x = x0 + U * 0.1; x < xr; x += U * 0.22) {
        const y = wy - U * 0.05 * Math.sin(((x - x0) / U) * 2.4 + ph);
        CR(WV, ell(x, y + U * 0.035, U * 0.06, U * 0.03, 0, 10, PI, TAU * 0.95), ok);
      }
      const fo = [];
      for (let x = x0; x <= xr + U * 0.2; x += 4)
        fo.push([x, yb + Math.sin(((x - x0) / U) * 7 + ph * 0.6) * U * 0.012]);
      CR(WV, fo, ok);
      ST(c, WV, ink, LW(O, 0.8));
      const SD = NP();
      for (let i = 0; i < 150; i++) {
        const x = x0 + R(i, 11) * (xr - x0),
          y = yb + U * 0.05 + Math.pow(R(i, 12), 0.8) * (h - yb);
        dotsP(SD, x, y, (0.35 + R(i, 13) * 0.6) * O.sc, ok);
      }
      c.fillStyle = ink2;
      c.fill(SD);
      // the angels: overcoats, backs to us, facing the sun
      const F = NP(),
        n = 7;
      for (let k = 0; k < n; k++) {
        if (R(k, 21) > a * 1.35) continue;
        const dep = R(k, 22),
          x =
            Math.max(x0, xr - U * 3.3) +
            U * 0.25 +
            (xr - Math.max(x0, xr - U * 3.3) - U * 0.45) * ((k + 0.5) / n) +
            (R(k, 23) - 0.5) * U * 0.2,
          y = yb + U * 0.12 + dep * U * 0.42,
          H = U * (0.62 + dep * 0.5) * (1 - 0.1 * (1 - sm(a)));
        if (!ok(x, y - H * 0.5, H * 0.32)) continue;
        coatFig(c, F, x, y, H, (R(k, 24) - 0.5) * H * 0.04);
      }
      c.fillStyle = ink;
      c.fill(F);
      // one feather adrift
      const FT = NP();
      feather(
        FT,
        sx - U * 1.5 + Math.sin(p * 1.3) * U * 0.3,
        cy - S * 0.7 + ((p * 0.35) % 1) * U * 0.6,
        U * 0.32,
        0.6 + p * 0.7,
        ok,
      );
      ST(c, FT, acc2, LW(O, 0.7));
    },
  });

  // Seth gives up being an angel: the jump from the top of a downtown tower at first light
  K.register('iris', {
    id: 'fall',
    label: 'The fall',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w, h } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const tx = xr - U * 1.15,
        fw = U * 0.95,
        sw = U * 0.38,
        sk = -U * 0.14,
        ty = cy - S * 1.2 + U * 0.35 + rise * 1.5,
        tb = h + 4,
        xl = tx - fw / 2,
        xR = tx + fw / 2;
      // dawn glow behind
      const GL = NP();
      for (let k = 1; k < 7; k++)
        CR(GL, ell(xl - U * 0.6, cy + S * 0.35, U * k * 0.32, U * k * 0.26, 0, 60, PI * 1.05, TAU), ok);
      ST(c, GL, acc2, LW(O, 0.6));
      // low city at the foot
      const LC = NP(),
        cb = cy + S * 0.95;
      let x = Math.max(O.r.x + O.r.w + U * 0.2, xr - U * 4.3),
        i = 0;
      while (x < xr + U * 0.2) {
        const bw = U * (0.25 + R(i, 31) * 0.3),
          bh = U * (0.2 + R(i, 32) * 0.55);
        const b = [
          [x, tb],
          [x, cb - bh],
          [x + bw, cb - bh],
          [x + bw, tb],
        ];
        if (x + bw < xl - U * 0.05 || x > xR + sw) {
          KO(c, O, b);
          PL(LC, b, ok);
          for (let k = 1; k < 4; k++)
            L(LC, x + (bw * k) / 4, cb - bh + U * 0.06, x + (bw * k) / 4, cb - bh + U * 0.2, ok);
        }
        x += bw;
        i++;
      }
      ST(c, LC, ink2, LW(O, 0.7));
      // the tower: front face with floor grid, shaded side, stepped crown
      const front = [
          [xl, tb],
          [xl, ty],
          [xR, ty],
          [xR, tb],
        ],
        side = [
          [xR, tb],
          [xR, ty],
          [xR + sw, ty + sk],
          [xR + sw, tb],
        ];
      KO(c, O, front);
      KO(c, O, side);
      const T = NP(),
        TG = NP();
      PL(T, front, ok);
      PL(T, side, ok);
      for (let y = ty + U * 0.1; y < tb; y += U * 0.075) {
        L(TG, xl, y, xR, y, ok);
        L(TG, xR, y, xR + sw, y + sk, ok);
      }
      for (let k = 1; k < 8; k++) L(TG, xl + (fw * k) / 8, ty + U * 0.08, xl + (fw * k) / 8, tb, ok);
      hatch(c, shape(side), xR, ty + sk, sw, tb - ty, Math.max(2, U * 0.03), PI / 2, ok, ink2, LW(O, 0.45));
      const cr1 = [
        [xl + fw * 0.12, ty],
        [xl + fw * 0.12, ty - U * 0.12],
        [xR - fw * 0.12, ty - U * 0.12],
        [xR - fw * 0.12, ty],
      ];
      KO(c, O, cr1);
      PL(T, cr1, ok);
      L(T, tx, ty - U * 0.12, tx, ty - U * 0.42, ok);
      L(T, tx - U * 0.04, ty - U * 0.3, tx + U * 0.04, ty - U * 0.3, ok);
      ST(c, TG, ink2, LW(O, 0.45));
      ST(c, T, ink, LW(O, 1.05));
      // the falling figure: arms out, coat flaring upward, streaks above
      const f = cl(0.15 + sm(a) * 0.3 + d * 0.45, 0, 1),
        fy = ty + U * 0.6 + f * (cb - ty - U * 0.9),
        fx = xl - U * 0.3 - f * U * 0.12,
        H = U * 0.5;
      if (ok(fx, fy, H * 0.7)) {
        c.save();
        c.translate(fx, fy);
        c.rotate(PI * 0.86 + d * 0.25);
        const F = NP();
        coatFig(c, F, 0, H * 0.5, H, 0);
        F.moveTo(-H * 0.1, -H * 0.05);
        F.lineTo(-H * 0.33, H * 0.12);
        F.lineTo(-H * 0.2, H * 0.28);
        F.lineTo(H * 0.2, H * 0.28);
        F.lineTo(H * 0.33, H * 0.12);
        F.lineTo(H * 0.1, -H * 0.05);
        c.fillStyle = ink;
        c.fill(F);
        c.strokeStyle = ink;
        c.lineWidth = Math.max(1.2, H * 0.06);
        c.beginPath();
        c.moveTo(-H * 0.1, -H * 0.27);
        c.lineTo(-H * 0.55, -H * 0.38);
        c.moveTo(H * 0.1, -H * 0.27);
        c.lineTo(H * 0.55, -H * 0.4);
        c.stroke();
        c.restore();
        const MS = NP();
        for (let k = 0; k < 5; k++) {
          const xx = fx + (k - 2) * H * 0.15,
            l = H * (0.5 + R(k, 41) * 0.6);
          L(MS, xx, fy - H * 0.62, xx, fy - H * 0.62 - l, ok);
        }
        ST(c, MS, ink2, LW(O, 0.55));
      }
      // feathers shed from the roof edge
      const FT = NP();
      for (let k = 0; k < 7; k++) {
        if (R(k, 51) > a) continue;
        const t = (R(k, 52) + p * 0.25) % 1,
          xx = xl - U * 0.1 - t * U * 1.6 + Math.sin(t * 6 + k) * U * 0.25,
          yy = ty + t * U * 1.8 + R(k, 53) * U * 0.3;
        feather(FT, xx, yy, U * 0.17, k + p * 1.1 + t * 2, ok);
      }
      ST(c, FT, acc, LW(O, 0.7));
    },
  });

  // the odd tuning: B D D D D D on the headstock; Tim Pierce's mandolin; verses in 6/8
  K.register('iris', {
    id: 'tuning',
    label: 'B D D D D D',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w, h } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const nx = xr - U * 1.75 + d * U * 0.1,
        ny = cy + S * 0.28 + rise,
        ang = 0.42 + d * 0.04,
        ca = Math.cos(ang),
        sa = Math.sin(ang),
        T = (u, v) => [nx + u * ca - v * sa, ny + u * sa + v * ca]; // v up = negative
      const Hl = U * 1.35,
        nw = U * 0.2,
        G = NP(),
        GD = NP(),
        ST2 = NP(),
        TK = NP();
      // headstock outline (local: x across, y along; negative y = toward the tip)
      const hs = [
        [-nw, 0],
        [-nw * 1.05, -Hl * 0.15],
        [-nw * 1.55, -Hl * 0.4],
        [-nw * 1.6, -Hl * 0.92],
        [-nw * 1.2, -Hl * 1.02],
        [0, -Hl * 0.98],
        [nw * 1.2, -Hl * 1.04],
        [nw * 1.6, -Hl * 0.92],
        [nw * 1.55, -Hl * 0.4],
        [nw * 1.05, -Hl * 0.15],
        [nw, 0],
      ];
      const hsp = [];
      for (let i = 0; i < hs.length - 1; i++) {
        const A = hs[i],
          B = hs[i + 1];
        for (let k = 0; k < 6; k++) {
          const t = k / 6;
          hsp.push(T(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t));
        }
      }
      hsp.push(T(...hs[hs.length - 1]));
      KO(c, O, hsp);
      CR(G, hsp, ok);
      // neck and frets running away down-left
      const nl = U * 3.4,
        fb = [T(-nw, 0), T(-nw * 1.25, nl), T(nw * 1.25, nl), T(nw, 0)];
      KO(c, O, fb);
      PL(G, fb, ok);
      for (let k = 0; k <= 14; k++) {
        const v = nl * 1.9 * (1 - Math.pow(2, -k / 12));
        if (v > nl) break;
        const ww = nw * (1 + (0.25 * v) / nl),
          A = T(-ww, v),
          B = T(ww, v);
        L(GD, A[0], A[1], B[0], B[1], ok);
        if ([3, 5, 7, 9].includes(k)) {
          const v2 = nl * 1.9 * (1 - Math.pow(2, -(k - 0.5) / 12)),
            D = T(0, v2);
          dotsP(TK, D[0], D[1], U * 0.022, ok);
        }
      }
      const nut = [T(-nw, 0), T(nw, 0)];
      L(G, nut[0][0], nut[0][1], nut[1][0], nut[1][1], ok);
      L(G, T(-nw, -U * 0.03)[0], T(-nw, -U * 0.03)[1], T(nw, -U * 0.03)[0], T(nw, -U * 0.03)[1], ok);
      // tuners: 3 per side, lettered B D D | D D D; strings fan from posts to the nut
      const notes = ['B', 'D', 'D', 'D', 'D', 'D'],
        gp2 = sm(a * 1.5 - 0.2);
      for (let s = 0; s < 6; s++) {
        const left = s < 3,
          row = left ? s : 5 - s,
          v = -Hl * (0.32 + row * 0.25),
          u = (left ? -1 : 1) * nw * 0.95,
          post = T(u, v),
          key = T((left ? -1 : 1) * nw * 2.25, v),
          lab = T((left ? -1 : 1) * nw * 3.25, v);
        CR(G, ell(post[0], post[1], U * 0.04, U * 0.04, 0, 12), ok);
        L(GD, T((left ? -1 : 1) * nw * 1.55, v)[0], T((left ? -1 : 1) * nw * 1.55, v)[1], key[0], key[1], ok);
        CR(G, ell(key[0], key[1], U * 0.08, U * 0.05, ang, 14), ok);
        const sx = ((s - 2.5) / 2.5) * nw * 0.8,
          n0 = T(sx, 0),
          e = T(sx * 1.2, nl * gp2);
        L(ST2, post[0], post[1], n0[0], n0[1], ok);
        L(ST2, n0[0], n0[1], e[0], e[1], ok);
        if (a > 0.3) {
          c.globalAlpha = ga * sm(a * 2.2 - 0.6);
          txt(c, O, notes[s], lab[0], lab[1], Math.max(9, U * 0.15), s == 0 ? acc : ink);
          c.globalAlpha = ga;
        }
      }
      c.fillStyle = ink;
      c.fill(TK);
      ST(c, GD, ink2, LW(O, 0.6));
      ST(c, ST2, ink, LW(O, 0.55));
      ST(c, G, ink, LW(O, 1.05));
      // mandolin, lower right: teardrop body, round hole, four pairs of strings
      const mx = xr - U * 0.6,
        my = cy + S * 1.05 + rise * 0.5,
        mr = U * 0.4,
        ma = -0.25,
        mc = Math.cos(ma),
        ms = Math.sin(ma),
        M = (u, v) => [mx + u * mc - v * ms, my + u * ms + v * mc],
        MP = NP(),
        MD = NP();
      const mb = [
        ...cub([mr, 0], [mr, -mr * 0.62], [mr * 0.45, -mr * 1.08], [mr * 0.15, -mr * 1.32]).map((q) => M(...q)),
        ...cub([-mr * 0.15, -mr * 1.32], [-mr * 0.45, -mr * 1.08], [-mr, -mr * 0.62], [-mr, 0]).map((q) =>
          M(...q),
        ),
        ...ell(0, 0, mr, mr, 0, 24, PI, 0).map((q) => M(...q)),
      ];
      KO(c, O, mb);
      CR(MP, mb, ok);
      CR(MP, ell(...M(0, -mr * 0.45), mr * 0.24, mr * 0.24, 0, 24), ok);
      CR(MD, ell(...M(0, -mr * 0.45), mr * 0.3, mr * 0.3, 0, 24), ok);
      const mn = [
        M(-mr * 0.13, -mr * 1.3),
        M(-mr * 0.11, -mr * 2.1),
        M(mr * 0.11, -mr * 2.1),
        M(mr * 0.13, -mr * 1.3),
      ];
      KO(c, O, mn);
      PL(MP, mn, ok);
      const mh = [
        M(-mr * 0.2, -mr * 2.1),
        M(-mr * 0.22, -mr * 2.65),
        M(mr * 0.22, -mr * 2.65),
        M(mr * 0.2, -mr * 2.1),
      ];
      KO(c, O, mh);
      PL(MP, mh, ok);
      for (let k = 0; k < 4; k++) {
        const v = -mr * (2.2 + k * 0.12);
        for (const s2 of [-1, 1]) {
          const A = M(s2 * mr * 0.22, v),
            B = M(s2 * mr * 0.34, v);
          L(MD, A[0], A[1], B[0], B[1], ok);
        }
      }
      for (let k = 0; k < 8; k++) {
        const u = (k - 3.5) * mr * 0.022;
        const A = M(u, mr * 0.55),
          B = M(u * 1.3, -mr * 2.1);
        L(MD, A[0], A[1], B[0], B[1], ok);
      }
      const br = [M(-mr * 0.2, mr * 0.35), M(mr * 0.2, mr * 0.35)];
      L(MP, br[0][0], br[0][1], br[1][0], br[1][1], ok);
      ST(c, MD, ink2, LW(O, 0.5));
      ST(c, MP, ink, LW(O, 0.95));
      // a staff in 6/8 above the headstock
      const sx0 = Math.max(O.r.x + O.r.w + U * 0.2, nx - U * 2.4),
        sx1 = nx - U * 0.2,
        gp = Math.max(3.4, U * 0.06),
        syf = (x) => cy - S * 0.62 + Math.sin(((x - sx0) / U) * 1.2 - p * 0.7) * U * 0.1,
        se = sx0 + (sx1 - sx0) * sm(a * 1.3);
      const SF = NP();
      for (let l = -2; l <= 2; l++) {
        const pts = [];
        for (let x = sx0; x <= se; x += 4) pts.push([x, syf(x) + l * gp]);
        CR(SF, pts, ok);
      }
      ST(c, SF, ink, LW(O, 0.55));
      if (a > 0.4) {
        const tx0 = sx0 + gp * 1.8;
        c.globalAlpha = ga * sm(a * 2 - 0.8);
        txt(c, O, '6', tx0, syf(tx0) - gp, gp * 2.3, ink);
        txt(c, O, '8', tx0, syf(tx0) + gp, gp * 2.3, ink);
        const NF = NP(),
          NS = NP();
        for (let g = 0; g < 2; g++)
          for (let q = 0; q < 3; q++) {
            const x = sx0 + (sx1 - sx0) * (0.25 + g * 0.36 + q * 0.1);
            if (x > se) continue;
            const y = syf(x) + gp * (1 - q) * 0.5 + gp * 0.5;
            if (!ok(x, y, gp)) continue;
            NF.addPath(shape(ell(x, y, gp * 0.62, gp * 0.42, -0.35, 12)));
            L(NS, x + gp * 0.55, y, x + gp * 0.55, y - gp * 3.2, ok);
          }
        c.fillStyle = ink;
        c.fill(NF);
        for (let g = 0; g < 2; g++) {
          const xa = sx0 + (sx1 - sx0) * (0.25 + g * 0.36) + gp * 0.55,
            xb = xa + (sx1 - sx0) * 0.2;
          if (xb > se) continue;
          L(NS, xa, syf(xa) - gp * 2.4, xb, syf(xb) - gp * 2.9, ok);
        }
        ST(c, NS, ink, LW(O, 1));
      }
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
      Math.max(Math.sqrt(Math.max(0, 0.1296 - (t - 0.3) ** 2)), Math.sqrt(Math.max(0, 0.0729 - (t - 0.76) ** 2)));
    const Lp = [],
      Rp = [];
    for (let k = 0; k <= 40; k++) {
      const t = -0.06 + (k / 40) * 1.09,
        wv = hw(t) * bl;
      Lp.push(T(-wv, t * bl));
      Rp.push(T(wv, t * bl));
    }
    const out = Lp.concat(Rp.reverse());
    KO(c, O, out);
    CR(P, out, ok, true);
    const nk = [
      T(-len * 0.022, bl * 1.0),
      T(-len * 0.018, len * 0.86),
      T(len * 0.018, len * 0.86),
      T(len * 0.022, bl * 1.0),
    ];
    KO(c, O, nk);
    PL(P, nk, ok);
    const hd = [
      T(-len * 0.026, len * 0.86),
      T(-len * 0.034, len),
      T(len * 0.034, len),
      T(len * 0.026, len * 0.86),
    ];
    KO(c, O, hd);
    PL(P, hd, ok, true);
    CR(P, ell(...T(0, bl * 0.7), bl * 0.1, bl * 0.1, 0, 20), ok);
    CR(PD, ell(...T(0, bl * 0.7), bl * 0.125, bl * 0.125, 0, 20), ok);
    const br = [
      T(-bl * 0.14, bl * 0.24),
      T(bl * 0.14, bl * 0.24),
      T(bl * 0.14, bl * 0.29),
      T(-bl * 0.14, bl * 0.29),
    ];
    PL(P, br, ok, true);
    for (let k = 0; k < (len > U0 * 1.6 ? 6 : 3); k++) {
      const nn = len > U0 * 1.6 ? 6 : 3,
        u = ((k - (nn - 1) / 2) * len * 0.036) / nn,
        A = T(u, bl * 0.265),
        B = T(u * 0.6, len * 0.86);
      L(PD, A[0], A[1], B[0], B[1], ok);
    }
    for (let k = 1; k < (len > U0 * 1.6 ? 10 : 6); k++) {
      const v = bl + ((len * 0.86 - bl) * (1 - Math.pow(0.86, k))) / (1 - Math.pow(0.86, 10)),
        A = T(-len * 0.02, v),
        B = T(len * 0.02, v);
      L(PD, A[0], A[1], B[0], B[1], ok);
    }
    for (let k = 0; k < 3; k++)
      for (const sd of [-1, 1]) {
        const A = T(sd * len * 0.034, len * (0.885 + k * 0.04)),
          B = T(sd * len * 0.055, len * (0.885 + k * 0.04));
        L(P, A[0], A[1], B[0], B[1], ok);
      }
    return T;
  }
  // a guitar stand: A-frame under the body
  function gStand(P, x, y, s, ok) {
    L(P, x - s * 0.28, y, x, y - s * 0.5, ok);
    L(P, x + s * 0.28, y, x, y - s * 0.5, ok);
    L(P, x - s * 0.3, y - s * 0.08, x + s * 0.3, y - s * 0.08, ok);
    L(P, x, y - s * 0.5, x, y - s * 1.25, ok);
  }
  // a pair of bongos (smaller macho left, larger hembra right) on the floor or a stand; top at y
  function bongos(c, O, P, PD, x, y, r, ok) {
    const D = [
      [x - r * 1.12, r * 0.82],
      [x + r * 1.05, r],
    ];
    for (const [cx, rr] of D) {
      const hgt = rr * 1.25,
        bt = rr * 0.78,
        top = ell(cx, y, rr, rr * 0.32, 0, 28),
        sh = [
          [cx - rr, y],
          [cx - bt, y + hgt],
          [cx + bt, y + hgt],
          [cx + rr, y],
        ];
      KO(c, O, sh.concat(ell(cx, y, rr, rr * 0.32, 0, 16, 0, PI)));
      KO(c, O, top);
      PL(P, sh, ok);
      CR(P, ell(cx, y + hgt, bt, bt * 0.3, 0, 20, 0, PI), ok);
      CR(P, top, ok);
      CR(PD, ell(cx, y + rr * 0.07, rr * 1.02, rr * 0.33, 0, 24, 0, PI), ok);
      for (let k = 0; k < 4; k++) {
        const t = (k + 0.5) / 4,
          u = Math.cos(PI - t * PI),
          xx = cx + u * rr * 0.98,
          yy = y + Math.sin(t * PI) * rr * 0.3;
        L(PD, xx, yy, cx + u * bt * 0.98, y + hgt * 0.82 + Math.sin(t * PI) * bt * 0.28, ok);
        L(P, xx - rr * 0.05, yy + rr * 0.1, xx + rr * 0.05, yy + rr * 0.1, ok);
      }
      hatch(
        c,
        shape(sh),
        cx,
        y,
        rr,
        hgt,
        Math.max(2, rr * 0.12),
        PI / 2,
        (px, py) => ok(px, py) && px > cx + rr * 0.25,
        O.ink2,
        LW(O, 0.45),
      );
    }
    const bk = [
      [x - r * 0.32, y + r * 0.3],
      [x + r * 0.08, y + r * 0.3],
      [x + r * 0.08, y + r * 0.75],
      [x - r * 0.32, y + r * 0.75],
    ];
    KO(c, O, bk);
    PL(P, bk, ok, true);
  }
  // front-view drum kit standing on the floor at y; s = bass drum diameter
  function kit(c, O, P, PD, x, y, s, ok, acc) {
    const cyl = (cx, ty, rx, hh) => {
      const top = ell(cx, ty, rx, rx * 0.28, 0, 28),
        body = [
          [cx - rx, ty],
          [cx - rx, ty + hh],
          ...ell(cx, ty + hh, rx, rx * 0.28, 0, 16, PI, 0).slice(1, -1),
          [cx + rx, ty + hh],
          [cx + rx, ty],
        ];
      KO(c, O, body);
      KO(c, O, top);
      PL(
        P,
        [
          [cx - rx, ty],
          [cx - rx, ty + hh],
        ],
        ok,
      );
      PL(
        P,
        [
          [cx + rx, ty],
          [cx + rx, ty + hh],
        ],
        ok,
      );
      CR(P, ell(cx, ty + hh, rx, rx * 0.28, 0, 16, 0, PI), ok);
      CR(P, top, ok);
      for (let k = 1; k < 6; k++) {
        const u = -1 + k / 3,
          xx = cx + u * rx * 0.98;
        if (Math.abs(u) < 1)
          L(PD, xx, ty + Math.sqrt(1 - u * u) * rx * 0.28, xx, ty + hh + Math.sqrt(1 - u * u) * rx * 0.28, ok);
      }
    };
    const cym = (cx, cy0, rx, tilt) => {
      const e = ell(cx, cy0, rx, rx * 0.12, tilt, 30);
      KO(c, O, e);
      CR(P, e, ok);
      CR(PD, ell(cx, cy0, rx * 0.55, rx * 0.06, tilt, 20), ok);
      CR(P, ell(cx, cy0 - rx * 0.04, rx * 0.1, rx * 0.05, tilt, 10), ok);
    };
    const tri = (cx, ty, l) => {
      L(PD, cx, ty, cx, y - l * 0.25, ok);
      L(PD, cx, y - l * 0.25, cx - l * 0.25, y, ok);
      L(PD, cx, y - l * 0.25, cx + l * 0.25, y, ok);
      L(PD, cx, y - l * 0.25, cx, y, ok);
    };
    // stands first
    tri(x - s * 1.25, y - s * 1.0, s * 0.5);
    L(PD, x + s * 0.78, y - s * 1.48, x + s * 0.6, y - s * 0.3, ok);
    tri(x + s * 0.6, y - s * 0.3, s * 0.4);
    tri(x - s * 0.78, y - s * 0.55, s * 0.42);
    cym(x - s * 1.25, y - s * 1.02, s * 0.27, 0);
    cym(x - s * 1.25, y - s * 0.98, s * 0.27, 0);
    cyl(x + s * 0.95, y - s * 0.82, s * 0.3, s * 0.55);
    L(PD, x + s * 0.72, y - s * 0.25, x + s * 0.68, y, ok);
    L(PD, x + s * 1.18, y - s * 0.25, x + s * 1.22, y, ok);
    // bass drum head
    const bc = y - s * 0.5,
      bh = ell(x, bc, s * 0.5, s * 0.5, 0, 48);
    KO(c, O, bh);
    CR(P, bh, ok);
    CR(P, ell(x, bc, s * 0.45, s * 0.45, 0, 44), ok);
    for (let k = 0; k < 10; k++) {
      const an = (k / 10) * TAU,
        cx = x + Math.cos(an) * s * 0.475,
        cy0 = bc + Math.sin(an) * s * 0.475;
      L(
        P,
        cx - Math.sin(an) * s * 0.02,
        cy0 + Math.cos(an) * s * 0.02,
        cx + Math.sin(an) * s * 0.02,
        cy0 - Math.cos(an) * s * 0.02,
        ok,
      );
    }
    if (acc && ok(x, bc, s * 0.2)) {
      c.fillStyle = acc;
      c.beginPath();
      c.arc(x, bc, s * 0.17, 0, TAU);
      c.fill();
    }
    L(P, x - s * 0.42, bc + s * 0.3, x - s * 0.62, y, ok);
    L(P, x + s * 0.42, bc + s * 0.3, x + s * 0.62, y, ok);
    cyl(x - s * 0.22, y - s * 1.18, s * 0.21, s * 0.22);
    cyl(x + s * 0.24, y - s * 1.2, s * 0.23, s * 0.24);
    cyl(x - s * 0.78, y - s * 0.62, s * 0.28, s * 0.13);
    cym(x + s * 0.78, y - s * 1.5, s * 0.36, -0.18);
  }

  /* =============================== COME DOWNSTAIRS AND SAY HELLO =============================== */
  // the title's staircase: a closed door at the top with light under it; below, the trio's set: two acoustic guitars and the bongos
  K.register('comedownstairs', {
    id: 'stairs',
    label: 'Downstairs',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, h } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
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
        LI = NP();
      // landing and the door
      L(P, lx, yL, xr + U * 0.3, yL, ok);
      L(P, lx, yL + U * 0.06, xr + U * 0.3, yL + U * 0.06, ok);
      const dx0 = lx + U * 0.18,
        dw = U * 0.52,
        dt = yL - U * 0.95,
        door = [
          [dx0, yL],
          [dx0, dt],
          [dx0 + dw, dt],
          [dx0 + dw, yL],
        ];
      KO(c, O, door);
      PL(P, door, ok);
      PL(
        P,
        [
          [dx0 - U * 0.05, yL],
          [dx0 - U * 0.05, dt - U * 0.05],
          [dx0 + dw + U * 0.05, dt - U * 0.05],
          [dx0 + dw + U * 0.05, yL],
        ],
        ok,
      );
      for (const [py, ph] of [
        [dt + U * 0.08, U * 0.36],
        [dt + U * 0.5, U * 0.36],
      ])
        PL(
          PD,
          [
            [dx0 + U * 0.07, py],
            [dx0 + dw - U * 0.07, py],
            [dx0 + dw - U * 0.07, py + ph],
            [dx0 + U * 0.07, py + ph],
          ],
          ok,
          true,
        );
      CR(P, ell(dx0 + dw - U * 0.09, dt + U * 0.5, U * 0.025, U * 0.025, 0, 10), ok);
      if (ok(dx0 + dw / 2, yL - U * 0.02, U * 0.04)) {
        c.fillStyle = acc;
        c.fillRect(dx0 + U * 0.02, yL - U * 0.025, dw - U * 0.04, U * 0.025);
      }
      // the stair: treads appear from the top step down
      const steps = Math.round(n * show),
        prof = [[lx, yL]];
      for (let k = 0; k < steps; k++) {
        const x = lx - k * run,
          y = yL + k * rs;
        prof.push([x, y + rs], [x - run, y + rs]);
      }
      PL(P, prof, ok);
      if (steps > 0) {
        const ex = lx - steps * run,
          ey = yL + steps * rs;
        L(P, lx, yL + U * 0.22, ex + U * 0.25, ey + U * 0.22, ok);
        L(P, ex + U * 0.25, ey + U * 0.22, ex + U * 0.25, yF, ok);
      }
      // handrail, balusters, newel
      const hr = U * 0.55;
      if (steps > 0) {
        const ex = lx - steps * run,
          ey = yL + steps * rs;
        L(P, lx, yL - hr, ex, ey - hr, ok);
        L(P, lx, yL - hr + U * 0.04, ex, ey - hr + U * 0.04, ok);
        for (let k = 0; k < steps; k++) {
          for (const f of [0.3, 0.75]) {
            const x = lx - (k + f) * run,
              yt = yL + (k + f) * rs - hr + U * 0.02,
              yb2 = yL + (k + 1) * rs;
            L(PD, x, yt, x, yb2, ok);
          }
        }
        if (steps == n) {
          const nx = xf,
            nt = yF - hr - U * 0.2;
          PL(
            P,
            [
              [nx - U * 0.06, yF],
              [nx - U * 0.06, nt],
              [nx + U * 0.06, nt],
              [nx + U * 0.06, yF],
            ],
            ok,
          );
          CR(P, ell(nx, nt - U * 0.06, U * 0.07, U * 0.07, 0, 16), ok);
        }
      }
      // ground floor
      L(P, xf - U * 0.15, yF, xr + U * 0.3, yF, ok);
      for (let k = 0; k < 12; k++) {
        const x = xf + (k * (xr - xf + U * 0.3)) / 11;
        L(PD, x, yF, x - U * 0.07, yF + U * 0.1, ok);
      }
      // under the stair: two guitars on stands and the bongos
      const ga2 = sm(a * 1.5 - 0.35);
      if (ga2 > 0.02) {
        c.globalAlpha = ga * ga2;
        const GP = NP(),
          GD = NP(),
          gl = U * 1.05;
        const g1x = xr - U * 1.5,
          g2x = xr - U * 0.85;
        gStand(GP, g1x, yF, U * 0.42, ok);
        gStand(GP, g2x, yF, U * 0.42, ok);
        guitar(c, O, GP, GD, g1x + U * 0.01, yF - U * 0.06, gl, -0.12, ok);
        guitar(c, O, GP, GD, g2x, yF - U * 0.06, gl * 0.97, 0.1, ok);
        bongos(c, O, GP, GD, xr - U * 2.3, yF - U * 0.3, U * 0.13, ok);
        ST(c, GD, ink2, LW(O, 0.5));
        ST(c, GP, ink, LW(O, 0.85));
        c.globalAlpha = ga;
      }
      ST(c, PD, ink2, LW(O, 0.6));
      ST(c, P, ink, LW(O, 1));
    },
  });

  // the song's two halves: bare-hand bongos alone, then the kit comes in; a pulse that swells across 5:16
  K.register('comedownstairs', {
    id: 'halves',
    label: 'Bongos, then the kit',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const yF = cy + S * 0.98 + rise * 0.4,
        kx = xr - U * 0.85,
        bx = xr - U * 3.35 + d * U * 0.1,
        P = NP(),
        PD = NP();
      // floor
      L(P, bx - U * 0.8, yF, xr + U * 0.3, yF, ok);
      // bongos on a stand at the left, struck: little strike marks
      const br = U * 0.2,
        by = yF - U * 0.62;
      L(PD, bx, by + br * 1.1, bx, yF, ok);
      L(PD, bx, yF - U * 0.12, bx - U * 0.18, yF, ok);
      L(PD, bx, yF - U * 0.12, bx + U * 0.18, yF, ok);
      bongos(c, O, P, PD, bx, by, br, ok);
      const SK = NP(),
        hit = (Math.sin(p * 6) + 1) / 2;
      for (const [hx, rr] of [
        [bx - br * 1.12, br * 0.82],
        [bx + br * 1.05, br],
      ])
        for (let k = 0; k < 5; k++) {
          const an = -PI / 2 + (k - 2) * 0.38,
            r0 = rr * (1.05 + 0.1 * hit),
            r1 = rr * (1.4 + 0.25 * hit);
          L(
            SK,
            hx + Math.cos(an) * r0,
            by - rr * 0.35 + Math.sin(an) * r0 * 0.6,
            hx + Math.cos(an) * r1,
            by - rr * 0.35 + Math.sin(an) * r1 * 0.6,
            ok,
          );
        }
      // the kit at the right arrives with the second half
      const ka = sm(a * 1.6 - 0.4);
      if (ka > 0.02) {
        c.globalAlpha = ga * ka;
        const KP = NP(),
          KD = NP();
        kit(c, O, KP, KD, kx, yF + (1 - ka) * U * 0.3, U * 0.72, ok, acc2);
        ST(c, KD, ink2, LW(O, 0.55));
        ST(c, KP, ink, LW(O, 0.9));
        c.globalAlpha = ga;
      }
      // pulse line: sparse and slow, then dense and loud
      const x0 = bx + U * 0.45,
        x1 = kx - U * 0.8,
        py = yF - U * 0.22,
        pe = x0 + (x1 - x0) * sm(a * 1.2),
        PU = NP(),
        pts = [];
      let ph = 0;
      for (let x = x0; x <= pe; x += 1.5) {
        const t = (x - x0) / (x1 - x0),
          rate = t < 0.5 ? 4 : 14,
          amp = U * (t < 0.5 ? 0.1 + 0.06 * t : 0.22 + 0.18 * (t - 0.5)),
          dx = 1.5 / (x1 - x0);
        ph += rate * dx * TAU;
        const b = Math.pow(Math.max(0, Math.sin(ph + p * 3)), 10);
        pts.push([x, py - b * amp * (0.6 + 0.4 * R(Math.floor(ph / TAU), 5))]);
      }
      CR(PU, pts, ok);
      ST(c, PU, acc, LW(O, 1.1));
      const TM = NP();
      L(TM, x0, py + U * 0.06, x1, py + U * 0.06, ok);
      const xm = (x0 + x1) / 2;
      for (const xx of [x0, xm, x1]) L(TM, xx, py + U * 0.02, xx, py + U * 0.1, ok);
      ST(c, TM, ink2, LW(O, 0.6));
      if (a > 0.5) {
        c.globalAlpha = ga * sm(a * 2 - 1);
        const f = Math.max(8, U * 0.1);
        txt(c, O, '0:00', x0, py + U * 0.2, f, ink2);
        txt(c, O, '5:16', x1, py + U * 0.2, f, ink2);
        c.globalAlpha = ga;
      }
      ST(c, SK, acc, LW(O, 0.8));
      ST(c, PD, ink2, LW(O, 0.6));
      ST(c, P, ink, LW(O, 0.95));
    },
  });

  /* =============================== SHE'S ALWAYS A WOMAN =============================== */
  // boxing glove hanging cuff-up; x,y = top of cuff; s = length; f = 1 thumb right, -1 left
  function glove(f, x, y, s) {
    const Q = (u, v) => [x + f * u * s, y + v * s];
    return [
      Q(-0.24, 0),
      Q(0.24, 0),
      Q(0.22, 0.36),
      ...cub(Q(0.22, 0.36), Q(0.47, 0.4), Q(0.55, 0.86), Q(0.16, 1.0), 10).slice(1),
      ...cub(Q(0.16, 1.0), Q(-0.12, 1.08), Q(-0.36, 0.9), Q(-0.33, 0.62), 10).slice(1),
      ...cub(Q(-0.33, 0.62), Q(-0.44, 0.54), Q(-0.38, 0.4), Q(-0.22, 0.36), 8).slice(1),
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
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const yF = cy + S * 0.95 + rise * 0.5,
        bx1 = xr - U * 0.2,
        bx0 = bx1 - U * 2.6 + d * U * 0.05,
        mt = yF - U * 0.55,
        mth = U * 0.22,
        P = NP(),
        PD = NP();
      // wall: a raking light from the left, so the wall darkens to the right
      const wall = [
        [bx0 - U * 1.2, cy - S * 1.2],
        [xr + U * 0.3, cy - S * 1.2],
        [xr + U * 0.3, yF],
        [bx0 - U * 1.2, yF],
      ];
      c.save();
      c.clip(shape(wall));
      const WH = NP();
      for (let x = bx0 - U * 1.2; x < xr + U * 0.3; x += Math.max(2.4, U * 0.045)) {
        const t = (x - bx0 + U * 1.2) / (xr - bx0 + U * 1.5),
          y0 = x > bx0 - U * 0.08 && x < bx1 + U * 0.1 ? mt - U * 0.1 : yF;
        L(WH, x, y0, x, yF - (yF - cy + S * 1.2) * (0.15 + 0.85 * t * t), ok);
      }
      c.globalAlpha = ga * 0.45;
      ST(c, WH, ink2, LW(O, 0.4));
      c.globalAlpha = ga;
      c.restore();
      // floor
      L(P, bx0 - U * 1.2, yF, xr + U * 0.3, yF, ok);
      for (let k = 0; k < 10; k++) {
        const x = bx0 - U * 1.1 + k * U * 0.45;
        L(PD, x, yF, x - U * 0.25, yF + U * 0.25, ok);
      }
      // headboard at the right end, footboard low at the left
      const hb = [
        [bx1 - U * 0.12, yF],
        [bx1 - U * 0.12, mt - U * 0.75],
        [bx1, mt - U * 0.8],
        [bx1 + U * 0.06, mt - U * 0.75],
        [bx1 + U * 0.06, yF],
      ];
      KO(c, O, hb);
      PL(P, hb, ok);
      hatch(
        c,
        shape(hb),
        bx1 - U * 0.12,
        mt - U * 0.8,
        U * 0.18,
        yF - mt + U * 0.8,
        Math.max(1.8, U * 0.025),
        PI / 2,
        ok,
        ink,
        LW(O, 0.5),
      );
      const fb = [
        [bx0 - U * 0.04, yF],
        [bx0 - U * 0.04, mt - U * 0.18],
        [bx0 + U * 0.08, mt - U * 0.18],
        [bx0 + U * 0.08, yF],
      ];
      KO(c, O, fb);
      PL(P, fb, ok);
      hatch(
        c,
        shape(fb),
        bx0 - U * 0.04,
        mt - U * 0.18,
        U * 0.12,
        yF - mt + U * 0.18,
        Math.max(1.8, U * 0.025),
        PI / 2,
        ok,
        ink,
        LW(O, 0.5),
      );
      // mattress, rumpled sheet, blanket over the edge
      const top = [];
      for (let k = 0; k <= 30; k++) {
        const t = k / 30,
          x = bx0 + U * 0.08 + t * (bx1 - bx0 - U * 0.2);
        top.push([x, mt - Math.sin(t * 9 + 1.3) * U * 0.025 - Math.sin(t * 3.1) * U * 0.02]);
      }
      const mat = top.concat([
        [bx1 - U * 0.12, mt + mth],
        [bx0 + U * 0.08, mt + mth],
      ]);
      KO(c, O, mat);
      CR(P, top, ok);
      L(P, bx0 + U * 0.08, mt + mth, bx1 - U * 0.12, mt + mth, ok);
      const bl = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24,
          x = bx0 + U * 0.1 + t * U * 1.5;
        bl.push([x, mt + mth * 0.2 + Math.sin(t * 14) * U * 0.02]);
      }
      const blk = bl.concat([
        [bx0 + U * 1.6, mt + U * 0.48],
        ...Array.from({ length: 13 }, (_, k) => {
          const t = 1 - k / 12;
          return [bx0 + U * 0.1 + t * U * 1.5, mt + U * 0.45 + Math.sin(t * 17) * U * 0.035];
        }),
      ]);
      KO(c, O, blk);
      CR(P, blk, ok, true);
      for (let k = 1; k < 9; k++) {
        const x = bx0 + U * 0.1 + k * U * 0.17;
        L(PD, x + Math.sin(k) * U * 0.03, mt + mth * 0.3, x, mt + U * 0.43, ok);
      }
      for (let k = 0; k < 5; k++) {
        const t = 0.25 + k * 0.12,
          x = bx0 + t * (bx1 - bx0);
        CR(PD, quad([x, mt - U * 0.01], [x + U * 0.12, mt + U * 0.05], [x + U * 0.3, mt - U * 0.005], 8), ok);
      }
      // pillow against the headboard
      const pw = U * 0.55,
        pl = bx1 - U * 0.14 - pw,
        pil = [
          ...cub(
            [pl, mt],
            [pl - U * 0.05, mt - U * 0.22],
            [pl + pw * 0.3, mt - U * 0.25],
            [pl + pw * 0.6, mt - U * 0.2],
          ),
          ...cub(
            [pl + pw * 0.6, mt - U * 0.2],
            [pl + pw, mt - U * 0.18],
            [pl + pw + U * 0.04, mt - U * 0.05],
            [pl + pw, mt],
          ),
        ];
      KO(c, O, pil);
      CR(P, pil, ok);
      CR(
        PD,
        quad([pl + pw * 0.2, mt - U * 0.1], [pl + pw * 0.5, mt - U * 0.16], [pl + pw * 0.8, mt - U * 0.08]),
        ok,
      );
      // the mask: a smooth white face lying on the sheet near the pillow
      const ma = sm(a * 1.4 - 0.2),
        mx = bx0 + U * 1.05,
        my = mt + U * 0.04,
        mr = U * 0.33 * ma,
        rot = -1.3;
      if (mr > 2 && ok(mx, my, mr * 0.8)) {
        const ca = Math.cos(rot),
          sa = Math.sin(rot),
          M = (u, v) => [mx + u * ca - v * sa, my + (u * sa + v * ca) * 0.72];
        const face = [];
        for (let k = 0; k <= 40; k++) {
          const t = (k / 40) * TAU,
            u = Math.cos(t) * mr * 0.72 * (1 - 0.18 * Math.max(0, Math.sin(t))),
            v = Math.sin(t) * mr;
          face.push(M(u, v));
        }
        KO(c, O, face);
        c.fillStyle = O.halo;
        c.fill(shape(face));
        const MK = NP();
        CR(MK, face, ok, true);
        const eye = (sx) => {
          const e = [];
          for (let k = 0; k <= 16; k++) {
            const t = (k / 16) * TAU;
            e.push(
              M(
                sx * mr * 0.3 + Math.cos(t) * mr * 0.17,
                -mr * 0.18 + Math.sin(t) * mr * 0.07 * (Math.sin(t) > 0 ? 1.2 : 0.8),
              ),
            );
          }
          return e;
        };
        c.fillStyle = ink;
        c.fill(shape(eye(-1)));
        c.fill(shape(eye(1)));
        CR(MK, [M(-mr * 0.48, -mr * 0.36), M(-mr * 0.3, -mr * 0.42), M(-mr * 0.1, -mr * 0.36)], ok);
        CR(MK, [M(mr * 0.48, -mr * 0.36), M(mr * 0.3, -mr * 0.42), M(mr * 0.1, -mr * 0.36)], ok);
        CR(MK, [M(0, -mr * 0.3), M(-mr * 0.04, mr * 0.12), M(mr * 0.06, mr * 0.2)], ok);
        CR(MK, [M(-mr * 0.16, mr * 0.45), M(0, mr * 0.49), M(mr * 0.16, mr * 0.45)], ok);
        const RB = NP();
        for (const sd of [-1, 1]) {
          const A = M(sd * mr * 0.7, -mr * 0.2);
          CR(
            RB,
            cub(
              A,
              [A[0] + sd * U * 0.15, A[1] + U * 0.05],
              [A[0] + sd * U * 0.05, A[1] + U * 0.2],
              [A[0] + sd * U * 0.2, A[1] + U * 0.24],
              10,
            ),
            ok,
          );
        }
        ST(c, RB, ink2, LW(O, 0.7));
        ST(c, MK, ink, LW(O, 0.85));
      }
      // two boxing gloves hanging from a nail on the wall, their laces, and their cast shadow
      const nx = bx1 - U * 1.1,
        ny = mt - U * 1.55,
        gs = U * 0.6,
        sw = Math.sin(p * 1.6) * 0.05,
        ga2 = sm(a * 1.5 - 0.3);
      if (ga2 > 0.02) {
        c.globalAlpha = ga * ga2;
        const GL = NP(),
          GH = NP();
        const g1 = glove(1, nx - U * 0.24, ny + U * 0.38, gs).map(([x, y]) => [
            nx + (x - nx) * Math.cos(sw) - (y - ny) * Math.sin(sw),
            ny + (x - nx) * Math.sin(sw) + (y - ny) * Math.cos(sw),
          ]),
          g2 = glove(-1, nx + U * 0.24, ny + U * 0.5, gs * 0.97).map(([x, y]) => [
            nx + (x - nx) * Math.cos(-sw) - (y - ny) * Math.sin(-sw),
            ny + (x - nx) * Math.sin(-sw) + (y - ny) * Math.cos(-sw),
          ]);
        const sh = g1.map(([x, y]) => [x + U * 0.18, y + U * 0.1]);
        c.save();
        c.clip(shape(sh));
        const SH = NP();
        for (let x = nx - U * 0.8; x < nx + U * 0.8; x += Math.max(1.8, U * 0.025))
          L(SH, x, ny, x + U * 0.3, ny + U * 1.2, ok);
        ST(c, SH, ink2, LW(O, 0.45));
        c.restore();
        for (const [g, f] of [
          [g2, -1],
          [g1, 1],
        ]) {
          const m = g[12];
          if (!ok(m[0], m[1], gs * 0.3)) continue;
          c.fillStyle = acc;
          c.fill(shape(g));
          CR(GL, g, ok, true);
          L(GL, g[3][0], g[3][1], g[g.length - 1][0], g[g.length - 1][1], ok);
          const P0 = g[0],
            P1 = g[1],
            P2 = g[2],
            P3 = g[g.length - 1];
          for (let k = 0; k < 4; k++) {
            const t0 = (k + 0.5) / 4.5,
              t1 = (k + 1) / 4.5;
            L(
              GH,
              P0[0] + (P3[0] - P0[0]) * t0 + (P1[0] - P0[0]) * 0.3,
              P0[1] + (P3[1] - P0[1]) * t0,
              P0[0] + (P3[0] - P0[0]) * t1 + (P1[0] - P0[0]) * 0.7,
              P0[1] + (P3[1] - P0[1]) * t1,
              ok,
            );
            L(
              GH,
              P0[0] + (P3[0] - P0[0]) * t0 + (P1[0] - P0[0]) * 0.7,
              P0[1] + (P3[1] - P0[1]) * t0,
              P0[0] + (P3[0] - P0[0]) * t1 + (P1[0] - P0[0]) * 0.3,
              P0[1] + (P3[1] - P0[1]) * t1,
              ok,
            );
          }
          const th = g.slice(g.length - 9);
          CR(
            GL,
            [g[g.length - 12], g[g.length - 10], [(th[0][0] + g[3][0]) / 2, (th[0][1] + g[3][1]) / 2 + gs * 0.12]],
            ok,
          );
          hatch(
            c,
            shape(g),
            m[0] - gs * 0.6,
            P0[1],
            gs * 1.2,
            gs * 1.15,
            Math.max(2, U * 0.035),
            0.8,
            (x, y) => ok(x, y) && (x - m[0]) * f > -gs * 0.05 && y > P2[1] + gs * 0.2,
            ink,
            LW(O, 0.45),
          );
          L(GL, (P0[0] + P1[0]) / 2, P0[1], nx, ny, ok);
        }
        CR(GL, ell(nx, ny, U * 0.02, U * 0.02, 0, 8), ok);
        ST(c, GH, ink, LW(O, 0.6));
        ST(c, GL, ink, LW(O, 0.95));
        c.globalAlpha = ga;
      }
      ST(c, PD, ink2, LW(O, 0.55));
      ST(c, P, ink, LW(O, 1));
    },
  });

  // 6/8 in E-flat: each bar two rising triads, a wave of arpeggios over the keys
  K.register('alwaysawoman', {
    id: 'arpeggio',
    label: '6/8 arpeggios',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const x0 = xr - U * 3.8,
        x1 = xr,
        gp = Math.max(4, U * 0.1),
        yc = cy - S * 0.6 + rise * 0.5,
        sy = (x) => yc + Math.sin(((x - x0) / U) * 1.1 - p * 0.9) * U * 0.16,
        xe = x0 + (x1 - x0) * sm(a * 1.3);
      const SF = NP();
      for (let l = -2; l <= 2; l++) {
        const pts = [];
        for (let x = x0; x <= xe; x += 4) pts.push([x, sy(x) + l * gp]);
        CR(SF, pts, ok);
      }
      ST(c, SF, ink, LW(O, 0.6));
      const pos = (k) => gp * (2 - k * 0.5); // staff position k=0 bottom line E4 ... 8 top line F5
      c.globalAlpha = ga * sm(a * 2 - 0.4);
      // key signature: B flat, E flat, A flat; then 6/8
      [
        [4, 0],
        [7, 1],
        [3, 2],
      ].forEach(([k, i]) => {
        const x = x0 + gp * (1.2 + i * 1.1);
        txt(c, O, '♭', x, sy(x) + pos(k) - gp * 0.35, gp * 2.6, ink);
      });
      const tx = x0 + gp * 5;
      txt(c, O, '6', tx, sy(tx) - gp, gp * 2.2, ink);
      txt(c, O, '8', tx, sy(tx) + gp, gp * 2.2, ink);
      // four bars: E-flat, A-flat, B-flat, E-flat; each two beamed groups of three rising notes
      const bars = [
          [0, 2, 4],
          [3, 5, 7],
          [4, 6, 8],
          [0, 2, 4],
        ],
        bx0 = tx + gp * 2,
        bw = (x1 - bx0) / 4,
        NF = NP(),
        NS = NP(),
        BM = NP(),
        hl = Math.floor(((p * 2.2) % 1) * 6);
      bars.forEach((ch, b) => {
        const xb = bx0 + b * bw;
        if (b > 0 && xb < xe) {
          L(NS, xb, sy(xb) - gp * 2, xb, sy(xb) + gp * 2, ok);
        }
        for (let g = 0; g < 2; g++) {
          const xs = [],
            ys = [];
          for (let q = 0; q < 3; q++) {
            const x = xb + bw * (0.15 + g * 0.45 + q * 0.13);
            if (x > xe) break;
            const y = sy(x) + pos(ch[q]);
            xs.push(x);
            ys.push(y);
            if (!ok(x, y, gp)) continue;
            const head = shape(ell(x, y, gp * 0.62, gp * 0.44, -0.35, 12));
            if (b == 1 && g * 3 + q == hl) {
              c.fillStyle = acc;
              c.fill(head);
            } else NF.addPath(head);
            L(NS, x + gp * 0.56, y, x + gp * 0.56, y - gp * 3, ok);
          }
          if (xs.length == 3) {
            const ya = ys[0] - gp * 3,
              yb2 = ys[2] - gp * 3;
            L(BM, xs[0] + gp * 0.56, ya + gp * 0.15, xs[2] + gp * 0.56, yb2 + gp * 0.15, ok);
          }
        }
      });
      c.fillStyle = ink;
      c.fill(NF);
      ST(c, NS, ink, LW(O, 0.8));
      c.lineCap = 'butt';
      ST(c, BM, ink, Math.max(1.4, gp * 0.3));
      c.lineCap = 'round';
      c.globalAlpha = ga;
      // the wave of arpeggios washing down toward the keys
      const WV = NP(),
        WA = NP();
      for (let k = 0; k < 7; k++) {
        const pts = [];
        const yy = cy + S * 0.3 + k * U * 0.06;
        for (let x = xr - U * 3.2; x <= xe; x += 4) {
          const t = (x - x0) / U;
          pts.push([x, yy - Math.abs(Math.sin(t * 2.2 - p * 1.4 + k * 0.35)) * U * (0.16 - k * 0.015)]);
        }
        CR(k == 0 ? WA : WV, pts, ok);
      }
      ST(c, WV, ink2, LW(O, 0.55));
      ST(c, WA, acc, LW(O, 1));
      // piano keys in perspective
      const ky = cy + S * 0.95 + rise,
        kd = U * 0.38,
        ns = 21,
        kx0 = Math.max(x0, xr - U * 3.4),
        kw = (xr - kx0) / ns,
        KP = NP(),
        KB = NP(),
        KA = NP(),
        sk = U * 0.28;
      const kq = (x, y) => [x - ((y - ky) / kd) * sk * -1, y];
      PL(KP, [kq(kx0, ky - kd), kq(xr, ky - kd), [xr, ky], [kx0, ky]], ok, true);
      L(KP, kx0, ky + U * 0.06, xr, ky + U * 0.06, ok);
      L(KP, kx0, ky, kx0, ky + U * 0.06, ok);
      L(KP, xr, ky, xr, ky + U * 0.06, ok);
      const lit = [2, 4, 6][Math.floor(((p * 2.2) % 1) * 6) % 3];
      for (let k = 1; k < ns; k++) {
        const x = kx0 + k * kw,
          A = kq(x, ky - kd);
        L(KP, A[0], A[1], x, ky, ok);
      }
      for (let k = 0; k < ns; k++) {
        const n = k % 7;
        if (n == 2 || n == 6) continue;
        const x = kx0 + (k + 1) * kw,
          bw2 = kw * 0.58,
          t0 = ky - kd,
          t1 = ky - kd * 0.38,
          q = [kq(x - bw2 / 2, t0), kq(x + bw2 / 2, t0), kq(x + bw2 / 2, t1), kq(x - bw2 / 2, t1)];
        if (ok(x, t1, 2)) KB.addPath(shape(q));
      }
      const lk = kx0 + lit * kw;
      if (ok(lk + kw / 2, ky - kd * 0.15, kw / 2))
        KA.addPath(
          shape([
            kq(lk + kw * 0.1, ky - kd * 0.33),
            kq(lk + kw * 0.9, ky - kd * 0.33),
            [lk + kw * 0.9, ky - U * 0.01],
            [lk + kw * 0.1, ky - U * 0.01],
          ]),
        );
      c.fillStyle = acc;
      c.fill(KA);
      c.fillStyle = ink;
      c.fill(KB);
      ST(c, KP, ink, LW(O, 0.85));
    },
  });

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
  // four-string electric bass, body bottom at (x,y), leaning by ang, total length len
  function bass(c, O, P, PD, x, y, len, ang, ok) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + u * len * ca + v * len * sa, y + u * len * sa - v * len * ca],
      bw = 0.17;
    const body = [
      [0, -0.003],
      [0.12, 0.01],
      [0.175, 0.065],
      [0.16, 0.14],
      [0.13, 0.19],
      [0.15, 0.24],
      [0.14, 0.29],
      [0.1, 0.3],
      [0.055, 0.27],
      [0.03, 0.262],
      [-0.03, 0.262],
      [-0.06, 0.285],
      [-0.1, 0.335],
      [-0.14, 0.33],
      [-0.15, 0.27],
      [-0.13, 0.2],
      [-0.16, 0.13],
      [-0.17, 0.06],
      [-0.12, 0.01],
    ].map(([u, v]) => [(u * bw) / 0.17, v]);
    const out = catmull(body, 6).map((q) => T(...q));
    KO(c, O, out);
    CR(P, out, ok, true);
    const pg = catmull(
      [
        [-0.02, 0.27],
        [-0.06, 0.285],
        [-0.095, 0.32],
        [-0.13, 0.25],
        [-0.12, 0.19],
        [-0.09, 0.12],
        [0.0, 0.1],
        [0.09, 0.16],
        [0.11, 0.22],
        [0.07, 0.26],
      ],
      5,
    ).map((q) => T(...q));
    CR(PD, pg, ok, true);
    for (const [u0, v0] of [
      [-0.045, 0.17],
      [0.005, 0.185],
    ]) {
      const r = [T(u0, v0), T(u0 + 0.04, v0), T(u0 + 0.04, v0 + 0.02), T(u0, v0 + 0.02)];
      c.fillStyle = O.ink;
      c.fill(shape(r));
    }
    const br = [T(-0.04, 0.05), T(0.04, 0.05), T(0.04, 0.07), T(-0.04, 0.07)];
    PL(P, br, ok, true);
    for (const [u0, v0] of [
      [0.08, 0.045],
      [0.1, 0.08],
    ])
      CR(P, ell(...T(u0, v0), len * 0.012, len * 0.012, 0, 10), ok);
    const nk = [T(-0.022, 0.26), T(-0.018, 0.86), T(0.018, 0.86), T(0.022, 0.26)];
    KO(c, O, nk);
    PL(P, nk, ok);
    for (let k = 1; k <= 20; k++) {
      const v = 0.86 - ((0.86 - 0.28) * (1 - Math.pow(2, -k / 12))) / (1 - Math.pow(2, -20 / 12));
      const A = T(-0.02, v),
        B = T(0.02, v);
      L(PD, A[0], A[1], B[0], B[1], ok);
    }
    const hd = catmull(
      [
        [-0.02, 0.86],
        [-0.03, 0.92],
        [-0.035, 1],
        [-0.01, 1.01],
        [0.05, 0.97],
        [0.03, 0.92],
        [0.02, 0.86],
      ],
      5,
    ).map((q) => T(...q));
    KO(c, O, hd);
    CR(P, hd, ok, true);
    for (let k = 0; k < 4; k++) {
      const v = 0.89 + k * 0.03,
        A = T(-0.035, v),
        B = T(-0.06, v);
      L(P, A[0], A[1], B[0], B[1], ok);
      CR(P, ell(...T(-0.065, v), len * 0.01, len * 0.006, ang, 8), ok);
    }
    for (let k = 0; k < 4; k++) {
      const u = (k - 1.5) * 0.009,
        A = T(u, 0.06),
        B = T(u * 0.7, 0.86),
        C2 = T(-0.035 + k * 0.004, 0.89 + k * 0.03);
      L(PD, A[0], A[1], B[0], B[1], ok);
      L(PD, B[0], B[1], C2[0], C2[1], ok);
    }
  }
  // a short staff carrying the riff: six on one pitch, then one a fourth below
  function riffStaff(c, O, x0, x1, yc, gp, p, a, ok, hl) {
    const { ink, acc } = O,
      SF = NP(),
      xe = x0 + (x1 - x0) * sm(a * 1.3);
    for (let l = -2; l <= 2; l++) L(SF, x0, yc + l * gp, xe, yc + l * gp, ok);
    ST(c, SF, ink, LW(O, 0.6));
    const NF = NP(),
      NA = NP(),
      NS = NP(),
      step = gp * 2.2,
      sh = ((p * 2.4) % 1) * step * 8,
      cnt = Math.floor((x1 - x0) / step) + 9,
      cur = Math.floor(p * 2.4 * 8);
    for (let k = 0; k < cnt; k++) {
      const x = x0 + gp * 2 + k * step - sh;
      if (x < x0 + gp * 1.2 || x > xe - gp) continue;
      const gi = (k + Math.floor(p * 2.4) * 8) % 8;
      if (gi == 7) {
        if (k % 8 == 7 && ok(x, yc, gp)) L(NS, x, yc - gp * 2, x, yc + gp * 2, ok);
        continue;
      }
      const y = yc + (gi == 6 ? gp * 2 : -gp * 0.5);
      if (!ok(x, y, gp)) continue;
      (hl && gi == ((cur % 8) + 8) % 8 ? NA : NF).addPath(shape(ell(x, y, gp * 0.6, gp * 0.42, -0.35, 12)));
      L(NS, x + gp * 0.55, y, x + gp * 0.55, y - gp * 3, ok);
      if (gi % 2 == 0 && gi < 6) {
        const x2 = x + step,
          y2 = yc - gp * 0.5;
        if (x2 < xe && ok(x2, y2, gp)) {
          L(NS, x + gp * 0.55, y - gp * 3, x2 + gp * 0.55, y2 - gp * 3, ok);
        }
      }
    }
    c.fillStyle = ink;
    c.fill(NF);
    c.fillStyle = acc;
    c.fill(NA);
    ST(c, NS, ink, LW(O, 0.9));
  }
  // the riff and the bass that plays it; five finger snaps, one for each of the five players
  K.register('underpressure', {
    id: 'riff',
    label: 'The riff',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const P = NP(),
        PD = NP(),
        len = Math.min(U * 3.4, O.h * 0.72),
        bxx = xr - U * 0.8 + d * U * 0.05,
        byy = cy + S * 1.3 + rise;
      bass(c, O, P, PD, bxx, byy, len, -0.42 + d * 0.03, ok);
      ST(c, PD, ink2, LW(O, 0.55));
      ST(c, P, ink, LW(O, 1));
      const gp = Math.max(4, U * 0.1),
        x0 = Math.max(O.r.x + U * 0.1, xr - U * 5),
        x1 = xr - U * 1.7;
      riffStaff(c, O, x0, x1, cy + S * 0.6, gp, p, a, ok, 1);
      // snaps
      const SN = NP();
      for (let k = 0; k < 5; k++) {
        const t = (k + 0.5) / 5,
          x = x0 + (x1 - x0) * t,
          y = cy + S * 0.6 - gp * 5.4 - Math.sin(t * PI) * gp * 1.2,
          pulse = Math.pow(Math.max(0, Math.sin(p * 9.6 + k * 1.3)), 4),
          r = gp * (0.9 + 0.8 * pulse) * sm(a * 1.5 - 0.3);
        if (r < 1 || !ok(x, y, r * 1.4)) continue;
        for (let q = 0; q < 7; q++) {
          const an = -PI / 2 + (q - 3) * 0.42;
          L(
            SN,
            x + Math.cos(an) * r * 0.45,
            y + Math.sin(an) * r * 0.45,
            x + Math.cos(an) * r * 1.3,
            y + Math.sin(an) * r * 1.3,
            ok,
          );
        }
      }
      ST(c, SN, acc, LW(O, 0.9));
    },
  });

  // David Mallet's video is all found footage: traffic jams, commuter trains, crushed cars, explosions, Nosferatu
  function filmFrame(c, O, k, x, y, fw, fh, ok) {
    const { ink, ink2, acc } = O,
      P = NP(),
      PD = NP(),
      F = NP(),
      X = (u) => x + u * fw,
      Y = (v) => y + v * fh;
    if (k == 0) {
      // traffic jam: rows of car backs on a converging road
      L(PD, X(0.42), Y(0.18), X(-0.1), Y(1), ok);
      L(PD, X(0.58), Y(0.18), X(1.1), Y(1), ok);
      L(PD, X(0), Y(0.18), X(1), Y(0.18), ok);
      for (let r = 0; r < 4; r++) {
        const s = 0.25 + r * 0.22,
          yy = 0.3 + r * 0.2,
          n = 3 + r;
        for (let q = 0; q < n; q++) {
          const cx = 0.5 + (q - (n - 1) / 2) * s * 0.62,
            cw = s * 0.27,
            ch = s * 0.2;
          if (cx - cw < -0.05 || cx + cw > 1.05) continue;
          const body = [
            [X(cx - cw), Y(yy + ch)],
            [X(cx - cw), Y(yy + ch * 0.35)],
            [X(cx - cw * 0.7), Y(yy)],
            [X(cx + cw * 0.7), Y(yy)],
            [X(cx + cw), Y(yy + ch * 0.35)],
            [X(cx + cw), Y(yy + ch)],
          ];
          KO(c, O, body);
          PL(P, body, ok, true);
          PL(
            PD,
            [
              [X(cx - cw * 0.6), Y(yy + ch * 0.32)],
              [X(cx - cw * 0.5), Y(yy + ch * 0.08)],
              [X(cx + cw * 0.5), Y(yy + ch * 0.08)],
              [X(cx + cw * 0.6), Y(yy + ch * 0.32)],
            ],
            ok,
            true,
          );
          for (const sd of [-1, 1])
            if (ok(X(cx + sd * cw * 0.8), Y(yy + ch * 0.55), 1))
              F.rect(X(cx + sd * cw * 0.8) - fw * cw * 0.1, Y(yy + ch * 0.5), fw * cw * 0.2, fh * ch * 0.12);
        }
      }
      c.fillStyle = acc;
      c.fill(F);
    } else if (k == 1) {
      // commuter train at a platform
      L(P, X(0), Y(0.82), X(1), Y(0.82), ok);
      for (let q = 0; q < 9; q++) L(PD, X(q / 8), Y(0.82), X(q / 8 - 0.05), Y(1), ok);
      const tr = [
        [X(-0.05), Y(0.78)],
        [X(-0.05), Y(0.25)],
        [X(1.05), Y(0.25)],
        [X(1.05), Y(0.78)],
      ];
      KO(c, O, tr);
      PL(P, tr, ok, true);
      L(PD, X(0), Y(0.3), X(1), Y(0.3), ok);
      for (let q = 0; q < 6; q++) {
        const wx = 0.04 + q * 0.17;
        PL(
          PD,
          [
            [X(wx), Y(0.36)],
            [X(wx + 0.1), Y(0.36)],
            [X(wx + 0.1), Y(0.52)],
            [X(wx), Y(0.52)],
          ],
          ok,
          true,
        );
      }
      for (const dx of [0.33, 0.67])
        PL(
          P,
          [
            [X(dx - 0.05), Y(0.78)],
            [X(dx - 0.05), Y(0.34)],
            [X(dx + 0.05), Y(0.34)],
            [X(dx + 0.05), Y(0.78)],
          ],
          ok,
        );
      for (let q = 0; q < 5; q++) {
        const hx = 0.1 + q * 0.2;
        F.moveTo(X(hx) + fw * 0.03, Y(0.62));
        F.arc(X(hx), Y(0.62), fw * 0.03, 0, TAU);
        F.rect(X(hx) - fw * 0.035, Y(0.66), fw * 0.07, fh * 0.16);
      }
      for (const wx of [0.15, 0.85]) CR(P, ell(X(wx), Y(0.8), fw * 0.05, fw * 0.05, 0, 12), ok);
      c.fillStyle = ink;
      c.fill(F);
    } else if (k == 2) {
      // the vampire's shadow climbing a stair (Nosferatu, 1922)
      const st = [[X(0), Y(1)]];
      for (let q = 0; q < 7; q++)
        st.push([X(q * 0.15), Y(0.95 - q * 0.12)], [X(q * 0.15 + 0.15), Y(0.95 - q * 0.12)]);
      PL(PD, st, ok);
      L(PD, X(0.05), Y(0.55), X(0.95), Y(-0.15), ok);
      const sh = [
        [0.36, 0.98],
        [0.42, 0.62],
        [0.4, 0.5],
        [0.43, 0.4],
        [0.47, 0.31],
        [0.5, 0.26],
        [0.55, 0.24],
        [0.57, 0.2],
        [0.56, 0.15],
        [0.6, 0.1],
        [0.63, 0.06],
        [0.66, 0.09],
        [0.65, 0.15],
        [0.68, 0.2],
        [0.66, 0.24],
        [0.62, 0.28],
        [0.63, 0.33],
        [0.72, 0.36],
        [0.84, 0.3],
        [0.95, 0.2],
        [0.96, 0.23],
        [0.86, 0.35],
        [0.74, 0.42],
        [0.63, 0.44],
        [0.6, 0.6],
        [0.58, 0.98],
      ];
      const fs = sh.map(([u, v]) => [X(u), Y(v)]);
      c.fillStyle = ink;
      c.fill(shape(fs));
      for (let q = 0; q < 4; q++) L(P, X(0.95), Y(0.2 + q * 0.012), X(1.04 + q * 0.01), Y(0.08 + q * 0.03), ok);
    } else if (k == 3) {
      // a car crusher: flattened cars stacked, a grab overhead
      for (let q = 0; q < 4; q++) {
        const yy = 0.88 - q * 0.13,
          xx = 0.12 + R(q, 7) * 0.12,
          sl = [
            [X(xx), Y(yy)],
            [X(xx + 0.62), Y(yy)],
            [X(xx + 0.66), Y(yy - 0.1)],
            [X(xx + 0.05), Y(yy - 0.11)],
          ];
        KO(c, O, sl);
        PL(P, sl, ok, true);
        for (let m = 1; m < 5; m++)
          L(PD, X(xx + 0.12 * m), Y(yy - 0.01), X(xx + 0.12 * m + 0.03), Y(yy - 0.1), ok);
        CR(P, ell(X(xx + 0.1), Y(yy - 0.02), fw * 0.03, fh * 0.02, 0, 8), ok);
      }
      L(P, X(0.62), Y(0), X(0.62), Y(0.18), ok);
      PL(
        P,
        [
          [X(0.5), Y(0.36)],
          [X(0.53), Y(0.22)],
          [X(0.62), Y(0.18)],
          [X(0.71), Y(0.22)],
          [X(0.74), Y(0.36)],
        ],
        ok,
      );
      L(PD, X(0.55), Y(0.24), X(0.69), Y(0.24), ok);
    } else {
      // an explosion: billows, rays, debris
      const cx = X(0.5),
        cy0 = Y(0.62),
        rr = Math.min(fw, fh) * 0.32;
      for (let q = 0; q < 16; q++) {
        const an = (q / 16) * TAU,
          l = rr * (1.25 + R(q, 9) * 0.7);
        L(
          PD,
          cx + Math.cos(an) * rr * 0.95,
          cy0 + Math.sin(an) * rr * 0.8,
          cx + Math.cos(an) * l,
          cy0 + Math.sin(an) * l * 0.8,
          ok,
        );
      }
      const bl = [];
      for (let q = 0; q <= 48; q++) {
        const an = (q / 48) * TAU,
          r = rr * (1 + 0.18 * Math.sin(an * 7) + 0.08 * Math.sin(an * 13));
        bl.push([cx + Math.cos(an) * r, cy0 + Math.sin(an) * r * 0.8]);
      }
      c.fillStyle = acc;
      c.fill(shape(bl));
      CR(P, bl, ok, true);
      for (let q = 0; q < 5; q++) {
        const an = -PI / 2 + (q - 2) * 0.5,
          r = rr * 0.55;
        CR(
          P,
          ell(
            cx + Math.cos(an) * r * 0.6,
            cy0 + Math.sin(an) * r * 0.5,
            rr * 0.32,
            rr * 0.24,
            0,
            16,
            PI * 0.9,
            TAU * 1.05,
          ),
          ok,
        );
      }
      L(P, X(0), Y(0.95), X(1), Y(0.95), ok);
      for (let q = 0; q < 7; q++) {
        const dx = X(0.1 + R(q, 10) * 0.8),
          dy = Y(0.15 + R(q, 11) * 0.3);
        PL(
          P,
          [
            [dx, dy],
            [dx + fw * 0.03, dy + fh * 0.02],
            [dx + fw * 0.01, dy + fh * 0.04],
          ],
          ok,
          true,
        );
      }
    }
    ST(c, PD, ink2, LW(O, 0.55));
    ST(c, P, ink, LW(O, 0.85));
  }
  K.register('underpressure', {
    id: 'footage',
    label: 'Stock footage',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, cy, w } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const sh = U * 0.95,
        ys = cy + S * 0.68 + rise,
        x0 = Math.max(O.r.x + O.r.w + U * 0.2, xr - U * 4.6),
        x1 = xr - U * 1.0,
        fw = sh * 1.32,
        fh = sh * 0.72,
        pad = (sh - fh) / 2,
        off = ((p * 1.1) % 1) * fw * 5,
        se = x0 + (x1 - x0) * sm(a * 1.25);
      const strip = [
        [x0, ys - sh / 2],
        [se, ys - sh / 2],
        [se, ys + sh / 2],
        [x0, ys + sh / 2],
      ];
      KO(c, O, strip);
      const SP = NP();
      PL(
        SP,
        [
          [x0, ys - sh / 2],
          [se, ys - sh / 2],
        ],
        ok,
      );
      PL(
        SP,
        [
          [x0, ys + sh / 2],
          [se, ys + sh / 2],
        ],
        ok,
      );
      const HO = NP();
      for (let x = x0 - (off % (sh * 0.16)); x < se; x += sh * 0.16) {
        if (x < x0 + 2) continue;
        for (const yy of [ys - sh / 2 + pad * 0.25, ys + sh / 2 - pad * 0.75]) {
          if (ok(x, yy, 3)) HO.rect(x, yy, sh * 0.07, pad * 0.5);
        }
      }
      c.fillStyle = ink;
      c.fill(HO);
      c.save();
      c.clip(shape(strip));
      const base = Math.floor(off / fw),
        fr = off - base * fw;
      for (let q = -1; q * fw < se - x0 + fw; q++) {
        const fx = x0 + q * fw - fr + fw * 0.04,
          k = (((q + base) % 5) + 5) % 5;
        if (fx > se || fx + fw < x0) continue;
        const fy = ys - fh / 2,
          box = [
            [fx, fy],
            [fx + fw * 0.92, fy],
            [fx + fw * 0.92, fy + fh],
            [fx, fy + fh],
          ];
        PL(SP, box, ok, true);
        c.save();
        c.clip(shape(box));
        filmFrame(c, O, k, fx, fy, fw * 0.92, fh, ok);
        c.restore();
      }
      c.restore();
      ST(c, SP, ink, LW(O, 1));
      // the reel feeding the strip
      const rx = xr - U * 0.55,
        ry = ys - sh * 0.5 - U * 0.62,
        rr = U * 0.62 * sm(a * 1.3),
        RL = NP();
      if (rr > 3) {
        const re = ell(rx, ry, rr, rr, 0, 48);
        KO(c, O, re);
        CR(RL, re, ok);
        CR(RL, ell(rx, ry, rr * 0.93, rr * 0.93, 0, 48), ok);
        CR(RL, ell(rx, ry, rr * 0.12, rr * 0.12, 0, 12), ok);
        for (let q = 0; q < 6; q++) {
          const an = (q / 6) * TAU + p * 1.3;
          CR(
            RL,
            ell(rx + Math.cos(an) * rr * 0.55, ry + Math.sin(an) * rr * 0.55, rr * 0.22, rr * 0.22, 0, 16),
            ok,
          );
        }
        L(RL, se, ys - sh / 2, rx - rr * 0.4, ry + rr * 0.92, ok);
        L(RL, se, ys + sh / 2, rx + rr * 0.2, ry + rr * 0.98, ok);
        ST(c, RL, ink, LW(O, 0.95));
      }
    },
  });

  // Mountain Studios, Montreux, September 1981: the session ran one long evening by Lake Geneva
  K.register('underpressure', {
    id: 'montreux',
    label: 'Montreux night',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy, w, h } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const x0 = Math.max(O.r.x + O.r.w + U * 0.2, xr - U * 4.6),
        hz = cy + S * 0.28,
        P = NP(),
        PD = NP();
      // the Alps across the lake: a toothed massif with snow
      const pk = [
        [0.08, 0.42, 0.1],
        [0.2, 0.62, 0.12],
        [0.33, 0.5, 0.1],
        [0.47, 0.78, 0.08],
        [0.55, 0.9, 0.07],
        [0.62, 0.82, 0.07],
        [0.69, 0.95, 0.06],
        [0.76, 0.8, 0.07],
        [0.86, 0.58, 0.12],
        [0.97, 0.45, 0.1],
      ];
      const rid = (t) => {
          let m = 0.12;
          for (const [tp, hp, wp] of pk)
            m = Math.max(m, hp * (1 - (Math.abs(t - tp) / wp) * 0.5) - Math.abs(t - tp) * 0.6);
          return m;
        },
        mx0 = x0,
        mx1 = xr + U * 0.3,
        MH0 = U * 0.85 * sm(a * 1.3);
      const MT = [];
      for (let k = 0; k <= 90; k++) {
        const t = k / 90;
        MT.push([mx0 + (mx1 - mx0) * t, hz - rid(t) * MH0 * (1 + 0.04 * Math.sin(t * 70))]);
      }
      const mts = MT.concat([
        [mx1, hz],
        [mx0, hz],
      ]);
      KO(c, O, mts);
      CR(P, MT, ok);
      const MH = NP(),
        SN = NP();
      for (let k = 0; k < 90; k++) {
        const [x, y] = MT[k],
          [x2, y2] = MT[k + 1];
        if (y2 > y + 0.2) {
          const l = Math.min(hz - y, U * 0.32);
          for (let j = 0; j < 2; j++) {
            const xx = x + ((x2 - x) * j) / 2,
              yy = y + ((y2 - y) * j) / 2;
            L(MH, xx, yy + 1, xx - U * 0.05, yy + l, ok);
          }
        }
        if (y < hz - MH0 * 0.62 && k % 2 == 0) L(SN, x, y + U * 0.03, x + (x2 - x) * 0.3, y + U * 0.09, ok);
      }
      ST(c, MH, ink2, LW(O, 0.45));
      ST(c, SN, ink2, LW(O, 0.5));
      // the lake: long strokes, the lit window reflected
      const LK = NP(),
        RF = NP(),
        bx = xr - U * 1.7 + d * U * 0.06;
      L(P, x0, hz, xr + U * 0.3, hz, ok);
      for (let k = 1; k < 12; k++) {
        const y = hz + k * U * 0.07 * (1 + k * 0.05);
        for (let j = 0; j < 6; j++) {
          const xx = x0 + R(k * 11 + j, 3) * (xr - x0),
            ln = U * (0.15 + 0.3 * R(k * 5 + j, 4));
          if (Math.abs(xx - bx) < U * 0.5) continue;
          L(LK, xx, y, xx + ln, y, ok);
        }
        const rw = U * (0.25 + k * 0.03);
        L(
          RF,
          bx - rw / 2 + Math.sin(k + p * 2) * U * 0.05,
          y,
          bx + rw / 2 + Math.sin(k + p * 2) * U * 0.05,
          y,
          ok,
        );
      }
      ST(c, LK, ink2, LW(O, 0.5));
      ST(c, RF, acc, LW(O, 0.9));
      // the casino on the quay: a long low modern block with the studio's lit band of windows
      const qy = cy + S * 1.12,
        bw = U * 2.0,
        bh = U * 0.45,
        bl = bx - bw / 2,
        blk = [
          [bl, qy],
          [bl, qy - bh],
          [bl + bw, qy - bh],
          [bl + bw, qy],
        ],
        top = [
          [bl + U * 0.3, qy - bh],
          [bl + U * 0.3, qy - bh - U * 0.22],
          [bl + bw - U * 0.5, qy - bh - U * 0.22],
          [bl + bw - U * 0.5, qy - bh],
        ];
      KO(c, O, blk);
      KO(c, O, top);
      PL(P, blk, ok, true);
      PL(P, top, ok);
      for (let k = 1; k < 4; k++) L(PD, bl, qy - (bh * k) / 4, bl + bw, qy - (bh * k) / 4, ok);
      for (let k = 1; k < 12; k++) L(PD, bl + (bw * k) / 12, qy - bh, bl + (bw * k) / 12, qy, ok);
      const lw = [bl + bw * 0.33, qy - bh * 0.72, bw * 0.34, bh * 0.22];
      if (ok(lw[0] + lw[2] / 2, lw[1], lw[2] / 2)) {
        c.fillStyle = acc;
        c.fillRect(...lw);
      }
      L(P, x0, qy, xr + U * 0.3, qy, ok);
      L(P, x0, qy + U * 0.04, xr + U * 0.3, qy + U * 0.04, ok);
      // the riff drifting out over the water
      riffStaff(c, O, bl - U * 1.9, bl + bw * 0.25, hz + U * 0.42, Math.max(3.4, U * 0.065), p, a, ok, 0);
      // crescent moon and a few stars
      const mx = x0 + U * 0.8,
        my = cy - S * 0.95,
        mr = U * 0.2 * sm(a * 1.4);
      if (mr > 2 && ok(mx, my, mr)) {
        c.fillStyle = acc2;
        c.beginPath();
        c.arc(mx, my, mr, 0, TAU);
        c.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.85, 0, TAU, true);
        c.fill();
      }
      const STR = NP();
      for (let k = 0; k < 18; k++) {
        if (R(k, 61) > a) continue;
        const x = x0 + R(k, 62) * (xr - x0),
          y = cy - S * 1.15 + R(k, 63) * S * 0.6,
          r = (1.2 + R(k, 64) * 1.8) * O.sc;
        if (ok(x, y, r)) spark(STR, x, y, r);
      }
      ST(c, STR, ink, LW(O, 0.6));
      ST(c, PD, ink2, LW(O, 0.5));
      ST(c, P, ink, LW(O, 0.95));
    },
  });

  /* =============================== AM I DREAMING =============================== */
  // violin-family instrument, tail button at (x,y), body length len, ang tilt (0 upright); cello adds an endpin
  function fiddle(c, O, P, PD, REG, HT, x, y, len, ang, ok, cello) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + u * len * ca + v * len * sa, y + u * len * sa - v * len * ca];
    const hw = (t) => {
      const e1 = 0.29 * Math.sqrt(Math.max(0, 1 - ((t - 0.27) / 0.27) ** 2)),
        e2 = 0.235 * Math.sqrt(Math.max(0, 1 - ((t - 0.76) / 0.24) ** 2)),
        b = Math.max(e1, e2);
      return t > 0.38 && t < 0.64 ? Math.min(b, 0.165 + 5.9 * (t - 0.51) ** 2) : b;
    };
    const Lp = [],
      Rp = [],
      Li = [],
      Ri = [];
    for (let k = 0; k <= 44; k++) {
      const t = k / 44,
        wv = hw(t);
      Lp.push(T(-wv, t));
      Rp.push(T(wv, t));
      if (t > 0.03 && t < 0.97) {
        Li.push(T(-wv * 0.9, t));
        Ri.push(T(wv * 0.9, t));
      }
    }
    const out = Lp.concat(Rp.reverse());
    KO(c, O, out);
    HT.push(out);
    CR(P, out, ok, true);
    CR(REG, out, ok, true);
    CR(PD, Li.concat(Ri.reverse()), ok, true);
    // f-holes
    for (const s of [-1, 1]) {
      const f = cub([s * 0.13, 0.31], [s * 0.07, 0.37], [s * 0.17, 0.46], [s * 0.11, 0.53], 10).map((q) =>
        T(...q),
      );
      CR(P, f, ok);
      for (const q of [f[0], f[f.length - 1]]) CR(P, ell(q[0], q[1], len * 0.012, len * 0.012, 0, 8), ok);
    }
    // tailpiece, bridge, fingerboard, neck, pegbox, scroll
    const tp = [T(-0.07, 0.24), T(-0.035, 0.02), T(0.035, 0.02), T(0.07, 0.24)];
    KO(c, O, tp);
    PL(P, tp, ok, true);
    L(P, ...T(-0.11, 0.4), ...T(0.11, 0.4), ok);
    L(PD, ...T(-0.1, 0.385), ...T(0.1, 0.385), ok);
    const fb = [T(-0.035, 0.44), T(-0.05, 1.22), T(0.05, 1.22), T(0.035, 0.44)];
    c.fillStyle = O.ink;
    if (ok(...T(0, 0.8), len * 0.04)) c.fill(shape(fb));
    const nk = [T(-0.05, 1.0), T(-0.045, 1.3), T(0.045, 1.3), T(0.05, 1.0)];
    KO(c, O, nk);
    PL(P, nk, ok);
    c.fill(shape(fb));
    const pb = [T(-0.045, 1.3), T(-0.04, 1.46), T(0.04, 1.46), T(0.045, 1.3)];
    KO(c, O, pb);
    PL(P, pb, ok, true);
    const sc = [];
    for (let k = 0; k <= 30; k++) {
      const an = (k / 30) * TAU * 1.6,
        r = 0.06 * (1 - (k / 30) * 0.7);
      sc.push(T(0.0 + Math.cos(an) * r, 1.51 + Math.sin(an) * r));
    }
    CR(P, sc, ok);
    for (let k = 0; k < 2; k++)
      for (const s of [-1, 1]) {
        const v = 1.34 + k * 0.07;
        L(P, ...T(s * 0.045, v), ...T(s * 0.11, v + 0.01), ok);
        CR(P, ell(...T(s * 0.12, v + 0.01), len * 0.022, len * 0.016, ang, 8), ok);
      }
    for (let k = 0; k < 4; k++) {
      const u = (k - 1.5) * 0.017;
      L(PD, ...T(u * 1.3, 0.24), ...T(u, 1.3), ok);
    }
    if (cello) {
      L(P, ...T(-0.01, 0), ...T(0, -0.32), ok);
      L(P, ...T(0.01, 0), ...T(0, -0.32), ok);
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
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const P = NP(),
        PD = NP(),
        REG = NP(),
        HT = [],
        sw = Math.sin(p * 2.2) * 0.04;
      // two bows crossed behind, hair and stick
      const BW = NP(),
        bg = sm(a * 1.4 - 0.2);
      for (const [bx, by, an] of [
        [xr - U * 2.3, cy - S * 0.2, 0.42],
        [xr - U * 1.0, cy - S * 0.55, -0.62],
      ]) {
        const l = U * 2.1 * bg,
          ca = Math.cos(an),
          sa = Math.sin(an),
          x1 = bx - (ca * l) / 2,
          y1 = by - (sa * l) / 2,
          x2 = bx + (ca * l) / 2,
          y2 = by + (sa * l) / 2;
        L(BW, x1, y1, x2, y2, ok);
        L(PD, x1 - sa * U * 0.04, y1 + ca * U * 0.04, x2 - sa * U * 0.03, y2 + ca * U * 0.03, ok);
        if (bg > 0.3) {
          const fr = [
            [x1, y1],
            [x1 - sa * U * 0.06, y1 + ca * U * 0.06],
            [x1 + ca * U * 0.14 - sa * U * 0.06, y1 + sa * U * 0.14 + ca * U * 0.06],
            [x1 + ca * U * 0.14, y1 + sa * U * 0.14],
          ];
          PL(BW, fr, ok, true);
          L(BW, x2, y2, x2 - sa * U * 0.05, y2 + ca * U * 0.05, ok);
        }
      }
      ST(c, BW, ink, LW(O, 0.9));
      // the quartet: two violins, viola, cello (rising into place)
      const g = (k) => sm(a * 1.6 - k * 0.18),
        Q = [
          [xr - U * 2.75, cy + S * 0.5, U * 0.72, -0.14, 0],
          [xr - U * 1.95, cy + S * 0.3, U * 0.72, 0.1, 0],
          [xr - U * 1.18, cy + S * 0.72, U * 0.84, -0.07, 0],
          [xr - U * 0.3, cy + S * 1.12, U * 1.25, 0.05, 1],
        ];
      Q.forEach(([x, y, l, an, ce], k) => {
        if (g(k) < 0.02) return;
        fiddle(
          c,
          O,
          P,
          PD,
          REG,
          HT,
          x + d * U * 0.05 * (k - 1.5),
          y + rise + (1 - g(k)) * U * 0.4,
          l * (0.7 + 0.3 * g(k)),
          an + sw * (k % 2 ? 1 : -1),
          ok,
          ce,
        );
      });
      // comic-print shading: halftone dots on the shadow side, an off-register accent pass
      const BB = NP();
      HT.forEach((h) => BB.addPath(shape(h)));
      const x0 = xr - U * 3.6,
        y0 = cy - S * 0.6;
      halftone(
        c,
        BB,
        x0,
        y0,
        U * 4,
        S * 2.6,
        Math.max(3.8, U * 0.06),
        (x, y) => cl(0.55 * Math.sin(((x - x0) / U) * 3.1 + ((y - y0) / U) * 0.8) - 0.05, 0, 0.55),
        ok,
        ink2,
      );
      ST(c, PD, ink2, LW(O, 0.5));
      ST(c, P, ink, LW(O, 1));
      c.save();
      c.translate(2.2 * O.sc, 1.6 * O.sc);
      c.globalAlpha = ga * 0.75;
      ST(c, REG, acc, LW(O, 0.9));
      c.restore();
      c.globalAlpha = ga;
      // staff: an A minor chord held, tempo 90
      const sx0 = Math.max(O.r.x + O.r.w + U * 0.25, xr - U * 4.2),
        sx1 = xr - U * 1.6,
        gp = Math.max(3.4, U * 0.06),
        sy = cy - S * 0.92,
        se = sx0 + (sx1 - sx0) * sm(a * 1.3);
      if (sx1 - sx0 > U * 0.6) {
        const SF = NP();
        for (let l = -2; l <= 2; l++) L(SF, sx0, sy + l * gp, se, sy + l * gp, ok);
        ST(c, SF, ink, LW(O, 0.55));
        if (a > 0.4) {
          c.globalAlpha = ga * sm(a * 2 - 0.8);
          txt(c, O, '♩ = 90', sx0 + gp * 3, sy - gp * 4.2, gp * 2.4, ink);
          txt(c, O, 'Am', sx0 + gp * 2.2, sy + gp * 0.2, gp * 2.2, acc);
          const NF = NP(),
            TI = NP();
          for (let q = 0; q < 3; q++) {
            const x = sx0 + (sx1 - sx0) * (0.35 + q * 0.24);
            if (x > se) continue;
            for (const st of [2, 1, 0]) {
              const y = sy + gp * 1.5 - st * gp;
              if (ok(x, y, gp)) {
                CR(NF, ell(x, y, gp * 0.75, gp * 0.48, -0.3, 14), ok, true);
              }
            }
            if (q < 2) {
              const xn = sx0 + (sx1 - sx0) * (0.35 + (q + 1) * 0.24);
              if (xn < se)
                CR(TI, quad([x + gp, sy + gp * 2.4], [(x + xn) / 2, sy + gp * 3.6], [xn - gp, sy + gp * 2.4]), ok);
            }
          }
          ST(c, NF, ink, LW(O, 1.1));
          ST(c, TI, ink2, LW(O, 0.7));
          c.globalAlpha = ga;
        }
      }
      // hi-hat ticks under it all: eighths with a trap roll, scrolling with p
      const hy = cy + S * 1.32,
        hx0 = Math.max(O.r.x + O.r.w + U * 0.2, xr - U * 4),
        st = U * 0.16,
        off = ((p * 1.5) % 1) * st * 8,
        HH = NP();
      for (let k = -8; k * st < xr - hx0; k++) {
        const x = hx0 + k * st + off;
        if (x < hx0 || x > xr) continue;
        const roll = ((k % 8) + 8) % 8 == 6,
          n = roll ? 3 : 1;
        for (let q = 0; q < n; q++) {
          const xx = x + (q * st) / 3,
            r = U * 0.03 * (roll ? 0.75 : 1) * sm(a * 1.5 - 0.3);
          if (r > 0.8 && ok(xx, hy, r * 2)) {
            HH.moveTo(xx - r, hy - r);
            HH.lineTo(xx + r, hy + r);
            HH.moveTo(xx - r, hy + r);
            HH.lineTo(xx + r, hy - r);
          }
        }
      }
      ST(c, HH, ink, LW(O, 0.8));
    },
  });
  // it plays over the opening of the closing credits: the screen, Brooklyn rooftops with water towers, credits rolling, the 808 underneath
  K.register('amidreaming', {
    id: 'credits',
    label: 'End credits',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const sx0 = Math.max(O.r.x + O.r.w + U * 0.3, xr - U * 3.7),
        sx1 = xr + U * 0.05,
        sy0 = cy - S * 1.0 + rise,
        sy1 = cy + S * 0.5 + rise,
        sw = sx1 - sx0,
        sh = sy1 - sy0,
        P = NP(),
        PD = NP();
      if (sw < U) return;
      const scr = [
          [sx0, sy0],
          [sx1, sy0],
          [sx1, sy1],
          [sx0, sy1],
        ],
        clip = shape(scr);
      KO(c, O, scr);
      c.save();
      c.clip(clip);
      // night sky in halftone, densest at the top
      halftone(
        c,
        clip,
        sx0,
        sy0,
        sw,
        sh,
        Math.max(3.6, U * 0.06),
        (x, y) => cl(0.62 - ((y - sy0) / sh) * 0.75, 0, 0.6) * sm(a * 1.4),
        ok,
        ink2,
      );
      // the credits rolling up: role and name pairs as bars
      const CR2 = NP(),
        lh = U * 0.13,
        roll = (p * U * 0.9) % lh;
      for (let k = 0; k < Math.ceil(sh / lh) + 2; k++) {
        const y = sy1 - k * lh + roll - lh * 0.5;
        if (y < sy0 + lh * 0.5 || y > sy1 - sh * 0.36) continue;
        const mid = sx0 + sw * 0.58,
          l1 = U * (0.25 + R(k, 5) * 0.45),
          l2 = U * (0.3 + R(k, 6) * 0.5);
        if (R(k, 7) < 0.15) continue;
        if (ok(mid, y, 2)) {
          L(CR2, mid - U * 0.06 - l1, y, mid - U * 0.06, y, ok);
          L(CR2, mid + U * 0.06, y, mid + U * 0.06 + l2, y, ok);
        }
      }
      c.globalAlpha = ga * sm(a * 1.8 - 0.6);
      ST(c, CR2, O.paper, LW(O, 5.5));
      ST(c, CR2, ink, LW(O, 2));
      c.globalAlpha = ga;
      // rooftops: brick tenements, cornices, water towers on stilts
      const rb = sy1,
        WT = NP();
      let x = sx0 - U * 0.1,
        i = 0;
      while (x < sx1) {
        const bw = U * (0.35 + R(i, 11) * 0.45),
          bh = sh * (0.18 + R(i, 12) * 0.22) * sm(a * 1.5 - 0.1),
          top = rb - bh,
          bl = [
            [x, rb],
            [x, top],
            [x + bw, top],
            [x + bw, rb],
          ];
        KO(c, O, bl);
        PL(
          P,
          [
            [x, rb],
            [x, top],
            [x + bw, top],
            [x + bw, rb],
          ],
          ok,
        );
        L(PD, x - U * 0.02, top + U * 0.04, x + bw + U * 0.02, top + U * 0.04, ok);
        for (let r = 0; top + U * 0.12 + r * U * 0.14 < rb; r++)
          for (let q = 0; q < Math.floor(bw / (U * 0.11)); q++) {
            const wx = x + U * 0.06 + q * U * 0.11,
              wy = top + U * 0.12 + r * U * 0.14;
            if (R(i * 31 + r * 7 + q, 13) < 0.22) {
              c.fillStyle = acc;
              if (ok(wx, wy, 2)) c.fillRect(wx, wy, U * 0.045, U * 0.06);
            } else
              PL(
                PD,
                [
                  [wx, wy],
                  [wx + U * 0.045, wy],
                  [wx + U * 0.045, wy + U * 0.06],
                  [wx, wy + U * 0.06],
                ],
                ok,
                true,
              );
          }
        if (R(i, 14) < 0.6 && bh > U * 0.2) {
          const tx = x + bw * (0.3 + R(i, 15) * 0.4),
            tr = U * 0.09,
            ty = top - U * 0.14,
            legs = [-0.8, -0.25, 0.25, 0.8];
          for (const l of legs) L(WT, tx + l * tr, top, tx + l * tr * 0.85, ty, ok);
          L(WT, tx - tr, top - U * 0.07, tx + tr, top - U * 0.07, ok);
          const tank = [
            [tx - tr, ty],
            [tx - tr, ty - tr * 1.6],
            [tx, ty - tr * 2.6],
            [tx + tr, ty - tr * 1.6],
            [tx + tr, ty],
          ];
          KO(c, O, tank);
          PL(WT, tank, ok, true);
          for (let h2 = 1; h2 < 4; h2++) L(PD, tx - tr, ty - tr * 0.4 * h2, tx + tr, ty - tr * 0.4 * h2, ok);
        }
        x += bw;
        i++;
      }
      ST(c, PD, ink2, LW(O, 0.5));
      ST(c, WT, ink, LW(O, 0.85));
      ST(c, P, ink, LW(O, 0.95));
      c.restore();
      // the screen's frame and masking, with an off-register accent copy
      const F = NP();
      PL(F, scr, ok, true);
      const F2 = NP();
      PL(
        F2,
        [
          [sx0 - U * 0.06, sy0 - U * 0.06],
          [sx1 + U * 0.06, sy0 - U * 0.06],
          [sx1 + U * 0.06, sy1 + U * 0.06],
          [sx0 - U * 0.06, sy1 + U * 0.06],
        ],
        ok,
        true,
      );
      ST(c, F, ink, LW(O, 1.3));
      ST(c, F2, ink2, LW(O, 0.6));
      c.save();
      c.translate(2.4 * O.sc, 1.8 * O.sc);
      c.globalAlpha = ga * 0.7;
      ST(c, F, acc, LW(O, 0.9));
      c.restore();
      c.globalAlpha = ga;
      // seat backs in the dark below
      const SB = NP();
      for (let r = 0; r < 2; r++) {
        const y = sy1 + U * (0.32 + r * 0.22);
        for (let x2 = sx0 + U * (r ? 0.12 : 0); x2 < sx1; x2 += U * 0.24) {
          const pts = ell(x2 + U * 0.1, y, U * 0.1, U * 0.08, 0, 10, PI, TAU);
          CR(SB, pts, ok);
        }
      }
      ST(c, SB, ink2, LW(O, 0.7));
      // the 808: a decaying sub wave, one hit per beat at 90 BPM
      const wy = cy + S * 1.22,
        wx0 = Math.max(O.r.x + O.r.w + U * 0.2, sx0 - U * 0.3),
        beat = U * 0.9,
        ph = ((p * 0.9) % 1) * beat,
        W = [],
        we = wx0 + (sx1 - wx0) * sm(a * 1.3);
      for (let x2 = wx0; x2 <= we; x2 += 2) {
        const t = ((x2 - wx0 + ph) % beat) / beat,
          env = Math.exp(-t * 3.2) * (t < 0.02 ? t / 0.02 : 1);
        W.push([x2, wy - Math.sin(((t * beat) / U) * 38) * U * 0.22 * env]);
      }
      const WP = NP();
      CR(WP, W, ok);
      ST(c, WP, acc, LW(O, 1.1));
      const BL = NP();
      L(BL, wx0, wy, we, wy, ok);
      ST(c, BL, ink2, LW(O, 0.4));
    },
  });

  /* =============================== ROLLING IN THE DEEP =============================== */
  // Sam Brown's video: an abandoned house; hundreds of water glasses ripple to the kick drum; Adele seated in a chair
  K.register('rollinginthedeep', {
    id: 'glasses',
    label: 'Water glasses',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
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
        RP = NP();
      // back wall: wainscot rail, tall window boarded across, peeling paper stripes
      const zb = 5.2,
        wy = hz + Fy / zb,
        wl = PX(-3.4, zb)[0],
        wr = xr + U * 0.3;
      L(P, Math.max(XL, wl), wy, wr, wy, ok);
      L(PD, Math.max(XL, wl), wy - U * 0.25, wr, wy - U * 0.25, ok);
      for (let k = 0, x = Math.max(XL, wl); x < wr; x += U * 0.12, k++) {
        if (R(k, 4) < 0.35) continue;
        const ya = wy - U * 0.25,
          yb = cy - S * 1.2 + R(k, 3) * U * 0.9;
        for (let y = ya; y > yb; y -= U * 0.09) L(PD, x, y, x + U * 0.03, y - U * 0.045, ok);
      }
      const wx = vx + U * 0.55,
        wt = cy - S * 1.05,
        ww = U * 0.55,
        wh = wy - U * 0.35 - wt,
        win = [
          [wx, wt],
          [wx + ww, wt],
          [wx + ww, wt + wh],
          [wx, wt + wh],
        ];
      KO(c, O, win);
      PL(P, win, ok, true);
      L(P, wx + ww / 2, wt, wx + ww / 2, wt + wh, ok);
      L(P, wx, wt + wh * 0.45, wx + ww, wt + wh * 0.45, ok);
      for (let k = 0; k < 3; k++) {
        const y = wt + wh * (0.2 + k * 0.3);
        const b = [
          [wx - U * 0.05, y - U * 0.03],
          [wx + ww + U * 0.05, y + U * 0.05],
          [wx + ww + U * 0.05, y + U * 0.1],
          [wx - U * 0.05, y + U * 0.02],
        ];
        KO(c, O, b);
        PL(P, b, ok, true);
      }
      // floorboards running to the vanishing point
      for (let u = -4; u <= 4; u += 0.36) {
        const A = PX(u, 1),
          B = PX(u, zb);
        if (Math.max(A[0], B[0]) < XL) continue;
        L(PD, A[0], A[1], B[0], B[1], ok);
      }
      for (let k = 0; k < 26; k++) {
        const z = 1.1 + R(k, 7) * 4,
          u = -3 + R(k, 8) * 6,
          A = PX(u, z),
          B = PX(u + 0.36, z);
        if (A[0] > XL) L(PD, A[0], A[1], B[0], B[1], ok);
      }
      // the empty chair at the back
      const cz = 4.4,
        [cx, cyb] = PX(0.15, cz),
        cs = ((U * 1.5) / cz) * 1.6,
        CH = NP();
      const seat = [
        [cx - cs * 0.5, cyb - cs * 0.75],
        [cx + cs * 0.5, cyb - cs * 0.75],
        [cx + cs * 0.42, cyb - cs * 0.68],
        [cx - cs * 0.42, cyb - cs * 0.68],
      ];
      for (const s of [-1, 1]) {
        L(CH, cx + s * cs * 0.45, cyb - cs * 0.72, cx + s * cs * 0.45, cyb, ok);
        L(CH, cx + s * cs * 0.36, cyb - cs * 0.72, cx + s * cs * 0.34, cyb - cs * 0.08, ok);
        L(CH, cx + s * cs * 0.45, cyb - cs * 0.72, cx + s * cs * 0.47, cyb - cs * 1.7, ok);
      }
      L(CH, cx - cs * 0.47, cyb - cs * 1.7, cx + cs * 0.47, cyb - cs * 1.7, ok);
      L(CH, cx - cs * 0.47, cyb - cs * 1.55, cx + cs * 0.47, cyb - cs * 1.55, ok);
      for (let k = 1; k < 4; k++)
        L(
          CH,
          cx - cs * 0.45 + (cs * 0.9 * k) / 4,
          cyb - cs * 1.55,
          cx - cs * 0.45 + (cs * 0.9 * k) / 4,
          cyb - cs * 0.75,
          ok,
        );
      L(CH, cx - cs * 0.45, cyb - cs * 0.3, cx + cs * 0.45, cyb - cs * 0.3, ok);
      KO(c, O, seat);
      PL(CH, seat, ok, true);
      ST(c, PD, ink2, LW(O, 0.5));
      ST(c, P, ink, LW(O, 0.9));
      ST(c, CH, ink, LW(O, 0.85));
      // the glasses, far rows first; the water rings pulse on the kick
      const G = NP(),
        GD = NP(),
        WA = NP(),
        kick = p * 3.2;
      for (let zi = 0; zi < 6; zi++) {
        const z = 4.1 - zi * 0.6,
          n = 9;
        for (let ui = 0; ui < n; ui++) {
          const u = (ui - (n - 1) / 2) * 0.62 + (zi % 2) * 0.31 + (R(zi * 9 + ui, 21) - 0.5) * 0.12,
            id = zi * 9 + ui,
            [gx, gyb] = PX(u, z),
            gs = ((U * 0.95) / z) * sm(a * 1.8 - R(id, 22) * 0.8);
          if (gs < 2 || gx - gs * 0.4 < XL || gx > xr + U * 0.25 || Math.abs(u) > 2.7) continue;
          const tw = gs * 0.28,
            bw = gs * 0.22,
            gh = gs * 0.78,
            top = gyb - gh;
          const body = [
              [gx - tw, top],
              [gx - bw, gyb],
              [gx + bw, gyb],
              [gx + tw, top],
            ],
            rim = ell(gx, top, tw, tw * 0.28, 0, 18),
            base = ell(gx, gyb, bw, bw * 0.26, 0, 14, 0, PI);
          KO(c, O, body.concat(ell(gx, gyb, bw, bw * 0.26, 0, 10, 0, PI)));
          KO(c, O, rim);
          PL(G, [body[0], body[1]], ok);
          PL(G, [body[2], body[3]], ok);
          CR(G, rim, ok);
          CR(G, base, ok);
          const lv = 0.55 * sm(a * 1.5 - 0.2),
            wyy = gyb - gh * lv,
            wr2 = bw + (tw - bw) * lv;
          CR(GD, ell(gx, wyy, wr2, wr2 * 0.28, 0, 16), ok);
          L(GD, gx + wr2 * 0.55, wyy + gs * 0.04, gx + bw * 0.55, gyb - gs * 0.05, ok);
          const ph = (kick + R(id, 23) * 0.15) % 1;
          for (let r = 0; r < 2; r++) {
            const t = (ph + r * 0.5) % 1,
              rr = wr2 * 0.95 * t;
            if (rr > 1) CR(WA, ell(gx, wyy, rr, rr * 0.28, 0, 14), ok);
          }
        }
      }
      ST(c, GD, ink2, LW(O, 0.5));
      ST(c, G, ink, LW(O, 0.8));
      c.globalAlpha = ga * 0.9;
      ST(c, WA, acc, LW(O, 0.75));
      c.globalAlpha = ga;
    },
  });
  // the ending: a white model city set alight by five bursting light bulbs
  K.register('rollinginthedeep', {
    id: 'city',
    label: 'Paper city',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const XL = Math.max(O.r.x + O.r.w + U * 0.2, xr - U * 4.3),
        ty = cy + S * 1.0 + rise,
        P = NP(),
        PD = NP(),
        burn = sm(a * 1.8 - 0.75),
        FA = NP(),
        FB = NP(),
        FO = NP();
      L(P, XL - U * 0.2, ty, xr + U * 0.3, ty, ok);
      L(PD, XL - U * 0.2, ty + U * 0.05, xr + U * 0.3, ty + U * 0.05, ok);
      // two rows of white card buildings: front face, side in perspective, roof
      for (const row of [0, 1]) {
        let x = XL + (row ? U * 0.15 : 0),
          i = row * 40;
        const by = ty - (row ? 0 : U * 0.16),
          dx = U * 0.12,
          dy = -U * 0.08;
        while (x < xr + U * 0.1) {
          const bw = U * (0.22 + R(i, 31) * 0.3),
            bh = U * (0.25 + R(i, 32) * (row ? 0.55 : 0.85)) * sm(a * 1.6 - R(i, 33) * 0.5),
            ty2 = by - bh;
          if (bh < 3) {
            x += bw;
            i++;
            continue;
          }
          const fr = [
              [x, by],
              [x, ty2],
              [x + bw, ty2],
              [x + bw, by],
            ],
            sd = [
              [x + bw, by],
              [x + bw, ty2],
              [x + bw + dx, ty2 + dy],
              [x + bw + dx, by + dy],
            ],
            gab = R(i, 34) < 0.4,
            rf = gab
              ? [
                  [x, ty2],
                  [x + bw / 2, ty2 - bw * 0.45],
                  [x + bw / 2 + dx, ty2 - bw * 0.45 + dy],
                  [x + bw + dx, ty2 + dy],
                  [x + bw, ty2],
                ]
              : [
                  [x, ty2],
                  [x + dx, ty2 + dy],
                  [x + bw + dx, ty2 + dy],
                  [x + bw, ty2],
                ];
          for (const s of [sd, rf, fr]) KO(c, O, s);
          PL(P, fr, ok, true);
          PL(P, sd, ok);
          PL(P, rf, ok);
          if (gab) L(P, x + bw / 2, ty2 - bw * 0.45, x + bw, ty2, ok);
          hatch(
            c,
            shape(sd),
            x + bw,
            ty2 + dy,
            dx,
            bh - dy,
            Math.max(2.2, U * 0.03),
            PI / 2,
            ok,
            ink2,
            LW(O, 0.4),
          );
          for (let r = 0; ty2 + U * 0.08 + r * U * 0.12 < by - U * 0.06; r++)
            for (let q = 0; q < Math.max(1, Math.floor(bw / (U * 0.1))); q++) {
              const wx = x + U * 0.05 + q * U * 0.1,
                wy = ty2 + U * 0.08 + r * U * 0.12;
              if (wx + U * 0.04 < x + bw)
                PL(
                  PD,
                  [
                    [wx, wy],
                    [wx + U * 0.04, wy],
                    [wx + U * 0.04, wy + U * 0.06],
                    [wx, wy + U * 0.06],
                  ],
                  ok,
                  true,
                );
            }
          // fire catching on some roofs
          if (burn > 0.02 && R(i, 35) < 0.45) {
            const fx = x + bw * 0.5,
              fyy = gab ? ty2 - bw * 0.3 : ty2 - U * 0.02;
            for (let k = 0; k < 3; k++) {
              const hh = U * (0.22 + R(i * 3 + k, 36) * 0.3) * burn * (1 + 0.15 * Math.sin(p * 7 + k * 2 + i)),
                pts = tongue(fx + (k - 1) * bw * 0.25, fyy, hh, U * 0.05, Math.sin(p * 3 + k + i) * 0.3);
              if (ok(fx, fyy - hh * 0.5, U * 0.05)) {
                (k % 2 ? FB : FA).addPath(shape(pts));
                CR(FO, pts, ok);
              }
            }
          }
          x += bw + U * 0.03;
          i++;
        }
      }
      ST(c, PD, ink2, LW(O, 0.45));
      ST(c, P, ink, LW(O, 0.9));
      c.fillStyle = acc;
      c.fill(FA);
      c.fillStyle = acc2;
      c.fill(FB);
      ST(c, FO, ink, LW(O, 0.55));
      // five bulbs on flexes, bursting as the entry arrives
      const BU = NP(),
        SH = NP(),
        FI = NP();
      for (let k = 0; k < 5; k++) {
        const bx = XL + U * 0.4 + ((xr - XL - U * 0.3) * k) / 4.2 + Math.sin(p * 1.3 + k) * U * 0.05,
          top = cy - S * 1.3,
          by = cy - S * (0.35 + R(k, 41) * 0.3) + rise * 0.5,
          r = U * 0.13,
          b = sm(burn * 1.4 - R(k, 42) * 0.4);
        L(BU, bx, top, bx, by - r * 1.6, ok);
        const cap = [
          [bx - r * 0.38, by - r * 1.6],
          [bx + r * 0.38, by - r * 1.6],
          [bx + r * 0.38, by - r * 1.05],
          [bx - r * 0.38, by - r * 1.05],
        ];
        KO(c, O, cap);
        PL(BU, cap, ok, true);
        for (let q = 1; q < 3; q++)
          L(BU, bx - r * 0.38, by - r * (1.6 - q * 0.18), bx + r * 0.38, by - r * (1.6 - q * 0.18), ok);
        // glass: whole above, jagged and open below once burst
        const bulb = [];
        bulb.push([bx - r * 0.38, by - r * 1.05]);
        for (let q = 0; q <= 28; q++) {
          const an = PI * 1.25 - (q / 28) * PI * 1.5 + PI,
            rr = r;
          bulb.push([bx + Math.cos(an) * rr, by + Math.sin(an) * rr]);
        }
        bulb.push([bx + r * 0.38, by - r * 1.05]);
        const keep = bulb.filter((q, j) => !(b > 0.3 && q[1] > by + r * 0.1 && j % 3 != 0));
        KO(c, O, keep);
        CR(BU, keep, ok);
        L(FI, bx - r * 0.15, by - r * 1.05, bx - r * 0.12, by - r * 0.1, ok);
        L(FI, bx + r * 0.15, by - r * 1.05, bx + r * 0.12, by - r * 0.1, ok);
        CR(FI, quad([bx - r * 0.12, by - r * 0.1], [bx, by + r * 0.25], [bx + r * 0.12, by - r * 0.1], 8), ok);
        if (b > 0.02) {
          for (let q = 0; q < 9; q++) {
            const an = PI * 0.15 + R(k * 9 + q, 43) * PI * 0.7,
              dist = r * (1.1 + b * 2.2 * (0.6 + R(k * 9 + q, 44))),
              sx = bx + Math.cos(an) * dist,
              sy = by + Math.sin(an) * dist,
              sl = r * 0.22;
            L(SH, sx, sy, sx + Math.cos(an + 1) * sl, sy + Math.sin(an + 1) * sl, ok);
          }
          for (let q = 0; q < 7; q++) {
            const an = (q / 7) * TAU + 0.3,
              r1 = r * 1.25,
              r2 = r * (1.25 + 0.6 * b);
            L(
              SH,
              bx + Math.cos(an) * r1,
              by + Math.sin(an) * r1,
              bx + Math.cos(an) * r2,
              by + Math.sin(an) * r2,
              ok,
            );
          }
        }
      }
      ST(c, BU, ink, LW(O, 0.9));
      ST(c, FI, acc, LW(O, 0.8));
      ST(c, SH, acc, LW(O, 0.8));
    },
  });
  // the drummer plays tucked under the stairs; china smashes on a hanging sheet of plywood at their foot; flour in the air
  K.register('rollinginthedeep', {
    id: 'stairs',
    label: 'Under the stairs',
    draw(c, O) {
      const { S, p, a, ok, ink, ink2, acc, acc2, cy } = O;
      if (a < 0.01) return;
      const { U, d, xr, ga, rise } = frame(O);
      c.globalAlpha = ga;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const fl = cy + S * 1.15,
        x0 = xr - U * 2.55 + d * U * 0.08,
        x1 = xr + U * 0.35,
        H = S * 2.05,
        P = NP(),
        PD = NP(),
        n = 13,
        sg = sm(a * 1.4);
      L(P, Math.max(O.r.x + O.r.w + U * 0.1, xr - U * 4.4), fl, xr + U * 0.4, fl, ok);
      // the stair: treads and risers, stringer, banister with balusters
      const st = [];
      for (let k = 0; k < n; k++) {
        const xa = x0 + ((x1 - x0) * k) / n,
          xb = x0 + ((x1 - x0) * (k + 1)) / n,
          ya = fl - (H * k) / n,
          yb = fl - (H * (k + 1)) / n;
        st.push([xa, ya], [xa, yb], [xb, yb]);
      }
      const cut = Math.floor(st.length * sg),
        sp = st.slice(0, Math.max(2, cut));
      const under = [[x0, fl], ...sp, [sp[sp.length - 1][0], fl]];
      KO(c, O, [[x0, fl], ...st, [x1, fl]]);
      PL(P, sp, ok);
      const sx = (t) => x0 + (x1 - x0) * t,
        sy = (t) => fl - H * t;
      L(P, sx(0) + U * 0.25, sy(0), sx(sg) + U * 0.25, sy(sg), ok);
      L(P, sx(0) + U * 0.38, sy(0) + U * 0.02, sx(sg) + U * 0.38, sy(sg) + U * 0.02, ok);
      for (let k = 0; k < n * sg; k++) {
        const xa = x0 + ((x1 - x0) * (k + 0.5)) / n,
          ya = fl - (H * (k + 1)) / n;
        L(PD, xa, ya, xa, ya - U * 0.55, ok);
      }
      L(P, x0, fl - U * 0.55, sx(sg), sy(sg) - U * 0.55, ok);
      L(P, x0, fl, x0, fl - U * 0.62, ok);
      CR(P, ell(x0, fl - U * 0.66, U * 0.04, U * 0.04, 0, 10), ok);
      // the space beneath, panelled, with the kit set inside
      hatch(
        c,
        shape([
          [x0 + U * 0.3, fl],
          [x1, fl - H * (1 - (0.3 * U) / (x1 - x0))],
          [x1, fl],
        ]),
        x0,
        fl - H,
        x1 - x0,
        H,
        Math.max(3, U * 0.08),
        PI / 2,
        (x, y) => ok(x, y) && !(x > xr - U * 1.45 && x < xr + U * 0.1 && y > fl - U * 0.95),
        ink2,
        LW(O, 0.35),
      );
      const KP = NP(),
        KD = NP(),
        ks = U * 0.48 * sm(a * 1.5 - 0.2);
      if (ks > 4) kit(c, O, KP, KD, xr - U * 0.62, fl, ks, ok, acc);
      ST(c, KD, ink2, LW(O, 0.5));
      ST(c, KP, ink, LW(O, 0.85));
      ST(c, PD, ink2, LW(O, 0.55));
      ST(c, P, ink, LW(O, 1));
      // the plywood board hanging on ropes at the stair foot; plates flying and breaking against it
      const bx = x0 - U * 0.85,
        bt = fl - U * 1.45 + rise * 0.5,
        bw = U * 0.7,
        bh = U * 1.05,
        sw = Math.sin(p * 1.7) * 0.05,
        B = NP(),
        BD = NP(),
        ca = Math.cos(sw),
        sa = Math.sin(sw),
        T = (u, v) => [bx + u * ca - v * sa, bt + u * sa + v * ca];
      const bd = [T(-bw / 2, 0), T(bw / 2, 0), T(bw / 2, bh), T(-bw / 2, bh)];
      KO(c, O, bd);
      PL(B, bd, ok, true);
      for (let k = 1; k < 9; k++) {
        const pts = [];
        for (let j = 0; j <= 10; j++) {
          const v = (bh * j) / 10;
          pts.push(T(-bw / 2 + (bw * k) / 9 + Math.sin(j * 0.9 + k * 2) * U * 0.01, v));
        }
        CR(BD, pts, ok);
      }
      for (const s of [-1, 1]) {
        const A = T(s * bw * 0.35, 0);
        L(B, A[0], A[1], A[0] + s * U * 0.05, cy - S * 1.35, ok);
      }
      const hit = T(0, bh * 0.45),
        PL2 = NP(),
        SH = NP();
      for (let k = 0; k < 3; k++) {
        const t = (p * 0.8 + k / 3) % 1,
          sx2 = hit[0] + U * (1.6 - 1.5 * t) * (k % 2 ? 1 : 0.9),
          sy2 = hit[1] - U * (0.6 + k * 0.25) * (1 - t) + U * 0.15 * k,
          r = U * 0.17;
        if (t < 0.85) {
          const e = ell(sx2, sy2, r * 0.35, r, 0.1, 18);
          KO(c, O, e);
          CR(PL2, e, ok);
          CR(PL2, ell(sx2, sy2, r * 0.2, r * 0.6, 0.1, 14), ok);
          for (let q = 0; q < 3; q++)
            L(
              SH,
              sx2 + U * (0.12 + q * 0.08),
              sy2 - U * 0.05 + q * U * 0.05,
              sx2 + U * (0.3 + q * 0.1),
              sy2 - U * 0.05 + q * U * 0.05,
              ok,
            );
        }
      }
      const br = sm(a * 1.6 - 0.4);
      for (let q = 0; q < 14; q++) {
        const an = R(q, 51) * TAU,
          dd = U * (0.15 + R(q, 52) * 0.5) * br,
          x = hit[0] + Math.cos(an) * dd,
          y = hit[1] + Math.sin(an) * dd * 0.8;
        if (br > 0.05)
          PL(
            PL2,
            [
              [x, y],
              [x + U * 0.05 * Math.cos(an + 1), y + U * 0.05 * Math.sin(an + 1)],
              [x + U * 0.03 * Math.cos(an + 2.4), y + U * 0.03 * Math.sin(an + 2.4)],
            ],
            ok,
            true,
          );
      }
      ST(c, BD, ink2, LW(O, 0.45));
      ST(c, B, ink, LW(O, 1));
      ST(c, PL2, ink, LW(O, 0.8));
      ST(c, SH, acc, LW(O, 0.7));
      // flour hanging in the air
      const FL = NP();
      for (let q = 0; q < 120; q++) {
        const t = R(q, 61),
          x = x0 - U * 0.4 + R(q, 62) * U * 1.6 + Math.sin(p * 1.2 + q) * U * 0.05,
          y = fl - U * 0.05 - Math.pow(t, 1.6) * U * 1.1 * sm(a * 1.4 - 0.2);
        dotsP(FL, x, y, (0.4 + R(q, 63)) * O.sc, ok);
      }
      c.fillStyle = ink2;
      c.fill(FL);
    },
  });
})();
