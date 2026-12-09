// The leap: a camera that falls with Goliath, upside down, through changing scenes.
// Everything is drawn in code on one 2D canvas, in printer's units (1000 per frame height).
// Screen-up is toward the ground (the city hangs from the top); what he passes moves down.
import { makeAtlas, SITE } from './atlas';
import { drawCollegeParkGround } from './collegePark';
import { SCENES, STORY, type SceneId, type Scene } from './story';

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
const BLEND = 0.06; // half-width of a scene change, in fall units

// ---- backdrops ----
function makeCloud(seed: number, pinkish: boolean) {
  // a cumulus seen from below-and-upside-down: a flat base at the top, bumps billowing down,
  // cel-shaded in three hard tones with a warm rim
  const r = random(seed), W = 512, H = 220, base = 34;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const puffs: [number, number, number][] = [];
  const n = 5 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = 40 + u * (W - 80) + (r() - 0.5) * 30;
    const rad = (38 + r() * 46) * (1 - Math.abs(u - 0.5) * 0.9);
    puffs.push([x, base + rad * (0.35 + r() * 0.35), rad]);
  }
  for (let i = 0; i < 3; i++) { const x = 130 + r() * (W - 260); puffs.push([x, base + 70 + r() * 40, 30 + r() * 26]); }
  const shape = (dy: number, k: number) => { g.beginPath(); puffs.forEach(([x, y, rr]) => { g.moveTo(x + rr * k, y + dy); g.arc(x, y + dy, rr * k, 0, Math.PI * 2); }); };
  g.save(); g.beginPath(); g.rect(0, base, W, H - base); g.clip();
  shape(0, 1); g.fillStyle = pinkish ? '#f0b9d6' : '#cbb9e8'; g.fill();            // warm rim / shadow edge
  shape(-5, 0.94); g.fillStyle = pinkish ? '#e7cdea' : '#dcd0f2'; g.fill();        // body
  shape(-13, 0.78); g.fillStyle = '#f4eefc'; g.fill();                               // lit cores near the base
  g.restore();
  g.fillStyle = 'rgba(179,157,255,.55)'; g.fillRect(28, base - 1, W - 56, 3);         // the flat base, a hard line
  return cv;
}
function strip(color: string) {
  const cv = document.createElement('canvas'); cv.width = 1; cv.height = 256; const g = cv.getContext('2d')!;
  const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.06, color); r.addColorStop(0.25, color.replace(/[\d.]+\)$/, '0.35)')); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 1, 256); return cv;
}

// The Valley floor coming up to meet him (screen-down): rooftops, then the pad he lands on.
function drawGround(c: Ctx, w: number, k: number, t: number) {
  if (k <= 0) return;
  const top = 1000 - k * 470;                       // the horizon of the ground climbs as he nears it
  const sky = c.createLinearGradient(0, top - 160, 0, top);
  sky.addColorStop(0, 'rgba(255,184,108,0)'); sky.addColorStop(1, `rgba(255,184,108,${(0.4 * k).toFixed(3)})`);
  c.fillStyle = sky; c.fillRect(0, top - 160, w + 1, 160);
  // far rooftops, upright now, then the near ones
  const r = random(808);
  // Florence's own roofs: stucco walls under low terracotta hips, a bell tower here and there
  for (const [layer, col, hmax, tile] of [[0, '#4a4670', 60, '#8a4a4e'], [1, '#383556', 90, '#6e3a42'], [2, '#24213a', 120, '#4e2a34']] as const) {
    let x = -30;
    while (x < w + 30) {
      const bw = 34 + r() * 70, bh = (20 + r() * hmax) * (0.5 + k * 0.6);
      const y = top + layer * 34 * k - bh;
      c.fillStyle = col; c.fillRect(x, y, bw, 1000 - y);
      const rp = bw * 0.16; c.fillStyle = tile; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + bw + 3, y); c.lineTo(x + bw * 0.8, y - rp); c.lineTo(x + bw * 0.2, y - rp); c.fill();
      if (layer === 0 && r() < 0.12) { const tx = x + bw * 0.6; c.fillStyle = col; c.fillRect(tx, y - 70 * k - 20, 14, 70 * k + 20); c.fillStyle = tile; c.beginPath(); c.moveTo(tx - 2, y - 70 * k - 20); c.lineTo(tx + 16, y - 70 * k - 20); c.lineTo(tx + 7, y - 70 * k - 34); c.fill(); }
      for (let wy = y + 8; wy < Math.min(1000, y + bh + 40); wy += 11) for (let wx = x + 6; wx < x + bw - 6; wx += 10) {
        const q = r(); if (q < 0.08) { c.fillStyle = q < 0.03 ? SITE.pink : q < 0.05 ? SITE.yellow : SITE.orange; c.globalAlpha *= 0.9; c.fillRect(wx, wy, 4, 3); c.globalAlpha /= 0.9; }
      }
      x += bw + r() * 10;
    }
  }
  // the landing pad right under him: impact rays and crack rings, as on the ground he hits
  const cy = top + 230 * k, rx = 260 * k + 40, ry = 70 * k + 10;
  c.save(); c.translate(w / 2, cy);
  c.fillStyle = '#2b2f52'; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2 + t * 0.01;
    c.fillStyle = i % 3 === 0 ? 'rgba(255,121,198,.22)' : 'rgba(179,157,255,.16)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * rx, Math.sin(a) * ry); c.lineTo(Math.cos(a + 0.07) * rx, Math.sin(a + 0.07) * ry); c.closePath(); c.fill();
  }
  c.strokeStyle = 'rgba(179,157,255,.5)'; c.lineWidth = 1.4;
  for (const f of [0.35, 0.62, 0.9]) { c.beginPath(); c.ellipse(0, 0, rx * f, ry * f, 0, 0, Math.PI * 2); c.stroke(); }
  c.restore();
}

