// Shared drawing primitives and four illustrations from Impossible Margins.
import { register } from './registry.js';

const PI = Math.PI,
  TAU = PI * 2;
const R = (i, k) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (t) => ((t = cl(t, 0, 1)), t * t * (3 - 2 * t));
const MONO = 'ui-monospace,"SF Mono",Menlo,Consolas,monospace';
const SYM = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif';

/* pen helpers: sample a curve, lift the pen wherever ok() refuses */
function trace(c, n, f, ok, r) {
  let pen = 0;
  for (let i = 0; i <= n; i++) {
    const q = f(i / n);
    if (q && ok(q[0], q[1], r)) {
      pen ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
      pen = 1;
    } else pen = 0;
  }
}
function seg(c, x1, y1, x2, y2, ok, r, st = 7) {
  const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / st));
  trace(c, n, (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t], ok, r);
}

/* ---- i. swarm: etched insects riding murmuration ribbons ---- */
function swarm(c, cx, cy, rx, ry, a, p, ok, ink, acc, N, sc, ink2, acc2, paper) {
  if (a < 0.01) return;
  const lk = ink2 || ink,
    ac2 = acc2 || acc,
    dk = paper || null,
    e = 0.55 + 0.45 * a;

  // Faint broken murmuration ribbon threads guiding the eye along the flow
  c.save();
  c.strokeStyle = lk;
  c.lineWidth = Math.max(0.35, 0.45 * sc);
  c.lineCap = 'round';
  c.globalAlpha = 0.14 * sm(a * 1.4);
  const ribbons = new Path2D();
  for (let k = 0; k < 7; k += 2) {
    const ax = rx * e * (0.72 + 0.06 * k),
      ay = ry * e * (0.5 + 0.07 * k),
      rot = (k - 3) * 0.09,
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const th0 = p * 0.25 + k * 0.7 + sIdx * (TAU / 3),
        span = 0.58 + R(k, sIdx + 90) * 0.28;
      let pen = 0;
      for (let st = 0; st <= 22; st++) {
        const th = th0 + (st / 22) * span,
          x = ax * Math.sin(th),
          y = ay * (0.5 * Math.sin(2 * th) + 0.18 * Math.sin(3 * th + k)),
          X = cx + x * cr - y * sr,
          Y = cy + x * sr + y * cr;
        if (ok(X, Y, 2 * sc)) {
          pen ? ribbons.lineTo(X, Y) : ribbons.moveTo(X, Y);
          pen = 1;
        } else pen = 0;
      }
    }
  }
  c.stroke(ribbons);
  c.restore();

  // Three deterministic depth strata: far (0), mid (1), near (2)
  const layers = [0, 1, 2].map(() => ({
    body: new Path2D(),
    legs: new Path2D(),
    ant: new Path2D(),
    stripes: new Path2D(),
    wingInk: new Path2D(),
    wingAcc: new Path2D(),
    wingAcc2: new Path2D(),
    wingEdge: new Path2D(),
    vein: new Path2D(),
  }));

  for (let i = 0; i < N; i++) {
    if (R(i, 1) > a * 1.15) continue;
    const k = i % 7,
      dir = k % 2 ? 1 : -1,
      th = R(i, 2) * TAU + p * dir * (0.9 + k * 0.11) + k * 0.7;
    const ax = rx * e * (0.72 + 0.06 * k),
      ay = ry * e * (0.5 + 0.07 * k),
      rot = (k - 3) * 0.09,
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    let x = ax * Math.sin(th),
      y = ay * (0.5 * Math.sin(2 * th) + 0.18 * Math.sin(3 * th + k));
    const dx = ax * Math.cos(th) * dir,
      dy = ay * (Math.cos(2 * th) + 0.54 * Math.cos(3 * th + k)) * dir,
      L = Math.hypot(dx, dy) || 1;
    const o = (R(i, 3) - 0.5) * 2,
      off = o * Math.abs(o) * (0.05 + 0.035 * Math.sin(th * 3 + k * 2)) * Math.min(rx, ry) * e * 1.6;
    x += (-dy / L) * off;
    y += (dx / L) * off;
    const X = cx + x * cr - y * sr,
      Y = cy + x * sr + y * cr;
    const z = R(i, 7),
      li = z < 0.36 ? 0 : z < 0.76 ? 1 : 2,
      dScale = li === 0 ? 0.76 : li === 1 ? 1.0 : 1.24,
      s = (1.45 + R(i, 4) * 1.5) * sc * dScale;
    if (!ok(X, Y, s * 2.1)) continue;

    const hd = Math.atan2(dy, dx) + rot,
      ca = Math.cos(hd),
      sa = Math.sin(hd),
      nx = -sa,
      ny = ca,
      ly = layers[li];

    // Natural slender-to-broad insect proportions with clean waist & neck gaps
    const morph = 0.88 + R(i, 6) * 0.28,
      abdLen = s * 0.96 * morph,
      abdW = s * (0.37 + R(i, 8) * 0.12),
      abdX = X - ca * (abdLen - s * 0.04),
      abdY = Y - sa * (abdLen - s * 0.04),
      thLen = s * 0.46,
      thW = s * 0.34,
      thX = X + ca * (thLen + s * 0.16),
      thY = Y + sa * (thLen + s * 0.16),
      hdR = s * 0.29,
      hx = thX + ca * (thLen + hdR * 1.18),
      hy = thY + sa * (thLen + hdR * 1.18);

    // Paired translucent wings with subtle scroll-driven wingbeat
    const wr = R(i, 5),
      hasWing = li === 2 ? wr < 0.42 : li === 1 ? wr < 0.24 : wr < 0.12;
    if (hasWing) {
      const flutter = Math.sin(p * 17 + i * 2.31) * 0.24,
        wLen = s * (1.28 + R(i, 9) * 0.42),
        wWid = s * (0.36 + R(i, 10) * 0.14),
        isPink = wr < 0.09,
        isCyan = !isPink && wr < 0.16,
        wp = isPink ? ly.wingAcc : isCyan ? ly.wingAcc2 : ly.wingInk;
      for (const sd of [-1, 1]) {
        const spread = sd * (0.62 + flutter * 0.45),
          wa = hd + PI + spread * 0.65,
          wc = Math.cos(wa),
          ws = Math.sin(wa),
          wx = thX + wc * wLen * 0.72 + nx * sd * s * 0.2,
          wy = thY + ws * wLen * 0.72 + ny * sd * s * 0.2;
        wp.moveTo(wx + wc * wLen * 0.78, wy + ws * wLen * 0.78);
        wp.ellipse(wx, wy, wLen * 0.78, wWid, wa, 0, TAU);
        if (li >= 1) {
          ly.wingEdge.moveTo(wx + wc * wLen * 0.78, wy + ws * wLen * 0.78);
          ly.wingEdge.ellipse(wx, wy, wLen * 0.78, wWid, wa, 0, TAU);
          ly.vein.moveTo(thX + nx * sd * s * 0.1, thY + ny * sd * s * 0.1);
          ly.vein.lineTo(wx + wc * wLen * 0.56, wy + ws * wLen * 0.56);
        }
      }
    }

    // Three-part body: abdomen, thorax, head (tiny dark gap reads as anatomy)
    ly.body.moveTo(abdX + ca * abdLen, abdY + sa * abdLen);
    ly.body.ellipse(abdX, abdY, abdLen, abdW, hd, 0, TAU);
    ly.body.moveTo(thX + ca * thLen, thY + sa * thLen);
    ly.body.ellipse(thX, thY, thLen, thW, hd, 0, TAU);
    ly.body.moveTo(hx + hdR, hy);
    ly.body.arc(hx, hy, hdR, 0, TAU);

    // Engraved tergite striation bands on near abdomens
    if (li === 2 && dk) {
      for (const frac of [-0.36, 0.04, 0.42]) {
        const sx0 = abdX + ca * abdLen * frac,
          sy0 = abdY + sa * abdLen * frac,
          hw = abdW * (frac < -0.1 ? 0.72 : 0.85);
        ly.stripes.moveTo(sx0 - nx * hw, sy0 - ny * hw);
        ly.stripes.lineTo(sx0 + nx * hw, sy0 + ny * hw);
      }
    }

    // Articulated curved legs (simplified wisps for far layer, bent knees for mid/near)
    if (li === 0) {
      for (let j = -1; j <= 1; j++) {
        const bx = thX + ca * j * s * 0.24,
          by = thY + sa * j * s * 0.24;
        for (const sd of [-1, 1]) {
          ly.legs.moveTo(bx, by);
          ly.legs.lineTo(
            bx + nx * sd * s * 1.15 + ca * (j === 1 ? 0.5 : j === 0 ? -0.1 : -0.75) * s,
            by + ny * sd * s * 1.15 + sa * (j === 1 ? 0.5 : j === 0 ? -0.1 : -0.75) * s,
          );
        }
      }
    } else {
      const legCfg = [
        [0.24, 0.55, 0.78, 1.05, 1.18],
        [-0.02, 0.82, 0.05, 1.38, -0.35],
        [-0.26, 0.68, -0.58, 1.32, -1.25],
      ];
      for (const [bOff, kOut, kFwd, fOut, fFwd] of legCfg) {
        const bx = thX + ca * bOff * s,
          by = thY + sa * bOff * s;
        for (const sd of [-1, 1]) {
          const kx = bx + nx * sd * s * kOut + ca * s * kFwd,
            ky = by + ny * sd * s * kOut + sa * s * kFwd,
            fx = bx + nx * sd * s * fOut + ca * s * fFwd,
            fy = by + ny * sd * s * fOut + sa * s * fFwd;
          ly.legs.moveTo(bx, by);
          ly.legs.lineTo(kx, ky);
          ly.legs.lineTo(fx, fy);
        }
      }
    }

    // Gently curled swept antennae
    const sway = Math.sin(p * 7 + i * 1.7) * 0.12;
    for (const sd of [-1, 1]) {
      const ang = sd * (0.48 + sway),
        ax1 = hx + ca * s * 0.72 + nx * sd * s * 0.34,
        ay1 = hy + sa * s * 0.72 + ny * sd * s * 0.34,
        ax2 = hx + Math.cos(hd + ang) * s * 1.48,
        ay2 = hy + Math.sin(hd + ang) * s * 1.48;
      ly.ant.moveTo(hx, hy);
      ly.ant.quadraticCurveTo(ax1, ay1, ax2, ay2);
    }
  }

  // Render far -> mid -> near for true atmospheric depth
  const alphas = [0.46, 0.82, 1.0],
    bodyCols = [lk, ink, ink],
    legW = [0.36, 0.48, 0.56];
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let li = 0; li < 3; li++) {
    const ly = layers[li],
      al = alphas[li];
    // Gossamer wing fills
    c.globalAlpha = al * (li === 2 ? 0.22 : 0.16);
    c.fillStyle = lk;
    c.fill(ly.wingInk);
    c.globalAlpha = al * (li === 2 ? 0.72 : 0.58);
    c.fillStyle = acc;
    c.fill(ly.wingAcc);
    c.fillStyle = ac2;
    c.fill(ly.wingAcc2);
    if (li >= 1) {
      c.globalAlpha = al * 0.42;
      c.strokeStyle = lk;
      c.lineWidth = Math.max(0.32, 0.36 * sc);
      c.stroke(ly.wingEdge);
      c.globalAlpha = al * 0.32;
      c.stroke(ly.vein);
    }
    // Legs & antennae
    c.globalAlpha = al * (li === 0 ? 0.78 : 0.92);
    c.strokeStyle = bodyCols[li];
    c.lineWidth = Math.max(0.35, legW[li] * sc);
    c.stroke(ly.legs);
    c.lineWidth = Math.max(0.32, legW[li] * 0.82 * sc);
    c.stroke(ly.ant);
    // Bodies
    c.globalAlpha = al;
    c.fillStyle = bodyCols[li];
    c.fill(ly.body);
    // Engraved abdominal bands on near bugs
    if (li === 2 && dk) {
      c.globalAlpha = 0.72;
      c.strokeStyle = dk;
      c.lineWidth = Math.max(0.4, 0.44 * sc);
      c.stroke(ly.stripes);
    }
  }
  c.restore();
}

