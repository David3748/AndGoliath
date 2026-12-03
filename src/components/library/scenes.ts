// Overlay layer: what the paintings can't do — snow, re-entry burns, the swarm,
// sparks, captions. Everything that must line up with a painting reads paintSpec.
import {
  G, Scene, IVORY, clamp, smooth, lerp, mod, set, dust,
} from './engine';
import { ANNA, RAIN, ELAH, toPx } from './paintSpec';

const TAU = Math.PI * 2;
const mono = (px: number) => `${px}px ui-monospace, SFMono-Regular, Menlo, monospace`;
const serif = (px: number) => `italic 400 ${px}px "Crimson Text", Georgia, serif`;
const P = (g: G, x: number, y: number) => toPx(g.W, g.H, x, y);
const aspect = (g: G) => g.W / g.H;
const off = (g: G, i: number) => set(g, i, g.x[i], g.y[i], 1, 0, IVORY[0], IVORY[1], IVORY[2]);

function caption(g: G, text: string, x: number, y: number, alpha: number, font: string, color = '236,228,214', spacing = 0) {
  if (alpha <= 0.01) return;
  const { ctx } = g;
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (spacing) (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = `rgba(${color},${alpha})`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function glow(g: G, x: number, y: number, r: number, color: string, alpha: number) {
  if (alpha <= 0.002 || r <= 0) return;
  const { ctx } = g;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${color},${alpha})`);
  grad.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ─── Prologue: motes, then embers as the gold leaf burns ─────────────────────
const prologue: Scene = {
  id: 'prologue', duration: 14, trail: 0.5, streak: 0.8,
  assign(g, t) {
    const burn = smooth(10, 13.5, t);
    const [ax, ay] = P(g, 0, 0.02);
    const R = 0.28 * g.H;
    for (let i = 0; i < g.N; i++) {
      if (i % 3) { dust(g, i, t, 0.8); g.tr[i] = 179; g.tg[i] = 157; g.tb[i] = 255; continue; }
      // embers: born on the glyph as it burns, lifting and drifting right
      const born = 10 + g.r1[i] * 3.5;
      const age = t - born;
      if (age < 0) { off(g, i); continue; }
      const sx = ax + (g.r2[i] - 0.5) * R * 1.4, sy = ay + (g.r3[i] - 0.5) * R * 1.6;
      const x = sx + age * (14 + 30 * g.r4[i]) + Math.sin(age * 3 + g.r1[i] * 9) * 6;
      const y = sy - age * (30 + 60 * g.r3[i]);
      const life = Math.max(0, 1 - age / (1.4 + g.r2[i] * 2));
      set(g, i, x, y, 1 + g.r4[i], 0.9 * life * burn + 0.0001, 255, lerp(235, 121, 1 - life), lerp(245, 198, 1 - life));
    }
  },
  front(g, t) {
    const a = smooth(1.5, 4, t) * (1 - smooth(9, 11.5, t)) * 0.5;
    caption(g, 'DVOŘÁK · SYMPHONY NO. 9 · LARGO', g.cx, g.H - 64, a, mono(10), '143,156,203', 3);
  },
};

// ─── Anna Karenina: the blizzard, lit by the headlamp ────────────────────────
const anna: Scene = {
  id: 'anna', title: 'Anna Karenina', author: 'Leo Tolstoy · 1878',
  duration: 24, trail: 0.3, streak: 1.1,
  assign(g, t) {
    const { W, H, N } = g;
    const lamp = ANNA.lamp(t);
    const [lx, ly] = P(g, lamp.x, lamp.y);
    const R = lamp.r * H;
    const after = t > 19.25;
    const near = smooth(8, 18.8, t);
    for (let i = 0; i < N; i++) {
      const r1 = g.r1[i], r2 = g.r2[i], d = g.r3[i];
      const sx = mod(r1 * W * 1.3 + (40 + 70 * d) * t + Math.sin(t * 0.9 + g.r4[i] * 9) * 18, W * 1.3) - W * 0.15;
      const sy = mod(r2 * (H + 40) + (26 + 80 * d) * t, H + 40) - 20;
      const dist = Math.hypot(sx - lx, sy - ly);
      const lit = after ? 0 : Math.exp(-dist / (R * 6 + 70)) * near;
      const a = ((0.12 + 0.4 * d) * smooth(0, 2.5, t) + lit * 0.8) * (after ? 0.2 : 1);
      set(g, i, sx, sy, 0.7 + d * 2.1, a, lerp(205, 255, lit), lerp(218, 238, lit), lerp(240, 205, lit));
    }
  },
};

// ─── Red Rising: the Iron Rain ───────────────────────────────────────────────
interface Drop { t0: number; dur: number; x0: number; y0: number; x1: number; y1: number; d: number }
const rr = (k: number, salt: number) => { const v = Math.sin(k * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); };
const DROPS = 132;
const dropCache = { key: '', list: [] as Drop[] };
const drops = (g: G): Drop[] => {
  const key = `${g.W}x${g.H}`;
  if (dropCache.key === key) return dropCache.list;
  const out: Drop[] = [];
  const half = aspect(g) / 2;
  for (let k = 0; k < DROPS; k++) {
    const s = k % 3, d = rr(k, 1);
    const t0 = [2, 5.4, 8.8, 12.2][k % 4] + rr(k, 2) * 3.2 + (k % 4 ? rr(k, 5) * 0.6 : 0);
    const sh = RAIN.ship(s, t0);
    const x0 = sh.x + (rr(k, 3) - 0.4) * sh.len * 0.85;
    const y0 = sh.y - 0.012;
    let yl = lerp(-0.265, -0.36, d);
    let x1 = x0 + (y0 - yl) * 0.3;
    if (x1 > half - 0.02) x1 -= half * 0.9;
    yl = Math.min(yl, RAIN.ground(x1) - 0.025);
    const [px0, py0] = P(g, x0, y0), [px1, py1] = P(g, x1, yl);
    out.push({ t0, dur: 2.0 + (1 - d) * 0.9, x0: px0, y0: py0, x1: px1, y1: py1, d });
  }
  dropCache.key = key; dropCache.list = out;
  return out;
};
const fall = (u: number) => {
  if (u <= 0) return 0;
  if (u < 0.88) return 0.95 * Math.pow(u / 0.88, 1.25);
  const v = clamp((u - 0.88) / 0.12);
  return 0.95 + 0.05 * (1 - (1 - v) * (1 - v));
};
const dropAt = (q: Drop, t: number) => {
  const u = (t - q.t0) / q.dur, f = fall(u);
  return { x: lerp(q.x0, q.x1, f), y: lerp(q.y0, q.y1, f), u };
};

const ironRain: Scene = {
  id: 'red-rising', title: 'Red Rising', author: 'Pierce Brown · 2014',
  duration: 24, trail: 0, streak: 0,
  assign(g, t) {
    const { W, N } = g;
    const D = drops(g);
    const L = Math.max(6, Math.floor((N * 0.84) / DROPS) - 1);
    const per = L + 1;
    for (let i = 0; i < N; i++) {
      const k = Math.floor(i / per);
      if (k < DROPS) {
        const q = D[k], j = i % per;
        const head = dropAt(q, t);
        if (j === 0) {
          set(g, i, head.x, head.y, 2.2 + q.d * 1.8, head.u < 0 || head.u >= 1 ? 0 : 1, 255, 246, 225);
          continue;
        }
        // sparks shed from the burn
        const v = j / L, lag = v * 0.9;
        const p = dropAt(q, t - lag);
        const heat = 1 - smooth(0.8, 0.93, head.u);
        const side = (rr(i, 7) - 0.5) * 2, spread = lag * (14 + 30 * rr(i, 8)) * (0.6 + q.d);
        const a = p.u <= 0 ? 0 : Math.pow(1 - v, 1.3) * 0.7 * heat;
        set(g, i, p.x + side * spread, p.y - lag * 6 + rr(i, 9) * spread * 0.4, 0.9 + q.d * 0.6, a, 255, lerp(210, 80, v), lerp(140, 30, v));
        continue;
      }
      // embers lifting off the plain
      const x = g.r1[i] * W + Math.sin(t * 0.6 + g.r3[i] * 10) * 12;
      const [, gy] = P(g, 0, RAIN.ground((x - g.cx) / g.H));
      const y = gy + 40 - mod(g.r2[i] * 300 + t * (10 + g.r3[i] * 18), 300);
      set(g, i, x, y, 0.9, 0.28 * g.r3[i] * smooth(0, 3, t), 255, 120, 50);
    }
  },
  front(g, t, fade) {
    const { ctx } = g;
    for (const q of drops(g)) {
      const u = (t - q.t0) / q.dur;
      if (u <= 0) continue;
      const p = dropAt(q, t);
      if (u < 1) {
        const heat = 1 - smooth(0.8, 0.93, u);
        if (heat > 0.01) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          let prev = p;
          const M = 16;
          for (let m = 1; m <= M; m++) {
            const pm = dropAt(q, t - m * 0.045);
            if (pm.u <= 0) break;
            const v = m / M;
            ctx.strokeStyle = `rgba(255,${Math.round(lerp(235, 70, v))},${Math.round(lerp(190, 20, v))},${(Math.pow(1 - v, 1.5) * 0.75 * heat * fade).toFixed(3)})`;
            ctx.lineWidth = (3.2 + q.d * 3.5) * (1 - v * 0.8);
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(pm.x, pm.y); ctx.stroke();
            prev = pm;
          }
          ctx.globalCompositeOperation = 'source-over';
        }
        glow(g, p.x, p.y, 8 + q.d * 9, '255,190,120', 0.4 * heat * fade);
        const k = smooth(0.86, 0.9, u) * (1 - smooth(0.93, 1, u));
        if (k > 0.01) {
          glow(g, p.x, p.y + 4, 4 + q.d * 5, '200,225,255', 0.7 * k * fade);
          ctx.strokeStyle = `rgba(210,230,255,${0.5 * k * fade})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y + 2); ctx.lineTo(p.x, p.y + 10 + q.d * 10); ctx.stroke();
        }
      } else {
        const sc = 0.7 + q.d * 0.9;
        const a = Math.min(1, (u - 1) * 3) * fade;
        ctx.fillStyle = `rgba(255,206,120,${0.85 * a})`;
        ctx.fillRect(p.x - 0.8 * sc, p.y - 7 * sc, 1.6 * sc, 5.2 * sc);
        ctx.fillRect(p.x - 0.75 * sc, p.y - 9 * sc, 1.5 * sc, 1.5 * sc);
        ctx.fillStyle = `rgba(255,206,120,${0.6 * a})`;
        ctx.fillRect(p.x - 1.2 * sc, p.y - 2 * sc, 0.9 * sc, 2 * sc);
        ctx.fillRect(p.x + 0.3 * sc, p.y - 2 * sc, 0.9 * sc, 2 * sc);
        glow(g, p.x, p.y - 4 * sc, 7 * sc, '255,190,110', 0.18 * a);
      }
    }
    caption(g, 'THE IRON RAIN', g.cx, g.H * 0.93, smooth(3, 5, t) * (1 - smooth(10, 12, t)) * fade * 0.5, mono(10), '255,200,150', 4);
  },
};