// New York's street, far below the roofs: an avenue of yellow cabs, steam off the grates and a
// Con Ed stack, the warm light of the subway coming up through the sidewalk.
let puff: HTMLCanvasElement | null = null;
function steamPuff() {
  if (puff) return puff;
  puff = document.createElement('canvas'); puff.width = puff.height = 64; const g = puff.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(240,234,255,.9)'); r.addColorStop(.55, 'rgba(214,204,246,.45)'); r.addColorStop(1, 'rgba(214,204,246,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return puff;
}
function drawNYStreet(c: Ctx, w: number, baseY: number, t: number, seed: number) {
  if (baseY > 990) return;
  const a0 = c.globalAlpha, r = random(4242 + seed);
  // the sidewalk's edge and the avenue's lane lines
  c.fillStyle = 'rgba(157,147,201,.45)'; c.fillRect(0, baseY + 2, w + 1, 1.6);
  c.fillStyle = 'rgba(241,250,140,.22)'; for (let x = (t * 6) % 40 - 40; x < w; x += 40) c.fillRect(x, baseY + 27, 18, 1.2);
  c.fillStyle = 'rgba(157,147,201,.3)'; c.fillRect(0, baseY + 52, w + 1, 1.4);
  // subway grates, lit from below
  const nG = Math.max(3, Math.round(w / 230));
  for (let i = 0; i < nG; i++) {
    const x = (i + .3 + r() * .4) / nG * w, y = baseY + 7;
    c.fillStyle = 'rgba(255,184,108,.18)'; c.fillRect(x - 14, y - 3, 34, 9);
    c.fillStyle = 'rgba(255,184,108,.75)'; c.fillRect(x - 4, y, 14, 3);
    c.fillStyle = 'rgba(15,17,29,.8)'; for (let k = 0; k < 14; k += 3) c.fillRect(x - 4 + k, y, 1, 3);
  }
  // the traffic: mostly cabs, both ways
  const cars = Math.round(w / 85), ks = Math.min(1, w / 1000) * .6 + .4;
  for (let i = 0; i < cars; i++) {
    const lane = i % 4, dir = lane < 2 ? 1 : -1, y = baseY + 14 + lane * 11 + (lane > 1 ? 6 : 0);
    const sp = 26 + r() * 30, span = w + 120, x = ((r() * span + dir * t * sp) % span + span) % span - 60;
    const cab = r() < .62, bw = cab ? 15 : 17;
    c.fillStyle = cab ? '#f2c14e' : '#2b2f52'; c.fillRect(x, y, bw, 5.2);
    c.fillStyle = cab ? '#b8862a' : '#1A1D2E'; c.fillRect(x + 3, y - 2.6, bw - 6, 2.8);
    c.fillStyle = 'rgba(26,29,46,.85)'; c.fillRect(x + 4, y - 2, bw - 8, 1.6);
    if (cab) { c.fillStyle = '#fff6c0'; c.fillRect(x + bw / 2 - 1.5, y - 4, 3, 1.4); }
    const hx = dir > 0 ? x + bw : x;
    c.fillStyle = 'rgba(255,246,192,.9)'; c.fillRect(hx - (dir > 0 ? 1.5 : 0), y + 1, 1.5, 1.8);
    c.fillStyle = '#FF5555'; c.fillRect(dir > 0 ? x : x + bw - 1.4, y + 1, 1.4, 1.6);
  }
  // steam off the grates and out of an orange-and-white Con Ed stack, drifting up past the stoops
  const sp = steamPuff();
  const vents = [.07, .29, .63, .9].map((f) => f * w);
  vents.forEach((vx, vi) => {
    const stack = vi === 1;
    if (stack) {
      const sy = baseY + 30;
      for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#f8f8f2' : '#FFB86C'; c.fillRect(vx - 4 + k * .3, sy - k * 4, 8 - k * .6, 4); }
    }
    for (let k = 0; k < 9; k++) {
      const life = ((t * .16 + k / 9 + vi * .37) % 1), rise = life * 150 * ks, sz = (14 + life * 64) * ks;
      const x = vx + Math.sin(life * 5 + vi) * 10 + life * 22;
      c.globalAlpha = a0 * .5 * Math.sin(life * Math.PI) * (stack ? 1 : .8);
      c.drawImage(sp, x - sz / 2, baseY + (stack ? 10 : 24) - rise - sz / 2, sz, sz * .8);
    }
  });
  c.globalAlpha = a0;
}

// Every other city meets its water at the foot of the frame: the Reflecting Pool, the Thames,
// the harbour, the Arno under the Ponte Vecchio. Lights are smeared on it and drift a little.
function drawWater(c: Ctx, w: number, baseY: number, t: number, city: string, seed: number) {
  if (baseY > 992) return;
  const a0 = c.globalAlpha, r = random(909 + seed);
  const pool = city === 'Washington', y0 = baseY + (pool ? 14 : 4), h = pool ? 26 : city === 'London' ? 58 : 44;
  const g = c.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, pool ? '#6f6a9e' : '#3c416e'); g.addColorStop(1, '#22264a');
  c.fillStyle = g; c.fillRect(0, y0, w + 1, h);
  if (pool) { c.fillStyle = 'rgba(214,208,238,.55)'; c.fillRect(0, y0 - 2, w + 1, 2); c.fillRect(0, y0 + h, w + 1, 2.4); }
  else { c.fillStyle = 'rgba(157,147,201,.5)'; c.fillRect(0, y0, w + 1, 1.2); }
  // the lights on the far bank, smeared and shivering
  const n = Math.round(w / (pool ? 9 : 6));
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = y0 + 3 + r() * (h - 6), len = 3 + r() * 14, ph = r() * 6;
    const q = r(); c.fillStyle = q < .2 ? '#FF79C6' : q < .55 ? '#FFB86C' : q < .7 ? '#8BE9FD' : '#F1FA8C';
    c.globalAlpha = a0 * (.14 + .3 * r()) * (.6 + .4 * Math.sin(t * 1.3 + ph));
    c.fillRect(x + Math.sin(t * .7 + ph) * 3, y, len * (1 - (y - y0) / h * .5), 1);
  }
  c.globalAlpha = a0;
  if (pool) {  // the Monument, upside down in the pool
    const mx = .66 * (w + 224) - 112;
    c.fillStyle = 'rgba(214,208,238,.32)'; c.beginPath(); c.moveTo(mx - 8, y0); c.lineTo(mx + 8, y0); c.lineTo(mx + 3, y0 + h); c.lineTo(mx - 3, y0 + h); c.fill();
  } else if (city === 'London') {  // a riverboat working upstream, its cabin lit
    const bx = ((t * 14 + 200) % (w + 200)) - 100, by = y0 + h * .42;
    c.fillStyle = '#141730'; c.fillRect(bx, by, 46, 6); c.fillStyle = '#2b2f52'; c.fillRect(bx + 8, by - 6, 30, 6);
    for (let k = 0; k < 5; k++) { c.fillStyle = '#FFB86C'; c.fillRect(bx + 10 + k * 5.6, by - 4.4, 3, 2.6); }
    c.fillStyle = 'rgba(255,184,108,.2)'; c.fillRect(bx + 4, by + 7, 40, 1.2);
  } else if (city === 'Copenhagen') {  // boats moored along the quay, masts up
    for (let k = 0; k < 7; k++) {
      const bx = (k + .5) / 7 * w + Math.sin(k * 3.1) * 30, by = y0 + 6 + (k % 2) * 8, bob = Math.sin(t * 1.1 + k) * .8;
      c.fillStyle = k % 3 ? '#1A1D2E' : '#5a3a4a'; c.beginPath(); c.moveTo(bx - 16, by + bob); c.lineTo(bx + 16, by + bob); c.lineTo(bx + 11, by + 5 + bob); c.lineTo(bx - 11, by + 5 + bob); c.fill();
      c.strokeStyle = '#3c416e'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx - 2, by + bob); c.lineTo(bx - 2, by - 26 + bob); c.stroke();
    }
  } else if (city === 'Florence') {  // the Ponte Vecchio: three arches and the goldsmiths' shops riding on them
    const bx = w * .66, bw = Math.min(260, w * .4), dk = y0 + 2;
    c.fillStyle = '#5a4a5e'; c.fillRect(bx, dk - 30, bw, 34);
    for (let k = 0; k < 3; k++) { const ax = bx + bw * (k + .5) / 3; c.fillStyle = '#2b2f52'; c.beginPath(); c.ellipse(ax, dk + 4, bw / 8, 22, 0, Math.PI, 0); c.fill(); }
    for (let x = bx; x < bx + bw - 6;) {
      const sw = 10 + r() * 14, sh = 14 + r() * 12; c.fillStyle = ['#c99a6a', '#d9b98a', '#a8796a', '#b5523a'][Math.floor(r() * 4)];
      c.globalAlpha = a0 * .9; c.fillRect(x, dk - 30 - sh, sw, sh + 1); c.globalAlpha = a0;
      c.fillStyle = '#b5523a'; c.fillRect(x - 1, dk - 31 - sh, sw + 2, 2.4);
      if (r() < .6) { c.fillStyle = '#FFB86C'; c.fillRect(x + sw * .3, dk - 30 - sh * .6, sw * .35, 3.4); }
      x += sw;
    }
    c.fillStyle = '#7f6a7e'; c.fillRect(bx + bw * .3, dk - 64, bw * .4, 8);   // the Vasari corridor along the top
    for (let x = bx + bw * .3 + 4; x < bx + bw * .7 - 4; x += 8) { c.fillStyle = '#2b2f52'; c.fillRect(x, dk - 62, 3, 4); }
  }
}