/* ---- iii. glass: cracks, flying shards, tumbling letters ---- */
function burst(c, ix, iy, a, p, ok, ink, acc, glassFill, sc, S, bias, n, word, fs, C, acc2, ink2) {
  if (a < 0.01) return;
  const t = sm(a),
    ac2 = acc2 || C?.acc2 || acc,
    lk = ink2 || C?.ink2 || ink;

  // Delicate curved kinetic gust arcs linking breach to shard cloud
  if (t > 0.08) {
    c.save();
    c.strokeStyle = lk;
    c.lineCap = 'round';
    c.lineWidth = Math.max(0.4, 0.55 * sc);
    for (let g = 0; g < 6; g++) {
      const ga = bias + ((g / 5) - 0.5) * 1.45 + (R(g, 81) - 0.5) * 0.14,
        r0 = S * (0.14 + R(g, 82) * 0.12) * t,
        r1 = S * (0.52 + R(g, 83) * 0.58) * t,
        bend = (R(g, 84) - 0.5) * S * 0.18 * t,
        x0 = ix + Math.cos(ga) * r0,
        y0 = iy + Math.sin(ga) * r0,
        x1 = ix + Math.cos(ga) * r1,
        y1 = iy + Math.sin(ga) * r1 + S * 0.18 * t * t,
        xm = (x0 + x1) * 0.5 - Math.sin(ga) * bend,
        ym = (y0 + y1) * 0.5 + Math.cos(ga) * bend;
      c.globalAlpha = (1 - g * 0.05) * 0.24 * sm(a * 1.5);
      c.beginPath();
      trace(
        c,
        14,
        (u) => {
          const v = 1 - u;
          return [v * v * x0 + 2 * v * u * xm + u * u * x1, v * v * y0 + 2 * v * u * ym + u * u * y1];
        },
        ok,
        1,
      );
      c.stroke();
    }
    c.restore();
  }

  // Faceted glass shards (mixed 3, 4, and 5-vertex polygonal splinters)
  c.save();
  c.lineJoin = 'miter';
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const an = bias + (R(i, 30) - 0.5) * 2.35,
      sp = S * (0.28 + R(i, 31) * 1.08),
      x = ix + Math.cos(an) * sp * t,
      y = iy + Math.sin(an) * sp * t + S * 0.44 * t * t,
      sizeTier = R(i, 39),
      r = S * (sizeTier > 0.82 ? 0.055 + R(i, 32) * 0.048 : 0.02 + R(i, 32) * 0.044) * (0.62 + 0.38 * t);
    if (t < 0.03 || !ok(x, y, r)) continue;
    const rt = R(i, 33) * TAU + (R(i, 34) - 0.5) * 6.5 * t + p * (0.32 + R(i, 44) * 0.22) * (i % 2 ? 1 : -1),
      nv = sizeTier > 0.72 ? 5 : sizeTier > 0.36 ? 4 : 3,
      pts = [];
    for (let v = 0; v < nv; v++) {
      const stretch = v === 0 ? 1.38 : 0.55 + R(i, 38 + v) * 0.78,
        aa = rt + (v / nv) * TAU + (R(i, 35 + v) - 0.5) * 0.42;
      pts.push([x + Math.cos(aa) * r * stretch, y + Math.sin(aa) * r * stretch]);
    }
    c.beginPath();
    pts.forEach(([px, py], v) => (v ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath();
    if (glassFill) {
      c.fillStyle = glassFill;
      c.globalAlpha = 0.85;
      c.fill();
    }
    // Delicate specular facet fill on one wedge
    const innerX = (pts[0][0] * 0.3 + pts[1][0] * 0.5 + x * 0.2),
      innerY = (pts[0][1] * 0.3 + pts[1][1] * 0.5 + y * 0.2);
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    c.lineTo(pts[1][0], pts[1][1]);
    c.lineTo(innerX, innerY);
    c.closePath();
    c.fillStyle = i % 5 === 0 ? ac2 : i % 7 === 0 ? acc : lk;
    c.globalAlpha = i % 5 === 0 || i % 7 === 0 ? 0.34 : 0.16;
    c.fill();

    // Outer razor outline
    c.globalAlpha = 0.94;
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.45, (sizeTier > 0.82 ? 0.95 : 0.7) * sc);
    c.beginPath();
    pts.forEach(([px, py], v) => (v ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath();
    c.stroke();

    // Internal bevel ridge
    c.strokeStyle = lk;
    c.globalAlpha = 0.52;
    c.lineWidth = Math.max(0.35, 0.45 * sc);
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    c.lineTo(pts[nv - 1][0] * 0.3 + x * 0.7, pts[nv - 1][1] * 0.3 + y * 0.7);
    c.stroke();

    // Intentional pink/cyan edge sparkle on ~36% of shards
    const spark = R(i, 45);
    if (spark < 0.36) {
      c.strokeStyle = spark < 0.18 ? acc : ac2;
      c.globalAlpha = 0.92;
      c.lineWidth = Math.max(0.6, 0.88 * sc);
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      c.lineTo(pts[1][0], pts[1][1]);
      c.stroke();
    }
  }
  c.restore();

  if (!word) return;
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const count = word.length;
  [...word].forEach((ch, i) => {
    // Cohesive outward ballistic fan pushing every letter clearly free of the window
    const u = i / Math.max(1, count - 1) - 0.5,
      an = bias * 0.94 + u * 1.62 + (R(i, 50) - 0.5) * 0.28,
      sp = S * (0.58 + R(i, 51) * 0.78),
      x = ix + (Math.cos(an) < -0.15 ? Math.cos(an) : -0.35 - R(i, 54) * 0.35) * sp * t,
      y = iy + Math.sin(an) * sp * 0.68 * t + S * 0.28 * t * t;
    if (t < 0.04) return;
    const f = fs * (0.58 + t * (0.34 + R(i, 52) * 0.72));
    if (!ok(x, y, f * 0.55)) return;
    c.save();
    c.translate(x, y);
    c.rotate((R(i, 53) - 0.5) * 4.4 * t + p * 0.28 * (i % 2 ? 1 : -1));
    c.font = C.TF(f);
    c.lineWidth = f * 0.16;
    c.strokeStyle = C.tline;
    c.strokeText(ch, 0, 0);
    c.fillStyle = i % 3 ? C.acc : C.acc2;
    c.fillText(ch, 0, 0);
    c.lineWidth = Math.max(0.45, f * 0.025);
    c.strokeStyle = ink;
    c.globalAlpha = 0.35;
    c.strokeText(ch, 0, 0);
    c.restore();
  });
  c.restore();
  c.textAlign = 'left';
}
function defen(c, o) {
  const C = o.C;
  const { w, h, cy, S, a, p, ok, sc } = o;
  if (a < 0.01) return;
  const ink = C.ink,
    lk = C.ink2 || ink,
    ac = C.acc,
    ac2 = C.acc2 || ac,
    dk = o.paper || o.halo || C.tline,
    ww = Math.max(58, Math.min(S * 0.62, w * 0.2, 220)),
    wh = ww * 1.28,
    wx = w - ww - Math.max(26, o.g * 0.75),
    tr = o.r,
    wy = tr && tr.x + tr.w + ww * 0.25 > wx ? tr.y - wh - 12 * sc : cy - wh * 0.5,
    ix = wx + ww * 0.44,
    iy = wy + wh * 0.45,
    ins = 6.5 * sc,
    al = sm(a * 1.6),
    fa = sm(a * 1.35);

  c.save();
  c.globalAlpha = al;

  // Architectural cornice lintel cap above the frame
  const capH = 5.5 * sc;
  c.fillStyle = dk;
  c.fillRect(wx - ww * 0.09, wy - capH, ww * 1.18, capH);
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.8, 1.35 * sc);
  c.strokeRect(wx - ww * 0.09, wy - capH, ww * 1.18, capH);
  c.strokeStyle = lk;
  c.lineWidth = Math.max(0.45, 0.55 * sc);
  c.beginPath();
  c.moveTo(wx - ww * 0.09, wy - capH * 0.45);
  c.lineTo(wx + ww * 1.09, wy - capH * 0.45);
  c.stroke();

  // Outer casing frame + recessed molding
  c.fillStyle = dk;
  c.fillRect(wx, wy, ww, wh);
  c.strokeStyle = ink;
  c.lineWidth = Math.max(1.2, 2.0 * sc);
  c.strokeRect(wx, wy, ww, wh);
  c.strokeStyle = lk;
  c.lineWidth = Math.max(0.45, 0.7 * sc);
  c.strokeRect(wx + ins * 0.45, wy + ins * 0.45, ww - ins * 0.9, wh - ins * 0.9);
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.6, 1.0 * sc);
  c.strokeRect(wx + ins, wy + ins, ww - ins * 2, wh - ins * 2);

  // Corner miter seams
  c.lineWidth = Math.max(0.4, 0.6 * sc);
  c.strokeStyle = lk;
  c.beginPath();
  c.moveTo(wx, wy);
  c.lineTo(wx + ins, wy + ins);
  c.moveTo(wx + ww, wy);
  c.lineTo(wx + ww - ins, wy + ins);
  c.moveTo(wx, wy + wh);
  c.lineTo(wx + ins, wy + wh - ins);
  c.moveTo(wx + ww, wy + wh);
  c.lineTo(wx + ww - ins, wy + wh - ins);
  c.stroke();

  // Recessed reveal hatching along left & top outer jamb
  c.strokeStyle = lk;
  c.globalAlpha = al * 0.62;
  c.lineWidth = Math.max(0.35, 0.48 * sc);
  c.beginPath();
  const jStep = Math.max(3.6, 5.2 * sc);
  for (let y = wy + jStep; y < wy + wh - ins * 0.4; y += jStep) {
    c.moveTo(wx + 0.8 * sc, y);
    c.lineTo(wx + ins - 0.8 * sc, y - ins * 0.62);
  }
  for (let x = wx + ins + jStep; x < wx + ww - ins * 0.4; x += jStep) {
    c.moveTo(x, wy + 0.8 * sc);
    c.lineTo(x - ins * 0.55, wy + ins - 0.8 * sc);
  }
  c.stroke();
  c.globalAlpha = al;

  // Interior glass panes clipped to opening
  c.save();
  c.beginPath();
  c.rect(wx + ins, wy + ins, ww - ins * 2, wh - ins * 2);
  c.clip();

  // Subtle diagonal sheen hatching across intact outer glass corners
  c.strokeStyle = lk;
  c.globalAlpha = al * 0.22;
  c.lineWidth = Math.max(0.35, 0.5 * sc);
  c.beginPath();
  for (let k = -2; k < 14; k++) {
    const sx0 = wx + ins + k * (ww * 0.13);
    c.moveTo(sx0, wy + ins);
    c.lineTo(sx0 - wh * 0.28, wy + ins + wh * 0.28);
  }
  c.stroke();

  // Structural bevelled muntin cross (slightly snapped near impact!)
  const mx = wx + ww * 0.5,
    my = wy + wh * 0.5,
    mt = Math.max(2.6, 3.2 * sc),
    gapR = ww * 0.12 * fa;
  c.globalAlpha = al;
  c.fillStyle = dk;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.65, 1.05 * sc);
  // Vertical muntin split around impact gap
  c.fillRect(mx - mt * 0.5, wy + ins, mt, Math.max(0, iy - gapR - (wy + ins)));
  c.strokeRect(mx - mt * 0.5, wy + ins, mt, Math.max(0, iy - gapR - (wy + ins)));
  c.fillRect(mx - mt * 0.5, iy + gapR * 0.9, mt, Math.max(0, wy + wh - ins - (iy + gapR * 0.9)));
  c.strokeRect(mx - mt * 0.5, iy + gapR * 0.9, mt, Math.max(0, wy + wh - ins - (iy + gapR * 0.9)));
  // Horizontal muntin split around impact gap
  c.fillRect(wx + ins, my - mt * 0.5, Math.max(0, ix - gapR - (wx + ins)), mt);
  c.strokeRect(wx + ins, my - mt * 0.5, Math.max(0, ix - gapR - (wx + ins)), mt);
  c.fillRect(ix + gapR * 0.95, my - mt * 0.5, Math.max(0, wx + ww - ins - (ix + gapR * 0.95)), mt);
  c.strokeRect(ix + gapR * 0.95, my - mt * 0.5, Math.max(0, wx + ww - ins - (ix + gapR * 0.95)), mt);

  // Inner breach aura (restrained layered luminous facets — no blocky rect!)
  const holePts = [];
  for (let k = 0; k < 13; k++) {
    const an = (k / 13) * TAU + (R(k, 61) - 0.5) * 0.18,
      rr = ww * (0.14 + R(k, 60) * 0.13) * fa;
    holePts.push([ix + Math.cos(an) * rr, iy + Math.sin(an) * rr * 1.06]);
  }
  // Soft cyan/lavender fractured collar glow around the hole
  c.fillStyle = lk;
  c.globalAlpha = al * 0.34;
  c.beginPath();
  holePts.forEach(([hx, hy], k) => {
    const ex = ix + (hx - ix) * 1.38,
      ey = iy + (hy - iy) * 1.38;
    k ? c.lineTo(ex, ey) : c.moveTo(ex, ey);
  });
  c.closePath();
  c.fill();

  // Tapered radial fracture cracks (drawn beneath hole fill so none float inside void)
  const crackN = 15,
    cracks = [];
  for (let i = 0; i < crackN; i++) {
    const an = (i / crackN) * TAU + (R(i, 20) - 0.5) * 0.34,
      len = ww * (0.36 + R(i, 21) * 0.58) * sm(a * 1.5),
      pts = [[ix, iy]];
    for (let k = 1; k <= 4; k++) {
      const aa = an + (R(i, k + 22) - 0.5) * 0.28,
        d = (len * k) / 4;
      pts.push([ix + Math.cos(aa) * d, iy + Math.sin(aa) * d]);
    }
    cracks.push(pts);
  }
  c.strokeStyle = ink;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let segIdx = 0; segIdx < 4; segIdx++) {
    c.lineWidth = Math.max(0.35, (1.15 - segIdx * 0.22) * sc);
    c.globalAlpha = al * (0.96 - segIdx * 0.14);
    c.beginPath();
    for (const pts of cracks) {
      c.moveTo(pts[segIdx][0], pts[segIdx][1]);
      c.lineTo(pts[segIdx + 1][0], pts[segIdx + 1][1]);
    }
    c.stroke();
  }

  // Concentric irregular stress fracture rings
  c.strokeStyle = lk;
  c.lineWidth = Math.max(0.35, 0.62 * sc);
  c.globalAlpha = al * 0.85;
  c.beginPath();
  for (const rf of [0.24, 0.36, 0.49]) {
    let pen = 0;
    for (let i = 0; i <= crackN; i++) {
      const skip = R(i % crackN, Math.round(rf * 100)) < 0.2;
      const an = ((i % crackN) / crackN) * TAU,
        q = ww * rf * (1 + (R(i % crackN, 70 + rf * 10) - 0.5) * 0.24) * sm(a * 1.5),
        px = ix + Math.cos(an) * q,
        py = iy + Math.sin(an) * q * 1.05;
      if (skip) {
        pen = 0;
        continue;
      }
      pen ? c.lineTo(px, py) : c.moveTo(px, py);
      pen = 1;
    }
  }
  c.stroke();

  // Sharp dark gaping void hole masking cracks cleanly in the breach center
  c.fillStyle = dk;
  c.globalAlpha = al;
  c.beginPath();
  holePts.forEach(([hx, hy], k) => (k ? c.lineTo(hx, hy) : c.moveTo(hx, hy)));
  c.closePath();
  c.fill();

  // Razor-sharp glass bevel edge outlining the void (with cyan & pink rim glints)
  for (let k = 0; k < holePts.length; k++) {
    const A = holePts[k],
      B = holePts[(k + 1) % holePts.length];
    c.strokeStyle = k % 4 === 0 ? ac2 : k % 5 === 0 ? ac : ink;
    c.globalAlpha = al;
    c.lineWidth = Math.max(0.7, (k % 4 === 0 || k % 5 === 0 ? 1.25 : 0.95) * sc);
    c.beginPath();
    c.moveTo(A[0], A[1]);
    c.lineTo(B[0], B[1]);
    c.stroke();
  }
  c.restore();

  // Projecting stone/wood window sill with lip & brackets
  const sillX = wx - ww * 0.14,
    sillW = ww * 1.28,
    sillY = wy + wh,
    sillH = 6.2 * sc;
  c.fillStyle = dk;
  c.fillRect(sillX, sillY, sillW, sillH);
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.9, 1.45 * sc);
  c.strokeRect(sillX, sillY, sillW, sillH);
  c.strokeStyle = lk;
  c.lineWidth = Math.max(0.4, 0.55 * sc);
  c.beginPath();
  c.moveTo(sillX, sillY + sillH * 0.42);
  c.lineTo(sillX + sillW, sillY + sillH * 0.42);
  // Subtle under-sill shadow hatching
  for (let x = sillX + 4 * sc; x < sillX + sillW - 2 * sc; x += Math.max(4, 5.5 * sc)) {
    c.moveTo(x, sillY + sillH + 0.5 * sc);
    c.lineTo(x - 2.4 * sc, sillY + sillH + 4.0 * sc);
  }
  c.stroke();
  // Two modest corbel brackets
  c.fillStyle = dk;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.6, 0.95 * sc);
  for (const bx of [wx + ww * 0.08, wx + ww * 0.84]) {
    const bw = ww * 0.08,
      bh = 8.5 * sc;
    c.fillRect(bx, sillY + sillH, bw, bh);
    c.strokeRect(bx, sillY + sillH, bw, bh);
  }

  // Tiny settled glass splinters resting along the window sill
  for (let k = 0; k < 6; k++) {
    const sx = wx + ww * (0.12 + R(k, 92) * 0.72),
      sw = (2.6 + R(k, 93) * 4.4) * sc * fa,
      sh = (1.6 + R(k, 94) * 3.1) * sc * fa;
    if (sw < 0.8) continue;
    c.fillStyle = k % 3 === 0 ? ac2 : lk;
    c.globalAlpha = al * 0.55;
    c.beginPath();
    c.moveTo(sx - sw * 0.5, sillY);
    c.lineTo(sx + sw * 0.12, sillY - sh);
    c.lineTo(sx + sw * 0.5, sillY);
    c.closePath();
    c.fill();
    c.strokeStyle = ink;
    c.globalAlpha = al * 0.9;
    c.lineWidth = Math.max(0.35, 0.5 * sc);
    c.stroke();
  }

  c.restore();
  c.globalAlpha = 1;

  burst(
    c,
    ix,
    iy,
    a,
    p,
    ok,
    ink,
    ac,
    C.glass,
    sc,
    Math.min(w, h) * 0.48,
    PI * 1.1,
    46,
    'DEFENESTRATION',
    o.T * 0.42,
    C,
    ac2,
    lk,
  );
}

