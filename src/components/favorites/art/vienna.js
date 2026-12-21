import * as K from '../pen.js';

/* vienna: extra margin art. 'staves' re-registered pitch-free; 'riesenrad' (the Prater wheel); 'record' (an LP).
   No pitched noteheads or key signatures anywhere: no reliable transcription, so the music stays abstract. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* helper: tapered calligraphic arc (filled crescent polygon) */
  function taperedArc(P, cx, cy, rx, ry, a0, a1, maxThick, angRot = 0, segs = 22) {
    const cs = Math.cos(angRot),
      sn = Math.sin(angRot),
      rot = (x, y) => [cx + x * cs - y * sn, cy + x * sn + y * cs];
    const outer = [],
      inner = [];
    for (let k = 0; k <= segs; k++) {
      const t = k / segs,
        an = a0 + (a1 - a0) * t,
        w = maxThick * Math.sin(PI * t) ** 0.82;
      const ux = Math.cos(an),
        uy = Math.sin(an);
      outer.push(rot(ux * (rx + w * 0.55), uy * (ry + w * 0.55)));
      inner.unshift(rot(ux * (rx - w * 0.45), uy * (ry - w * 0.45)));
    }
    P.moveTo(outer[0][0], outer[0][1]);
    for (let k = 1; k < outer.length; k++) P.lineTo(outer[k][0], outer[k][1]);
    for (let k = 0; k < inner.length; k++) P.lineTo(inner[k][0], inner[k][1]);
    P.closePath();
  }

  /* helper: tapered calligraphic phrase slur following undulating staff curve yA(x) */
  function taperedSlur(P, x1, x2, yFn, lift, maxThick, xe, ok) {
    const n = Math.max(14, Math.ceil((x2 - x1) / 5));
    const top = [],
      bot = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        x = x1 + (x2 - x1) * t;
      if (x >= xe) break;
      const y = yFn(x) - Math.sin(PI * t) * lift;
      if (!ok(x, y, 2)) {
        if (top.length > 3) break;
        continue;
      }
      const w = maxThick * Math.sin(PI * t) ** 0.78;
      top.push([x, y - w * 0.55]);
      bot.unshift([x, y + w * 0.45]);
    }
    if (top.length < 4) return;
    P.moveTo(top[0][0], top[0][1]);
    for (let k = 1; k < top.length; k++) P.lineTo(top[k][0], top[k][1]);
    for (let k = 0; k < bot.length; k++) P.lineTo(bot[k][0], bot[k][1]);
    P.closePath();
  }

  /* helper: paper-halo text draw so crossing lines never chop words */
  function haloText(c, paper, fill, txt, x, y, pad = 2.5) {
    const m = c.measureText(txt);
    const asc = m.actualBoundingBoxAscent || 6,
      dsc = m.actualBoundingBoxDescent || 2;
    let rx = x;
    if (c.textAlign === 'center') rx = x - m.width / 2;
    else if (c.textAlign === 'right') rx = x - m.width;
    let ry = y - asc;
    if (c.textBaseline === 'middle') ry = y - (asc + dsc) / 2;
    c.save();
    c.fillStyle = paper;
    c.globalAlpha = 0.88;
    c.fillRect(rx - pad, ry - pad * 0.55, m.width + pad * 2, asc + dsc + pad * 1.1);
    c.restore();
    c.fillStyle = fill;
    c.fillText(txt, x, y);
  }

  /* ---- pitch-free staves: phrasing, rests, fermatas, hairpins, bar lines, tempo words ---- */
  function stave(c, O, X, W, bf, s, first) {
    const { a, p, ok, ink, ink2, acc, acc2, paper, sc, L } = O;
    if (a < 0.01) return;
    const rs = L.rs,
      gp = Math.max(3.4, 5.9 * sc),
      pad = gp * 3.8,
      rev = sm(a * 1.08),
      xe = X + W * rev,
      m = gp * 18;
    const isMid = s === 3;
    const yA = (x) => {
      let y = bf(x);
      for (const r of rs) {
        const d = Math.max(r.x - x, x - r.x - r.w, 0);
        if (d >= m) continue;
        const f = 1 - sm(d / m),
          lo = r.y - pad,
          hi = r.y + r.h + pad;
        if (y > lo && y < hi) y += ((y < r.y + r.h / 2 ? lo : hi) - y) * f;
      }
      return y;
    };
    const angAt = (x) => {
      const dx = 6;
      return Math.atan2(yA(x + dx) - yA(x - dx), dx * 2);
    };
    const xs = [],
      ys = [];
    for (let x = X; x <= xe; x += 4) {
      xs.push(x);
      ys.push(yA(x));
    }
    if (xs.length < 2) return;

    const lw = Math.max(0.45, 0.65 * sc);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    /* 1) Engraved five-line staff ribbon (refined hierarchy: soft lavender/white lines so notation pops!) */
    const lines = new Path2D();
    for (let l = -2; l <= 2; l++)
      xs.forEach((x, i) => (i ? lines.lineTo(x, ys[i] + l * gp) : lines.moveTo(x, ys[i] + l * gp)));
    c.strokeStyle = isMid ? ink2 : ink;
    c.globalAlpha = isMid ? 0.56 : 0.72;
    c.lineWidth = lw * 0.68;
    c.stroke(lines);
    // slightly crisper top & bottom outer ribbon rails for copperplate definition
    const rails = new Path2D();
    for (const l of [-2, 2])
      xs.forEach((x, i) => (i ? rails.lineTo(x, ys[i] + l * gp) : rails.moveTo(x, ys[i] + l * gp)));
    c.globalAlpha = isMid ? 0.72 : 0.92;
    c.lineWidth = lw * 0.85;
    c.stroke(rails);

    c.globalAlpha = 1;
    const mw = gp * (16 + R(s, 1) * 4),
      nb = Math.max(1, Math.floor(W / mw)),
      bw = W / nb,
      thinBar = new Path2D(),
      fillP = new Path2D(),
      accF = new Path2D(),
      cyanF = new Path2D(),
      cyanP = new Path2D();
    const vis = (x, y, r) => x < xe - gp && ok(x, y, r);

    // Helper: draw tangent-aligned rect inside a Path2D
    const rotRect = (P, cx, cy, x0, y0, w, h, ang) => {
      const cs = Math.cos(ang),
        sn = Math.sin(ang);
      const pt = (u, v) => [cx + u * cs - v * sn, cy + u * sn + v * cs];
      const A = pt(x0, y0),
        B = pt(x0 + w, y0),
        C = pt(x0 + w, y0 + h),
        D = pt(x0, y0 + h);
      P.moveTo(A[0], A[1]);
      P.lineTo(B[0], B[1]);
      P.lineTo(C[0], C[1]);
      P.lineTo(D[0], D[1]);
      P.closePath();
    };

    const bar = (x, thick) => {
      const y = yA(x);
      if (!vis(x, y, gp * 2.2)) return;
      const an = angAt(x),
        cs = Math.cos(an),
        sn = Math.sin(an);
      if (thick) {
        rotRect(fillP, x, y, -gp * 0.3, -2 * gp - lw * 0.3, gp * 0.56, 4 * gp + lw * 0.6, an);
      } else {
        thinBar.moveTo(x - (-2 * gp) * sn, y + (-2 * gp) * cs);
        thinBar.lineTo(x - (2 * gp) * sn, y + (2 * gp) * cs);
      }
    };

    // neutral (percussion) clef at the head of the staff: pitch-free by definition
    if (first) {
      const x = X + gp * 1.65,
        y = yA(x),
        an = angAt(x);
      if (vis(x, y, gp * 2)) {
        rotRect(fillP, x, y, -gp * 0.56, -gp * 1.05, gp * 0.38, gp * 2.1, an);
        rotRect(fillP, x, y, gp * 0.18, -gp * 1.05, gp * 0.38, gp * 2.1, an);
        // subtle serif cap ticks flanking the neutral clef bars
        rotRect(fillP, x, y, -gp * 0.68, -gp * 1.05, gp * 1.36, lw * 0.7, an);
        rotRect(fillP, x, y, -gp * 0.68, gp * 1.05 - lw * 0.7, gp * 1.36, lw * 0.7, an);
      }
      // starting bar line & delicate cyan dot jewel at staff head
      bar(X + gp * 0.15, 0);
    }

    // bar lines; occasional engraved repeat sign (with luminous cyan repeat dots!) or double bar
    for (let j = 1; j <= nb; j++) {
      const x = X + j * bw - gp * 0.6,
        k = R(j, s + 2);
      if (j == nb || k < 0.13) {
        bar(x - gp * 0.85, 0);
        bar(x, 1);
      } else if (k < 0.24) {
        bar(x, 0);
        bar(x - gp * 0.58, 0);
      } else if (k < 0.34) {
        bar(x, 1);
        bar(x + gp * 0.82, 0);
        const rx = x + gp * 1.65,
          ry = yA(rx),
          an = angAt(rx),
          sn = Math.sin(an),
          cs = Math.cos(an);
        if (vis(rx, ry, gp)) {
          for (const d of [-0.52, 0.52]) {
            const dx = -d * gp * sn,
              dy = d * gp * cs;
            cyanF.moveTo(rx + dx + gp * 0.3, ry + dy);
            cyanF.arc(rx + dx, ry + dy, gp * 0.3, 0, TAU);
          }
        }
      } else bar(x, 0);
    }

    /* 2) Engraved pitch-free rests, tangent-aligned to the undulating staff! */
    const quarter = (x, y, an) => {
      const cs = Math.cos(an),
        sn = Math.sin(an),
        u = gp * 1.15;
      const tr = (lx, ly) => [x + lx * cs - ly * sn, y + lx * sn + ly * cs];
      // classic graceful engraved S-hook quarter rest
      const pts = [
        tr(-u * 0.3, -u * 1.45),
        tr(u * 0.36, -u * 0.62),
        tr(-u * 0.18, -u * 0.1),
        tr(u * 0.34, u * 0.55),
        tr(u * 0.16, u * 0.68),
        tr(-u * 0.5, u * 0.32),
        tr(u * 0.06, u * 1.18),
        tr(-u * 0.78, u * 0.82),
        tr(-u * 0.22, u * 0.56),
        tr(-u * 0.02, u * 0.12),
        tr(u * 0.22, -u * 0.32),
      ];
      fillP.moveTo(pts[0][0], pts[0][1]);
      fillP.lineTo(pts[1][0], pts[1][1]);
      fillP.quadraticCurveTo(pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
      fillP.lineTo(pts[4][0], pts[4][1]);
      fillP.quadraticCurveTo(pts[5][0], pts[5][1], pts[6][0], pts[6][1]);
      fillP.quadraticCurveTo(pts[7][0], pts[7][1], pts[8][0], pts[8][1]);
      fillP.lineTo(pts[9][0], pts[9][1]);
      fillP.quadraticCurveTo(pts[10][0], pts[10][1], pts[0][0], pts[0][1]);
      fillP.closePath();
    };
    const eighth = (x, y, an, doubleFlag) => {
      const cs = Math.cos(an),
        sn = Math.sin(an),
        u = gp * 1.12;
      const tr = (lx, ly) => [x + lx * cs - ly * sn, y + lx * sn + ly * cs];
      const dot = tr(-u * 0.16, -u * 0.52);
      fillP.moveTo(dot[0] + u * 0.3, dot[1]);
      fillP.arc(dot[0], dot[1], u * 0.3, 0, TAU);
      const a0 = tr(-u * 0.15, -u * 0.34),
        a1 = tr(u * 0.25, -u * 0.38),
        a2 = tr(u * 0.48, -u * 0.8),
        a3 = tr(doubleFlag ? -u * 0.18 : -u * 0.05, doubleFlag ? u * 1.38 : u * 0.96);
      thinBar.moveTo(a0[0], a0[1]);
      thinBar.quadraticCurveTo(a1[0], a1[1], a2[0], a2[1]);
      thinBar.lineTo(a3[0], a3[1]);
      if (doubleFlag) {
        const d2 = tr(-u * 0.32, u * 0.26),
          b1 = tr(u * 0.08, u * 0.3),
          b2 = tr(u * 0.24, -u * 0.08);
        fillP.moveTo(d2[0] + u * 0.27, d2[1]);
        fillP.arc(d2[0], d2[1], u * 0.27, 0, TAU);
        thinBar.moveTo(d2[0], d2[1]);
        thinBar.quadraticCurveTo(b1[0], b1[1], b2[0], b2[1]);
      }
    };
    const fermata = (x, y, an) => {
      const breathe = 1 + 0.04 * Math.sin(p * 1.8 + x * 0.01);
      // lush tapered crescent arch in pink accent + luminous cyan center eye
      taperedArc(accF, x, y, gp * 1.65 * breathe, gp * 1.32 * breathe, PI, TAU, gp * 0.42, an, 22);
      const ex = x + Math.sin(an) * gp * 0.28,
        ey = y - Math.cos(an) * gp * 0.28;
      cyanF.moveTo(ex + gp * 0.3, ey);
      cyanF.arc(ex, ey, gp * 0.3, 0, TAU);
    };

    for (let j = 0; j < nb; j++) {
      const xa = X + j * bw + (first && j == 0 ? gp * 3.6 : gp * 1.15),
        xb = X + (j + 1) * bw - gp * 1.65,
        xm = (xa + xb) / 2,
        y = yA(xm),
        an = angAt(xm),
        k = R(j, s + 5);
      if (k < 0.36) {
        // whole rest hanging from line 4
        if (vis(xm, y, gp * 2)) rotRect(fillP, xm, y, -gp * 0.72, -gp, gp * 1.44, gp * 0.52, an);
        if (R(j, s + 6) < 0.48 && vis(xm, y - gp * 3.4, gp * 1.2)) fermata(xm, y - gp * 3.05, an);
      } else if (k < 0.56) {
        // pair of half rests sitting on line 3
        for (const t of [0.28, 0.72]) {
          const x = xa + (xb - xa) * t,
            yy = yA(x);
          if (vis(x, yy, gp * 2)) rotRect(fillP, x, yy, -gp * 0.72, -gp * 0.52, gp * 1.44, gp * 0.52, angAt(x));
        }
      } else if (k < 0.88) {
        const n = 3 + Math.floor(R(j, s + 7) * 2);
        for (let q = 0; q < n; q++) {
          const x = xa + ((xb - xa) * (q + 0.5)) / n,
            yy = yA(x),
            aq = angAt(x);
          if (!vis(x, yy, gp * 1.6)) continue;
          const rk = R(j * 5 + q, s + 8);
          if (rk < 0.25) eighth(x, yy, aq, 0);
          else if (rk < 0.38) eighth(x, yy, aq, 1);
          else quarter(x, yy, aq);
        }
      } else {
        // engraved multi-bar rest: thick tangent bar with double-serif end brackets & haloed numeral above
        const x1 = xa + gp * 0.65,
          x2 = xb - gp * 0.65,
          y1 = yA(x1),
          y2 = yA(x2),
          ym = yA(xm);
        if (vis(x1, y1, gp * 2) && vis(x2, y2, gp * 2)) {
          const len = Math.hypot(x2 - x1, y2 - y1);
          const angR = Math.atan2(y2 - y1, x2 - x1);
          rotRect(fillP, (x1 + x2) / 2, (y1 + y2) / 2, -len / 2, -gp * 0.42, len, gp * 0.84, angR);
          rotRect(fillP, x1, y1, -lw * 0.7, -gp * 1.15, lw * 1.4, gp * 2.3, angR);
          rotRect(fillP, x2, y2, -lw * 0.7, -gp * 1.15, lw * 1.4, gp * 2.3, angR);
          c.font = `bold ${gp * 2.15}px Georgia, serif`;
          c.textAlign = 'center';
          c.textBaseline = 'alphabetic';
          if (vis(xm, ym - gp * 3, gp * 1.5))
            haloText(c, paper, ink, String(2 + Math.floor(R(j, s + 9) * 7)), xm, ym - gp * 2.8, 3);
          c.textAlign = 'left';
        }
      }
      // breath mark (comma) tucked cleanly above the barline
      if (R(j, s + 10) < 0.32) {
        const x = xb + gp * 0.45,
          yy = yA(x) - gp * 3.1;
        if (vis(x, yy, gp)) {
          fillP.moveTo(x + gp * 0.32, yy);
          fillP.arc(x, yy, gp * 0.32, 0, TAU);
          thinBar.moveTo(x + gp * 0.28, yy + gp * 0.08);
          thinBar.quadraticCurveTo(x + gp * 0.3, yy + gp * 0.78, x - gp * 0.2, yy + gp * 1.15);
        }
      }
    }

    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.75, 1.05 * sc);
    c.stroke(thinBar);
    c.fillStyle = ink;
    c.fill(fillP);

    /* 3) Tapered calligraphic pink phrase slurs sweeping gracefully over bar pairs */
    for (let j = 0; j + 1 < nb; j += 2) {
      if (R(j, s + 12) < 0.25) continue;
      const x1 = X + j * bw + gp * 2.2,
        x2 = X + (j + 2) * bw - gp * 3.2,
        lift = gp * (1.85 + R(j, s + 13) * 1.25);
      taperedSlur(accF, x1, x2, (x) => yA(x) - gp * 3.85, lift, gp * 0.4, xe - gp, ok);
    }
    // occasional whisper-thin cyan secondary counter-slur beneath a bar pair for luminous depth
    for (let j = 1; j + 1 < nb; j += 3) {
      if (R(j, s + 19) < 0.42) continue;
      const x1 = X + j * bw + gp * 1.8,
        x2 = X + (j + 2) * bw - gp * 2.6;
      trace(
        cyanP,
        Math.max(12, Math.ceil((x2 - x1) / 6)),
        (t) => {
          const x = x1 + (x2 - x1) * t;
          return x < xe - gp ? [x, yA(x) + gp * 3.45 + Math.sin(PI * t) * gp * 1.35] : null;
        },
        ok,
        1,
      );
    }

    c.fillStyle = acc;
    c.globalAlpha = isMid ? 0.85 : 0.96;
    c.fill(accF);
    c.fillStyle = acc2;
    c.globalAlpha = 0.95;
    c.fill(cyanF);
    c.strokeStyle = acc2;
    c.globalAlpha = 0.55;
    c.lineWidth = Math.max(0.55, 0.72 * sc);
    c.stroke(cyanP);
    c.globalAlpha = 1;

    /* 4) Hairpins, dynamics (paper-haloed) below; tempo words above */
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.52, 0.75 * sc);
    const hp = new Path2D();
    const dyn = ['pp', 'p', 'mp', 'mf'],
      words = ['rit.', 'a tempo', 'dolce', 'rubato', 'poco rit.', 'legato', 'cresc.', 'dim.'];
    for (let j = 0; j < nb; j++) {
      const x1 = X + j * bw + gp * 1.6,
        x2 = X + (j + 1) * bw - gp * 2.2,
        k = R(j, s + 14);
      if (x2 > xe - gp) break;
      const yb = (x) => yA(x) + gp * 4.55;
      if (k < 0.48) {
        const cr = R(j, s + 15) < 0.5,
          o = gp * 0.8;
        trace(
          hp,
          12,
          (t) => {
            const x = x1 + (x2 - x1) * t,
              w = o * (cr ? t : 1 - t);
            return [x, yb(x) - w];
          },
          ok,
          1,
        );
        trace(
          hp,
          12,
          (t) => {
            const x = x1 + (x2 - x1) * t,
              w = o * (cr ? t : 1 - t);
            return [x, yb(x) + w];
          },
          ok,
          1,
        );
      } else if (k < 0.7 && !isMid) {
        const x = x1 + gp * 0.9,
          y = yb(x) + gp * 0.65;
        if (ok(x + gp, y - gp * 0.5, gp * 1.5)) {
          c.font = `italic bold ${gp * 2.4}px Georgia, serif`;
          haloText(c, paper, ink, dyn[Math.floor(R(j, s + 16) * 4)], x, y, 2.5);
        }
      }
      if (R(j, s + 17) < 0.34 && !(isMid && j === 0)) {
        const x = X + j * bw + gp * 1.25,
          y = yA(x) - gp * 5.75,
          wd = words[Math.floor(R(j, s + 18) * words.length)];
        c.font = `italic ${gp * 2.15}px Georgia, serif`;
        const tw = c.measureText(wd).width;
        if (ok(x + tw / 2, y - gp * 0.6, Math.max(tw / 2, gp)) && x + tw < xe)
          haloText(c, paper, ink, wd, x, y, 2.5);
      }
    }
    c.stroke(hp);

    /* 5) Boxed rehearsal letter at the start of primary staves (paper-haloed double engraved frame) */
    if (first) {
      const x = X + gp * 0.65,
        y = yA(x) - gp * 6.9;
      if (ok(x + gp, y, gp * 2.2)) {
        c.fillStyle = paper;
        c.fillRect(x, y - gp * 1.15, gp * 2.1, gp * 2.3);
        c.strokeStyle = ink;
        c.lineWidth = Math.max(0.75, 1 * sc);
        c.strokeRect(x, y - gp * 1.15, gp * 2.1, gp * 2.3);
        c.strokeStyle = ink2;
        c.lineWidth = Math.max(0.4, 0.5 * sc);
        c.strokeRect(x + 2, y - gp * 1.15 + 2, gp * 2.1 - 4, gp * 2.3 - 4);
        c.fillStyle = ink;
        c.font = `bold ${gp * 1.65}px Georgia, serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String.fromCharCode(65 + (s % 3)), x + gp * 1.05, y + gp * 0.08);
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
      }
    }
    c.restore();
  }

  function staves(c, O) {
    const { w, S, p, cy, it } = O,
      r0 = it.rs[0],
      r1 = it.rs[1],
      xs = Math.max(r0.x + r0.w, r1.x + r1.w) + S * 0.35;
    // harmoniously spaced undulating ribbons so words, slurs & rests breathe cleanly with zero tangling
    stave(c, O, 14, w - 28, (x) => cy - S * 0.5 + S * 0.075 * Math.sin((x / w) * 4 + p * 1.7), 1, 1);
    stave(c, O, 14, w - 28, (x) => cy + S * 0.56 + S * 0.075 * Math.sin((x / w) * 5 - p * 1.1 + 2), 2, 1);
    if (w - 14 - xs > S)
      stave(
        c,
        O,
        xs,
        w - 14 - xs,
        (x) => cy + S * 0.04 + S * 0.13 * Math.sin(((x - xs) / w) * 4.2 - p * 1.3 + 0.4),
        3,
        0,
      );
  }

  K.register('vienna', { id: 'staves', label: 'Staves', draw: (c, O) => staves(c, O) });
})();
