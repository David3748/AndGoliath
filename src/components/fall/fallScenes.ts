// The leap: a camera that falls with Goliath, upside down, through changing scenes.
// Everything is drawn in code on one 2D canvas, in printer's units (1000 per frame height).
// Screen-up is toward the ground (the city hangs from the top); what he passes moves down.
import { makeAtlas, SITE } from './atlas';
import { drawCollegeParkGround, drawCollegeParkTraffic, collegeParkMall } from './collegePark';
import { nyUnit } from './nyc';
import type { Ground } from './waveDavid';
import { drawCopenhagenGround } from './copenhagen';
import { drawFlorenceGround, florenceFoot } from './florence';
import { SCENES, STORY, type SceneId, type Scene } from './story';
import { drawNYStreet } from './nycStreet';
import { colorScript } from './colorScript';
import { drawNewYorkCanyon } from './fallArchitecture';
import { fallPixelRatio } from './direction';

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
export const BLEND = 0.025; // brief atmospheric hand-off, not a long double-exposed postcard

/** Whether chapter si is currently drawn by the 3D world (registered, its module loaded, and the page in the fall). */
export type SpatialTest = (si: number) => boolean;
/** Between two 3D cities the dissolve is short and goes through air, not through either city's old plate. */
export const SPATIAL_HANDOFF = 0.05;
/** How much of a 3D chapter's head and tail dissolve to what lies beneath ([in, out], as fractions of the chapter).
 * The first chapter opens on its city at full strength: nothing precedes it to dissolve from. */