/* ---- vi. zugzwang: a tilted board, every king's move refused ---- */
const PCS = [
  [4, 2, 'K', 0],
  [4, 3, 'P', 1],
  [4, 5, 'K', 1],
  [1, 1, 'P', 0],
  [6, 6, 'P', 1],
  [2, 6, 'R', 1],
];

// Hand-etched Staunton vector pieces rendered upright above each square
function drawPiece(c, kind, wh, sx, sy, q, k, sc, ink, lk, ac, ac2, dk, alpha) {
  const s = q * 0.96,
    baseR = s * (kind === 'K' ? 0.275 : kind === 'R' ? 0.255 : 0.21),
    h = s * (kind === 'K' ? 1.12 : kind === 'R' ? 0.80 : 0.67),
    bodyFill = wh ? dk : ink,
    edgeCol = wh ? ink : dk,
    hatchCol = wh ? lk : dk;

  c.save();
  c.globalAlpha = alpha;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Soft elliptical contact shadow leaning gently lower-right
  c.save();
  c.globalAlpha = alpha * 0.34;
  c.fillStyle = dk;
  c.beginPath();
  c.ellipse(sx + baseR * 0.22, sy + baseR * 0.08 * k, baseR * 1.18, baseR * 1.18 * k, 0, 0, TAU);
  c.fill();
  c.globalAlpha = alpha * 0.22;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.35, 0.45 * sc);
  c.stroke();
  c.restore();

  const lw = Math.max(0.75, 1.15 * sc);

  // Build symmetric lathe profile path
  const path = new Path2D();
  if (kind === 'P') {
    const neckR = baseR * 0.36,
      headR = baseR * 0.48,
      yBase = sy,
      yNeck = sy - h * 0.56,
      yHead = sy - h * 0.78;
    path.moveTo(sx - baseR, yBase);
    path.quadraticCurveTo(sx, yBase + baseR * 0.46 * k, sx + baseR, yBase);
    path.lineTo(sx + baseR * 0.92, yBase - h * 0.11);
    path.quadraticCurveTo(sx + baseR * 0.72, yBase - h * 0.18, sx + baseR * 0.58, yBase - h * 0.25);
    path.quadraticCurveTo(sx + baseR * 0.44, yBase - h * 0.42, sx + neckR, yNeck);
    path.lineTo(sx + neckR * 1.38, yNeck - h * 0.06);
    path.quadraticCurveTo(sx + headR * 1.15, yHead + headR * 0.55, sx + headR, yHead);
    path.arc(sx, yHead, headR, 0, PI, true);
    path.quadraticCurveTo(sx - headR * 1.15, yHead + headR * 0.55, sx - neckR * 1.38, yNeck - h * 0.06);
    path.lineTo(sx - neckR, yNeck);
    path.quadraticCurveTo(sx - baseR * 0.44, yBase - h * 0.42, sx - baseR * 0.58, yBase - h * 0.25);
    path.quadraticCurveTo(sx - baseR * 0.72, yBase - h * 0.18, sx - baseR * 0.92, yBase - h * 0.11);
    path.closePath();
  } else if (kind === 'R') {
    const yBase = sy,
      yNeck = sy - h * 0.68,
      yTop = sy - h * 0.95,
      tw = baseR * 0.56,
      cw = baseR * 0.76,
      bw = cw * 0.28;
    path.moveTo(sx - baseR, yBase);
    path.quadraticCurveTo(sx, yBase + baseR * 0.48 * k, sx + baseR, yBase);
    path.lineTo(sx + baseR * 0.94, yBase - h * 0.12);
    path.lineTo(sx + baseR * 0.76, yBase - h * 0.22);
    path.quadraticCurveTo(sx + baseR * 0.64, yBase - h * 0.46, sx + tw, yNeck);
    path.lineTo(sx + cw, yNeck - h * 0.09);
    // Right battlement -> notches -> left battlement
    path.lineTo(sx + cw, yTop);
    path.lineTo(sx + cw - bw * 1.25, yTop);
    path.lineTo(sx + cw - bw * 1.25, yTop + h * 0.095);
    path.lineTo(sx + bw * 0.62, yTop + h * 0.095);
    path.lineTo(sx + bw * 0.62, yTop);
    path.lineTo(sx - bw * 0.62, yTop);
    path.lineTo(sx - bw * 0.62, yTop + h * 0.095);
    path.lineTo(sx - cw + bw * 1.25, yTop + h * 0.095);
    path.lineTo(sx - cw + bw * 1.25, yTop);
    path.lineTo(sx - cw, yTop);
    path.lineTo(sx - cw, yNeck - h * 0.09);
    path.lineTo(sx - tw, yNeck);
    path.quadraticCurveTo(sx - baseR * 0.64, yBase - h * 0.46, sx - baseR * 0.76, yBase - h * 0.22);
    path.lineTo(sx - baseR * 0.94, yBase - h * 0.12);
    path.closePath();
  } else {
    // King: stepped base, tapered waist, collar ring, flared tulip crown, cross finial
    const yBase = sy,
      yCol = sy - h * 0.50,
      yCr = sy - h * 0.74,
      yDome = sy - h * 0.81,
      nw = baseR * 0.37,
      cw = baseR * 0.68;
    path.moveTo(sx - baseR, yBase);
    path.quadraticCurveTo(sx, yBase + baseR * 0.48 * k, sx + baseR, yBase);
    path.lineTo(sx + baseR * 0.95, yBase - h * 0.1);
    path.lineTo(sx + baseR * 0.76, yBase - h * 0.18);
    path.lineTo(sx + baseR * 0.62, yBase - h * 0.24);
    path.quadraticCurveTo(sx + baseR * 0.45, yBase - h * 0.39, sx + nw, yCol);
    path.lineTo(sx + nw * 1.38, yCol - h * 0.045);
    path.lineTo(sx + nw * 1.05, yCol - h * 0.09);
    path.quadraticCurveTo(sx + cw * 1.04, yCr + h * 0.08, sx + cw, yCr);
    path.quadraticCurveTo(sx + cw * 0.45, yDome - h * 0.04, sx + baseR * 0.16, yDome);
    path.quadraticCurveTo(sx, yDome - h * 0.05, sx - baseR * 0.16, yDome);
    path.quadraticCurveTo(sx - cw * 0.45, yDome - h * 0.04, sx - cw, yCr);
    path.quadraticCurveTo(sx - cw * 1.04, yCr + h * 0.08, sx - nw * 1.05, yCol - h * 0.09);
    path.lineTo(sx - nw * 1.38, yCol - h * 0.045);
    path.lineTo(sx - nw, yCol);
    path.quadraticCurveTo(sx - baseR * 0.45, yBase - h * 0.39, sx - baseR * 0.62, yBase - h * 0.24);
    path.lineTo(sx - baseR * 0.76, yBase - h * 0.18);
    path.lineTo(sx - baseR * 0.95, yBase - h * 0.1);
    path.closePath();
  }

  // Subtle outer halo behind body fill so piece silhouettes separate cleanly
  c.strokeStyle = dk;
  c.lineWidth = Math.max(1.8, 2.8 * sc);
  c.stroke(path);

  // Body fill
  c.fillStyle = bodyFill;
  c.fill(path);

  // Subtle cylindrical engraving hatch along the right-hand shadow flank
  c.save();
  c.clip(path);
  c.strokeStyle = hatchCol;
  c.globalAlpha = alpha * (wh ? 0.55 : 0.42);
  c.lineWidth = Math.max(0.35, 0.46 * sc);
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const f = 0.26 + i * 0.2,
      hx0 = sx + baseR * f;
    c.moveTo(hx0, sy + baseR * 0.2);
    c.lineTo(hx0 - baseR * 0.08, sy - h * 0.9);
  }
  c.stroke();

  // Horizontal lathe collar rings
  c.strokeStyle = edgeCol;
  c.globalAlpha = alpha * (wh ? 0.78 : 0.7);
  c.lineWidth = Math.max(0.45, 0.65 * sc);
  c.beginPath();
  const rings = kind === 'K' ? [0.11, 0.21, 0.52, 0.72] : kind === 'R' ? [0.13, 0.22, 0.69] : [0.12, 0.23, 0.57];
  for (const rf of rings) {
    const ry = sy - h * rf;
    c.moveTo(sx - baseR * 1.05, ry - 0.5);
    c.quadraticCurveTo(sx, ry + baseR * 0.24 * k, sx + baseR * 1.05, ry - 0.5);
  }
  c.stroke();
  c.restore();

  // Crisp outer contour
  c.strokeStyle = ink;
  c.lineWidth = wh ? lw : Math.max(0.45, 0.62 * sc);
  c.stroke(path);

  // King cross finial
  if (kind === 'K') {
    const cy1 = sy - h * 0.81,
      cy2 = sy - h * 1.06,
      arm = baseR * 0.34,
      armY = sy - h * 0.96,
      crossCol = wh ? ac2 : ink;
    c.strokeStyle = dk;
    c.lineWidth = Math.max(1.8, 3.0 * sc);
    c.beginPath();
    c.moveTo(sx, cy1);
    c.lineTo(sx, cy2);
    c.moveTo(sx - arm, armY);
    c.lineTo(sx + arm, armY);
    c.stroke();
    c.strokeStyle = crossCol;
    c.lineWidth = Math.max(0.95, 1.55 * sc);
    c.beginPath();
    c.moveTo(sx, cy1);
    c.lineTo(sx, cy2);
    c.moveTo(sx - arm, armY);
    c.lineTo(sx + arm, armY);
    c.stroke();
  }

  // Subtle cyan glint tick on opposing pieces' collars for crisp visual hierarchy
  if (wh && kind !== 'K') {
    c.strokeStyle = ac2;
    c.globalAlpha = alpha * 0.72;
    c.lineWidth = Math.max(0.45, 0.65 * sc);
    const gy = kind === 'R' ? sy - h * 0.69 : sy - h * 0.57,
      gw = kind === 'R' ? baseR * 0.48 : baseR * 0.32;
    c.beginPath();
    c.moveTo(sx - gw, gy);
    c.quadraticCurveTo(sx - gw * 0.2, gy + baseR * 0.14 * k, sx + gw * 0.35, gy + baseR * 0.05 * k);
    c.stroke();
  }

  c.restore();
}