// ─── East of Eden: pollen at golden hour, fireflies at dusk ──────────────────
const eden: Scene = {
  id: 'eden', title: 'East of Eden', author: 'John Steinbeck · 1952',
  duration: 28, trail: 0.4, streak: 0.4,
  assign(g, t) {
    const { W, H, N } = g;
    const dusk = smooth(10, 14, t);
    for (let i = 0; i < N; i++) {
      if (i % 4) { off(g, i); continue; }
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i], r4 = g.r4[i];
      const x = mod(r1 * W + t * (6 + 10 * r3) + Math.sin(t * 0.4 + r4 * 20) * 20, W);
      const y = H * (0.5 + 0.5 * r2) + Math.sin(t * 0.7 + r1 * 30) * 14;
      if (r4 < 0.35) {
        // fireflies: blink in the dusk, low over the fields
        const blink = Math.pow(Math.max(0, Math.sin(t * (1.2 + r3) + r1 * 50)), 6);
        set(g, i, x, H * (0.68 + 0.3 * r2) + Math.sin(t + r3 * 9) * 8, 1.6, blink * dusk * 0.9, 220, 255, 130);
      } else {
        set(g, i, x, y, 0.9 + r3, (0.12 + 0.25 * r3) * (1 - dusk) * smooth(0, 2, t), 255, 214, 150);
      }
    }
  },
  front(g, t, fade) {
    const [x, y] = P(g, 0, 0.005);
    caption(g, 'timshel', x, y, smooth(18, 20.5, t) * fade * 0.85, serif(Math.max(20, g.H * 0.034)));
    caption(g, 'THOU MAYEST', x, y + Math.max(26, g.H * 0.045), smooth(20, 22.5, t) * fade * 0.5, mono(10), '236,228,214', 4);
  },
};

