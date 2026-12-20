import * as K from '../pen.js';

/* Zugzwang, second pass: two real positions, set as book diagrams.
   immortal  - Saemisch v Nimzowitsch, Copenhagen 1923, the final position after 25...h6 (White to move, resigned).
   trebuchet - the king-and-pawn trebuchet, Kd5 Pe4 v Kf4 Pe5: a mutual zugzwang, whoever moves loses. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg, SYM } = K;
  const solid = (g) => String.fromCharCode(g.charCodeAt(0) + 6);
  const G = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' };
  // FEN board -> [[file 0..7, rank 1..8, glyph, white]]
  const fen = (f) => {
    const out = [];
    f.split('/').forEach((row, j) => {
      let i = 0;
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') {
          i += +ch;
          continue;
        }
        const wt = ch == ch.toUpperCase(),
          g = G[ch.toUpperCase()];
        out.push([i, 8 - j, wt ? g : solid(g), wt]);
        i++;
      }
    });
    return out;
  };
  const IMM = fen('6k1/3q2p1/p2bp2p/3p1r2/1p1Pp3/3bQ1PP/PP1B1rB1/1N2R1RK');
  const TRE = [
    [3, 5, '♔', 1],
    [4, 4, '♙', 1],
    [5, 4, '♚', 0],
    [4, 5, '♟', 0],
  ];

  /* a flat diagram of files f0..f1, ranks r0..r1, set at the right of the margin */
  function board(c, O, f0, f1, r0, r1, maxB) {
    const { w, h, S, p, a, cy, ok, ink, ink2, sc } = O,
      nf = f1 - f0 + 1,
      nr = r1 - r0 + 1,
      dp = p - O.i;
    const Bw = Math.min(maxB * S, w * 0.37, (h * 0.58 * nf) / nr),
      q = Bw / nf,
      Bh = q * nr,
      lw = Math.max(0.5, 0.7 * sc);
    const bx = w - Math.max(26, O.g * 0.75) - Bw - q * 0.25,
      by = cy - Bh * 0.56 + dp * S * 0.07,
      fa = sm(a * 2.2);
    const X = (i) => bx + (i - f0 + 0.5) * q,
      Y = (r) => by + (r1 - r + 0.5) * q;
    c.save();
    c.strokeStyle = ink;
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
    c.globalAlpha = fa;
    const box = (m, l) => {
      c.lineWidth = l;
      c.beginPath();
      const x0 = bx - m,
        y0 = by - m,
        x1 = bx + Bw + m,
        y1 = by + Bh + m;
      seg(c, x0, y0, x1, y0, ok, 0, 5);
      seg(c, x1, y0, x1, y1, ok, 0, 5);
      seg(c, x1, y1, x0, y1, ok, 0, 5);
      seg(c, x0, y1, x0, y0, ok, 0, 5);
      c.stroke();
    };
    box(q * 0.16, Math.max(1.3, 2.2 * sc));
    box(q * 0.06, lw * 0.8);
    box(0, lw);
    // dark squares hatched on the diagonal, drawing on from a1 outward
    c.lineWidth = lw * 0.7;
    c.beginPath();
    for (let i = f0; i <= f1; i++)
      for (let r = r0; r <= r1; r++) {
        if ((i + r) % 2 == 0) continue;
        const v = sm(a * 2.4 - ((i - f0 + (r - r0)) / (nf + nr)) * 1.2) * 7;
        if (v <= 0) continue;
        const x0 = bx + (i - f0) * q,
          y0 = by + (r1 - r) * q;
        for (let m = 1; m <= 7; m++) {
          const f = cl(v - (m - 1), 0, 1);
          if (!f) break;
          const cc = (m / 8) * 2 * q;
          let e1, e2;
          if (cc <= q) {
            e1 = [cc, 0];
            e2 = [0, cc];
          } else {
            e1 = [q, cc - q];
            e2 = [cc - q, q];
          }
          seg(
            c,
            x0 + e1[0],
            y0 + e1[1],
            x0 + e1[0] + (e2[0] - e1[0]) * f,
            y0 + e1[1] + (e2[1] - e1[1]) * f,
            ok,
            0,
            6,
          );
        }
      }
    c.stroke();
    const fs = Math.max(8, q * 0.27);
    c.font = `italic ${fs}px ${O.C.meta}`;
    c.fillStyle = ink2;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = f0; i <= f1; i++) {
      const x = X(i),
        y = by + Bh + q * 0.16 + fs * 0.95;
      if (ok(x, y, fs * 0.6)) c.fillText('abcdefgh'[i], x, y);
    }
    for (let r = r0; r <= r1; r++) {
      const x = bx - q * 0.16 - fs * 0.85,
        y = Y(r);
      if (ok(x, y, fs * 0.6)) c.fillText(String(r), x, y);
    }
    c.restore();
    return { bx, by, Bw, Bh, q, X, Y, fs, fa, lw };
  }
  // on a dark sheet (blueprint) light ink would turn Black's solid men white: swap the glyph styles there
  const dark = (O) => {
    const m = /^#(..)(..)(..)$/.exec((O.C && O.C.paper) || O.halo || '');
    if (!m) return false;
    const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16));
    return 0.3 * r + 0.59 * g + 0.11 * b < 110;
  };
  function pieces(c, O, B, list, t0) {
    const { a, ok, ink, paper } = O,
      dk = dark(O);
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    list.forEach(([i, r, gl, wt], m) => {
      const s = sm(a * 2.8 - t0 - m * 0.03);
      if (s < 0.02) return;
      const x = B.X(i),
        y = B.Y(r),
        f = B.q * 1.02,
        yy = y + f * 0.34 - (1 - s) * B.q * 0.6;
      if (!ok(x, y, f * 0.45)) return;
      c.globalAlpha = s * B.fa;
      c.font = `${f}px ${SYM}`;
      const W = wt ? gl : String.fromCharCode(gl.charCodeAt(0) - 6),
        Bk = solid(W),
        hollow = dk ? !wt : wt,
        vs = '\uFE0E';
      if (hollow && paper) {
        c.fillStyle = paper;
        c.fillText(Bk + vs, x, yy);
      }
      c.fillStyle = ink;
      c.fillText((hollow ? W : Bk) + vs, x, yy);
    });
    c.restore();
  }
  function caption(c, O, B, lines) {
    const { ok, ink } = O,
      cf = Math.max(10, B.q * (B.Bw / B.q > 6 ? 0.36 : 0.4));
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let y = B.by + B.Bh + B.q * 0.16 + B.fs * 1.9 + cf * 0.8;
    lines.forEach(([t, it, col], k) => {
      const f = cf * (k ? 0.86 : 1);
      c.font = `${it ? 'italic ' : ''}${f}px ${O.C.meta}`;
      c.fillStyle = col || ink;
      c.globalAlpha = B.fa * sm(O.a * 2 - 0.6 - k * 0.15);
      const tw = c.measureText(t).width;
      if (
        ok(B.bx + B.Bw / 2, y, Math.min(f * 1.2, tw * 0.5)) &&
        ok(B.bx + B.Bw / 2 - tw / 2, y, f * 0.5) &&
        ok(B.bx + B.Bw / 2 + tw / 2, y, f * 0.5)
      )
        c.fillText(t, B.bx + B.Bw / 2, y);
      y += f * 1.45;
    });
    c.restore();
  }
  // a gently bowed arrow between two points, drawn on by s; dashed if asked
  function arrow(c, O, x0, y0, x1, y1, s, col, wd, bow, dash, head) {
    const { ok } = O,
      dx = x1 - x0,
      dy = y1 - y0,
      L = Math.hypot(dx, dy) || 1,
      ux = dx / L,
      uy = dy / L,
      mx = (x0 + x1) / 2 - uy * bow,
      my = (y0 + y1) / 2 + ux * bow;
    const Q = (t) => {
      const m = 1 - t;
      return [m * m * x0 + 2 * m * t * mx + t * t * x1, m * m * y0 + 2 * m * t * my + t * t * y1];
    };
    c.strokeStyle = col;
    c.lineWidth = wd;
    if (dash) c.setLineDash(dash);
    c.beginPath();
    trace(c, 28, (t) => Q(t * s), ok, 0);
    c.stroke();
    c.setLineDash([]);
    if (head && s > 0.97) {
      const [xa, ya] = Q(0.88),
        an = Math.atan2(y1 - ya, x1 - xa),
        hl = head;
      if (ok(x1, y1, hl)) {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x1 - Math.cos(an - 0.45) * hl, y1 - Math.sin(an - 0.45) * hl);
        c.lineTo(x1 - Math.cos(an + 0.45) * hl, y1 - Math.sin(an + 0.45) * hl);
        c.closePath();
        c.fill();
      }
    }
    return Q;
  }

  /* ---------------- the Immortal Zugzwang ---------------- */
  function immortal(c, O) {
    const { a, ok, ink2, acc, sc } = O;
    if (a < 0.01) return;
    const B = board(c, O, 0, 7, 1, 8, 2.15),
      { q, X, Y } = B;
    // last move: the h-pawn from h7 to h6, the square it left ringed in the accent
    const lm = sm((a - 0.55) / 0.2);
    c.save();
    c.globalAlpha = B.fa;
    if (lm > 0.01) {
      const x = X(7),
        y = Y(7),
        r = q * 0.36;
      c.strokeStyle = acc;
      c.lineWidth = Math.max(1, 1.6 * sc);
      c.setLineDash([2.5 * sc, 2.5 * sc]);
      if (ok(x, y, r)) {
        c.beginPath();
        c.arc(x, y, r * lm, 0, TAU);
        c.stroke();
      }
      c.setLineDash([]);
    }
    c.restore();
    pieces(c, O, B, IMM, 0.9);
    c.save();
    c.globalAlpha = B.fa;
    c.lineCap = 'round';
    if (lm > 0.01)
      arrow(c, O, X(7), Y(7) + q * 0.28, X(7), Y(6) - q * 0.3, lm, acc, Math.max(1.2, 1.9 * sc), 0, null, q * 0.2);
    // the threat that paralyses White: ...R5f3
    const th = sm((a - 0.72) / 0.2);
    if (th > 0.01)
      arrow(
        c,
        O,
        X(5) + q * 0.08,
        Y(5) + q * 0.3,
        X(5) + q * 0.08,
        Y(3) - q * 0.22,
        th,
        acc,
        Math.max(1.2, 2 * sc),
        q * 0.22,
        [4 * sc, 3 * sc],
        q * 0.24,
      );
    c.restore();
    caption(c, O, B, [
      ['Sämisch – Nimzowitsch, Copenhagen 1923', 0],
      ['after 25 … h6!!  ·  White to move', 1, ink2],
    ]);
  }

  /* ---------------- the trebuchet ---------------- */
  function trebuchet(c, O) {
    const { a, ok, ink, ink2, acc, sc, p } = O;
    if (a < 0.01) return;
    const B = board(c, O, 2, 6, 3, 6, 2),
      { q, X, Y } = B,
      dp = p - O.i;
    // squares the pawns forbid to the kings (d4, f5), hatched the other way in the accent
    const fb = sm((a - 0.35) / 0.25);
    c.save();
    c.globalAlpha = B.fa * fb * 0.85;
    c.strokeStyle = acc;
    c.lineWidth = Math.max(0.6, 0.9 * sc);
    c.beginPath();
    for (const [i, r] of [
      [3, 4],
      [5, 5],
    ]) {
      const x0 = X(i) - q / 2,
        y0 = Y(r) - q / 2,
        st = q / 7;
      for (let k = 1; k < 14; k++) {
        const cc = k * st;
        const e1 = cc <= q ? [cc, 0] : [q, cc - q],
          e2 = cc <= q ? [0, cc] : [cc - q, q];
        seg(c, x0 + q - e1[0], y0 + e1[1], x0 + q - e2[0], y0 + e2[1], ok, 0, 6);
      }
    }
    c.stroke();
    c.restore();
    pieces(c, O, B, TRE, 1);
    c.save();
    c.globalAlpha = B.fa;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // each king guards its own pawn (solid) and eyes the other (dashed)
    const gs = sm((a - 0.45) / 0.2),
      kw = Math.max(1, 1.5 * sc);
    if (gs > 0.01) {
      arrow(c, O, X(3) + q * 0.3, Y(5) + q * 0.28, X(4) - q * 0.3, Y(4) - q * 0.22, gs, ink, kw, 0, null, 0);
      arrow(c, O, X(5) - q * 0.3, Y(4) - q * 0.28, X(4) + q * 0.3, Y(5) + q * 0.22, gs, ink, kw, 0, null, 0);
      arrow(
        c,
        O,
        X(3) + q * 0.36,
        Y(5) - q * 0.06,
        X(4) - q * 0.36,
        Y(5) - q * 0.06,
        gs,
        acc,
        kw,
        0,
        [3 * sc, 3 * sc],
        q * 0.18,
      );
      arrow(
        c,
        O,
        X(5) - q * 0.36,
        Y(4) + q * 0.06,
        X(4) + q * 0.36,
        Y(4) + q * 0.06,
        gs,
        acc,
        kw,
        0,
        [3 * sc, 3 * sc],
        q * 0.18,
      );
    }
    // every king move abandons the guard: the arrows go out and are struck through
    const MV = [
      [
        [3, 5],
        [
          [2, 4],
          [2, 5],
          [2, 6],
          [3, 6],
          [4, 6],
        ],
      ],
      [
        [5, 4],
        [
          [4, 3],
          [5, 3],
          [6, 3],
          [6, 4],
          [6, 5],
        ],
      ],
    ];
    MV.forEach(([[ki, kr], ts], side) => {
      ts.forEach(([ti, tr], k) => {
        const s = sm((a - 0.6 - k * 0.04 - side * 0.1) / 0.14),
          bw = q * (0.06 + 0.03 * Math.sin(dp * 2.4 + k + side * 2));
        if (s < 0.02) return;
        const x0 = X(ki),
          y0 = Y(kr),
          dx = X(ti) - x0,
          dy = Y(tr) - y0,
          L = Math.hypot(dx, dy),
          ux = dx / L,
          uy = dy / L,
          sx = x0 + ux * q * 0.42,
          sy = y0 + uy * q * 0.42,
          ex = X(ti) - ux * q * 0.12,
          ey = Y(tr) - uy * q * 0.12;
        const Q = arrow(
          c,
          O,
          sx,
          sy,
          ex,
          ey,
          s,
          ink,
          Math.max(0.8, 1.1 * sc),
          bw * (k % 2 ? 1 : -1),
          null,
          q * 0.15,
        );
        if (s > 0.95) {
          const [mx, my] = Q(0.55),
            an = Math.atan2(uy, ux) + PI / 2 - 0.5,
            r = q * 0.13;
          if (ok(mx, my, r)) {
            c.strokeStyle = acc;
            c.lineWidth = Math.max(1.1, 1.7 * sc);
            c.beginPath();
            c.moveTo(mx - Math.cos(an) * r, my - Math.sin(an) * r);
            c.lineTo(mx + Math.cos(an) * r, my + Math.sin(an) * r);
            c.stroke();
          }
        }
      });
    });
    c.restore();
    caption(c, O, B, [
      ['Trébuchet: whoever moves, loses', 0],
      ['Zug, a move + Zwang, compulsion', 1, ink2],
    ]);
  }

  K.register('zugzwang', { id: 'immortal', label: 'Immortal Zugzwang', draw: immortal });
  K.register('zugzwang', { id: 'trebuchet', label: 'Trébuchet', draw: trebuchet });
})();
