// The leap: a camera that falls with Goliath, upside down, through changing scenes.
// Everything is drawn in code on one 2D canvas, in printer's units (1000 per frame height).
// Screen-up is toward the ground (the city hangs from the top); what he passes moves down.
import { makeAtlas, SITE } from './atlas';
import { SCENES, STORY, type SceneId } from './story';

type Ctx = CanvasRenderingContext2D;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

// ---- timeline helpers (shared with the page) ----
const TOTAL = SCENES.reduce((a, s) => a + s.length, 0);
export const SCENE_START: number[] = [];
{ let acc = 0; SCENES.forEach((s) => { SCENE_START.push(acc / TOTAL); acc += s.length; }); SCENE_START.push(1); }
export const SCROLL_UNITS = TOTAL; // the page sizes its scroll from this
export function blockSpan(i: number) {
  const b = STORY[i];
  const s0 = SCENE_START[b.scene] ?? 0, s1 = SCENE_START[b.scene + 1] ?? 1;
  return [s0 + (s1 - s0) * b.from, s0 + (s1 - s0) * b.to] as const;
}
export function sceneAt(fp: number) {
  for (let i = 0; i < SCENES.length; i++) if (fp < SCENE_START[i + 1]) return i;
  return SCENES.length - 1;
}
const BLEND = 0.045; // half-width of a scene change, in fall units

// ---- Goliath, falling head-first: three held poses, picked on threes ----
interface Pose { la: number; le: number; ra: number; re: number; ll: number; lk: number; rl: number; rk: number; tw: number }
const POSES: Pose[] = [
  { la: -2.05, le: -0.45, ra: 2.25, re: 0.35, ll: -0.32, lk: 0.42, rl: 0.3, rk: -0.2, tw: 0 },
  { la: -1.85, le: -0.65, ra: 2.05, re: 0.55, ll: -0.42, lk: 0.3, rl: 0.22, rk: -0.4, tw: 0.05 },
  { la: -2.25, le: -0.3, ra: 1.95, re: 0.7, ll: -0.25, lk: 0.55, rl: 0.38, rk: -0.1, tw: -0.04 },
];
function limb(c: Ctx, x: number, y: number, a: number, l1: number, b: number, l2: number, w1: number, w2: number) {
  // a, b: angles from straight down (0) ; positive swings toward +x
  const ex = x + Math.sin(a) * l1, ey = y + Math.cos(a) * l1;
  const hx = ex + Math.sin(a + b) * l2, hy = ey + Math.cos(a + b) * l2;
  c.lineWidth = w1; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
  c.lineWidth = w2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.stroke();
  return [hx, hy];
}
function body(c: Ctx, P: Pose, col: string, withCrest: boolean) {
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  // legs trail toward the sky (screen-down)
  limb(c, -9, 14, P.ll, 34, P.lk, 33, 13, 10);
  limb(c, 9, 14, P.rl, 34, P.rk, 33, 13, 10);
  // torso: a wedge, broad shoulders, narrow waist
  c.beginPath(); c.moveTo(-28, -30); c.lineTo(28, -30); c.lineTo(15, 16); c.lineTo(-15, 16); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(0, -28, 29, 8, 0, 0, Math.PI * 2); c.fill();
  // arms loose, reaching out ahead of him toward the ground
  limb(c, -25, -27, P.la, 29, P.le, 27, 11, 9);
  limb(c, 25, -27, P.ra, 29, P.re, 27, 11, 9);
  // neck, head and helmet
  c.fillRect(-5, -40, 10, 12);
  c.beginPath(); c.arc(0, -48, 10.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(0, -50, 12, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(12, -46); c.lineTo(-12, -46); c.closePath(); c.fill();
  if (withCrest) {
    c.fillStyle = SITE.red;
    c.beginPath(); c.moveTo(-10, -58); c.quadraticCurveTo(0, -74, 13, -63); c.quadraticCurveTo(4, -64, -2, -56); c.closePath(); c.fill();
  }
}
function cape(c: Ctx, t: number) {
  // red mantle from the shoulders, a narrow banner streaming past his feet and off to one side
  const f = Math.sin(t * 2.1) * 7, g = Math.cos(t * 1.7) * 6;
  c.fillStyle = SITE.red;
  c.beginPath(); c.moveTo(-20, -27);
  c.bezierCurveTo(-30, 8, -40 + f, 50, -46 + f, 92);
  c.lineTo(-38 + g, 86); c.lineTo(-33 + f, 101); c.lineTo(-24 + g, 88);
  c.bezierCurveTo(-14 + g, 52, 4, 14, 18, -27); c.closePath(); c.fill();
}
function drawGoliath(c: Ctx, x: number, y: number, s: number, ang: number, pose: Pose, tStep: number) {
  c.save(); c.translate(x, y); c.rotate(Math.PI + ang + pose.tw); c.scale(s, s);
  // misregistered plates: cyan and pink ghosts a hair off
  c.globalAlpha = 0.35; c.save(); c.translate(-2.2, 0.6); body(c, pose, SITE.cyan, false); c.restore();
  c.save(); c.translate(2.2, -0.6); body(c, pose, SITE.pink, false); c.restore(); c.globalAlpha = 1;
  cape(c, tStep);
  // rim light from the city glow above (screen-up), then the ink body over it
  c.save(); c.translate(-1.3, 1.6); body(c, pose, '#cfc4f2', false); c.restore();
  body(c, pose, '#151730', true);
  c.restore();
}
function drawStone(c: Ctx, x: number, y: number, s: number, a: number) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.fillStyle = '#151730'; c.beginPath(); c.moveTo(-6, -3); c.lineTo(-1, -7); c.lineTo(6, -4); c.lineTo(7, 3); c.lineTo(1, 7); c.lineTo(-6, 4); c.closePath(); c.fill();
  c.fillStyle = '#cfc4f2'; c.beginPath(); c.moveTo(-6, -3); c.lineTo(-1, -7); c.lineTo(6, -4); c.lineTo(1, -3); c.closePath(); c.fill();
  c.restore();
}

// ---- backdrops ----
function softBlob(color: string) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, color); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return cv;
}
function strip(color: string) {
  const cv = document.createElement('canvas'); cv.width = 1; cv.height = 256; const g = cv.getContext('2d')!;
  const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.06, color); r.addColorStop(0.25, color.replace(/[\d.]+\)$/, '0.35)')); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 1, 256); return cv;
}