function chess(c, o, bx, by, Bd, rot, k) {
  const { a, ok, ink, acc, paper, sc } = o;
  if (a < 0.01) return;
  const lk = o.ink2 || ink,
    ac2 = o.acc2 || acc,
    dk = paper || o.halo || ink,
    q = Bd / 8,
    cr = Math.cos(rot),
    sr = Math.sin(rot),
    P = (u, v) => [bx + u * cr - v * sr, by + (u * sr + v * cr) * k],
    fa = sm(a * 2.2),
    lw = Math.max(0.5, 0.75 * sc),
    outerM = Bd / 2 + q * 0.42,
    depth = q * 0.44;

  // 3D beveled wooden cabinet plinth on visible front edges (dynamic for scroll rot)
  c.save();
  const outerCorners = [
    [-outerM, -outerM],
    [outerM, -outerM],
    [outerM, outerM],
    [-outerM, outerM],
  ].map(([u, v]) => P(u, v));
  c.globalAlpha = fa;
  for (let i = 0; i < 4; i++) {
    const A = outerCorners[i],
      B = outerCorners[(i + 1) % 4];
    if (B[0] >= A[0]) continue; // back-facing edge
    const isLeftFace = (A[0] + B[0]) * 0.5 < bx;
    c.fillStyle = dk;
    c.beginPath();
    c.moveTo(A[0], A[1]);
    c.lineTo(B[0], B[1]);
    c.lineTo(B[0], B[1] + depth);
    c.lineTo(A[0], A[1] + depth);
    c.closePath();
    c.fill();

    // Side engraving hatch (stronger on shadowed face)
    c.save();
    c.clip();
    c.strokeStyle = lk;
    c.globalAlpha = fa * (isLeftFace ? 0.55 : 0.28);
    c.lineWidth = Math.max(0.35, 0.48 * sc);
    const eLen = Math.hypot(B[0] - A[0], B[1] - A[1]),
      nH = Math.max(6, Math.round(eLen / (isLeftFace ? 5.2 * sc : 8.5 * sc)));
    c.beginPath();
    for (let h = 1; h < nH; h++) {
      const t = h / nH,
        hx = A[0] + (B[0] - A[0]) * t,
        hy = A[1] + (B[1] - A[1]) * t;
      c.moveTo(hx, hy);
      c.lineTo(hx, hy + depth);
    }
    c.stroke();
    // Molded bevel groove along plinth middle
    c.globalAlpha = fa * 0.52;
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.4, 0.58 * sc);
    c.beginPath();
    c.moveTo(A[0], A[1] + depth * 0.44);
    c.lineTo(B[0], B[1] + depth * 0.44);
    c.stroke();
    c.restore();

    // Crisp plinth outline
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.85, 1.35 * sc);
    c.beginPath();
    seg(c, A[0], A[1] + depth, B[0], B[1] + depth, ok, 0, 6);
    c.moveTo(A[0], A[1]);
    c.lineTo(A[0], A[1] + depth);
    c.moveTo(B[0], B[1]);
    c.lineTo(B[0], B[1] + depth);
    c.stroke();
  }

  // Top face dark paper backdrop so board floats cleanly above canvas
  c.fillStyle = dk;
  c.beginPath();
  outerCorners.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();

  // Double-beveled outer frame boxes
  c.strokeStyle = ink;
  c.lineCap = 'butt';
  const box = (m, l, al, col = ink) => {
    c.strokeStyle = col;
    c.globalAlpha = fa * al;
    c.lineWidth = l;
    c.beginPath();
    const cs = [
      [-m, -m],
      [m, -m],
      [m, m],
      [-m, m],
    ].map(([u, v]) => P(u, v));
    for (let i = 0; i < 4; i++) {
      const A = cs[i],
        B = cs[(i + 1) % 4];
      seg(c, A[0], A[1], B[0], B[1], ok, 0, 6);
    }
    c.stroke();
  };
  box(outerM, Math.max(1.1, 1.85 * sc), 1, ink);
  box(Bd / 2 + q * 0.18, lw * 0.85, 0.72, lk);
  box(Bd / 2, lw, 0.95, ink);

  // Corner miter ticks & subtle file/rank edge centering ticks
  c.strokeStyle = lk;
  c.globalAlpha = fa * 0.6;
  c.lineWidth = Math.max(0.4, 0.55 * sc);
  c.beginPath();
  for (const [su, sv] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const A = P(su * (Bd / 2 + q * 0.18), sv * (Bd / 2 + q * 0.18)),
      B = P(su * outerM, sv * outerM);
    c.moveTo(A[0], A[1]);
    c.lineTo(B[0], B[1]);
  }
  for (let i = 0; i < 8; i++) {
    const c0 = (i - 3.5) * q;
    for (const sgn of [-1, 1]) {
      const A1 = P(c0, sgn * (Bd / 2 + q * 0.04)),
        B1 = P(c0, sgn * (Bd / 2 + q * 0.13)),
        A2 = P(sgn * (Bd / 2 + q * 0.04), c0),
        B2 = P(sgn * (Bd / 2 + q * 0.13), c0);
      c.moveTo(A1[0], A1[1]);
      c.lineTo(B1[0], B1[1]);
      c.moveTo(A2[0], A2[1]);
      c.lineTo(B2[0], B2[1]);
    }
  }
  c.stroke();

  // Inner grid hairlines
  c.strokeStyle = ink;
  c.lineWidth = lw * 0.72;
  c.globalAlpha = fa * 0.36;
  c.beginPath();
  for (let i = 1; i < 8; i++) {
    const u = (i - 4) * q;
    let A = P(u, -Bd / 2),
      B = P(u, Bd / 2);
    seg(c, A[0], A[1], B[0], B[1], ok, 0, 6);
    A = P(-Bd / 2, u);
    B = P(Bd / 2, u);
    seg(c, A[0], A[1], B[0], B[1], ok, 0, 6);
  }
  c.stroke();

  // Crisp parallel copperplate burin hatching on dark squares (8 clean evenly spaced cuts)
  c.globalAlpha = 0.85;
  c.strokeStyle = lk;
  c.lineWidth = Math.max(0.42, 0.58 * sc);
  c.beginPath();
  const nLines = 8,
    pad = q * 0.05;
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      if ((i + j) % 2 === 0) continue;
      const v = sm(a * 2.3 - ((i + j) / 14) * 1.25) * nLines;
      if (v <= 0) continue;
      const u0 = (i - 4) * q,
        v0 = (j - 4) * q;
      for (let m = 1; m <= nLines; m++) {
        const f = cl(v - (m - 1), 0, 1);
        if (!f) break;
        const cc = (m / (nLines + 1)) * 2 * q;
        let x1, y1, x2, y2;
        if (cc <= q) {
          x1 = cc - pad * 0.4;
          y1 = pad;
          x2 = pad;
          y2 = cc - pad * 0.4;
        } else {
          x1 = q - pad;
          y1 = cc - q + pad * 0.4;
          x2 = cc - q + pad * 0.4;
          y2 = q - pad;
        }
        const A = P(u0 + x1, v0 + y1),
          B = P(u0 + x1 + (x2 - x1) * f, v0 + y1 + (y2 - y1) * f);
        seg(c, A[0], A[1], B[0], B[1], ok, 0, 7);
      }
    }
  }
  c.stroke();

  // Subtle highlight square border around the trapped King
  const K = PCS[0];
  const kp = sm(a * 2.4 - 1.3);
  if (kp > 0.02) {
    const ku0 = (K[0] - 4) * q + q * 0.06,
      kv0 = (K[1] - 4) * q + q * 0.06,
      kq = q * 0.88,
      kcs = [
        [ku0, kv0],
        [ku0 + kq, kv0],
        [ku0 + kq, kv0 + kq],
        [ku0, kv0 + kq],
      ].map(([u, v]) => P(u, v));
    c.strokeStyle = ac2;
    c.globalAlpha = kp * 0.65;
    c.lineWidth = Math.max(0.75, 1.05 * sc);
    c.beginPath();
    kcs.forEach(([x, y], idx) => (idx ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
  }

  // Luminous pink X marks + delicate corner ticks on refused King moves
  c.strokeStyle = acc;
  c.lineWidth = Math.max(0.95, 1.45 * sc);
  c.lineCap = 'round';
  c.globalAlpha = 1;
  c.beginPath();
  let n = 0;
  for (let di = -1; di <= 1; di++) {
    for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const i = K[0] + di,
        j = K[1] + dj;
      if (i < 0 || j < 0 || i > 7 || j > 7 || PCS.some((Z) => Z[0] === i && Z[1] === j)) continue;
      const s = sm(a * 2.6 - 1.5 - n++ * 0.055);
      if (s < 0.02) continue;
      const u = (i - 3.5) * q,
        v = (j - 3.5) * q,
        xr = q * 0.2 * s,
        M = P(u, v);
      if (!ok(M[0], M[1], q * 0.26)) continue;
      const A = P(u - xr, v - xr),
        B = P(u + xr, v + xr),
        C2 = P(u + xr, v - xr),
        D2 = P(u - xr, v + xr);
      c.moveTo(A[0], A[1]);
      c.lineTo(B[0], B[1]);
      c.moveTo(C2[0], C2[1]);
      c.lineTo(D2[0], D2[1]);
    }
  }
  c.stroke();

  // Sort pieces back-to-front by screen Y for accurate depth occlusion as board rotates
  const sorted = PCS.map(([i, j, kind, wh], m) => {
    const [sx, sy] = P((i - 3.5) * q, (j - 3.5) * q);
    return { kind, wh, m, sx, sy };
  }).sort((A, B) => A.sy - B.sy);

  for (const { kind, wh, m, sx, sy } of sorted) {
    const s = sm(a * 2.2 - 0.95 - m * 0.09);
    if (s < 0.02) continue;
    const lift = (1 - s) * q * 2.1,
      yy = sy + q * 0.08 * k - lift;
    if (!ok(sx, yy - q * 0.45, q * 0.42)) continue;
    drawPiece(c, kind, wh, sx, yy, q, k, sc, ink, lk, acc, ac2, dk, s);
  }
  c.restore();
  c.globalAlpha = 1;
}

