// Overlay layer: what the paintings can't do — snow, re-entry burns, the swarm,
// sparks, captions. Everything that must line up with a painting reads paintSpec.
import {
  G, Scene, IVORY, clamp, smooth, lerp, mod, set, dust,
} from './engine';
import { ANNA, RAIN, ELAH, HPMOR, toPx } from './paintSpec';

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
  id: 'anna', title: 'Anna Karenina', author: 'Leo Tolstoy · 1878', accent: '#ffa45e',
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
  id: 'red-rising', title: 'Red Rising', author: 'Pierce Brown · 2014', accent: '#ff5a36',
  box: { text: 'The Iron Rain', from: 3.4, to: 11 },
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
  },
};

// ─── East of Eden: pollen at golden hour, fireflies at dusk ──────────────────
const eden: Scene = {
  id: 'eden', title: 'East of Eden', author: 'John Steinbeck · 1952', accent: '#ffc864',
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
// The swarm lives in the shader's world and is projected through the same shot cameras
// (mirror of wCam in shaders/worm.ts), so it sits on her in every shot and across cuts.
type V3 = [number, number, number];
const WORM_F: V3 = [0.4, 0, 3];
const wss = (a: number, b: number, x: number) => { const u = Math.min(Math.max((x - a) / (b - a), 0), 1); return u * u * (3 - 2 * u); };
const v3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const vadd = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const nrm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function wormCam(t: number) {
  let ro: V3, ta: V3, fl: number, shot: number;
  if (t < 5) {
    ro = v3([-150, -34.6, 100], [-139, -34.3, 100], t / 5); ta = [40, -21, 97]; fl = 1.3; shot = 0;
  } else if (t < 11) {
    const u = lerp((t - 5) / 6, wss(5, 11, t), 0.5);
    ro = v3([-30, -33.4, -10], [-29, -32.4, -8.5], u); ta = v3([30, -4, 100], [30, 6, 100], u); fl = 1; shot = 1;
  } else if (t < 16) {
    const u = lerp((t - 11) / 5, wss(11, 16, t), 0.5);
    ro = v3([-40, 8, 228], [-44, 10, 222], u); ta = [8, 12, 96]; fl = 0.9; shot = 2;
  } else {
    const u = lerp((t - 16) / 6, wss(16, 22, t), 0.5);
    ro = v3([1.5, -0.28, -17.5], [1.5, -0.2, -16], u); ta = [38, 10, 95]; fl = 1.15; shot = 3;
  }
  const ww = nrm([ta[0] - ro[0], ta[1] - ro[1], ta[2] - ro[2]]);
  const uu = nrm([ww[2], 0, -ww[0]]);
  const vv: V3 = [ww[1] * uu[2] - ww[2] * uu[1], ww[2] * uu[0] - ww[0] * uu[2], ww[0] * uu[1] - ww[1] * uu[0]];
  return { ro, ww, uu, vv, fl, shot };
}
let wormShot = -1;
// Leviathan's local frame (mirror of lLoc in the shader): x right, y up, z facing, unit 110
const LEV = { p: [45, -36, 95] as V3, f: [-0.94, -0.34], s: 110 };
const levW = (x: number, y: number, z: number, rise: number): V3 => {
  const [fx, fz] = LEV.f, rx = fz, rz = -fx;
  return [LEV.p[0] + (rx * x + fx * z) * LEV.s, LEV.p[1] - (1 - rise) * 0.5 * LEV.s + y * LEV.s, LEV.p[2] + (rz * x + fz * z) * LEV.s];
};

// ─── Worm: Leviathan. Spray off the surge, water off its body, the splash, then stillness ───
const worm: Scene = {
  id: 'worm', title: 'Worm', author: 'Wildbow · 2011', accent: '#59c2ff',
  duration: 22, trail: 0.1, streak: 0.9, blend: 'source-over',
  assign(g, t) {
    const { N, H } = g;
    const cam = wormCam(t);
    const cut = cam.shot !== wormShot; wormShot = cam.shot;
    const tw = Math.floor(t * 12) / 12;
    const rise = 0.5 + 0.5 * wss(5.2, 10.5, tw);
    const hide = (i: number) => set(g, i, -5 * g.W, -5 * H, 1, 0, 200, 210, 220);
    for (let i = 0; i < N; i++) {
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i], r4 = g.r4[i];
      if (cut) { hide(i); continue; }
      let w: V3 | null = null, sz = 1.2, al = 0.5, c: V3 = [190, 205, 220];
      if (cam.shot === 0) {
        // spray torn off the surge's crest, flying at camera
        const life = (tw * (0.8 + r4) + r1) % 1;
        const xf = -10 - 24 * t;
        w = [xf + 1.5 - life * 6 * (0.5 + r2), -36 + 4.5 + life * (2 + r3 * 3) - life * life * 4, 100 + (r2 - 0.5) * 12];
        al = 0.55 * (1 - life) * smooth(0, 0.8, t); sz = 1 + r3 * 1.5;
      } else if (cam.shot === 1) {
        // seawater pouring off its shoulders and arms as it rises
        if (i % 2) { hide(i); continue; }
        const life = (tw * (0.35 + r4 * 0.3) + r1) % 1;
        const x = (r2 - 0.5) * 0.5, z = 0.05 + r3 * 0.2;
        const top = 0.48 - Math.abs(x) * 0.5;
        const p0 = levW(x, top, z, rise);
        w = [p0[0], p0[1] - life * life * 0.5 * LEV.s, p0[2]];
        al = 0.35 * Math.sin(Math.PI * life); sz = 1 + r3 * 1.2;
      } else if (cam.shot === 2) {
        // the splash: a ballistic burst from the impact, debris dark among the spray
        const age = tw - 13.75;
        if (age < 0) { hide(i); continue; }
        const ip = levW(0.24, -0.02, 0.62, 1);
        const a = r1 * Math.PI * 2, sp = (0.3 + r2) * 40, up = (0.5 + r3) * 55;
        const ag = Math.min(age, 3);
        w = [ip[0] + Math.cos(a) * sp * ag, ip[1] + up * ag - 22 * ag * ag, ip[2] + Math.sin(a) * sp * ag];
        const debris = i % 7 === 0;
        c = debris ? [16, 16, 20] : [200, 212, 225];
        al = (debris ? 0.85 : 0.45) * Math.exp(-age * 0.9); sz = debris ? 1.4 + r3 * 2 : 1 + r3 * 1.3;
      } else {
        // stillness: a handful of her insects around the tiny cape, the rest off
        if (i % 40) { hide(i); continue; }
        const F = WORM_F, a = r1 * Math.PI * 2 + tw * (0.8 + r2);
        w = [F[0] + Math.cos(a) * (0.4 + r3 * 0.8), 0.6 + r4 * 1.4 + Math.sin(tw * 3 + r3 * 9) * 0.1, F[2] + Math.sin(a) * (0.4 + r3 * 0.8)];
        c = [12, 12, 16]; al = 0.8; sz = 1;
      }
      const d: V3 = [w[0] - cam.ro[0], w[1] - cam.ro[1], w[2] - cam.ro[2]];
      const z = dot3(d, cam.ww);
      if (z < 0.5) { hide(i); continue; }
      const [x, y] = P(g, dot3(d, cam.uu) / z * cam.fl, dot3(d, cam.vv) / z * cam.fl);
      set(g, i, x, y, Math.min(sz * Math.max(1, 30 / z), 6), al, c[0], c[1], c[2]);
    }
  },
};