export function makeFall(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d', { alpha: false })!;
  const atlasCv = document.createElement('canvas');
  const atlas = makeAtlas(atlasCv);
  let W = 0, H = 0, w = 1000, ratio = 1, dp = 1;
  const bg = new Map<SceneId, HTMLCanvasElement>();
  let starTile: HTMLCanvasElement | null = null, dots: CanvasPattern | null = null, grain: CanvasPattern | null = null;
  const cloud = softBlob('rgba(236,226,255,.55)'), cloudPink = softBlob('rgba(255,180,220,.45)');
  const ribbons = [strip('rgba(255,121,198,.55)'), strip('rgba(139,233,253,.5)'), strip('rgba(80,250,123,.32)')];

  function gradientBg(stops: [number, string][], extra?: (g: Ctx) => void) {
    const cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height;
    const g = cv.getContext('2d')!; g.scale(ratio, ratio);
    const lg = g.createLinearGradient(0, 0, 0, 1000); stops.forEach(([n, s]) => lg.addColorStop(n, s));
    g.fillStyle = lg; g.fillRect(0, 0, w + 1, 1000); extra?.(g); return cv;
  }
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    dp = Math.min(window.matchMedia('(pointer: coarse)').matches ? 1.25 : 1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dp); canvas.height = Math.round(H * dp);
    ratio = canvas.height / 1000; w = (W / H) * 1000;
    atlas.resize(W, H, dp);
    bg.clear();
    bg.set('clouds', gradientBg([[0, '#d6a6c8'], [0.3, '#b49ad0'], [0.62, '#7d79b0'], [1, '#3c416e']], (g) => {
      const r = g.createRadialGradient(w * 0.5, 120, 0, w * 0.5, 120, 520); r.addColorStop(0, 'rgba(255,184,108,.32)'); r.addColorStop(1, 'rgba(255,184,108,0)'); g.fillStyle = r; g.fillRect(0, 0, w + 1, 1000);
    }));
    bg.set('night', gradientBg([[0, '#2b2f52'], [0.25, '#1A1D2E'], [1, '#0b0d18']], (g) => {
      const r = random(9); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(248,248,242,${0.15 + r() * 0.45})`; const s = r() < 0.1 ? 1.6 : 0.9; g.fillRect(r() * w, r() * 1000, s, s); }
      // the moon, small and cold, with its earthshine
      const mx = w * 0.78, my = 760; g.fillStyle = '#e9e4ff'; g.beginPath(); g.arc(mx, my, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#121527'; g.beginPath(); g.arc(mx - 9, my - 6, 20, 0, Math.PI * 2); g.fill();
      const halo = g.createRadialGradient(mx, my, 10, mx, my, 140); halo.addColorStop(0, 'rgba(179,157,255,.16)'); halo.addColorStop(1, 'rgba(179,157,255,0)'); g.fillStyle = halo; g.fillRect(mx - 140, my - 140, 280, 280);
    }));
    bg.set('aurora', gradientBg([[0, '#221a3a'], [0.5, '#1a1328'], [1, '#100b1c']], (g) => {
      const r = random(3); for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(238,233,255,${0.1 + r() * 0.35})`; g.fillRect(r() * w, r() * 1000, 1, 1); }
    }));
    starTile = document.createElement('canvas'); starTile.width = canvas.width; starTile.height = canvas.height;
    { const g = starTile.getContext('2d')!; g.scale(ratio, ratio); const r = random(77); for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.15 ? SITE.cyan : '#f8f8f2'; g.globalAlpha = 0.3 + r() * 0.5; g.fillRect(r() * w, r() * 1000, 1.4, 1.4); } }
    // halftone screen (45°) and paper grain
    const dt = document.createElement('canvas'); dt.width = dt.height = 8; const dg = dt.getContext('2d')!;
    dg.fillStyle = '#0F111D'; [[2, 2], [6, 6]].forEach(([x, y]) => { dg.beginPath(); dg.arc(x, y, 1.15, 0, Math.PI * 2); dg.fill(); });
    dots = c.createPattern(dt, 'repeat');
    const gt = document.createElement('canvas'); gt.width = gt.height = 128; const gg = gt.getContext('2d')!; const id = gg.createImageData(128, 128); const r = random(5);
    for (let i = 0; i < id.data.length; i += 4) { const n = r() > 0.5 ? 255 : 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = n; id.data[i + 3] = r() * 18; }
    gg.putImageData(id, 0, 0); grain = c.createPattern(gt, 'repeat');
  }

  function drawScene(id: SceneId, local: number, t: number, alpha: number) {
    c.globalAlpha = alpha;
    if (id === 'city' || id === 'home') {
      // one skyline per scene (New York for the city, Florence coming home), drifting in parallax
      const stage = (id === 'city' ? 0 : 2) + (Math.min(1.1, Math.max(-0.1, local)) - 0.5) * 0.96;
      atlas.render(0, t, stage, true);
      const approach = 1 + local * 0.05;
      c.save();
      c.translate(w / 2, 0); c.scale(approach, approach); c.translate(-w / 2, 0);
      c.drawImage(atlasCv, 0, 0, w, 1000); c.restore();
      if (id === 'home') { // dawn warmth on the way in
        const k = 0.35 + smooth(0, 1, local) * 0.65;
        const g = c.createLinearGradient(0, 1000, 0, 300); g.addColorStop(0, `rgba(255,184,108,${(0.45 * k).toFixed(3)})`); g.addColorStop(0.45, `rgba(255,121,198,${(0.14 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,184,108,0)');
        c.fillStyle = g; c.fillRect(0, 0, w + 1, 1000);
      }
    } else {
      c.drawImage(bg.get(id)!, 0, 0, w, 1000);
      if (id === 'clouds') {
        const r = random(21);
        for (let i = 0; i < 22; i++) {
          const depth = 0.35 + r() * 0.9, cw = (160 + r() * 360) * depth, ch = cw * (0.16 + r() * 0.1);
          const x = r() * (w + 400) - 200, span = 1000 + ch * 2;
          const y = span - ch - ((r() * span + local * 1500 * depth + t * 3 * depth) % span);
          c.globalAlpha = alpha * (0.35 + depth * 0.45);
          c.drawImage(i % 3 ? cloud : cloudPink, x - cw / 2, y - ch / 2, cw, ch);
        }
      } else if (id === 'night' || id === 'aurora') {
        if (starTile) {
          const off = 1000 - ((((local * 900 + t * 2) % 1000) + 1000) % 1000);
          c.globalAlpha = alpha * 0.9;
          c.drawImage(starTile, 0, off - 1000, w, 1000); c.drawImage(starTile, 0, off, w, 1000);
        }
        if (id === 'aurora') {
          c.globalCompositeOperation = 'lighter';
          const defs = [[150, 0.006, 0.31, 70, 520, 0], [230, 0.0045, -0.22, 95, 440, 1], [320, 0.008, 0.18, 50, 360, 2]];
          for (const [base, f, sp, amp, hgt, k] of defs) {
            c.globalAlpha = alpha * 0.85;
            for (let x = -10; x < w + 10; x += 7) {
              const y0 = base + Math.sin(x * f + t * sp + local * 3) * amp - local * 160;
              const h = hgt * (0.55 + 0.45 * Math.sin(x * f * 2.3 + t * 0.21 + k));
              c.drawImage(ribbons[k], x, y0, 7.5, h);
            }
          }
          c.globalCompositeOperation = 'source-over';
        }
      }
    }
    c.globalAlpha = 1;
  }

  let lastFp = 0, speed = 0;
  function render(fp: number, t: number) {
    if (!W) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.scale(ratio, ratio);
    speed += (Math.min(0.02, Math.abs(fp - lastFp)) - speed) * 0.2; lastFp = fp;

    // the world turns slowly around him
    const rot = 0.035 * Math.sin(t * 0.06) + (fp - 0.5) * 0.07;
    c.save(); c.translate(w / 2, 500); c.rotate(rot); c.scale(1.09, 1.09); c.translate(-w / 2, -500);
    const i = sceneAt(fp);
    const len = (k: number) => SCENE_START[k + 1] - SCENE_START[k];
    const local = (k: number) => (fp - SCENE_START[k]) / len(k);
    const nextB = SCENE_START[i + 1], prevB = SCENE_START[i];
    if (i < SCENES.length - 1 && fp > nextB - BLEND) {
      drawScene(SCENES[i].id, local(i), t, 1);
      drawScene(SCENES[i + 1].id, local(i + 1), t, smooth(nextB - BLEND, nextB + BLEND, fp));
    } else if (i > 0 && fp < prevB + BLEND) {
      drawScene(SCENES[i - 1].id, local(i - 1), t, 1);
      drawScene(SCENES[i].id, local(i), t, smooth(prevB - BLEND, prevB + BLEND, fp));
    } else drawScene(SCENES[i].id, local(i), t, 1);
    c.restore();

    // motion lines: air rushing past toward the sky
    const r = random(404);
    c.lineCap = 'round';
    const rush = 0.25 + Math.min(1, speed * 160);
    for (let k = 0; k < 34; k++) {
      const x = r() * w, len0 = 50 + r() * 190, sp = 0.6 + r() * 1.4;
      const y = 1200 - ((r() * 1400 + fp * 9000 * sp + t * 60 * sp) % 1400);
      const near = Math.abs(x - w / 2) < 140;
      c.strokeStyle = near ? 'rgba(248,248,242,.0)' : `rgba(238,232,255,${0.08 + 0.16 * rush * (k % 3 === 0 ? 1.6 : 1)})`;
      c.lineWidth = k % 5 === 0 ? 2.2 : 1.1;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - len0 * (0.6 + rush)); c.stroke();
    }

    // Goliath and the stone, on threes (8 fps), held poses
    const tStep = Math.floor(t * 8) / 8;
    const pose = POSES[Math.floor(t * 8 / 5) % POSES.length];
    const fx = w / 2 + Math.sin(tStep * 0.23) * 10, fy = 480 + Math.sin(tStep * 0.31) * 8;
    const s = 0.8 + Math.min(0.2, w / 8000);
    const ang = 0.1 * Math.sin(tStep * 0.17) + Math.sin(fp * 9) * 0.18;
    // stone tumbles a little behind (toward the sky) and off his shoulder
    drawStone(c, fx + 52 + Math.sin(tStep * 0.5) * 6, fy - 138 + Math.cos(tStep * 0.4) * 8, 1.25, tStep * 2.4);
    drawGoliath(c, fx, fy, s, ang, pose, tStep);

    // print: halftone screen + grain
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (dots) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.16; c.fillStyle = dots; c.fillRect(0, 0, canvas.width, canvas.height); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (grain) { c.fillStyle = grain; c.fillRect(0, 0, canvas.width, canvas.height); }
  }
  return { resize, render };
}