/* ---- viii. weather: engraved cumulus and slanting rain ---- */
function cloud(c, o, cx, base, cw, ch, seed, gr) {
  const { ok, ink, acc, paper, sc } = o;
  if (gr < 0.02) return;
  const lk = o.ink2 || ink,
    ac2 = o.acc2 || acc,
    dk = paper || o.halo,
    baseA = c.globalAlpha;
  cw *= gr;
  ch *= gr;

  // Main upper crown lobes + slightly offset secondary inner puffs for cumulus depth
  const m = 5 + Math.floor(R(seed, 1) * 3),
    bs = [];
  for (let j = 0; j < m; j++) {
    const u = (j + 0.5) / m,
      r = ch * (0.34 + 0.56 * Math.sin(PI * u) * (0.76 + 0.34 * R(seed, j + 2)));
    bs.push({ x: cx + (u - 0.5) * cw * 0.96, y: base - r * 0.44 - ch * 0.05 * Math.sin(PI * u), r });
  }
  const top = (x) => {
    let y = base;
    for (const b of bs) {
      const d = x - b.x;
      if (d > -b.r && d < b.r) {
        const t = b.y - Math.sqrt(b.r * b.r - d * d);
        if (t < y) y = t;
      }
    }
    return y;
  };

  // Gently undulating cloud base rather than a ruler-flat cut
  const xa = bs[0].x - bs[0].r,
    xb = bs[m - 1].x + bs[m - 1].r,
    bot = (x) => {
      const u = cl((x - xa) / Math.max(1, xb - xa), 0, 1),
        wave = Math.sin(u * PI * 3 + seed) * ch * 0.032 + Math.sin(u * PI * 5 + seed * 2) * ch * 0.015;
      return base + wave * Math.sin(u * PI);
    };

  const st = Math.max(2, (xb - xa) / 140),
    pts = [];
  for (let x = xa; x < xb; x += st) pts.push([x, top(x)]);
  pts.push([xb, bot(xb)]);

  const shape = new Path2D();
  shape.moveTo(xa, bot(xa));
  for (const [x, y] of pts) shape.lineTo(x, y);
  for (let x = xb; x >= xa; x -= Math.max(6, (xb - xa) / 40)) shape.lineTo(x, bot(x));
  shape.closePath();

  c.save();
  if (dk) {
    c.fillStyle = dk;
    c.fill(shape);
  }

  // Sculpted woodcut shading inside cloud silhouette
  c.save();
  c.clip(shape);

  // 1. Undulating lower strata hatching (denser near base, feathering upward)
  c.strokeStyle = dk ? lk : acc;
  c.lineCap = 'round';
  const hs = Math.max(2.6, 3.2 * sc);
  for (let y = base - ch * 0.56, row = 0; y < base + ch * 0.08; y += hs, row++) {
    const f = cl((y - (base - ch * 0.56)) / (ch * 0.56), 0, 1);
    c.globalAlpha = baseA * (0.12 + f * 0.72);
    c.lineWidth = Math.max(0.35, (0.36 + f * 0.34) * sc);
    c.beginPath();
    // Break upper strata into organic horizontal wisps; full sweep near belly
    const segs = f > 0.58 ? 1 : 4 + (row % 3);
    for (let s = 0; s < segs; s++) {
      const u0 = segs === 1 ? 0 : s / segs + R(row, s + seed * 10) * 0.08,
        u1 = segs === 1 ? 1 : u0 + (0.45 + 0.35 * f) / segs,
        sx0 = xa + (xb - xa) * u0,
        sx1 = xa + (xb - xa) * Math.min(1, u1);
      seg(c, sx0, y + Math.sin(row * 1.1) * 0.6, sx1, y, ok, 0, 12);
    }
    c.stroke();
  }

  // 2. Curved crescent volume hatching hugging the right & lower-right side of each billow
  c.strokeStyle = dk ? ink : acc;
  c.lineWidth = Math.max(0.35, 0.48 * sc);
  for (let j = 0; j < m; j++) {
    const b = bs[j];
    for (let ring = 0; ring < 3; ring++) {
      const rr = b.r * (0.91 - ring * 0.095);
      c.globalAlpha = baseA * (0.28 - ring * 0.07);
      c.beginPath();
      let pen = 0;
      for (let i = 0; i <= 18; i++) {
        const an = PI * (-0.18 + (i / 18) * 0.7),
          px = b.x + Math.cos(an) * rr,
          py = b.y + Math.sin(an) * rr;
        if (py < bot(px) - 1 && ok(px, py)) {
          pen ? c.lineTo(px, py) : c.moveTo(px, py);
          pen = 1;
        } else pen = 0;
      }
      c.stroke();
    }
  }
  c.restore();

  // Crisp calligraphic top billow outline (heavier sunlit crowns)
  c.lineCap = 'round';
  c.globalAlpha = baseA;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.9, 1.45 * sc);
  c.beginPath();
  let pen = 0;
  for (const [x, y] of pts) {
    if (y < bot(x) - 1.5 && ok(x, y)) {
      pen ? c.lineTo(x, y) : c.moveTo(x, y);
      pen = 1;
    } else pen = 0;
  }
  c.stroke();

  // Delicate luminous cyan rim tucked inside the sunlit upper-left crowns
  c.strokeStyle = ac2;
  c.globalAlpha = baseA * 0.56;
  c.lineWidth = Math.max(0.55, 0.78 * sc);
  c.beginPath();
  for (let j = 0; j < m; j++) {
    const b = bs[j];
    if (b.r < ch * 0.48) continue;
    pen = 0;
    for (let i = 0; i <= 12; i++) {
      const an = PI * (1.08 + (i / 12) * 0.34),
        px = b.x + Math.cos(an) * b.r * 0.93,
        py = b.y + Math.sin(an) * b.r * 0.93;
      if (Math.abs(py - top(px)) < ch * 0.14 && ok(px, py)) {
        pen ? c.lineTo(px, py) : c.moveTo(px, py);
        pen = 1;
      } else pen = 0;
    }
  }
  c.stroke();

  // Overlapping interior cauliflower billow tuck-lines
  c.strokeStyle = ink;
  c.globalAlpha = baseA * 0.78;
  c.lineWidth = Math.max(0.5, 0.78 * sc);
  c.beginPath();
  for (let j = 1; j < m; j++) {
    const b = bs[j];
    pen = 0;
    for (let i = 0; i <= 16; i++) {
      const an = PI * (0.98 + (i / 16) * 0.38),
        x = b.x + Math.cos(an) * b.r * 0.95,
        y = b.y + Math.sin(an) * b.r * 0.95;
      if (y > top(x) + 2 && y < bot(x) - 3 && ok(x, y)) {
        pen ? c.lineTo(x, y) : c.moveTo(x, y);
        pen = 1;
      } else pen = 0;
    }
  }
  c.stroke();

  // Undulating soft belly line
  c.globalAlpha = baseA * 0.55;
  c.strokeStyle = lk;
  c.lineWidth = Math.max(0.42, 0.58 * sc);
  c.beginPath();
  trace(
    c,
    36,
    (u) => {
      const x = xa + bs[0].r * 0.35 + (xb - xa - bs[0].r * 0.35 - bs[m - 1].r * 0.35) * u;
      return [x, bot(x)];
    },
    ok,
    0,
  );
  c.stroke();
  c.restore();
}