// ─── The Wheel of Time: seeds on the wind, then motes drawn round the Wheel ──
// Each shot has its own set, faded out across every cut (see shaders/wheel.ts).
const WHEEL_CUTS = [0, 5.5, 10.2, 14.2, 20, 24];
const wheel: Scene = {
  id: 'wheel', title: 'The Wheel of Time', author: 'Robert Jordan · 1990', accent: '#b39dff',
  duration: 24, trail: 0.45, streak: 1.4,
  assign(g, t) {
    const { N } = g;
    const A = aspect(g);
    const k = t < 5.5 ? 0 : t < 10.2 ? 1 : t < 14.2 ? 2 : t < 20 ? 3 : 4;
    const t0 = WHEEL_CUTS[k], t1 = WHEEL_CUTS[k + 1], lt = t - t0;
    const edge = smooth(t0, t0 + 0.3, t) * (1 - smooth(t1 - 0.25, t1, t));
    // the Wheel on screen in shots 4 and 5 (mirrors the shader's aimed cameras)
    const s4 = clamp((t - 14.2) / 5.8, 0, 1), e4 = smooth(0, 1, s4) * 0.7 + 0.3 * s4;
    const wc = k === 3 ? [0.2, 0.02, (24 * 1.55) / lerp(94, 70, e4)] : [0, 0.12, (26 * 1.55) / (162 - 4 * clamp((t - 20) / 4, 0, 1))];
    for (let i = 0; i < N; i++) {
      if (i % 3) { off(g, i); continue; }
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i], r4 = g.r4[i];
      let x = 0, y = 0, a = 0, sz = 1, cr = 215, cg = 222, cb = 255;
      if (k === 0) {            // seeds riding the wind toward the village
        const fr = mod(r1 + lt * (0.16 + 0.2 * r3), 1), ang = r2 * TAU, rad = Math.pow(1 - fr, 1.6) * 1.1;
        x = Math.cos(ang) * rad * A * 0.55; y = -0.04 + Math.sin(ang) * rad * 0.5 + Math.sin(lt * 2 + r4 * 6) * 0.01;
        a = 0.5 * Math.sin(fr * Math.PI); sz = 0.8 + 1.2 * (1 - fr);
      } else if (k === 1) {     // blown across the water, left to right
        const fr = mod(r1 + lt * (0.1 + 0.14 * r3), 1);
        x = (fr - 0.5) * A * 1.1; y = -0.2 + 0.55 * r2 + Math.sin(fr * 9 + r4 * 6) * 0.025;
        a = 0.42 * Math.sin(fr * Math.PI); sz = 0.9 + r3 * 0.8;
      } else if (k === 2) {     // sucked up, spiralling into the eye
        const fr = mod(r1 + lt * (0.22 + 0.2 * r3), 1), ang = r2 * TAU + fr * 4;
        const ey = 0.16 - 0.34 * clamp((t - 11) / 3.2, 0, 1), rad = (1 - fr) * 0.85;
        x = Math.cos(ang) * rad * A * 0.6; y = ey + Math.sin(ang) * rad * 0.6;
        a = 0.5 * Math.sin(fr * Math.PI) * smooth(10.9, 11.4, t); cr = 200; cg = 180; cb = 255;
      } else {                  // motes circling the rim beyond the serpent
        const ang = r1 * TAU - lt * 0.35 * (1 + 0.3 * r3), rr = wc[2] * (1.3 + (r2 - 0.5) * 0.16);
        x = wc[0] + Math.cos(ang) * rr; y = wc[1] + Math.sin(ang) * rr * 0.92;
        a = 0.55; sz = 1 + r4 * 0.6; cr = 255; cg = 214; cb = r4 > 0.5 ? 150 : 255;
      }
      const [px, py] = P(g, x, y);
      set(g, i, px, py, sz, a * edge, cr, cg, cb);
    }
  },
};

