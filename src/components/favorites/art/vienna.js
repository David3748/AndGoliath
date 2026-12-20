import * as K from '../pen.js';

/* vienna: extra margin art. 'staves' re-registered pitch-free; 'riesenrad' (the Prater wheel); 'record' (an LP).
   No pitched noteheads or key signatures anywhere: no reliable transcription, so the music stays abstract. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ---- pitch-free staves: phrasing, rests, fermatas, hairpins, bar lines, tempo words ---- */
  function stave(c, O, X, W, bf, s, first) {
    const { a, p, ok, ink, acc, sc, L } = O;
    if (a < 0.01) return;
    const rs = L.rs,
      gp = Math.max(3.4, 6 * sc),
      pad = gp * 3.4,
      xe = X + W * sm(a * 1.08),
      m = gp * 14;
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
    const xs = [],
      ys = [];
    for (let x = X; x <= xe; x += 4) {
      xs.push(x);
      ys.push(yA(x));
    }
    if (xs.length < 2) return;
    const lw = Math.max(0.5, 0.7 * sc);
    c.strokeStyle = ink;
    c.fillStyle = ink;
    c.lineWidth = lw;
    c.lineCap = 'butt';
    const lines = new Path2D();
    for (let l = -2; l <= 2; l++)
      xs.forEach((x, i) => (i ? lines.lineTo(x, ys[i] + l * gp) : lines.moveTo(x, ys[i] + l * gp)));
    c.stroke(lines);
    const mw = gp * (15 + R(s, 1) * 4),
      nb = Math.max(1, Math.floor(W / mw)),
      bw = W / nb,
      ink2 = new Path2D(),
      accP = new Path2D(),
      fillP = new Path2D(),
      accF = new Path2D();
    const vis = (x, y, r) => x < xe - gp && ok(x, y, r);
    const bar = (x, thick) => {
      const y = yA(x);
      if (!vis(x, y, gp * 2.2)) return;
      if (thick) {
        fillP.rect(x - gp * 0.28, y - 2 * gp, gp * 0.5, 4 * gp);
      } else {
        ink2.moveTo(x, y - 2 * gp);
        ink2.lineTo(x, y + 2 * gp);
      }
    };
    // neutral (percussion) clef at the head of the staff: pitch-free by definition
    if (first) {
      const x = X + gp * 1.6,
        y = yA(x);
      if (vis(x, y, gp * 2)) {
        fillP.rect(x - gp * 0.55, y - gp, gp * 0.38, 2 * gp);
        fillP.rect(x + gp * 0.2, y - gp, gp * 0.38, 2 * gp);
      }
    }
    // bar lines; an occasional repeat sign or double bar
    for (let j = 1; j <= nb; j++) {
      const x = X + j * bw - gp * 0.6,
        k = R(j, s + 2);
      if (j == nb || k < 0.12) {
        bar(x - gp * 0.8, 0);
        bar(x, 1);
      } else if (k < 0.22) {
        bar(x, 0);
        bar(x - gp * 0.55, 0);
      } else if (k < 0.3) {
        bar(x, 1);
        bar(x + gp * 0.8, 0);
        const y = yA(x + gp * 1.6);
        if (vis(x + gp * 1.6, y, gp)) {
          for (const d of [-0.5, 0.5]) {
            fillP.moveTo(x + gp * 1.9, y + d * gp);
            fillP.arc(x + gp * 1.6, y + d * gp, gp * 0.3, 0, TAU);
          }
        }
      } else bar(x, 0);
    }
    // what fills each bar: rests of every length, fermatas, breath marks; nothing with a pitch
    const quarter = (x, y) => {
      const u = gp * 1.2;
      fillP.moveTo(x - u * 0.35, y - u * 1.5);
      fillP.lineTo(x + u * 0.35, y - u * 0.65);
      fillP.quadraticCurveTo(x - u * 0.2, y - u * 0.15, x + u * 0.35, y + u * 0.55);
      fillP.lineTo(x + u * 0.2, y + u * 0.7);
      fillP.quadraticCurveTo(x - u * 0.55, y + u * 0.35, x + u * 0.05, y + u * 1.2);
      fillP.quadraticCurveTo(x - u * 0.85, y + u * 0.85, x - u * 0.25, y + u * 0.6);
      fillP.lineTo(x - u * 0.05, y + u * 0.15);
      fillP.quadraticCurveTo(x + u * 0.25, y - u * 0.3, x - u * 0.35, y - u * 1.5);
    };
    const eighth = (x, y) => {
      const u = gp * 1.15;
      fillP.moveTo(x - u * 0.15 + u * 0.32, y - u * 0.55);
      fillP.arc(x - u * 0.15, y - u * 0.55, u * 0.32, 0, TAU);
      ink2.moveTo(x - u * 0.15, y - u * 0.35);
      ink2.quadraticCurveTo(x + u * 0.25, y - u * 0.4, x + u * 0.5, y - u * 0.85);
      ink2.lineTo(x - u * 0.05, y + u * 1);
    };
    const fermata = (x, y) => {
      accP.moveTo(x - gp * 1.5, y);
      accP.arc(x, y, gp * 1.5, PI, 0);
      accF.moveTo(x + gp * 0.32, y - gp * 0.2);
      accF.arc(x, y - gp * 0.2, gp * 0.32, 0, TAU);
    };
    for (let j = 0; j < nb; j++) {
      const xa = X + j * bw + (first && j == 0 ? gp * 3.4 : gp * 1.1),
        xb = X + (j + 1) * bw - gp * 1.6,
        xm = (xa + xb) / 2,
        y = yA(xm),
        k = R(j, s + 5);
      if (k < 0.36) {
        if (vis(xm, y, gp * 2)) fillP.rect(xm - gp * 0.7, y - gp, gp * 1.4, gp * 0.5);
        if (R(j, s + 6) < 0.45 && vis(xm, y - gp * 3.4, gp * 1.2)) fermata(xm, y - gp * 3.2);
      } else if (k < 0.56) {
        for (const t of [0.28, 0.72]) {
          const x = xa + (xb - xa) * t,
            yy = yA(x);
          if (vis(x, yy, gp * 2)) fillP.rect(x - gp * 0.7, yy - gp * 0.5, gp * 1.4, gp * 0.5);
        }
      } else if (k < 0.9) {
        const n = 3 + Math.floor(R(j, s + 7) * 2);
        for (let q = 0; q < n; q++) {
          const x = xa + ((xb - xa) * (q + 0.5)) / n,
            yy = yA(x);
          if (!vis(x, yy, gp * 1.6)) continue;
          R(j * 5 + q, s + 8) < 0.35 ? eighth(x, yy) : quarter(x, yy);
        }
      } else {
        // multi-bar rest: thick bar with a count above
        const x1 = xa + gp * 0.6,
          x2 = xb - gp * 0.6,
          ym = yA(xm);
        if (vis(x1, yA(x1), gp * 2) && vis(x2, yA(x2), gp * 2)) {
          fillP.moveTo(x1, yA(x1) - gp * 0.45);
          fillP.lineTo(x2, yA(x2) - gp * 0.45);
          fillP.lineTo(x2, yA(x2) + gp * 0.45);
          fillP.lineTo(x1, yA(x1) + gp * 0.45);
          fillP.closePath();
          ink2.moveTo(x1, yA(x1) - gp);
          ink2.lineTo(x1, yA(x1) + gp);
          ink2.moveTo(x2, yA(x2) - gp);
          ink2.lineTo(x2, yA(x2) + gp);
          c.font = `bold ${gp * 2.1}px Georgia`;
          c.textAlign = 'center';
          c.textBaseline = 'alphabetic';
          if (vis(xm, ym - gp * 3, gp * 1.5))
            c.fillText(String(2 + Math.floor(R(j, s + 9) * 7)), xm, ym - gp * 2.6);
          c.textAlign = 'left';
        }
      }
      // breath mark above the last space of some bars
      if (R(j, s + 10) < 0.3) {
        const x = xb + gp * 0.4,
          yy = yA(x) - gp * 3;
        if (vis(x, yy, gp)) {
          fillP.moveTo(x + gp * 0.35, yy);
          fillP.arc(x, yy, gp * 0.35, 0, TAU);
          ink2.moveTo(x + gp * 0.3, yy + gp * 0.1);
          ink2.quadraticCurveTo(x + gp * 0.3, yy + gp * 0.8, x - gp * 0.2, yy + gp * 1.1);
        }
      }
    }
    c.lineWidth = Math.max(0.6, 0.9 * sc);
    c.stroke(ink2);
    c.fill(fillP);
    // phrase slurs over pairs of bars, in the accent
    for (let j = 0; j + 1 < nb; j += 2) {
      if (R(j, s + 12) < 0.25) continue;
      const x1 = X + j * bw + gp * 2,
        x2 = X + (j + 2) * bw - gp * 3.2,
        n = Math.ceil((x2 - x1) / 5);
      const lift = gp * (1.8 + R(j, s + 13) * 1.4);
      trace(
        accP,
        n,
        (t) => {
          const x = x1 + (x2 - x1) * t;
          return x < xe - gp ? [x, yA(x) - gp * 3.6 - Math.sin(PI * t) * lift] : null;
        },
        ok,
        1,
      );
    }
    c.strokeStyle = acc;
    c.lineWidth = Math.max(0.8, 1.1 * sc);
    c.stroke(accP);
    c.fillStyle = acc;
    c.fill(accF);
    // hairpins and dynamics below; tempo words above
    c.strokeStyle = ink;
    c.fillStyle = ink;
    c.lineWidth = Math.max(0.5, 0.75 * sc);
    const hp = new Path2D();
    const dyn = ['pp', 'p', 'mp', 'mf'],
      words = ['rit.', 'a tempo', 'dolce', 'rubato', 'poco rit.', 'legato', 'cresc.', 'dim.'];
    for (let j = 0; j < nb; j++) {
      const x1 = X + j * bw + gp * 1.5,
        x2 = X + (j + 1) * bw - gp * 2,
        k = R(j, s + 14);
      if (x2 > xe - gp) break;
      const yb = (x) => yA(x) + gp * 4.6;
      if (k < 0.5) {
        const cr = R(j, s + 15) < 0.5;
        const o = gp * 0.75;
        trace(
          hp,
          10,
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
          10,
          (t) => {
            const x = x1 + (x2 - x1) * t,
              w = o * (cr ? t : 1 - t);
            return [x, yb(x) + w];
          },
          ok,
          1,
        );
      } else if (k < 0.72) {
        const x = x1 + gp,
          y = yb(x) + gp * 0.6;
        if (ok(x + gp, y - gp * 0.5, gp * 1.4)) {
          c.font = `italic bold ${gp * 2.5}px Georgia`;
          c.fillText(dyn[Math.floor(R(j, s + 16) * 4)], x, y);
        }
      }
      if (R(j, s + 17) < 0.38) {
        const x = X + j * bw + gp * 1.2,
          y = yA(x) - gp * 5.6,
          wd = words[Math.floor(R(j, s + 18) * words.length)];
        c.font = `italic ${gp * 2.2}px Georgia`;
        const tw = c.measureText(wd).width;
        if (ok(x + tw / 2, y - gp * 0.6, Math.max(tw / 2, gp)) && x + tw < xe) c.fillText(wd, x, y);
      }
    }
    c.stroke(hp);
    // a boxed rehearsal letter at the start of the staff
    if (first) {
      const x = X + gp * 0.6,
        y = yA(x) - gp * 6.8;
      if (ok(x + gp, y, gp * 2)) {
        c.lineWidth = Math.max(0.6, 0.8 * sc);
        c.strokeRect(x, y - gp * 1.1, gp * 2, gp * 2.2);
        c.font = `bold ${gp * 1.7}px Georgia`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String.fromCharCode(65 + (s % 3)), x + gp, y + gp * 0.08);
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
      }
    }
  }
  function staves(c, O) {
    const { w, S, p, cy, it } = O,
      r0 = it.rs[0],
      r1 = it.rs[1],
      xs = Math.max(r0.x + r0.w, r1.x + r1.w) + S * 0.35;
    stave(c, O, 14, w - 28, (x) => cy - S * 0.44 + S * 0.1 * Math.sin((x / w) * 4 + p * 1.7), 1, 1);
    stave(c, O, 14, w - 28, (x) => cy + S * 0.5 + S * 0.1 * Math.sin((x / w) * 5 - p * 1.1 + 2), 2, 1);
    if (w - 14 - xs > S)
      stave(
        c,
        O,
        xs,
        w - 14 - xs,
        (x) => cy + S * 0.03 + S * 0.28 * Math.sin(((x - xs) / w) * 4.2 - p * 1.3 + 0.4),
        3,
        0,
      );
  }

  /* ---- riesenrad: an engraved Ferris wheel over a low hatched skyline ---- */
  function skyline(c, O, gy, x0, x1, par, rise, spx) {
    const { S, w, ok, ink, acc, paper, sc } = O,
      u = Math.min(S, w * 0.3) * 0.075,
      hs = Math.max(2.2, 2.8 * sc);
    const shape = new Path2D(),
      roofs = new Path2D();
    let x = Math.max(x0, spx - u * 20) - u * 2 + par,
      i = 0;
    shape.moveTo(x, gy);
    while (x < x1 + u * 2) {
      const bw = u * (2.2 + R(i, 501) * 3.2),
        bh = u * (1.6 + R(i, 502) * 2.6) * rise,
        ty = gy - bh,
        k = R(i, 503);
      if (Math.abs(x + bw / 2 - spx) < u * 3.4) {
        x = spx + u * 3.4;
        shape.lineTo(x, gy);
        i++;
        continue;
      }
      shape.lineTo(x, ty);
      if (k < 0.25) {
        shape.lineTo(x + bw / 2, ty - u * 1.1 * rise);
        shape.lineTo(x + bw, ty);
      } else if (k < 0.4) {
        shape.lineTo(x + bw * 0.2, ty);
        shape.quadraticCurveTo(x + bw / 2, ty - u * 1.6 * rise, x + bw * 0.8, ty);
        shape.lineTo(x + bw, ty);
        roofs.moveTo(x + bw / 2, ty - u * 1.3 * rise);
        roofs.lineTo(x + bw / 2, ty - u * 2 * rise);
      } else {
        shape.lineTo(x + bw, ty);
        for (let q = 0; q < 2; q++) {
          const cx2 = x + bw * (0.25 + q * 0.45);
          roofs.rect(cx2, ty - u * 0.45 * rise, u * 0.25, u * 0.45 * rise);
        }
      }
      shape.lineTo(x + bw, gy);
      x += bw;
      i++;
    }
    shape.lineTo(x, gy);
    shape.closePath();
    if (paper) {
      c.fillStyle = paper;
      c.fill(shape);
    }
    c.save();
    c.clip(shape);
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.4, 0.5 * sc);
    c.beginPath();
    for (let y = gy - u * 6; y < gy; y += hs) seg(c, x0 - u * 3, y, x1 + u * 3, y, ok, 0, 9);
    c.stroke();
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.6, 0.8 * sc);
    c.stroke(roofs);
    c.beginPath();
    seg(c, x0, gy, x1, gy, ok, 0, 6);
    c.lineWidth = Math.max(0.7, 1 * sc);
    c.stroke();
    // a Gothic cathedral: steep roof in a lozenge pattern, one tall spire with crockets
    const sx = spx,
      sh = u * 9 * rise,
      bw = u * 2.4,
      ty = gy - u * 3.4 * rise,
      nave = new Path2D();
    nave.moveTo(sx - bw * 2.6, gy);
    nave.lineTo(sx - bw * 2.6, ty);
    nave.lineTo(sx - bw * 1.5, ty - u * 2 * rise);
    nave.lineTo(sx - bw * 0.6, ty);
    nave.lineTo(sx - bw * 0.6, gy);
    nave.closePath();
    const tower = new Path2D();
    tower.moveTo(sx - bw * 0.6, gy);
    tower.lineTo(sx - bw * 0.6, gy - sh * 0.45);
    tower.lineTo(sx - bw * 0.38, gy - sh * 0.62);
    tower.lineTo(sx, gy - sh);
    tower.lineTo(sx + bw * 0.38, gy - sh * 0.62);
    tower.lineTo(sx + bw * 0.6, gy - sh * 0.45);
    tower.lineTo(sx + bw * 0.6, gy);
    tower.closePath();
    if (paper) {
      c.fillStyle = paper;
      c.fill(nave);
      c.fill(tower);
    }
    c.save();
    c.clip(nave);
    c.strokeStyle = acc;
    c.lineWidth = Math.max(0.45, 0.6 * sc);
    c.beginPath();
    const d = u * 0.45;
    for (let k = -12; k < 12; k++) {
      c.moveTo(sx - bw * 2.6 + k * d, ty + u * 0.2);
      c.lineTo(sx - bw * 2.6 + k * d + u * 2.2, ty - u * 2.2);
      c.moveTo(sx - bw * 2.6 + k * d, ty - u * 2.2);
      c.lineTo(sx - bw * 2.6 + k * d + u * 2.2, ty + u * 0.2);
    }
    c.stroke();
    c.strokeStyle = ink;
    c.beginPath();
    for (let y = ty + hs; y < gy; y += hs) {
      c.moveTo(sx - bw * 2.6, y);
      c.lineTo(sx, y);
    }
    c.stroke();
    c.restore();
    c.save();
    c.clip(tower);
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.4, 0.5 * sc);
    c.beginPath();
    for (let y = gy - sh; y < gy; y += hs) {
      c.moveTo(sx + bw * 0.05, y);
      c.lineTo(sx + bw * 0.7, y);
    }
    c.stroke();
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.6, 0.85 * sc);
    c.stroke(nave);
    c.stroke(tower);
    c.beginPath();
    for (let k = 1; k < 6; k++) {
      const t = k / 6,
        yy = gy - sh * (0.62 + 0.38 * t),
        hw = bw * 0.38 * (1 - t);
      c.moveTo(sx - hw, yy);
      c.lineTo(sx - hw - u * 0.22, yy - u * 0.18);
      c.moveTo(sx + hw, yy);
      c.lineTo(sx + hw + u * 0.22, yy - u * 0.18);
    }
    for (let k = 0; k < 3; k++) {
      const yy = gy - sh * (0.12 + k * 0.11);
      c.moveTo(sx - bw * 0.25, yy + u * 0.5);
      c.lineTo(sx - bw * 0.25, yy);
      c.arc(sx, yy, bw * 0.25, PI, 0);
      c.lineTo(sx + bw * 0.25, yy + u * 0.5);
    }
    c.stroke();
    c.fillStyle = acc;
    c.beginPath();
    c.arc(sx, gy - sh - u * 0.2, u * 0.18, 0, TAU);
    c.fill();
  }
  function wheel(c, O) {
    const { w, h, S, a, p, ok, ink, acc, paper, sc, x0, cy, it } = O;
    if (a < 0.01) return;
    const r0 = it.rs[0],
      tr = r0.x + r0.w,
      Rw = Math.min(S * 1.08, w * 0.23, h * 0.36),
      cx = Math.min(w - 22 - Rw * 1.04, Math.max(tr + Rw * 1.25, w - Math.max(30, O.g * 0.7) - Rw * 1.2)),
      hy = cy - S * 0.12,
      gy = hy + Rw * 1.38,
      dp = p - O.i,
      rot = dp * 0.55 + 0.2,
      ga = sm(a * 2),
      rise = 0.35 + 0.65 * sm(a * 1.6),
      lw = Math.max(0.5, 0.65 * sc);
    // skyline (behind), drifting at its own rate
    const uu = Math.min(S, w * 0.3) * 0.075,
      clr = (x) => [0.1, 0.3, 0.5, 0.75, 0.95].every((t) => ok(x, gy - uu * 9 * t, uu * 3));
    let spx = cx - Rw * 1.75;
    for (let x = spx; x < cx - Rw * 0.98; x += uu)
      if (clr(x)) {
        spx = x;
        break;
      }
    c.globalAlpha = ga;
    skyline(c, O, gy, x0 - 10, w, -dp * S * 0.35, rise, spx);
    // support legs: two lattice A-frames from the hub to the ground
    const lp = new Path2D(),
      leg = (x2, sgn) => {
        const n = 9;
        for (const o of [-1, 1]) {
          seg(lp, cx + o * Rw * 0.03, hy, x2 + o * Rw * 0.07, gy, ok, 0, 6);
        }
        for (let k = 1; k < n; k++) {
          const t = k / n,
            xa = cx + (x2 - cx) * t,
            ya = hy + (gy - hy) * t,
            wv = Rw * (0.03 + 0.04 * t),
            t2 = (k + 1) / n,
            xb = cx + (x2 - cx) * t2,
            yb = hy + (gy - hy) * t2,
            wv2 = Rw * (0.03 + 0.04 * t2);
          seg(lp, xa - wv, ya, xb + wv2, yb, ok, 0, 6);
          seg(lp, xa - wv, ya, xa + wv, ya, ok, 0, 6);
        }
      };
    const gl = sm(a * 2.4);
    leg(cx + -Rw * 0.62 * gl, -1);
    leg(cx + Rw * 0.62 * gl, 1);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke(lp);
    // the wheel: two rims tied by a zigzag truss, a hub, and fine tension spokes, drawn on as it turns in
    const ws = sm(a * 1.7),
      span = TAU * ws,
      Ro = Rw,
      Ri = Rw * 0.9,
      Rh = Rw * 0.07,
      nT = 60,
      nS = 60;
    const rim = new Path2D(),
      sp = new Path2D();
    for (const rr of [Ro, Ri, Ro * 0.985])
      trace(
        rim,
        140,
        (t) => {
          const an = rot + t * span;
          return [cx + Math.cos(an) * rr, hy + Math.sin(an) * rr];
        },
        ok,
        0,
      );
    for (let k = 0; k < nT * ws; k++) {
      const a1 = rot + (k / nT) * TAU,
        a2 = rot + ((k + 0.5) / nT) * TAU,
        a3 = rot + ((k + 1) / nT) * TAU;
      rim.moveTo(cx + Math.cos(a1) * Ri, hy + Math.sin(a1) * Ri);
      if (ok(cx + Math.cos(a2) * Ro, hy + Math.sin(a2) * Ro))
        rim.lineTo(cx + Math.cos(a2) * Ro, hy + Math.sin(a2) * Ro);
      else rim.moveTo(cx + Math.cos(a2) * Ro, hy + Math.sin(a2) * Ro);
      if (ok(cx + Math.cos(a3) * Ri, hy + Math.sin(a3) * Ri))
        rim.lineTo(cx + Math.cos(a3) * Ri, hy + Math.sin(a3) * Ri);
    }
    for (let k = 0; k < nS * ws; k++) {
      const an = rot + (k / nS) * TAU,
        off = (k % 2 ? 1 : -1) * 0.11,
        hx = cx + Math.cos(an + off * 4) * Rh,
        hyy = hy + Math.sin(an + off * 4) * Rh;
      seg(sp, hx, hyy, cx + Math.cos(an) * Ri, hy + Math.sin(an) * Ri, ok, 0, 8);
    }
    c.globalAlpha = ga * 0.75;
    c.lineWidth = Math.max(0.35, 0.42 * sc);
    c.stroke(sp);
    c.globalAlpha = ga;
    c.lineWidth = lw;
    c.stroke(rim);
    if (ok(cx, hy, Rh * 1.6)) {
      c.beginPath();
      c.arc(cx, hy, Rh * 1.3, 0, TAU);
      if (paper) {
        c.fillStyle = paper;
        c.fill();
      }
      c.lineWidth = Math.max(0.8, 1.1 * sc);
      c.stroke();
      c.fillStyle = acc;
      c.beginPath();
      c.arc(cx, hy, Rh * 0.6, 0, TAU);
      c.fill();
      c.stroke();
    }
    // boxy cabins hang from the rim and stay level as it turns
    const nc = 15,
      cw = Rw * 0.17,
      chh = Rw * 0.12,
      cab = new Path2D(),
      win = new Path2D(),
      acF = new Path2D();
    for (let k = 0; k < nc; k++) {
      const an = rot + (k / nc) * TAU,
        f = sm(ws * nc * 1.05 - k);
      if (f < 0.02) continue;
      const px = cx + Math.cos(an) * Ro * 1.0,
        py = hy + Math.sin(an) * Ro * 1.0,
        sw = Math.sin(p * 1.9 + k) * 0.05,
        bx = px + Math.sin(sw) * chh * 0.4,
        by = py + chh * 0.25;
      if (!ok(bx, by + chh * 0.5, cw * 0.8)) continue;
      c.globalAlpha = ga * f;
      const x1 = bx - cw / 2,
        y1 = by + chh * 0.12,
        y2 = by + chh * 1.05;
      cab.moveTo(px, py);
      cab.lineTo(bx, y1 - chh * 0.18);
      cab.moveTo(x1 - cw * 0.06, y1);
      cab.lineTo(x1 + cw * 0.15, y1 - chh * 0.18);
      cab.lineTo(x1 + cw * 0.85, y1 - chh * 0.18);
      cab.lineTo(x1 + cw * 1.06, y1);
      cab.closePath();
      cab.rect(x1, y1, cw, y2 - y1);
      for (let q = 0; q < 4; q++) win.rect(x1 + cw * (0.08 + q * 0.225), y1 + chh * 0.18, cw * 0.17, chh * 0.36);
      if (k % 5 == 2) acF.rect(x1, y2 - chh * 0.26, cw, chh * 0.26);
    }
    c.globalAlpha = ga;
    if (paper) {
      c.fillStyle = paper;
      c.fill(cab);
    }
    c.fillStyle = acc;
    c.fill(acF);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke(cab);
    c.lineWidth = Math.max(0.35, 0.45 * sc);
    c.stroke(win);
    c.globalAlpha = 1;
  }

  /* ---- record: an LP at a slant, grooves, accent label turning, tonearm swinging in ---- */
  function record(c, O) {
    const { w, h, S, a, p, ok, ink, ink2, acc, paper, sc, cy, it, x0 } = O;
    if (a < 0.01) return;
    const r0 = it.rs[0],
      tr = Math.max(r0.x + r0.w, it.rs[1].x + it.rs[1].w),
      Rr = Math.min(S * 1.2, w * 0.25, h * 0.42),
      k = 0.5,
      tilt = -0.12,
      cx = Math.min(w - 24 - Rr * 1.38, Math.max(tr + Rr * 1.25, w - Math.max(30, O.g * 0.7) - Rr * 1.35)),
      cyy = cy + S * 0.1 + (1 - sm(a)) * S * 0.4,
      ga = sm(a * 2),
      dp = p - O.i,
      spin = dp * 2.4 + 0.6,
      lw = Math.max(0.5, 0.65 * sc);
    const ct = Math.cos(tilt),
      st = Math.sin(tilt),
      P = (u, v) => {
        v *= k;
        return [cx + u * ct - v * st, cyy + u * st + v * ct];
      },
      PR = (r, an) => P(Math.cos(an) * r, Math.sin(an) * r);
    const th = Math.max(2, Rr * 0.035);
    c.globalAlpha = ga;
    // shadow and the disc's edge
    const disc = new Path2D();
    for (let i = 0; i <= 96; i++) {
      const q = PR(Rr, (i / 96) * TAU);
      i ? disc.lineTo(q[0], q[1]) : disc.moveTo(q[0], q[1]);
    }
    disc.closePath();
    const edge = new Path2D();
    for (let i = 0; i <= 48; i++) {
      const q = PR(Rr, (i / 48) * PI);
      i ? edge.lineTo(q[0], q[1] + th) : edge.moveTo(q[0], q[1] + th);
    }
    for (let i = 48; i >= 0; i--) {
      const q = PR(Rr, (i / 48) * PI);
      edge.lineTo(q[0], q[1]);
    }
    edge.closePath();
    if (paper) {
      c.fillStyle = paper;
      c.fill(edge);
      c.fill(disc);
    }
    // hatched shadow beneath and the milled edge: short strokes hung from the rim, no clipping needed
    const hz = new Path2D(),
      eh = new Path2D(),
      nh = Math.round((Rr * 1.6) / Math.max(2.6, 3.2 * sc));
    for (let i = 0; i <= nh; i++) {
      const an = (i / nh) * PI,
        q = PR(Rr, an),
        o = PR(Rr * 1.03, an),
        y0 = q[1] + th,
        len = Math.sin(an) * Rr * 0.07 + Rr * 0.01;
      if (ok(q[0], y0, 2)) {
        eh.moveTo(q[0], q[1]);
        eh.lineTo(q[0], y0);
      }
      const x1 = q[0] + len * 0.7,
        y1 = y0 + len;
      if (ok(x1, y1, 2) && ok(q[0], y0, 1)) {
        hz.moveTo(q[0] + 0.5, y0 + 0.8);
        hz.lineTo(x1, y1);
      }
    }
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.35, 0.45 * sc);
    c.globalAlpha = ga * 0.55;
    c.stroke(hz);
    c.globalAlpha = ga;
    c.lineWidth = Math.max(0.35, 0.4 * sc);
    c.stroke(eh);
    c.lineWidth = lw;
    c.beginPath();
    trace(
      c,
      60,
      (t) => {
        const q = PR(Rr, t * PI);
        return [q[0], q[1] + th];
      },
      ok,
      0,
    );
    c.lineWidth = Math.max(0.5, 0.6 * sc);
    c.stroke();
    c.lineWidth = lw;
    const hs = 3;
    // grooves: fine concentric rings, gaps between tracks, a fixed sheen where they break
    const gr = new Path2D(),
      Rl = Rr * 0.34,
      ng = Math.max(26, Math.round((Rr - Rl) / Math.max(2.2, 2.6 * sc))),
      sheen = [-0.95, 2.2],
      tracks = [0.18, 0.37, 0.55, 0.71, 0.86];
    for (let j = 0; j < ng; j++) {
      const t = j / (ng - 1),
        r = Rl * 1.08 + (Rr * 0.97 - Rl * 1.08) * t;
      if (tracks.some((q) => Math.abs(q - t) < 0.6 / ng)) continue;
      const nPts = Math.max(48, Math.round(r * 0.35));
      let pen = 0;
      for (let i = 0; i <= nPts; i++) {
        const an = (i / nPts) * TAU;
        let br = false;
        for (const s0 of sheen) {
          let d = Math.abs((((an - s0) % TAU) + TAU) % TAU);
          d = Math.min(d, TAU - d);
          if (d < 0.09 + 0.07 * R(j, 520)) br = true;
        }
        const q = PR(r, an);
        if (!br && ok(q[0], q[1], 0)) {
          pen ? gr.lineTo(q[0], q[1]) : gr.moveTo(q[0], q[1]);
          pen = 1;
        } else pen = 0;
      }
    }
    c.globalAlpha = ga * 0.72;
    c.lineWidth = Math.max(0.3, 0.36 * sc);
    c.stroke(gr);
    c.globalAlpha = ga;
    c.lineWidth = Math.max(0.7, 1 * sc);
    c.stroke(disc);
    // a few dust specks and a hairline scratch ride round with the disc
    c.fillStyle = ink;
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const q = PR(Rl * 1.2 + R(i, 530) * (Rr * 0.9 - Rl * 1.2), R(i, 531) * TAU + spin),
        rr = (0.5 + R(i, 532)) * sc;
      if (ok(q[0], q[1], rr)) {
        c.moveTo(q[0] + rr, q[1]);
        c.arc(q[0], q[1], rr, 0, TAU);
      }
    }
    c.fill();
    c.beginPath();
    trace(c, 14, (t) => PR(Rr * 0.78, spin + 2 + t * 0.35), ok, 0);
    c.lineWidth = Math.max(0.5, 0.7 * sc);
    c.stroke();
    // the label, in the accent, its printing turning
    const lab = new Path2D();
    for (let i = 0; i <= 60; i++) {
      const q = PR(Rl, (i / 60) * TAU);
      i ? lab.lineTo(q[0], q[1]) : lab.moveTo(q[0], q[1]);
    }
    lab.closePath();
    c.fillStyle = acc;
    c.fill(lab);
    c.lineWidth = lw;
    c.stroke(lab);
    c.strokeStyle = paper ? O.halo : ink;
    c.lineWidth = Math.max(0.5, 0.6 * sc);
    c.beginPath();
    trace(c, 50, (t) => PR(Rl * 0.82, spin + t * TAU * 0.42), ok, 0);
    trace(c, 30, (t) => PR(Rl * 0.82, spin + PI + t * TAU * 0.3), ok, 0);
    c.stroke();
    c.fillStyle = ink;
    const fs = Math.max(6, Rl * 0.17),
      txt = 'SIDE ONE · 33⅓ RPM · STEREO ·';
    c.font = `${fs}px ${K.MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < txt.length; i++) {
      const an = spin - PI * 0.55 + (i / txt.length) * TAU * 0.72,
        q = PR(Rl * 0.62, an);
      if (!ok(q[0], q[1], fs)) continue;
      c.save();
      c.translate(q[0], q[1]);
      c.transform(ct, st, -st * k, ct * k, 0, 0);
      c.rotate(an + PI / 2);
      c.fillText(txt[i], 0, 0);
      c.restore();
    }
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    const ho = P(0, 0);
    c.fillStyle = O.C.paper;
    c.beginPath();
    c.ellipse(ho[0], ho[1], Rr * 0.022, Rr * 0.022 * k, tilt, 0, TAU);
    c.fill();
    c.strokeStyle = ink;
    c.stroke();
    // tonearm, worked out in the plane of the disc and lifted a little above it: pivot off the right, swinging in as the entry arrives
    const Z = Rr * 0.07,
      E = (u, v, z) => {
        const q = P(u, v);
        return [q[0], q[1] - z];
      },
      pu = Rr * 1.2,
      pv = -Rr * 0.8,
      tu = -Rr * 0.06,
      tv = -Rr * 0.7,
      aL = Math.hypot(tu - pu, tv - pv),
      aPlay = Math.atan2(tv - pv, tu - pu),
      sw = sm((a - 0.2) / 0.75),
      an = aPlay + (1 - sw) * 1.25 + Math.sin(p * 1.3) * 0.006,
      ca = Math.cos(an),
      sa = Math.sin(an),
      tw = Rr * 0.018;
    const at = (t, o) => {
      const L = aL * 0.88 * t,
        bend = Math.sin(PI * cl((t - 0.55) / 0.45, 0, 1)) * Rr * 0.06;
      return E(pu + ca * L - sa * (o * tw + bend), pv + sa * L + ca * (o * tw + bend), Z);
    };
    const ap = new Path2D();
    for (const o of [-1, 1]) trace(ap, 40, (t) => at(t, o), ok, 0);
    const pb = E(pu, pv, 0),
      pt = E(pu, pv, Z);
    seg(ap, pb[0], pb[1], pt[0], pt[1], ok, 0, 4);
    // the base under the pivot
    if (ok(pb[0], pb[1], Rr * 0.14)) {
      c.beginPath();
      c.ellipse(pb[0], pb[1], Rr * 0.12, Rr * 0.12 * k, tilt, 0, TAU);
      if (paper) {
        c.fillStyle = paper;
        c.fill();
      }
      c.lineWidth = Math.max(0.7, 1 * sc);
      c.strokeStyle = ink;
      c.stroke();
      c.beginPath();
      c.ellipse(pb[0], pb[1], Rr * 0.07, Rr * 0.07 * k, tilt, 0, TAU);
      c.lineWidth = lw;
      c.stroke();
    }
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.7, 0.9 * sc);
    c.stroke(ap);
    // counterweight behind the pivot
    const cw0 = E(pu - ca * Rr * 0.06, pv - sa * Rr * 0.06, Z),
      cw1 = E(pu - ca * Rr * 0.2, pv - sa * Rr * 0.2, Z);
    if (ok(cw0[0], cw0[1], Rr * 0.1)) {
      const ang = Math.atan2(cw1[1] - cw0[1], cw1[0] - cw0[0]),
        ln = Math.hypot(cw1[0] - cw0[0], cw1[1] - cw0[1]),
        hw = Rr * 0.05;
      c.save();
      c.translate(cw0[0], cw0[1]);
      c.rotate(ang);
      c.beginPath();
      c.rect(0, -hw, ln, hw * 2);
      if (paper) {
        c.fillStyle = paper;
        c.fill();
      }
      c.stroke();
      c.beginPath();
      for (let q = 1; q < 5; q++) {
        c.moveTo((ln * q) / 5, -hw);
        c.lineTo((ln * q) / 5, hw);
      }
      c.lineWidth = Math.max(0.35, 0.45 * sc);
      c.stroke();
      c.restore();
    }
    c.fillStyle = acc;
    c.beginPath();
    c.arc(pt[0], pt[1], Rr * 0.028, 0, TAU);
    c.fill();
    c.lineWidth = lw;
    c.stroke();
    // headshell and cartridge, a little angled, the stylus dropping to the groove
    const hu = pu + ca * aL * 0.88,
      hv = pv + sa * aL * 0.88,
      ha = an - 0.35,
      hc = Math.cos(ha),
      hs2 = Math.sin(ha),
      Q = (x, y) => E(hu + hc * x - hs2 * y, hv + hs2 * x + hc * y, Z);
    const hq = [
      Q(-Rr * 0.02, -Rr * 0.035),
      Q(Rr * 0.13, -Rr * 0.035),
      Q(Rr * 0.13, Rr * 0.035),
      Q(-Rr * 0.02, Rr * 0.035),
    ];
    if (ok(hq[0][0], hq[0][1], Rr * 0.06)) {
      c.beginPath();
      hq.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.closePath();
      if (paper) {
        c.fillStyle = paper;
        c.fill();
      }
      c.stroke();
      const n0 = Q(Rr * 0.1, 0),
        n1 = E(hu + hc * Rr * 0.1, hv + hs2 * Rr * 0.1, Z * 0.15 * sw);
      c.fillStyle = ink;
      c.beginPath();
      c.rect(n0[0] - Rr * 0.025, n0[1] - Rr * 0.01, Rr * 0.05, Rr * 0.035 + Z * 0.4);
      c.fill();
      c.beginPath();
      c.moveTo(n0[0], n0[1] + Rr * 0.02);
      c.lineTo(n1[0], n1[1]);
      c.stroke();
      const lf = Q(Rr * 0.06, -Rr * 0.035),
        lf2 = Q(Rr * 0.06, -Rr * 0.09);
      c.beginPath();
      c.moveTo(lf[0], lf[1]);
      c.lineTo(lf2[0], lf2[1]);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  K.register('vienna', { id: 'staves', label: 'Staves', draw: (c, O) => staves(c, O) });
  K.register('vienna', { id: 'riesenrad', label: 'Riesenrad', draw: (c, O) => wheel(c, O) });
  K.register('vienna', { id: 'record', label: 'Record', draw: (c, O) => record(c, O) });
})();