function rain(c, o, x0, x1, y0, y1, n, seed, sl) {
  const { a, p, ok, ink, acc, sc, S } = o,
    lk = o.ink2 || ink,
    ac2 = o.acc2 || acc,
    H = y1 - y0;
  if (H < 10) return;

  const L = Math.max(8, S * 0.095),
    fall = p * S * 2.4,
    pBack = new Path2D(),
    pMid = new Path2D(),
    pPink = new Path2D(),
    pCyan = new Path2D(),
    total = Math.round(n * 1.45);

  for (let i = 0; i < total; i++) {
    if (R(i, seed) > a * 1.12) continue;
    const z = R(i, seed + 6),
      isBack = z < 0.44,
      speed = isBack ? 0.65 + 0.35 * R(i, seed + 1) : 0.88 + 0.52 * R(i, seed + 1),
      yy = (R(i, seed + 2) * H + fall * speed) % H,
      y = y0 + yy,
      x = x0 + R(i, seed + 3) * (x1 - x0) + yy * sl,
      l =
        L *
        (isBack ? 0.55 + 0.45 * R(i, seed + 4) : 0.78 + 0.92 * R(i, seed + 4)) *
        cl(yy / (H * 0.09), 0, 1) *
        cl((H - yy) / (H * 0.07), 0, 1);
    if (l < 1.5 || !ok(x, y, 1) || !ok(x - sl * l, y - l, 1)) continue;
    const spk = R(i, seed + 5),
      P = isBack ? pBack : spk < 0.08 ? pPink : spk < 0.17 ? pCyan : pMid;
    P.moveTo(x, y);
    P.lineTo(x - sl * l, y - l);
  }

  c.save();
  c.lineCap = 'round';
  // Distant fine lavender rain sheet
  c.globalAlpha = 0.32;
  c.lineWidth = Math.max(0.35, 0.48 * sc);
  c.strokeStyle = lk;
  c.stroke(pBack);

  // Mid white etched drops
  c.globalAlpha = 0.84;
  c.lineWidth = Math.max(0.5, 0.8 * sc);
  c.strokeStyle = ink;
  c.stroke(pMid);

  // Luminous pink & cyan foreground glints
  c.globalAlpha = 0.92;
  c.lineWidth = Math.max(0.65, 1.0 * sc);
  c.strokeStyle = acc;
  c.stroke(pPink);
  c.strokeStyle = ac2;
  c.stroke(pCyan);

  // Soft water-plane ripples with secondary inner ring + tiny splash crowns
  const rippleN = 9;
  for (let k = 0; k < rippleN; k++) {
    const ph = (p * 1.55 + R(k, seed + 9)) % 1,
      rx = x0 + R(k, seed + 10) * (x1 - x0) + H * sl,
      r = (2.5 + ph * 14.5) * sc,
      fade = (1 - ph) * sm(a * 2);
    if (!ok(rx, y1, r)) continue;
    c.strokeStyle = k % 4 === 0 ? ac2 : k % 5 === 0 ? acc : ink;
    c.lineWidth = Math.max(0.45, 0.72 * sc);
    c.globalAlpha = fade * 0.72;
    c.beginPath();
    c.ellipse(rx, y1, r, r * 0.27, 0, 0, TAU);
    c.stroke();
    if (ph > 0.22) {
      c.strokeStyle = lk;
      c.lineWidth = Math.max(0.35, 0.46 * sc);
      c.globalAlpha = fade * 0.42;
      c.beginPath();
      c.ellipse(rx, y1, r * 0.56, r * 0.56 * 0.27, 0, 0, TAU);
      c.stroke();
    }
    // Delicate splash droplets right as a fresh drop hits the surface
    if (ph < 0.34) {
      const sp = ph / 0.34,
        dh = Math.sin(sp * PI) * 7.5 * sc;
      c.fillStyle = k % 3 === 0 ? ac2 : ink;
      c.globalAlpha = (1 - sp) * 0.85 * sm(a * 2);
      for (const sd of [-1, 1]) {
        const dx = rx + sd * (1.8 + sp * 5.2) * sc,
          dy = y1 - dh * (0.7 + 0.3 * R(k, sd + 15));
        c.beginPath();
        c.arc(dx, dy, Math.max(0.6, 0.9 * sc), 0, TAU);
        c.fill();
      }
    }
  }
  c.restore();
  c.globalAlpha = 1;
}