// ─── Worm: the swarm ─────────────────────────────────────────────────────────
const SKITTER = { x: 0.18, y: -0.28, h: 0.26 };
const worm: Scene = {
  id: 'worm', title: 'Worm', author: 'Wildbow · 2011',
  duration: 22, trail: 0.15, streak: 0.5, blend: 'source-over',
  assign(g, t) {
    const { N, H } = g;
    const [hx, hy] = P(g, SKITTER.x, SKITTER.y + SKITTER.h * 0.7);
    const gather = smooth(1, 7, t);
    const ring = smooth(8, 12, t) * (1 - smooth(16.5, 19.5, t));
    const leave = smooth(17, 22, t);
    for (let i = 0; i < N; i++) {
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i];
      const om = (0.8 + r2 * 2.2) * (r3 > 0.5 ? 1 : -1);
      const ang = r2 * TAU + om * t;
      // close orbit around her
      const rad = H * (0.03 + 0.16 * Math.pow(r1, 0.7)) * (1 + 0.12 * Math.sin(t * 2 + r3 * 9));
      let x = hx + Math.cos(ang) * rad + (Math.random() - 0.5) * 1.5;
      let y = hy + Math.sin(ang) * rad * 0.6 + (Math.random() - 0.5) * 1.5;
      // a vast slow spiral over the city
      const sa = r1 * TAU * 3 + t * 0.35 * (r3 > 0.3 ? 1 : -1);
      const sr = H * (0.12 + 0.42 * r2);
      const rx = g.cx + H * 0.05 + Math.cos(sa) * sr * 1.5, ry = g.H * 0.32 + Math.sin(sa) * sr * 0.42;
      x = lerp(x, rx, ring); y = lerp(y, ry, ring);
      // scattering into the rain at the end
      x += (r1 - 0.5) * g.W * 1.2 * leave * leave; y -= r2 * H * 0.6 * leave * leave;
      // start scattered across the rooftops
      const sx = r1 * g.W, sy = g.H * (0.55 + 0.45 * r3);
      set(g, i, lerp(sx, x, gather), lerp(sy, y, gather), 1.1 + r3 * 0.8,
        (0.75 * smooth(0, 2, t)) * (1 - leave * 0.8), 14, 14, 18);
    }
  },
};