// ─── Ender's Game ────────────────────────────────────────────────────────────
const ender: Scene = {
  id: 'ender', title: "Ender's Game", author: 'Orson Scott Card · 1985', accent: '#4df3ff',
  box: { text: 'The enemy’s gate is down', from: 12.6, to: 19.4 },
  duration: 22, trail: 0.4, streak: 0.8,
  assign(g, t) {
    for (let i = 0; i < g.N; i++) {
      if (i % 8) { off(g, i); continue; }
      dust(g, i, t, 0.9);
      g.tr[i] = 170; g.tg[i] = 205; g.tb[i] = 255;
    }
  },
};

// ─── HPMOR: silver light pouring out of the Patronus ─────────────────────────
const hpmor: Scene = {
  id: 'hpmor', title: 'Harry Potter and the Methods of Rationality', author: 'Eliezer Yudkowsky · 2010', accent: '#cfe0ff',
  duration: 24, trail: 0.45, streak: 1.2,
  assign(g, t) {
    const { N, H } = g;
    const hp = HPMOR.project(t, HPMOR.heart(t));
    const [px, py] = P(g, hp[0], hp[1]);
    // motes only once it burns, and none across a cut (they would streak between shots)
    const cut = HPMOR.cuts.reduce((m, c) => (t >= c ? Math.min(m, smooth(c, c + 0.2, t)) : m), 1);
    const on = smooth(10.3, 11.5, t) * (1 - smooth(21, 23.5, t)) * cut * (hp[2] > 0 ? 1 : 0);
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
    const [fx, fy] = P(g, ELAH.landS[0], ELAH.landS[1]);
    const amp = smooth(14, 16, t);
    for (let i = 0; i < N; i++) {
      const r1 = g.r1[i], r2 = g.r2[i], r3 = g.r3[i];
      const m = i % 6;
      if (m === 0) {
        // the stone's trail: points lagging along its path
        const lag = r1 * 0.35;
        const s = ELAH.stone(Math.max(0, t - lag), a);
        const [sx, sy] = P(g, s.x, s.y);
        const flying = t - lag > ELAH.release && t - lag < ELAH.hit && t < ELAH.cuts[2];
        set(g, i, sx + (r2 - 0.5) * 3, sy + (r3 - 0.5) * 3, 1.4 * (1 - r1), flying ? (1 - r1) * 0.9 : 0, 255, 236, 200);
      } else if (m === 1 && t > ELAH.hit && t < ELAH.cuts[2]) {
        // impact: a spray of light from his brow
        const e = 1 - Math.exp(-(t - ELAH.hit) * 3);
        const ang = r2 * TAU, d = H * (0.03 + 0.2 * Math.sqrt(r1));
        set(g, i, tx + Math.cos(ang) * d * e, ty + Math.sin(ang) * d * e + 30 * e * e * r3, 1.2, 0.9 * Math.exp(-(t - ELAH.hit) * 1.2), 255, 236, 200);
      } else if (m === 2 && t > ELAH.land && t < 13.5) {
        // dust as the giant lands
        const age = t - ELAH.land;
        const ang = Math.PI + r2 * Math.PI;
        const d = H * (0.02 + 0.3 * r1) * (1 - Math.exp(-age * 1.5));
        set(g, i, fx + Math.cos(ang) * d * 1.6, fy + Math.sin(ang) * d * 0.4, 1.5, 0.35 * (1 - smooth(11, 13.5, t)), 210, 180, 140);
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