function weather(c, o) {
  const { w, h, cy, S, a, p, sc } = o;
  if (a < 0.01) return;
  const dr = (p - (o.i ?? 7)) * S,
    gr = 0.6 + 0.4 * sm(a * 1.4),
    ga = sm(a * 2);
  const CL = [
    [w * 0.75 + dr * 0.35, cy - S * 0.42, Math.min(w * 0.42, S * 2.5), Math.min(S * 0.5, w * 0.12), 3],
    [w * 0.47 + dr * 0.55, cy - S * 1.22, Math.min(w * 0.26, S * 1.5), Math.min(S * 0.3, w * 0.075), 5],
    [w * 0.99 + dr * 0.22, cy - S * 1.02, Math.min(w * 0.3, S * 1.8), Math.min(S * 0.4, w * 0.09), 7],
  ];
  const yb = Math.min(h - 40, cy + S * 2.02);
  for (const j of [0, 2]) {
    const [x, b, cw] = CL[j];
    rain(c, o, x - cw * 0.4 * gr, x + cw * 0.4 * gr, b, yb, Math.round(cw / (4.2 * sc)), 400 + j * 20, 0.16);
  }
  c.globalAlpha = ga;
  // Render far/small clouds first, large foreground cloud last
  for (const j of [1, 2, 0]) {
    const [x, b, cw, ch, sd] = CL[j];
    cloud(c, o, x, b, cw, ch, sd, gr * ga);
  }
  c.globalAlpha = 1;
}

register('worm', {
  id: 'swarm',
  label: 'Murmuration',
  draw: (c, O) =>
    swarm(
      c,
      O.w * 0.6,
      O.cy,
      O.w * 0.56,
      O.S * 1.45,
      O.a,
      O.p,
      O.ok,
      O.ink,
      O.acc,
      Math.round(260 + O.w * 0.22),
      O.sc,
      O.ink2,
      O.acc2,
      O.paper || O.halo,
    ),
});
register('defenestration', { id: 'window', label: 'Window', draw: (c, O) => defen(c, O) });

register('zugzwang', {
  id: 'board',
  label: 'Tilted board',
  draw: (c, O) => {
    const Bd = Math.min(O.S * 1.95, O.w * 0.36, O.h * 0.6);
    chess(c, O, O.w - O.g * 0.6 - Bd * 0.76, O.cy + O.S * 0.1, Bd, 0.62 + (O.p - O.i) * 0.12, 0.56);
  },
});

register('weather', { id: 'clouds', label: 'Cumulus and rain', draw: (c, O) => weather(c, O) });

export { PI, TAU, R, cl, sm, SYM, MONO, trace, seg, cloud, rain, register };