// ─── The Wheel of Time: wind-borne sparks, then motes circling the rim ───────
const wheel: Scene = {
  id: 'wheel', title: 'The Wheel of Time', author: 'Robert Jordan · 1990',
  duration: 24, trail: 0.45, streak: 1.4,
  assign(g, t) {
    const { W, H, N } = g;
    const [wx0, wy0] = P(g, 0, 0.12);
    const R = 0.33 * H;
    for (let i = 0; i < N; i++) {
      if (i % 3) { off(g, i); continue; }
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i], r4 = g.r4[i];
      const v = 140 + r3 * 260;
      const wx = mod(r1 * (W + 120) + v * t, W + 120) - 60;
      const wy = H * (0.2 + 0.75 * r2) + Math.sin(wx * 0.004 + r4 * 6 + t * 0.6) * 46;
      const ang = r1 * TAU + t * 0.16, rr2 = R * (1 + (r2 - 0.5) * 0.12);
      const w = smooth(10 + r1 * 3, 14 + r1 * 3, t);
      set(g, i, lerp(wx, wx0 + Math.cos(ang) * rr2, w), lerp(wy, wy0 + Math.sin(ang) * rr2, w),
        lerp(1, 1.3, w), lerp(0.3 * smooth(0, 2, t), 0.55, w), lerp(220, 255, w), lerp(230, 225, w), lerp(240, 170, w));
    }
  },
};

// ─── Ender's Game ────────────────────────────────────────────────────────────
const ender: Scene = {
  id: 'ender', title: "Ender's Game", author: 'Orson Scott Card · 1985',
  duration: 22, trail: 0.4, streak: 0.8,
  assign(g, t) {
    for (let i = 0; i < g.N; i++) {
      if (i % 8) { off(g, i); continue; }
      dust(g, i, t, 0.9);
      g.tr[i] = 170; g.tg[i] = 205; g.tb[i] = 255;
    }
  },
  front(g, t, fade) {
    caption(g, "THE ENEMY'S GATE IS DOWN", g.cx, g.H * 0.92,
      smooth(12.5, 14.5, t) * (1 - smooth(19, 20.5, t)) * fade * 0.6, mono(10), '170,205,255', 4);
  },
};