export function makeFall(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d', { alpha: false })!;
  // two painted cities, so neighbouring city scenes can blend without repainting each other
  const atlasCvs = [document.createElement('canvas'), document.createElement('canvas')];
  const atlases = atlasCvs.map((cv) => makeAtlas(cv));
  let W = 0, H = 0, w = 1000, ratio = 1, dp = 1;
  const bg = new Map<SceneId, HTMLCanvasElement>();
  let starTile: HTMLCanvasElement | null = null, dots: CanvasPattern | null = null, grain: CanvasPattern | null = null;
  const clouds: HTMLCanvasElement[] = [];
  for (let v = 0; v < 6; v++) clouds.push(makeCloud(1000 + v * 37, v % 3 === 0));
  const ribbons = [strip('rgba(255,121,198,.55)'), strip('rgba(139,233,253,.5)'), strip('rgba(125,222,191,.16)')];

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
    atlases.forEach((a) => a.resize(W, H, dp));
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

  function drawScene(si: number, local: number, t: number, alpha: number) {
    const sc: Scene = SCENES[si]; const id: SceneId = sc.id;
    c.globalAlpha = alpha;
    if (id === 'city' || id === 'home') {
      const atlas = atlases[si % 2], atlasCv = atlasCvs[si % 2];
      // one skyline per scene (New York for the city, Florence coming home), drifting in parallax
      // drift in parallax, never crossing the atlas's half-way point (which would swap its layers)
      const stage = Math.max(-0.45, Math.min(0.45, (local - 0.5) * 0.9));
      atlas.render(0, t, stage, true, sc.city || 'New York');
      // the city is below him: the atlas flipped so its roofs point up, rising past him as he drops
      const lc = Math.min(1.6, Math.max(-0.6, local)); // past either end it keeps moving, so a change of scene reads as travel
      const approach = 1 + lc * 0.06;
      const rise = id === 'home' ? 40 + smooth(0, 1, lc) * 300 : 30 + lc * 270;
      const baseY = 1000 - rise;
      c.save();
      c.translate(w / 2, baseY); c.scale(approach, -approach); c.translate(-w / 2, 0);
      c.drawImage(atlasCv, 0, 0, w, 1000); c.restore();
      // the streets far below the towers' feet
      const ny = sc.city === 'New York', s0 = ny ? baseY - 14 : baseY - 40;
      const st = c.createLinearGradient(0, s0, 0, 1000);
      st.addColorStop(0, 'rgba(30,33,64,0)'); st.addColorStop(ny ? 0.12 : 0.25, '#1e2140'); st.addColorStop(1, '#0F111D');
      c.fillStyle = st; c.fillRect(0, s0, w + 1, 1000 - s0 + 1);
      if (ny) drawNYStreet(c, w, baseY, t, si);
      else if (sc.city === 'College Park') drawCollegeParkGround(c, w, baseY, t, si);
      else drawWater(c, w, baseY, t, sc.city || 'London', si);
      if (sc.mood === 'dusk') {
        const g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, 'rgba(255,121,198,.06)'); g.addColorStop(0.55, 'rgba(255,121,198,.12)'); g.addColorStop(1, 'rgba(255,184,108,.22)');
        c.fillStyle = g; c.fillRect(0, 0, w + 1, 1000);
      } else if (sc.mood === 'night') {
        c.globalCompositeOperation = 'multiply'; c.fillStyle = '#7370ab'; c.fillRect(0, 0, w + 1, 1000); c.globalCompositeOperation = 'source-over';
        if (starTile) { const a0 = c.globalAlpha; c.globalAlpha = a0 * 0.7; c.drawImage(starTile, 0, 0, w, 1000); c.globalAlpha = a0; }
      }
      if (id === 'home') { // dawn warmth on the way in
        const k = 0.35 + smooth(0, 1, local) * 0.65;
        const g = c.createLinearGradient(0, 1000, 0, 300); g.addColorStop(0, `rgba(255,184,108,${(0.45 * k).toFixed(3)})`); g.addColorStop(0.45, `rgba(255,121,198,${(0.14 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,184,108,0)');
        c.fillStyle = g; c.fillRect(0, 0, w + 1, 1000);
        drawGround(c, w, smooth(0.25, 1.05, local), t);
      }
    } else {
      c.drawImage(bg.get(id)!, 0, 0, w, 1000);
      if (id === 'clouds') {
        const r = random(21);
        for (let i = 0; i < 14; i++) {
          const depth = 0.35 + r() * 0.9, cw = (170 + r() * 330) * depth, ch = cw * (0.2 + r() * 0.08);
          const x = r() * (w + 400) - 200, span = 1000 + ch * 2;
          const y = span - ch - ((r() * span + local * 1500 * depth + t * 3 * depth) % span);
          c.globalAlpha = alpha * (0.3 + depth * 0.5);
          c.drawImage(clouds[i % clouds.length], x - cw / 2, y - ch / 2, cw, ch * 1.6);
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
            c.globalAlpha = alpha * (k === 2 ? 0.55 : 0.72);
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

  // Between scenes he drops through a bank of haze, so two skylines never show as a double exposure.
  function mist(incoming: number, k: number) {
    const a = smooth(0, 1, Math.max(0, k)); if (a <= 0.01) return;
    const sc = SCENES[incoming], dark = sc.id === 'night' || sc.id === 'aurora' || sc.mood === 'night';
    const [r0, g0, b0] = dark ? [43, 47, 82] : [169, 156, 208];
    const g = c.createLinearGradient(0, 0, 0, 1000);
    g.addColorStop(0, `rgba(${r0},${g0},${b0},${(0.14 * a).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${r0},${g0},${b0},${(0.42 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(${r0 - 12},${g0 - 12},${b0 - 12},${(0.58 * a).toFixed(3)})`);
    c.fillStyle = g; c.fillRect(-60, -60, w + 120, 1120);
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
      drawScene(i, local(i), t, 1);
      drawScene(i + 1, local(i + 1), t, smooth(nextB - BLEND, nextB + BLEND * 0.45, fp));
      mist(i + 1, 1 - Math.abs(fp - nextB) / (BLEND * 0.8));
    } else if (i > 0 && fp < prevB + BLEND) {
      drawScene(i - 1, local(i - 1), t, 1);
      drawScene(i, local(i), t, smooth(prevB - BLEND, prevB + BLEND * 0.45, fp));
      mist(i, 1 - Math.abs(fp - prevB) / (BLEND * 0.8));
    } else drawScene(i, local(i), t, 1);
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

    // Goliath himself is the 3D figure, drawn over this plate by the page (GoliathFall.tsx)

    // print: halftone screen + grain
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (dots) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.16; c.fillStyle = dots; c.fillRect(0, 0, canvas.width, canvas.height); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (grain) { c.fillStyle = grain; c.fillRect(0, 0, canvas.width, canvas.height); }
  }
  return { resize, render };
}
