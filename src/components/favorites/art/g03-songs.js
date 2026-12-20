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

  // Mountain Studios, Montreux, September 1981: the session ran one long evening by Lake Geneva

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

  // the drummer plays tucked under the stairs; china smashes on a hanging sheet of plywood at their foot; flour in the air

})();