// ─── HPMOR: silver light pouring out of the Patronus ─────────────────────────
const hpmor: Scene = {
  id: 'hpmor', title: 'Harry Potter and the Methods of Rationality', author: 'Eliezer Yudkowsky · 2010',
  duration: 24, trail: 0.45, streak: 1.2,
  assign(g, t) {
    const { N, H } = g;
    const [px, py] = P(g, 0, 0.0);
    const on = smooth(8, 11, t) * (1 - smooth(20, 23.5, t));
    for (let i = 0; i < N; i++) {
      if (i % 2) { off(g, i); continue; }
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i];
      const period = 2.5 + r3 * 2;
      const age = mod(t + r1 * period, period) / period;
      const ang = r2 * TAU;
      const dist = H * (0.05 + age * (0.5 + r3 * 0.6));
      const x = px + Math.cos(ang) * dist * 1.3, y = py + Math.sin(ang) * dist * 0.9 - age * 30;
      set(g, i, x, y, 1 + r3, on * (1 - age) * 0.8, 225, 235, 255);
    }
  },
};

// ─── Epilogue: the stone, the fall, and the ampersand again ──────────────────
const epilogue: Scene = {
  id: 'epilogue', duration: 22, trail: 0.55, streak: 1.3, hold: true,
  assign(g, t) {
    const { N, H } = g;
    const a = aspect(g);
    const st = ELAH.stone(t, a);
    const [tx, ty] = P(g, st.target.x, st.target.y);
    const gol = ELAH.goliath(a);
    const [fx, fy] = P(g, gol.x, gol.y);
    const amp = smooth(14, 16, t);
    for (let i = 0; i < N; i++) {
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i];
      const m = i % 6;
      if (m === 0) {
        // the stone's trail: points lagging along its path
        const lag = r1 * 0.35;
        const s = ELAH.stone(Math.max(0, t - lag), a);
        const [sx, sy] = P(g, s.x, s.y);
        const flying = t > ELAH.release && t - lag < ELAH.hit;
        set(g, i, sx + (r2 - 0.5) * 3, sy + (r3 - 0.5) * 3, 1.4 * (1 - r1), flying ? (1 - r1) * 0.9 : 0, 255, 236, 200);
      } else if (m === 1 && t > ELAH.hit && t < 12) {
        // impact: a spray of light from his brow
        const e = 1 - Math.exp(-(t - ELAH.hit) * 3);
        const ang = r2 * TAU, d = H * (0.03 + 0.2 * Math.sqrt(r1));
        set(g, i, tx + Math.cos(ang) * d * e, ty + Math.sin(ang) * d * e + 30 * e * e * r3, 1.2, 0.9 * Math.exp(-(t - ELAH.hit) * 1.2), 255, 236, 200);
      } else if (m === 2 && t > 10 && t < 13.5) {
        // dust as the giant lands
        const age = t - 10;
        const ang = Math.PI + r2 * Math.PI;
        const d = H * (0.02 + 0.3 * r1) * (1 - Math.exp(-age * 1.5));
        set(g, i, fx + H * 0.25 + Math.cos(ang) * d * 1.6, fy + Math.sin(ang) * d * 0.4, 1.5, 0.35 * (1 - smooth(11, 13.5, t)), 210, 180, 140);
      } else if (m === 3) {
        // embers drifting up around the returning ampersand
        const [ax, ay] = P(g, 0, 0.02);
        const x = ax + (r1 - 0.5) * H * 0.8 + Math.sin(t * 0.5 + r3 * 9) * 10;
        const y = ay + H * 0.35 - mod(r2 * H * 0.8 + t * (8 + 14 * r3), H * 0.8);
        set(g, i, x, y, 0.9 + r3, 0.4 * r3 * amp, 179, 157, 255);
      } else {
        off(g, i);
      }
    }
  },
  front(g, t) {
    const a = aspect(g);
    const st = ELAH.stone(t, a);
    if (st.visible && t > ELAH.release) {
      const [sx, sy] = P(g, st.x, st.y);
      glow(g, sx, sy, 22, '255,240,215', 0.5);
    }
    const [x, y] = P(g, 0, -0.33);
    caption(g, 'Goliath', x, y, smooth(16, 18.5, t) * 0.8, serif(Math.max(22, g.H * 0.04)), '248,248,242');
  },
};

export const SCENES: Scene[] = [prologue, anna, ironRain, eden, worm, wheel, ender, hpmor, epilogue];

export const STARTS = SCENES.reduce<number[]>((acc, s, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + SCENES[i - 1].duration);
  return acc;
}, []);
export const TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].duration;

export const sceneAt = (t: number) => {
  let i = SCENES.length - 1;
  while (i > 0 && t < STARTS[i]) i--;
  return i;
};
