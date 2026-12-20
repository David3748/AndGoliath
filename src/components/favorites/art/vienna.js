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

  /* ---- record: an LP at a slant, grooves, accent label turning, tonearm swinging in ---- */

  K.register('vienna', { id: 'staves', label: 'Staves', draw: (c, O) => staves(c, O) });

})();