export function spatialEdges(si: number, isSpatial: SpatialTest): [number, number] {
  const edge = (k: number, missing: number) => k < 0 || k >= SCENES.length ? missing : isSpatial(k) ? SPATIAL_HANDOFF : 0.10;
  return [edge(si - 1, 0), edge(si + 1, 0.10)];
}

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
  let starTile: HTMLCanvasElement | null = null;
  // the print plate: paper tooth, a quiet ink vignette and a halftone that grows only toward the frame's
  // edges and foot (the shadow plane), baked once per size and laid over every frame with one multiply
  let plate: HTMLCanvasElement | null = null;
  const clouds: HTMLCanvasElement[] = [];
  for (let v = 0; v < 6; v++) clouds.push(makeCloud(1000 + v * 37, v % 3 === 0));
  const ribbons = [strip('rgba(255,121,198,.55)'), strip('rgba(139,233,253,.5)'), strip('rgba(125,222,191,.16)')];

  function gradientBg(stops: [number, string][], extra?: (g: Ctx) => void) {
    const cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height;
    const g = cv.getContext('2d')!; g.scale(ratio, ratio);
    const lg = g.createLinearGradient(0, 0, 0, 1000); stops.forEach(([n, s]) => lg.addColorStop(n, s));
    g.fillStyle = lg; g.fillRect(0, 0, w + 1, 1000); extra?.(g); return cv;
  }
  function makePlate() {
    const cw = canvas.width, ch = canvas.height, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch);
    // paper tooth: a fixed fine tile, only ever darkening by a few percent, with a few drawn fibres
    const T = 160, tt = document.createElement('canvas'); tt.width = tt.height = T; const tg = tt.getContext('2d')!;
    const id = tg.createImageData(T, T), r = random(5);
    for (let i = 0; i < id.data.length; i += 4) { const n = 255 - Math.round(r() * r() * 16); id.data[i] = n; id.data[i + 1] = n; id.data[i + 2] = Math.min(255, n + 2); id.data[i + 3] = 255; }
    tg.putImageData(id, 0, 0);
    tg.globalCompositeOperation = 'multiply'; tg.lineWidth = 0.6; tg.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const x = r() * T, y = r() * T, a = r() * Math.PI, l = 3 + r() * 9; tg.strokeStyle = `rgba(150,138,120,${(0.08 + r() * 0.1).toFixed(3)})`; tg.beginPath(); tg.moveTo(x, y); tg.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); tg.stroke(); }
    g.fillStyle = g.createPattern(tt, 'repeat')!; g.fillRect(0, 0, cw, ch);
    // where the print sits: nothing in the middle (his face, the captions), growing toward the corners
    // and the foot of the frame, lighter where little David walks along the bottom middle
    const cx = cw / 2, cy = ch * 0.47, rx = Math.max(cw * 0.34, ch * 0.24), ry = ch * 0.42;
    const mask = (x: number, y: number) => {
      const e = Math.hypot((x - cx) / rx, (y - cy) / ry);
      const foot = smooth(0.8, 1, y / ch) * (0.35 + 0.65 * smooth(0.12, 0.36, Math.abs(x - cx) / cw));
      return Math.min(1, smooth(0.92, 1.55, e) + foot * 0.45);
    };
    // a quiet ink vignette, plum not black
    g.globalCompositeOperation = 'multiply';
    const vg = g.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.9, cx, cy, Math.hypot(cw, ch) * 0.62);
    vg.addColorStop(0, 'rgba(255,255,255,1)'); vg.addColorStop(1, 'rgb(214,208,222)');
    g.fillStyle = vg; g.fillRect(0, 0, cw, ch);
    // the halftone: a 45° screen whose dots grow with the mask, as a print's do into shadow
    const pitch = Math.max(5, Math.round(5 * dp)), half = pitch / 2, rmax = pitch * 0.36;
    g.fillStyle = 'rgb(218,213,225)'; g.beginPath();
    for (let j = 0, y = 0; y < ch + pitch; j++, y += half) {
      for (let x = (j % 2) * half; x < cw + pitch; x += pitch) {
        const m = mask(x, y); if (m < 0.06) continue;
        const rr = rmax * Math.sqrt(m); g.moveTo(x + rr, y); g.arc(x, y, rr, 0, Math.PI * 2);
      }
    }
    g.fill();
    return cv;
  }
  // `pixelRatio` is the page's (GoliathFall draws the 3D layer at the same ratio, so the two stay pixel-matched)
  function resize(pixelRatio?: number) {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    dp = pixelRatio ?? fallPixelRatio(window.devicePixelRatio || 1, window.matchMedia('(pointer: coarse)').matches);
    canvas.width = Math.round(W * dp); canvas.height = Math.round(H * dp);
    ratio = canvas.height / 1000; w = (W / H) * 1000;
    atlases.forEach((a) => a.resize(W, H, dp));
    bg.clear();
    bg.set('clouds', gradientBg([[0, '#f1dcc4'], [0.28, '#d9bfc0'], [0.6, '#8b93b8'], [1, '#34405f']], (g) => {
      const r = g.createRadialGradient(w * 0.5, 120, 0, w * 0.5, 120, 520); r.addColorStop(0, 'rgba(217,140,89,.26)'); r.addColorStop(1, 'rgba(217,140,89,0)'); g.fillStyle = r; g.fillRect(0, 0, w + 1, 1000);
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
    plate = makePlate();
  }

  // each city's walkable ground as the last render drew it, for the little 8-bit David who walks them (waveDavid.ts)
  let grounds: Ground[] = [];
  const addGround = (si: number, k: DOMMatrix, walkY: number, stops: Ground['stops'], range?: [number, number]) =>
    grounds.push({ si, city: SCENES[si].city || '', alpha: 1, walkY, stops, range, night: SCENES[si].mood === 'night', m: [k.a / dp, k.b / dp, k.c / dp, k.d / dp, k.e / dp, k.f / dp] });
  function drawScene(si: number, local: number, t: number, alpha: number) {
    const sc: Scene = SCENES[si]; const id: SceneId = sc.id;
    c.globalAlpha = alpha;
    const K = c.getTransform();   // the frame's units to the canvas, the camera's turn included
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
      if (sc.city === 'Copenhagen' && keystone > .002) {
        // Looking down the leap: the hanging towers converge on the street (a vanishing point past the
        // top of the inverted frame) and flare toward the lens. Drawn as thin rows of the same plate, each
        // widened about the centre by its height, so the perspective unwinds with the camera.
        const N = w < 760 ? 120 : 200, sx = atlasCv.width / w, sy = atlasCv.height / 1000;   // fewer rows on a phone: the steps stay under a pixel there
        for (let j = 0; j < N; j++) {
          const y0 = j * 1000 / N, hgt = 1000 / N + .6, s = 1 + keystone * Math.pow((y0 + 500 / N) / 620, 1.25);
          c.save();
          c.translate(w / 2, baseY); c.scale(approach * s, -approach); c.translate(-w / 2, 0);
          c.drawImage(atlasCv, 0, y0 * sy, atlasCv.width, hgt * sy, 0, y0, w, hgt); c.restore();
        }
      } else {
        c.save();
        c.translate(w / 2, baseY); c.scale(approach, -approach); c.translate(-w / 2, 0);
        c.drawImage(atlasCv, 0, 0, w, 1000); c.restore();
      }
      // the streets far below the towers' feet
      const ny = sc.city === 'New York';
      if (ny) {
        // New York's street hangs off the near block's own base, so it moves with that plate:
        // these match the atlas's offsets for its nearest layer (atlas.ts, render)
        // (the atlas canvas clips the plate at its own foot, so until the plate rises past it the base is baseY)
        const B = baseY - approach * Math.max(0, 48 * stage - 11), drift = -stage * 79 + Math.sin(t * 0.07 + 1.2) * 5;
        drawNewYorkCanyon(c, w, B, lc);
        drawNYStreet(c, w, B, approach, drift, t);
        { const u = nyUnit(w), narrow = w < 760, nq = u * (1 + .0076 * 126);   // his line: the near sidewalk's furniture line (nycStreet.ts, nyG)
          addGround(si, K.translate(w / 2, B).scale(approach, approach).translate(-w / 2 + drift, 0), 126 * u, [{ x: w * (narrow ? .7 : .24), half: 10 * nq }]); }   // the subway stair
      } else if (sc.city === 'Florence') {
        drawFlorenceGround(c, w, baseY, t, si, atlasCv, approach);   // the Arno holds the city's reflection
        { const narrow = w < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, w / 1150)), bw = narrow ? w * .6 : Math.min(300 * u, w * .22), bx = narrow ? w - bw * .92 : w * .5;
          addGround(si, K, florenceFoot(w, baseY).par, [], [-1e4, bx - 6]); }   // along the lungarno's parapet, upstream of the Ponte Vecchio (which stands in front of it; florence.ts)
      } else {
        const s0 = baseY - 40;
        const st = c.createLinearGradient(0, s0, 0, 1000);
        st.addColorStop(0, 'rgba(30,33,64,0)'); st.addColorStop(0.25, '#1e2140'); st.addColorStop(1, '#0F111D');
        c.fillStyle = st; c.fillRect(0, s0, w + 1, 1000 - s0 + 1);
        if (sc.city === 'College Park') {
          drawCollegeParkGround(c, w, baseY, t, si);
          const mall = collegeParkMall(w, baseY);
          addGround(si, K, mall.y0 + mall.lh * 0.72, [{ x: mall.testudoX, half: mall.testudoHalf }]);   // the front of the lawn; Testudo
        } else if (sc.city === 'Copenhagen') {
          const B = baseY - approach * Math.max(0, 48 * stage - 11);
          drawCopenhagenGround(c, w, B, t, si);   // the quay stands under the near plate (as New York's street)
          addGround(si, K, B + 1 + 13 * (w < 760 ? .82 : Math.max(.7, Math.min(1.1, w / 1150))) * .55, []);   // on the quay's cobbles
        } else {
          drawWater(c, w, baseY, t, sc.city || 'London', si);
          addGround(si, K, baseY + 4, []);   // the embankment's edge
        }
      }
      if (sc.mood === 'dusk') {
        const g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, 'rgba(255,121,198,.06)'); g.addColorStop(0.55, 'rgba(255,121,198,.12)'); g.addColorStop(1, 'rgba(255,184,108,.22)');
        c.fillStyle = g; c.fillRect(0, 0, w + 1, 1000);
      } else if (sc.mood === 'night') {
        if (starTile) { const a0 = c.globalAlpha; c.globalAlpha = a0 * 0.7; c.drawImage(starTile, 0, 0, w, 1000); c.globalAlpha = a0; }
      }
      // Colour lives in the sky and individual depth plates (atlas.ts), not a frame-wide filter.
      if (sc.city === 'College Park') drawCollegeParkTraffic(c, w, baseY, t);   // after the light's wash, so the buses stay white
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
    const ink = colorScript(sc.city, sc.id).haze;
    const [r0, g0, b0] = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));
    const g = c.createLinearGradient(0, 0, 0, 1000);
    g.addColorStop(0, `rgba(${r0},${g0},${b0},${(0.14 * a).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${r0},${g0},${b0},${(0.42 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(${r0 - 12},${g0 - 12},${b0 - 12},${(0.58 * a).toFixed(3)})`);
    c.fillStyle = g; c.fillRect(-60, -60, w + 120, 1120);
  }

  // the air past him: a few tapered slipstream curves in the edge bands, drawn only while the page is
  // actually scrolling, at a strength set by how fast; the middle (his face) and the stopped frame stay quiet
  const STREAKS = (() => {
    const r = random(404), out: { side: number; u: number; y0: number; sp: number; len: number; wd: number; cyan: boolean }[] = [];
    for (let k = 0; k < 14; k++) out.push({ side: k % 2 ? 1 : -1, u: Math.pow(r(), 0.7), y0: r() * 1400, sp: 0.7 + r() * 0.8, len: 130 + r() * 190, wd: 1.3 + r() * 2.2, cyan: k % 5 === 2 });
    return out;
  })();
  let lastFp = -1, lastNow = 0, vel = 0, rush = 0;
  let keystone = 0;   // the homage's downward perspective, 0 once the camera has levelled
  function streaks(fp: number) {
    if (rush < 0.02) return;
    const band = Math.max(90, Math.min(w * 0.24, 300)), dir = vel >= 0 ? -1 : 1;   // falling: the air rises past him
    const a0 = c.globalAlpha;
    for (const s of STREAKS) {
      const x = s.side < 0 ? s.u * band : w - s.u * band;
      const y = 1200 - ((s.y0 + fp * 6000 * s.sp) % 1400);
      const fade = smooth(70, 230, y) * (1 - smooth(880, 990, y)) * (1 - 0.5 * s.u);
      if (fade <= 0.01) continue;
      const L = s.len * (0.45 + 0.75 * rush), wd = s.wd * (0.6 + 0.6 * rush);
      const hx = x + s.side * L * 0.13, hy = y + dir * L;           // the head leans out, as air parting round him
      const mx = (x + hx) / 2 + s.side * L * 0.08, my = (y + hy) / 2;
      c.globalAlpha = a0 * rush * fade * (s.cyan ? 0.45 : 0.6);
      c.fillStyle = s.cyan ? '#82c8d4' : '#fff0d5';
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(mx + wd, my, hx, hy); c.quadraticCurveTo(mx - wd, my, x, y);
      c.fill();
    }
    c.globalAlpha = a0;
  }

  // Between two 3D cities: no plate of either, just their air, crossing from one sky to the next.
  function air(a: number, b: number, k: number) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    const cw = c.canvas.width, ch = c.canvas.height;
    [a, b].forEach((si, n) => {
      const sc = SCENES[si], ink = colorScript(sc.city, sc.id), g = c.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, ink.sky[0]); g.addColorStop(0.6, ink.sky[2]); g.addColorStop(1, ink.haze);
      c.globalAlpha = n ? k : 1; c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    });
    c.globalAlpha = 1;
  }

  // reduce: the page's prefers-reduced-motion; no slipstream then (t is already held at 0 by the page)
  // spatial: which chapters the 3D world draws right now (absent: plates only, as with ?world=plates)
  function render(fp: number, t: number, reduce = false, roll = 0, spatial?: SpatialTest) {
    if (!W) return;
    grounds = [];
    const sp: SpatialTest = spatial ?? (() => false);
    // The WebGL sky is opaque except during a 3D chapter's dissolves (spatialEdges).
    // During those paint the *adjacent* chapter, never this city's old plate; between
    // two 3D cities, paint only the air between them.
    const index=sceneAt(fp);
    if(sp(index)){
      const start=SCENE_START[index],end=SCENE_START[index+1],u=(fp-start)/(end-start);
      const [eIn,eOut]=spatialEdges(index,sp);
      const hold=()=>{lastFp=fp;lastNow=performance.now()/1000;vel=0;rush=0;};
      if(u>=eIn && u<=1-eOut){hold();return;}
      const toward=u<.5?index-1:index+1;
      if(toward>=0 && toward<SCENES.length && sp(toward)){
        const b=u<.5?start:end,span=SPATIAL_HANDOFF*(end-start);
        hold();air(Math.min(index,toward),Math.max(index,toward),smooth(b-span,b+span,fp));return;
      }
      fp=u<.5?start-.00001:end+.00001;
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.scale(ratio, ratio);
    {  // scroll velocity in fall units per second, with a quick attack and a slower release
      const now = performance.now() / 1000, dt = lastNow ? Math.min(0.25, Math.max(0.004, now - lastNow)) : 0.016;
      const d = lastFp < 0 || Math.abs(fp - lastFp) > 0.04 ? 0 : fp - lastFp;   // a jump (load, anchor) isn't speed
      vel += (d / dt - vel) * (1 - Math.exp(-dt / 0.12));
      const target = reduce ? 0 : smooth(0.006, 0.08, Math.abs(vel));
      rush += (target - rush) * (1 - Math.exp(-dt / (target > rush ? 0.08 : 0.3)));
      lastFp = fp; lastNow = now;
    }

    // One camera roll for the homage; it is completely upright before David appears.
    // Overscan follows the rotation, so there are no unpainted triangles during the unwind.
    const rot = 0.035 * Math.sin(t * 0.06) + (fp - 0.5) * 0.07 - roll;
    keystone = .62 * smooth(.3, 1, Math.abs(roll) / Math.PI);
    const cover = Math.max(1.09, Math.abs(Math.cos(rot)) + Math.abs(Math.sin(rot)) * Math.max(w / 1000, 1000 / w));
    c.save(); c.translate(w / 2, 500); c.rotate(rot); c.scale(cover, cover); c.translate(-w / 2, -500);
    const i = sceneAt(fp);
    const len = (k: number) => SCENE_START[k + 1] - SCENE_START[k];
    const local = (k: number) => (fp - SCENE_START[k]) / len(k);
    const nextB = SCENE_START[i + 1], prevB = SCENE_START[i];
    let inc = -1, incA = 0;   // the scene coming in over another, and how far
    if ((i < SCENES.length - 1 && sp(i + 1) && fp > nextB - BLEND) || (i > 0 && sp(i - 1) && fp < prevB + BLEND)) {
      drawScene(i,local(i),t,1);
    } else if (i < SCENES.length - 1 && fp > nextB - BLEND) {
      drawScene(i, local(i), t, 1);
      inc = i + 1; incA = smooth(nextB - BLEND, nextB + BLEND * 0.45, fp);
      drawScene(i + 1, local(i + 1), t, incA);
      mist(i + 1, 1 - Math.abs(fp - nextB) / (BLEND * 0.8));
    } else if (i > 0 && fp < prevB + BLEND) {
      drawScene(i - 1, local(i - 1), t, 1);
      inc = i; incA = smooth(prevB - BLEND, prevB + BLEND * 0.45, fp);
      drawScene(i, local(i), t, incA);
      mist(i, 1 - Math.abs(fp - prevB) / (BLEND * 0.8));
    } else drawScene(i, local(i), t, 1);
    if (inc >= 0) grounds.forEach((gr) => { gr.alpha = gr.si === inc ? incA : 1 - incA; });   // how much of each ground shows
    c.restore();

    // The night shot holds its breath; fast scroll does not turn the void into a wind tunnel.
    if (!reduce && SCENES[i].id !== 'night') streaks(fp);

    // Goliath himself is the 3D figure, drawn over this plate by the page (GoliathFall.tsx)

    // print: one baked plate, fixed to the paper
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (plate) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.7; c.drawImage(plate, 0, 0); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  return { resize, render, grounds: () => grounds };
}
