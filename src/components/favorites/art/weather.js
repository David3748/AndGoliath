import * as K from '../pen.js';

/* Weather, second pass: real meteorology.
   synoptic - a surface analysis: a mature low (L 988) with isobars every 4 hPa that kink at the fronts, the occluded front from
              the low to the triple point, the warm front (semicircles) running east, the cold front (triangles) trailing south-west,
              rain ahead of the warm front, and two station plots coded the standard way (cover, wind barbs, T, Td, pressure).
   atlas    - a cloud-atlas plate: the ten WMO cloud genera at their heights against a kilometre scale, the three etages,
              the tropopause, Cumulonimbus with its anvil, the 22 degree halo in Cirrostratus. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg, MONO } = K;
  const lab = (c, O, t, x, y, f, o = {}) => {
    c.font = `${o.it ? 'italic ' : ''}${o.b ? 'bold ' : ''}${f}px ${o.mono ? MONO : O.C.meta}`;
    c.textAlign = o.al || 'center';
    c.textBaseline = 'middle';
    const tw = c.measureText(t).width,
      cx = o.al == 'left' ? x + tw / 2 : o.al == 'right' ? x - tw / 2 : x;
    if (O.ok(cx, y, Math.max(f * 0.7, tw * 0.5))) {
      c.fillStyle = o.col || O.ink;
      c.fillText(t, x, y);
      return tw;
    }
    return 0;
  };

  /* ---------------- station model ---------------- */
  // cover in oktas (0..8), wind from dir (degrees, 0 = north) at kt, T, Td, p code, tendency text, weather glyph
  function station(c, O, x, y, rs, st, al) {
    const { ok, ink, sc } = O;
    if (!ok(x, y, rs * 5)) return;
    const lw = Math.max(0.7, 1 * sc);
    c.save();
    c.globalAlpha = al;
    c.strokeStyle = ink;
    c.fillStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // wind shaft toward where the wind comes from; barbs on the clockwise side (northern hemisphere), outer end first
    const th = (st.dir * PI) / 180,
      ux = Math.sin(th),
      uy = -Math.cos(th),
      px = -uy,
      py = ux,
      Ls = rs * 4.2,
      bl = rs * 1.7;
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(x + ux * rs, y + uy * rs);
    c.lineTo(x + ux * Ls, y + uy * Ls);
    let kt = st.kt,
      pos = Ls;
    const P = (d) => [x + ux * d, y + uy * d];
    while (kt >= 50) {
      const A = P(pos),
        B = P(pos - rs * 0.9);
      c.stroke();
      c.beginPath();
      c.moveTo(A[0], A[1]);
      c.lineTo(A[0] + px * bl + ux * bl * 0.0, A[1] + py * bl);
      c.lineTo(B[0], B[1]);
      c.closePath();
      c.fill();
      c.beginPath();
      pos -= rs * 1.15;
      kt -= 50;
    }
    while (kt >= 10) {
      const A = P(pos);
      c.moveTo(A[0], A[1]);
      c.lineTo(A[0] + px * bl + ux * bl * 0.45, A[1] + py * bl + uy * bl * 0.45);
      pos -= rs * 0.75;
      kt -= 10;
    }
    if (kt >= 5) {
      if (pos == Ls) pos -= rs * 0.75;
      const A = P(pos);
      c.moveTo(A[0], A[1]);
      c.lineTo(A[0] + px * bl * 0.5 + ux * bl * 0.22, A[1] + py * bl * 0.5 + uy * bl * 0.22);
    }
    c.stroke();
    // the station circle filled by the sky cover, in oktas, clockwise from north
    c.fillStyle = O.paper;
    c.beginPath();
    c.arc(x, y, rs, 0, TAU);
    c.fill();
    c.lineWidth = lw;
    c.stroke();
    if (st.cover > 0) {
      c.fillStyle = ink;
      c.beginPath();
      if (st.cover >= 8) c.arc(x, y, rs, 0, TAU);
      else {
        c.moveTo(x, y);
        c.arc(x, y, rs, -PI / 2, -PI / 2 + (st.cover / 8) * TAU);
        c.closePath();
      }
      c.fill();
    }
    // numbers in their places: T upper left, Td lower left, pressure upper right, tendency lower right, weather to the left
    const f = Math.max(8, rs * 1.35),
      o = { mono: 1 };
    lab(c, O, st.T, x - rs * 1.25, y - rs * 1.2, f, { ...o, al: 'right' });
    lab(c, O, st.Td, x - rs * 1.25, y + rs * 1.25, f, { ...o, al: 'right' });
    lab(c, O, st.p, x + rs * 1.3, y - rs * 1.2, f, { ...o, al: 'left' });
    lab(c, O, st.tend, x + rs * 1.3, y + rs * 1.25, f, { ...o, al: 'left', col: O.ink2 });
    if (st.wx) {
      const wx = x - rs * 1.9 - f * 0.4,
        wy = y,
        dr = Math.max(1.2, rs * 0.26);
      c.fillStyle = O.acc;
      if (st.wx == 'rain') {
        for (const dx of [-1, 1])
          if (ok(wx + dx * dr * 1.8, wy, dr)) {
            c.beginPath();
            c.arc(wx + dx * dr * 1.8, wy, dr, 0, TAU);
            c.fill();
          }
      } else if (st.wx == 'shower') {
        c.beginPath();
        c.moveTo(wx - dr * 2, wy - dr * 1.4);
        c.lineTo(wx + dr * 2, wy - dr * 1.4);
        c.lineTo(wx, wy + dr * 2.6);
        c.closePath();
        c.strokeStyle = O.acc;
        c.lineWidth = lw;
        c.stroke();
        c.beginPath();
        c.arc(wx, wy - dr * 3.2, dr, 0, TAU);
        c.fill();
      }
    }
    c.restore();
  }

  /* ---------------- surface analysis ---------------- */
  function synoptic(c, O) {
    const { w, h, S, p, a, ok, ink, acc, sc, cy } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      U = Math.max(60, Math.min(S * 0.85, w * 0.19)),
      ga = sm(a * 1.8),
      lw = Math.max(0.5, 0.7 * sc),
      fs = Math.max(8, U * 0.085);
    const Lx = w - Math.max(24, O.g * 0.7) - U * 1.75 + d * U * 0.18,
      Ly = cy - U * 0.55 - d * U * 0.1,
      sw = -d * 0.15;
    const RT = (dx, dy) => [
      Lx + dx * U * Math.cos(sw) - dy * U * Math.sin(sw),
      Ly + dx * U * Math.sin(sw) + dy * U * Math.cos(sw),
    ];
    // fronts as polylines (in U units from the low): occlusion to the triple point, warm front east-south-east, cold front trailing SW
    const cub = (A, B, C, D, n) => {
      const o = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          m = 1 - t;
        o.push([
          m * m * m * A[0] + 3 * m * m * t * B[0] + 3 * m * t * t * C[0] + t * t * t * D[0],
          m * m * m * A[1] + 3 * m * m * t * B[1] + 3 * m * t * t * C[1] + t * t * t * D[1],
        ]);
      }
      return o;
    };
    const TP = [0.62, 0.42],
      occ = cub([0, 0], [0.25, -0.12], [0.55, 0.1], TP, 24),
      warm = cub(TP, [1, 0.38], [1.35, 0.55], [1.7, 0.92], 30),
      cold = cub(TP, [0.55, 0.9], [0.15, 1.4], [-0.45, 1.95], 34);
    // isobars: ovals around the low that kink (point outward) where they cross a front
    const kinks = (r) => {
      const out = [];
      for (const F of [occ, warm, cold]) {
        let best = null;
        for (const q of F) {
          const dd = Math.abs(Math.hypot(q[0] * 1.15, q[1]) - r);
          if (!best || dd < best[0]) best = [dd, Math.atan2(q[1], q[0] * 1.15)];
        }
        if (best[0] < 0.08) out.push(best[1]);
      }
      return out;
    };
    const ISO = [];
    for (let k = 0; k < 6; k++) {
      const r = 0.2 + k * 0.27,
        kk = kinks(r);
      ISO.push({ r, kk, val: 992 + k * 4 });
    }
    const isoP = (I, th) => {
      let r = I.r * (1 + 0.06 * Math.sin(2 * th + I.r * 3));
      for (const t0 of I.kk) {
        let dd = Math.abs(((((th - t0 + PI) % TAU) + TAU) % TAU) - PI);
        r *= 1 + 0.11 * Math.max(0, 1 - dd / 0.28) * (1 - dd / 0.28);
      }
      return RT(Math.cos(th) * r * 1.15, Math.sin(th) * r);
    };
    c.save();
    c.globalAlpha = ga;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // light graticule
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.4, 0.5 * sc);
    c.globalAlpha = ga * 0.3;
    c.setLineDash([2 * sc, 4 * sc]);
    c.beginPath();
    for (let k = -2; k <= 3; k++) {
      trace(c, 40, (t) => RT(-2.2 + t * 4.4, k * 0.75 + 0.2 * Math.cos((-2.2 + t * 4.4) * 0.6)), ok, 0);
    }
    for (let k = -3; k <= 2; k++) {
      trace(c, 40, (t) => RT(k * 0.9 + (t - 0.5) * 0.25, -1.6 + t * 4), ok, 0);
    }
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = ga;
    // rain ahead of the warm front and round the occlusion: stippled
    const rf = sm((a - 0.45) / 0.35);
    if (rf > 0.01) {
      c.fillStyle = O.ink2;
      c.beginPath();
      const rd = Math.max(0.7, 0.9 * sc);
      for (let k = 0; k < 220; k++) {
        const t = R(k, 601),
          src = t < 0.55 ? warm : occ,
          q = src[Math.floor(R(k, 602) * (src.length - 1))],
          off = R(k, 603) * 0.38,
          [x, y] = RT(q[0] - off * 0.25, q[1] - off);
        if (R(k, 604) > rf || !ok(x, y, 2)) continue;
        c.moveTo(x + rd, y);
        c.arc(x, y, rd, 0, TAU);
      }
      c.globalAlpha = ga * 0.55;
      c.fill();
      c.globalAlpha = ga;
    }
    // isobars with their values in breaks
    c.strokeStyle = ink;
    c.font = `${fs}px ${MONO}`;
    const labs = [];
    ISO.forEach((I, k) => {
      const f = sm(a * 1.7 - k * 0.12);
      if (f < 0.01) return;
      const tl = -2.15 + k * 0.12,
        [lx, ly] = isoP(I, tl),
        lr = fs * 1.6;
      c.lineWidth = I.val % 8 == 0 ? lw * 1.4 : lw;
      c.beginPath();
      trace(
        c,
        Math.round(120 + k * 30),
        (t) => {
          const q = isoP(I, tl + 0.05 + t * f * (TAU - 0.1));
          return (q[0] - lx) ** 2 + (q[1] - ly) ** 2 < lr * lr ? null : q;
        },
        ok,
        0,
      );
      c.stroke();
      if (k && f > 0.97 && ok(lx, ly, fs)) labs.push([String(I.val), lx, ly]);
    });
    c.fillStyle = O.ink2;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [t, x, y] of labs) c.fillText(t, x, y);
    // the fronts with their symbols, which ride along the line as you scroll
    const ff = sm((a - 0.3) / 0.4),
      sp = U * 0.19,
      z = U * 0.055,
      ph = -d * sp * 2;
    const drawFront = (F, kind) => {
      const pts = F.map((q) => RT(q[0], q[1])),
        cum = [0];
      for (let i = 1; i < pts.length; i++)
        cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const L = cum[cum.length - 1] * ff;
      if (L < 2) return;
      const at = (s) => {
        let i = 1;
        while (i < cum.length - 1 && cum[i] < s) i++;
        const A = pts[i - 1],
          B = pts[i],
          t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1),
          l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        return {
          x: A[0] + (B[0] - A[0]) * t,
          y: A[1] + (B[1] - A[1]) * t,
          tx: (B[0] - A[0]) / l,
          ty: (B[1] - A[1]) / l,
        };
      };
      const col = kind == 'warm' ? acc : kind == 'cold' ? ink : O.acc2;
      c.strokeStyle = col;
      c.fillStyle = col;
      c.lineWidth = Math.max(1.3, 2.3 * sc);
      c.beginPath();
      trace(
        c,
        60,
        (t) => {
          const q = at(t * L);
          return [q.x, q.y];
        },
        (x, y, r) => ok(x, y, r) && Math.hypot(x - Lx, y - Ly) > U * 0.2,
        1,
      );
      c.stroke();
      c.beginPath();
      let j = 0;
      for (let s = (((ph % sp) + sp) % sp) + z * 1.2; s < L - z; s += sp, j++) {
        const q = at(s);
        // symbols point the way the front moves: warm and occluded north/north-east, cold east
        let nx = -q.ty,
          ny = q.tx;
        if (kind == 'cold' ? nx < 0 : ny > 0) {
          nx = -nx;
          ny = -ny;
        }
        if (!ok(q.x + nx * z * 0.6, q.y + ny * z * 0.6, z * 1.3) || Math.hypot(q.x - Lx, q.y - Ly) < U * 0.24)
          continue;
        const semi = kind == 'warm' || (kind == 'occ' && j % 2 == 0);
        if (semi) {
          const an = Math.atan2(ny, nx);
          c.moveTo(q.x - q.tx * z, q.y - q.ty * z);
          c.arc(q.x, q.y, z, an - PI / 2, an + PI / 2, false);
        } else {
          c.moveTo(q.x - q.tx * z * 1.05, q.y - q.ty * z * 1.05);
          c.lineTo(q.x + nx * z * 1.45, q.y + ny * z * 1.45);
          c.lineTo(q.x + q.tx * z * 1.05, q.y + q.ty * z * 1.05);
        }
        c.closePath();
      }
      c.fill();
    };
    if (ff > 0.01) {
      drawFront(occ, 'occ');
      drawFront(warm, 'warm');
      drawFront(cold, 'cold');
    }
    // the low and its central pressure, a high behind the cold front
    const lf = sm(a * 2 - 0.35);
    if (ok(Lx, Ly, U * 0.2)) {
      c.globalAlpha = ga * lf;
      c.font = `bold ${U * 0.34}px ${O.C.meta}`;
      c.fillStyle = acc;
      c.fillText('L', Lx, Ly - U * 0.02);
      c.font = `${fs * 1.15}px ${MONO}`;
      c.fillStyle = ink;
      c.fillText('988', Lx, Ly + U * 0.25);
      c.fillRect(Lx - fs * 1.2, Ly + U * 0.25 + fs * 0.75, fs * 2.4, Math.max(0.8, sc));
    }
    {
      const [hx, hy] = RT(-1.25, 1.55);
      if (hy < h - U * 0.2 && ok(hx, hy, U * 0.25)) {
        c.globalAlpha = ga * lf;
        c.font = `bold ${U * 0.28}px ${O.C.meta}`;
        c.fillStyle = ink;
        c.fillText('H', hx, hy);
        c.font = `${fs * 1.05}px ${MONO}`;
        c.fillText('1024', hx, hy + U * 0.22);
      }
    }
    c.globalAlpha = ga;
    // station plots: one in the warm sector, one in the cold air behind the front
    const sa = sm((a - 0.55) / 0.3),
      rs = Math.max(4, U * 0.072);
    if (sa > 0.01) {
      const [x1, y1] = RT(1.05, 1.15);
      station(
        c,
        O,
        x1,
        y1,
        rs,
        { cover: 8, dir: 200, kt: 15, T: '64', Td: '61', p: '104', tend: '-08', wx: 'rain' },
        sa,
      );
      const [x2, y2] = RT(-0.62, 0.75);
      station(
        c,
        O,
        x2,
        y2,
        rs,
        { cover: 2, dir: 315, kt: 25, T: '48', Td: '33', p: '032', tend: '+21', wx: 'shower' },
        sa,
      );
    }
    c.globalAlpha = ga * sm((a - 0.6) / 0.3);
    {
      const [cx2, cy2] = RT(0.45, 2.2);
      lab(c, O, 'surface analysis · isobars every 4 hPa', cx2, cy2, Math.max(9, fs * 1.05), {
        it: 1,
        col: O.ink2,
      });
    }
    c.restore();
  }

  /* ---------------- cloud atlas ---------------- */
  // a scalloped cloud outline (puffs along the top, flat base) returned as Path2D, plus its top function
  function puffy(cx, base, cw, ch, seed, n) {
    const bs = [];
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n,
        r = ch * (0.4 + 0.55 * Math.sin(PI * u) * (0.72 + 0.38 * R(seed, j)));
      bs.push([cx + (u - 0.5) * cw, base - r * 0.55, r]);
    }
    const top = (x) => {
      let y = base;
      for (const [bx, by, r] of bs) {
        const dd = x - bx;
        if (dd > -r && dd < r) {
          const t = by - Math.sqrt(r * r - dd * dd);
          if (t < y) y = t;
        }
      }
      return y;
    };
    const xa = bs[0][0] - bs[0][2] * 0.9,
      xb = bs[n - 1][0] + bs[n - 1][2] * 0.9,
      P = new Path2D();
    P.moveTo(xa, base);
    for (let x = xa; x <= xb; x += Math.max(1.5, (xb - xa) / 90)) P.lineTo(x, Math.min(base, top(x)));
    P.lineTo(xb, base);
    P.closePath();
    return { P, top, xa, xb, bs };
  }
  function atlas(c, O) {
    const { w, h, S, p, a, ok, ink, acc, sc, cy } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      ga = sm(a * 1.6),
      lw = Math.max(0.5, 0.7 * sc),
      tr = O.r;
    const x1 = w - Math.max(24, O.g * 0.7) - Math.max(26, S * 0.16),
      x0 = Math.max(w * 0.4, tr ? tr.x + tr.w * 0.55 : 0),
      AW = x1 - x0;
    const gy = Math.min(h - 26, cy + S * 1.45),
      yt = Math.max(24, cy - S * 1.95),
      KM = (gy - yt) / 13,
      Y = (km) => gy - km * KM,
      fs = Math.max(8, Math.min(KM * 0.42, S * 0.06));
    const X = (f) => x0 + AW * f,
      drift = (km) => -d * AW * (0.02 + km * 0.012); // higher clouds slide faster, as on a jet
    c.save();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // the scale: ground, km ticks, etage bands, tropopause
    const sf = sm(a * 2);
    c.lineWidth = lw * 1.3;
    c.beginPath();
    seg(c, X(-0.02), gy, x1, gy, ok, 0, 5);
    c.stroke();
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 1; k < 6; k++)
      seg(
        c,
        X(0.02 + k * 0.04),
        gy + k * 2.6 * sc,
        x1 - k * AW * 0.03,
        gy + k * 2.6 * sc,
        (x, y, r) => ok(x, y, r) && R(Math.floor(x / 8), k) < 0.7,
        0,
        4,
      );
    c.stroke();
    const sx = x1 + Math.max(8, S * 0.05);
    c.lineWidth = lw;
    c.beginPath();
    seg(c, sx, gy, sx, gy - (gy - yt) * sf, ok, 0, 5);
    for (let k = 0; k <= 13; k++) {
      const y = Y(k);
      if (y < gy - (gy - yt) * sf) break;
      seg(c, sx, y, sx + (k % 2 ? 3 : 6) * sc, y, ok, 0, 3);
    }
    c.stroke();
    c.fillStyle = O.ink2;
    for (let k = 0; k <= 12; k += 2) {
      if (Y(k) < gy - (gy - yt) * sf) break;
      lab(c, O, String(k), sx + 8 * sc, Y(k), fs * 0.9, { al: 'left', col: O.ink2, mono: 1 });
    }
    if (sf > 0.9) lab(c, O, 'km', sx + 8 * sc, Y(13), fs * 0.9, { al: 'left', col: O.ink2, it: 1 });
    const band = sm((a - 0.25) / 0.3);
    c.globalAlpha = ga * band * 0.6;
    c.setLineDash([1.5 * sc, 3.5 * sc]);
    c.lineWidth = lw * 0.7;
    c.beginPath();
    for (const k of [2, 6]) seg(c, X(-0.02), Y(k), sx, Y(k), ok, 0, 4);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = ga * band;
    for (const [t, k] of [
      ['LOW', 1],
      ['MIDDLE', 4],
      ['HIGH', 9],
    ])
      lab(c, O, t, X(-0.03), Y(k), fs * 0.8, { al: 'right', col: O.ink2, mono: 1 });
    c.strokeStyle = acc;
    c.lineWidth = lw;
    c.setLineDash([6 * sc, 3 * sc, 1.5 * sc, 3 * sc]);
    c.beginPath();
    seg(c, X(-0.02), Y(11.6), sx, Y(11.6), ok, 0, 4);
    c.stroke();
    c.setLineDash([]);
    lab(c, O, 'tropopause', X(0.3), Y(11.6) - fs * 0.8, fs * 0.85, { it: 1, col: acc });
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    const tag = (t, x, y, al) => {
      c.globalAlpha = ga * al;
      lab(c, O, t, x, y, fs * 1.2, { b: 1 });
      c.globalAlpha = ga;
    };
    const show = (k, km) => sm((a - 0.3 - km * 0.025) / 0.3); // clouds appear from the ground up
    const hs = Math.max(2.2, 2.8 * sc);
    // --- St: a flat grey band near the ground
    {
      const v = show(0, 0.4),
        xa = X(0.04) + drift(0.4),
        xb = X(0.26) + drift(0.4),
        y0 = Y(0.2),
        y1 = Y(0.55);
      if (v > 0.01) {
        c.globalAlpha = ga * v;
        c.lineWidth = lw * 0.55;
        c.beginPath();
        for (let y = y1; y < y0; y += hs * 0.9) {
          const e = (y - y1) / (y0 - y1);
          seg(
            c,
            xa + AW * 0.02 * Math.sin(e * 5),
            y,
            xb - AW * 0.015 * Math.cos(e * 4),
            y,
            (x, yy, r) => ok(x, yy, r) && R(Math.floor(x / 14), Math.floor(yy)) < 0.88,
            0,
            4,
          );
        }
        c.stroke();
        tag('St', xb + fs * 1.3, (y0 + y1) / 2, v);
      }
    }
    // --- Cu: a fair-weather cumulus with a flat base
    const cloudAt = (cx, base, cw, ch, seed, n, v, shade) => {
      const C = puffy(cx, base, cw * (0.7 + 0.3 * v), ch * (0.6 + 0.4 * v), seed, n);
      c.globalAlpha = ga * v;
      c.fillStyle = O.paper;
      c.fill(C.P);
      c.save();
      c.clip(C.P);
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let y = base - ch * shade; y < base; y += hs) seg(c, C.xa, y, C.xb, y, ok, 0, 6);
      c.stroke();
      c.restore();
      c.lineWidth = lw * 1.1;
      c.beginPath();
      trace(
        c,
        80,
        (t) => {
          const x = C.xa + (C.xb - C.xa) * t,
            y = C.top(x);
          return y < base - 0.5 ? [x, y] : null;
        },
        ok,
        0,
      );
      c.stroke();
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let j = 1; j < C.bs.length; j++) {
        const [bx, by, r] = C.bs[j];
        trace(
          c,
          10,
          (t) => {
            const an = PI * (1.05 + t * 0.35),
              x = bx + Math.cos(an) * r * 0.95,
              y = by + Math.sin(an) * r * 0.95;
            return y > C.top(x) + 2 && y < base - 2 ? [x, y] : null;
          },
          ok,
          0,
        );
      }
      c.stroke();
      return C;
    };
    {
      const v = show(1, 1);
      if (v > 0.01) {
        const cx = X(0.37) + drift(1),
          C = cloudAt(cx, Y(0.7), AW * 0.15, KM * 1.5, 17, 4, v, 0.4);
        tag('Cu', cx, Y(0.7) + fs * 1.1, v);
      }
    }
    // --- Sc: a lumpy layer of rolls
    {
      const v = show(2, 1.5);
      if (v > 0.01) {
        for (let j = 0; j < 4; j++) {
          const cx = X(0.06 + j * 0.065) + drift(1.5);
          cloudAt(cx, Y(1.6), AW * 0.075, KM * 0.5, 30 + j, 3, v, 0.7);
        }
        tag('Sc', X(0.06) - fs * 1.4 + drift(1.5), Y(1.75), v);
      }
    }
    // --- Ns: a dark, thick sheet with steady rain to the ground
    {
      const v = show(3, 2),
        xa = X(0.47) + drift(2),
        xb = X(0.67) + drift(2),
        y0 = Y(1.9),
        y1 = Y(3.3);
      if (v > 0.01) {
        c.globalAlpha = ga * v;
        const P = new Path2D();
        P.moveTo(xa, y0);
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          P.lineTo(xa + (xb - xa) * t, y1 + KM * 0.18 * Math.sin(t * 9 + 1) * (R(i, 640) + 0.3));
        }
        P.lineTo(xb, y0);
        for (let i = 20; i >= 0; i--) {
          const t = i / 20;
          P.lineTo(xa + (xb - xa) * t, y0 + KM * 0.08 * Math.sin(t * 13));
        }
        P.closePath();
        c.fillStyle = O.paper;
        c.fill(P);
        c.save();
        c.clip(P);
        c.lineWidth = lw * 0.5;
        c.beginPath();
        for (let x = xa - (y0 - y1); x < xb; x += hs * 0.9) {
          seg(c, x, y0, x + (y0 - y1), y1, ok, 0, 5);
        }
        for (let x = xa; x < xb + (y0 - y1); x += hs * 1.3) {
          seg(c, x, y0, x - (y0 - y1), y1, ok, 0, 5);
        }
        c.stroke();
        c.restore();
        c.lineWidth = lw * 1.1;
        c.stroke(P);
        c.strokeStyle = O.ink2;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        for (let k = 0; k < 26; k++) {
          const x = xa + (xb - xa) * (0.04 + 0.92 * R(k, 641)),
            yy = y0 + (gy - y0) * ((R(k, 642) + p * 0.9) % 1),
            l = KM * 0.35;
          seg(c, x, yy, x - l * 0.25, Math.min(gy, yy + l), ok, 0, 4);
        }
        c.stroke();
        c.strokeStyle = ink;
        tag('Ns', xb + fs * 1.3, (y0 + y1) / 2, v);
      }
    }
    // --- As: a grey sheet, the sun dim as through ground glass
    {
      const v = show(4, 4),
        xa = X(0.04) + drift(4),
        xb = X(0.3) + drift(4),
        y0 = Y(3.6),
        y1 = Y(4.6);
      if (v > 0.01) {
        c.globalAlpha = ga * v;
        const sx2 = xa + (xb - xa) * 0.6,
          sy = (y0 + y1) / 2,
          sr = KM * 0.28;
        c.lineWidth = lw * 0.5;
        c.beginPath();
        for (let y = y1; y < y0; y += hs * 0.75)
          seg(
            c,
            xa + AW * 0.01 * Math.sin(y),
            y,
            xb,
            y,
            (x, yy, r) => ok(x, yy, r) && Math.hypot(x - sx2, yy - sy) > sr * 1.25,
            0,
            4,
          );
        c.stroke();
        c.lineWidth = lw * 0.7;
        c.beginPath();
        trace(c, 30, (t) => [sx2 + Math.cos(t * TAU) * sr, sy + Math.sin(t * TAU) * sr], ok, 0);
        c.stroke();
        tag('As', xa - fs * 1.3, sy, v);
      }
    }
    // --- Ac: rows of rounded cloudlets
    {
      const v = show(5, 5);
      if (v > 0.01) {
        c.globalAlpha = ga * v;
        c.lineWidth = lw * 0.8;
        const r0 = KM * 0.16;
        for (let rr = 0; rr < 3; rr++)
          for (let j = 0; j < 6; j++) {
            const x = X(0.4 + j * 0.045 + rr * 0.02) + drift(5) + (R(j + rr * 7, 650) - 0.5) * r0,
              y = Y(5.3 - rr * 0.32),
              r = r0 * (0.8 + R(j, 651) * 0.5) * (0.6 + 0.4 * v);
            if (!ok(x, y, r * 1.6)) continue;
            const C = puffy(x, y + r * 0.4, r * 2.6, r * 1.3, 60 + j + rr * 9, 3);
            c.fillStyle = O.paper;
            c.fill(C.P);
            c.save();
            c.clip(C.P);
            c.beginPath();
            for (let yy = y; yy < y + r * 0.5; yy += hs * 0.8) {
              c.moveTo(C.xa, yy);
              c.lineTo(C.xb, yy);
            }
            c.lineWidth = lw * 0.45;
            c.stroke();
            c.restore();
            c.lineWidth = lw * 0.8;
            c.beginPath();
            trace(
              c,
              24,
              (t) => {
                const xx = C.xa + (C.xb - C.xa) * t,
                  yy = C.top(xx);
                return yy < y + r * 0.4 - 0.5 ? [xx, yy] : null;
              },
              ok,
              0,
            );
            c.stroke();
          }
        tag('Ac', X(0.4) - fs * 1.3 + drift(5), Y(5.1), v);
      }
    }
    // --- Cc: a fine mackerel of tiny grains
    {
      const v = show(6, 7.5);
      if (v > 0.01) {
        c.globalAlpha = ga * v;
        c.lineWidth = lw * 0.6;
        c.beginPath();
        const r = Math.max(1.4, KM * 0.065);
        for (let rr = 0; rr < 5; rr++)
          for (let j = 0; j < 14; j++) {
            const x = X(0.06 + j * 0.022 + rr * 0.012) + drift(7.5),
              y = Y(7.6 - rr * 0.13) + Math.sin(j * 0.9 + rr) * r * 0.6;
            if (R(j, rr + 660) > 0.85 || !ok(x, y, r * 2)) continue;
            c.moveTo(x + r, y);
            c.arc(x, y, r * (0.7 + 0.3 * v), PI, 0);
          }
        c.stroke();
        tag('Cc', X(0.06) + drift(7.5) - fs * 1.3, Y(7.35), v);
      }
    }
    // --- Cs: a thin veil with the 22 degree halo round the sun
    {
      const v = show(7, 8.5),
        xa = X(0.4) + drift(8.5),
        xb = X(0.68) + drift(8.5),
        yc = Y(8.6);
      if (v > 0.01) {
        c.globalAlpha = ga * v;
        const sx2 = xa + (xb - xa) * 0.55,
          sr = KM * 0.18,
          hr = KM * 1.05;
        c.lineWidth = lw * 0.4;
        c.beginPath();
        for (let k = -4; k <= 4; k++) {
          const y = yc + k * hs * 1.1;
          seg(
            c,
            xa + Math.abs(k) * AW * 0.012,
            y,
            xb - Math.abs(k) * AW * 0.01,
            y,
            (x, yy, r) =>
              ok(x, yy, r) && R(Math.floor(x / 16), k + 670) < 0.8 && Math.hypot(x - sx2, yy - yc) > sr * 1.4,
            0,
            4,
          );
        }
        c.stroke();
        c.fillStyle = O.paper;
        c.beginPath();
        c.arc(sx2, yc, sr, 0, TAU);
        if (ok(sx2, yc, sr)) c.fill();
        c.lineWidth = lw * 0.8;
        c.beginPath();
        trace(c, 30, (t) => [sx2 + Math.cos(t * TAU) * sr, yc + Math.sin(t * TAU) * sr], ok, 0);
        for (let k = 0; k < 12; k++) {
          const an = (k / 12) * TAU;
          seg(
            c,
            sx2 + Math.cos(an) * sr * 1.3,
            yc + Math.sin(an) * sr * 1.3,
            sx2 + Math.cos(an) * sr * 1.65,
            yc + Math.sin(an) * sr * 1.65,
            ok,
            0,
            3,
          );
        }
        c.stroke();
        c.strokeStyle = acc;
        c.lineWidth = Math.max(0.9, 1.3 * sc);
        c.beginPath();
        trace(
          c,
          80,
          (t) => {
            const an = t * TAU;
            return [sx2 + Math.cos(an) * hr, yc + Math.sin(an) * hr];
          },
          ok,
          0,
        );
        c.stroke();
        c.strokeStyle = ink;
        lab(c, O, '22° halo', sx2 + hr * 0.75, yc - hr * 0.85, fs * 0.8, { it: 1, col: acc, al: 'left' });
        tag('Cs', xa - fs * 1.3, yc, v);
      }
    }
    // --- Ci: mares' tails, hooked strands
    {
      const v = show(8, 10);
      if (v > 0.01) {
        c.globalAlpha = ga * v;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        for (let k = 0; k < 7; k++) {
          const x = X(0.15 + k * 0.04 + R(k, 680) * 0.02) + drift(10),
            y = Y(9.7 + R(k, 681) * 0.9),
            L = AW * (0.07 + R(k, 682) * 0.05) * v;
          for (let m = 0; m < 4; m++)
            trace(
              c,
              16,
              (t) => [x + t * L, y + m * 1.6 * sc - Math.pow(t, 3) * KM * 0.5 + Math.sin(t * 4 + k) * 1.2 * sc],
              ok,
              0,
            );
          trace(
            c,
            10,
            (t) => {
              const an = PI * 0.5 + t * PI * 1.1;
              return [x + L + Math.cos(an) * KM * 0.2, y - KM * 0.5 - KM * 0.2 + Math.sin(an) * -KM * 0.2];
            },
            ok,
            0,
          );
        }
        c.stroke();
        tag('Ci', X(0.3) + drift(10), Y(9.3), v);
      }
    }
    // --- Cb: the tower from a low base to the tropopause, its anvil spread flat beneath it, rain and a bolt below
    {
      const v = show(9, 1.2),
        grow = sm((a - 0.35) / 0.45);
      if (v > 0.01 && grow > 0.02) {
        const cx = X(0.83) + drift(1.2) * 0.5,
          base = Y(1),
          bw = AW * 0.2,
          aw = AW * 0.34,
          H = (base - Y(11.5)) * grow,
          yy = (k) => base - H * k;
        // the tower: lobes stacked from the base up, each upper lobe overlapping the one below, like the engraved plates
        c.globalAlpha = ga * v;
        const lobes = [];
        const NR = 11;
        for (let i = 0; i < NR; i++) {
          const t = i / (NR - 1),
            y = yy(0.06 + 0.76 * t),
            wd = bw * (0.62 + 0.4 * Math.sin(PI * Math.min(1, t * 1.15 + 0.1))),
            m = t > 0.85 ? 2 : 3;
          for (let j = 0; j < m; j++) {
            const u = m == 1 ? 0 : j / (m - 1) - 0.5,
              r = (wd / (m + 0.6)) * (0.95 + 0.25 * R(i * 3 + j, 700));
            lobes.push([
              cx + u * wd * 0.72 + (R(i, 701) - 0.5) * bw * 0.08,
              y + (R(i * 3 + j, 702) - 0.5) * KM * 0.2,
              r,
            ]);
          }
        }
        const sh = new Path2D();
        c.lineWidth = lw * 1;
        // each lobe shows only where no later (higher) lobe covers it, so the overlap reads without a knock-out fill (riso multiplies)
        const tl = new Path2D(),
          am = /rgba\([^)]*,\s*([\d.]+)\)/.exec(O.paper || ''),
          solid = !am || +am[1] > 0.5;
        lobes.forEach(([x, y, r], m) => {
          if (!ok(x, y, r * 0.6)) return;
          const okL = (px, py, rr) => {
            if (!ok(px, py, rr)) return false;
            for (let n = m + 1; n < lobes.length; n++) {
              const q = lobes[n];
              if ((px - q[0]) ** 2 + (py - q[1]) ** 2 < q[2] * q[2] * 0.98) return false;
            }
            return true;
          };
          if (solid) {
            c.fillStyle = O.paper;
            c.beginPath();
            c.arc(x, y, r, 0, TAU);
            c.fill();
          }
          trace(
            tl,
            28,
            (t) => {
              const an = PI * 0.98 + t * PI * 1.04;
              return [x + Math.cos(an) * r, y + Math.sin(an) * r];
            },
            okL,
            0,
          );
          for (const f of [0.8, 0.62])
            trace(
              sh,
              8,
              (t) => {
                const an = PI * 0.05 + t * PI * 0.42;
                return [x + Math.cos(an) * r * f, y + Math.sin(an) * r * f];
              },
              okL,
              0,
            );
        });
        c.stroke(tl);
        c.globalAlpha = ga * v * 0.7;
        c.lineWidth = lw * 0.45;
        c.stroke(sh);
        c.globalAlpha = ga * v;
        // the anvil: spread downwind (left) beneath the tropopause, a flat top, an overshooting dome over the updraft
        const P = new Path2D(),
          ab = yy(0.84);
        P.moveTo(cx - bw * 0.5, ab + KM * 0.3);
        P.bezierCurveTo(cx - bw * 0.9, yy(0.9), cx - aw * 0.6, yy(0.91), cx - aw, yy(0.93));
        P.lineTo(cx - aw * 1.03, yy(0.975));
        P.lineTo(cx - bw * 0.25, yy(1));
        P.quadraticCurveTo(cx + bw * 0.05, yy(1) - KM * 0.6 * grow, cx + bw * 0.35, yy(1));
        P.lineTo(cx + aw * 0.45, yy(0.985));
        P.lineTo(cx + aw * 0.42, yy(0.95));
        P.bezierCurveTo(cx + aw * 0.2, yy(0.92), cx + bw * 0.75, yy(0.88), cx + bw * 0.5, ab + KM * 0.3);
        P.closePath();
        c.fillStyle = O.paper;
        c.fill(P);
        c.save();
        c.clip(P);
        c.lineWidth = lw * 0.5;
        c.beginPath();
        for (let y = yy(1.04); y < ab + KM * 0.4; y += hs * 1.15) {
          const e = cl((y - yy(1.04)) / Math.max(1, ab - yy(1.04)), 0, 1);
          seg(c, cx - aw * 1.1, y, cx - aw * 1.1 + aw * 1.6 * (0.4 + 0.6 * e), y, ok, 0, 5);
        }
        c.stroke();
        c.restore();
        c.lineWidth = lw * 1.1;
        c.stroke(P);
        // rain shaft and a bolt
        c.strokeStyle = O.ink2;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        for (let k = 0; k < 18; k++) {
          const x = cx - bw * 0.45 + bw * 0.9 * R(k, 690),
            y = base + (gy - base) * ((R(k, 691) + p * 1.1) % 1);
          seg(c, x, y, x - KM * 0.08, Math.min(gy, y + KM * 0.3), ok, 0, 4);
        }
        c.stroke();
        const bt = [
          [cx + bw * 0.1, base],
          [cx - bw * 0.05, base + (gy - base) * 0.4],
          [cx + bw * 0.1, base + (gy - base) * 0.45],
          [cx - bw * 0.1, gy - 2],
        ];
        c.strokeStyle = acc;
        c.lineWidth = Math.max(1, 1.6 * sc);
        c.beginPath();
        if (grow > 0.9)
          for (let k = 0; k < bt.length - 1; k++) seg(c, bt[k][0], bt[k][1], bt[k + 1][0], bt[k + 1][1], ok, 0, 3);
        c.stroke();
        c.strokeStyle = ink;
        tag('Cb', cx + bw * 1.05, yy(0.45), v);
      }
    }
    c.restore();
  }

  K.register('weather', { id: 'synoptic', label: 'Surface chart', draw: synoptic });
  K.register('weather', { id: 'atlas', label: 'Cloud atlas', draw: atlas });
})();
