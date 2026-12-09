// The little 8-bit David from Sling (design 02b "Linen, more muscular": src/components/sling/game/david-linen.ts),
// for the homepage: he peeks up from behind the College Park caption, waves, hops down to the Mall and walks it.
// His pixels are the game's own; the frames the game doesn't have (a one-armed wave, a walk) are built from its
// 'stand' frame, and the curls that trail behind or above his head in the game's motion frames are cut off,
// so only the main poof of curls is left (the game's separate curl trail, drawCurlTrail, isn't drawn at all).
import { LINEN_ROWS, LINEN_KEY, LINEN_W, LINEN_OX } from '../sling/game/david-linen';

export const SPRITE_W = LINEN_W;
/** column of his feet's centre in every frame (x = 0) */
export const SPRITE_OX = LINEN_OX;
const SPRITE_H = 26;   // rows in 'stand' (his feet's outline is the last)

const STAND = LINEN_ROWS.stand;
const HAIR = 'abcd';

/** Keep only the main poof: curls (and their outline) beyond the 'stand' frame's head, wherever this frame's
 *  head is, are cleared, and the poof itself is redrawn as in 'stand'. */
function mainPoofOnly(rows: string[]): string[] {
  const face = (rs: string[]) => { for (let y = 0; y < rs.length; y++) { const x = rs[y].indexOf('NppN'); if (x >= 0) return [x, y]; } return null; };
  const at = face(rows), ref = face(STAND);
  if (!at || !ref) return rows.slice();
  const dx = at[0] - ref[0], dy = at[1] - ref[1];
  const g = rows.map((r) => r.split(''));
  const inHead = (x: number, y: number) => { const sy = y - dy, sx = x - dx; return sy >= 0 && sy < 10 && sx >= 0 && sx < LINEN_W && STAND[sy][sx] !== '.'; };
  // stray curls: hair pixels outside the head, and the outline round them (only outline that touches them)
  const stray = new Set<number>();
  for (let y = 0; y < g.length; y++) for (let x = 0; x < LINEN_W; x++) if (HAIR.includes(g[y][x]) && !inHead(x, y)) stray.add(y * 64 + x);
  let grew = true;
  while (grew) {
    grew = false;
    for (let y = 0; y < g.length; y++) for (let x = 0; x < LINEN_W; x++) {
      if (g[y][x] !== 'o' || inHead(x, y) || stray.has(y * 64 + x)) continue;
      let near = false;
      for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) if (stray.has((y + j) * 64 + x + i) && HAIR.includes(g[y + j]?.[x + i] ?? '.')) { near = true; break; }
      if (near) { stray.add(y * 64 + x); grew = true; }
    }
  }
  stray.forEach((k) => { g[k >> 6][k & 63] = '.'; });
  // anything above the head's top row is a trailing curl too
  for (let y = 0; y < dy; y++) for (let x = 0; x < LINEN_W; x++) if (HAIR.includes(g[y][x]) || g[y][x] === 'o') g[y][x] = '.';
  // the poof, exactly as in 'stand' (rows 0-3 of it are curls and their outline)
  for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < LINEN_W; sx++) {
    const y = sy + dy, x = sx + dx; if (y < 0 || y >= g.length || x < 0 || x >= LINEN_W) continue;
    if (STAND[sy][sx] !== '.') g[y][x] = STAND[sy][sx];
  }
  return g.map((r) => r.join(''));
}

// 'stand' with the near (front) arm lowered out of the way, so a waving arm can be drawn up from the shoulder
const ARMLESS: Record<number, string> = {
  12: '.......otuTutvuTvo........',
  13: '.......ovvoutTuTo.........',
  14: '.......omnotvuto..........',
  15: '.......omnoLzllo..........',
  16: '.......omnoqrrso..........',
  17: '........ooorsPro..........',
};
// the waving arm, rolled teal sleeve to the elbow, forearm up, open hand: hand upright (A) and tipped out (B)
const WAVE_A: Record<number, string> = {
  0: '..........ooo.oo....ooo...',
  1: '........oocdcodco..opnpo..',
  2: '.......ocdcbcdcdbo.onpno..',
  3: '.......obcbdcacbdo.omnno..',
  4: '.......oabnNppNpbo.omno...',
  5: '........obkNONNQNo.omno...',
  6: '........oamNnpNpo..omno...',
  7: '.........obmeeeeo.otvvo...',
  8: '.........ofewwweootuvo....',
  9: '.........ooeffeootuvo.....',
  10: '........otuvkvvutuvo......',
  11: '.......otuTvtvvTvuo.......',
};
const WAVE_B: Record<number, string> = {
  ...WAVE_A,
  0: '..........ooo.oo......ooo.',
  1: '........oocdcodco....opnpo',
  2: '.......ocdcbcdcdbo...onpno',
  3: '.......obcbdcacbdo..omnno.',
  4: '.......oabnNppNpbo..omno..',
};
// a walk from the game's own leg pixels: a stride (the 'fall' frame's spread legs, carried to the ground),
// 'stand' passing, and the stride again with the near and far legs' shading swapped
const STRIDE: Record<number, string> = {
  20: '.........orsooqro.........',
  21: '........orso.oqro.........',
  22: '........orso..oqro........',
  23: '.......orso...oqro........',
  24: '.......oxyo...oxxyo.......',
  25: '........oo.....ooo........',
};
const STRIDE2: Record<number, string> = {
  ...STRIDE,
  20: '.........oqroorso.........',
  21: '........oqro.orso.........',
  22: '........oqro..orso........',
  23: '.......oqro...orso........',
};
const over = (base: string[], rows: Record<number, string>) => base.map((r, y) => rows[y] ?? r);

export const FRAMES: Record<string, string[]> = {
  stand: STAND.slice(),
  blink: LINEN_ROWS.blink.slice(),
  waveA: over(over(STAND, ARMLESS), WAVE_A),
  waveB: over(over(STAND, ARMLESS), WAVE_B),
  walk0: over(STAND, STRIDE),
  walk1: STAND.slice(),
  walk2: over(STAND, STRIDE2),
  walk3: STAND.slice(),
  hop: mainPoofOnly(LINEN_ROWS.peak),
  drop: mainPoofOnly(LINEN_ROWS.fall),
  land: mainPoofOnly(LINEN_ROWS.squash),
};
export const WALK = ['walk0', 'walk1', 'walk2', 'walk3'];

/** Paint each frame (and its mirror image) once into a tiny canvas, one canvas pixel per sprite pixel. */
export function paintFrames(): Record<string, [HTMLCanvasElement, HTMLCanvasElement]> {
  const out: Record<string, [HTMLCanvasElement, HTMLCanvasElement]> = {};
  Object.keys(FRAMES).forEach((name) => {
    const rows = FRAMES[name];
    const pair = [false, true].map((flip) => {
      const c = document.createElement('canvas'); c.width = LINEN_W; c.height = rows.length;
      const g = c.getContext('2d')!;
      rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const k = row[x]; if (k === '.') continue; g.fillStyle = LINEN_KEY[k]; g.fillRect(flip ? LINEN_W - 1 - x : x, y, 1, 1); } });
      return c;
    });
    out[name] = [pair[0], pair[1]];
  });
  return out;
}

// ---------------- the little David on the page ----------------
// He lives on his own canvas (one canvas pixel per sprite pixel, scaled up by a whole number with
// image-rendering: pixelated), over the painted fall and under the 3D Goliath and the words.
// His clock: popping up shortly after the College Park caption shows, then (seconds)
const DELAY = 0.35, RISE = 0.4, WAVE0 = 1.15, WAVE1 = 3.25, HOP = 3.45, SWAP = 0.175;
const REVEAL = 14;                       // sprite rows that show over the caption's top edge (head, wave and chest)
const RISE_STEPS = [4, 9, 15, 14];       // a whole-pixel pop with a one-pixel overshoot
const G = 2400;                          // his gravity, CSS px/s²
const LAND = 0.18, STEP = 0.12, PACE = 18, PAUSE_T = 1.8, PAUSE_END = 0.7;   // PACE: sprite px a second

export interface Mall { y0: number; lh: number; testudoX: number; testudoHalf: number; w: number; alpha: number; m: [number, number, number, number, number, number] }
export interface WaveInput {
  now: number;                 // ms
  pin: number | null;          // QA: his clock held at this many seconds (?wd=)
  caption: HTMLElement | null; // the College Park caption
  captionO: number;            // its opacity this frame
  side: -1 | 0 | 1;            // -1 the fall is before the caption's span, 1 past it, 0 within it
  mall: Mall | null;           // where the Mall was drawn (null when College Park isn't on screen)
  reduce: boolean;
}

export function makeWaveDavid(cv: HTMLCanvasElement) {
  const g = cv.getContext('2d')!;
  const frames = paintFrames();
  let S = 2, W = 0, H = 0;
  let lastRect: { right: number; width: number; top: number } | null = null, lastFs = 0;
  let phase: 'hidden' | 'run' | 'duck' = 'hidden', t0 = 0, duckT = 0, duckFrom = 0, landXs: number | null = null, drawn = false;

  const size = () => {
    const w = window.innerWidth, h = window.innerHeight;
    if (w === W && h === H) return;
    W = w; H = h; S = Math.max(2, Math.min(3, Math.round(Math.min(W, H) / 300)));
    cv.width = Math.ceil(W / S); cv.height = Math.ceil(H / S);
    cv.style.width = cv.width * S + 'px'; cv.style.height = cv.height * S + 'px';
    drawn = true;
  };
  const clear = () => { if (drawn) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); drawn = false; } };
  /** a frame with his feet's centre at CSS px (x, y); clipBelow hides whatever is below that CSS y */
  const draw = (name: string, x: number, y: number, face: number, clipBelow: number | null = null, alpha = 1) => {
    const img = frames[name][face < 0 ? 1 : 0];
    const ox = face < 0 ? SPRITE_W - 1 - SPRITE_OX : SPRITE_OX;
    const fx = Math.round(x / S), fy = Math.round(y / S);
    g.save(); g.globalAlpha = alpha;
    if (clipBelow !== null) { g.beginPath(); g.rect(0, 0, cv.width, Math.round(clipBelow / S)); g.clip(); }
    g.drawImage(img, fx - ox, fy - img.height);
    g.restore(); drawn = true;
  };

  // the Mall: scene units <-> CSS px
  const walkY = (m: Mall) => m.y0 + m.lh * 0.72;   // the front of the lawn, just before Testudo's plinth (at 0.62)
  const toScreen = (m: Mall, xs: number) => { const [a, b, c, d, e, f] = m.m, ys = walkY(m); return [a * xs + c * ys + e, b * xs + d * ys + f] as const; };
  const toScene = (m: Mall, X: number) => { const [a, , c, , e] = m.m; return (X - c * walkY(m) - e) / a; };

  /** where he stops to look at Testudo, either side of the plinth (scene x) */
  const beside = (m: Mall) => { const pad = (11 * S) / m.m[0]; return [m.testudoX - m.testudoHalf - pad, m.testudoX + m.testudoHalf + pad] as const; };
  /** where he lands: down and a little in from the caption, but never on Testudo's plinth */
  const landAt = (m: Mall, peekX: number) => {
    let xs = toScene(m, Math.max(16 * S, Math.min(W - 16 * S, peekX - 60 * S)));
    const [TL, TR] = beside(m), pad = (16 * S) / m.m[0];
    if (xs > TL - pad && xs < TR + pad) xs = toScene(m, peekX) > m.testudoX ? TR + pad : TL - pad;
    return xs;
  };
  /** where he is on his walk, `tau` seconds after landing at scene x `x0` */
  const walkAt = (m: Mall, x0: number, tau: number) => {
    const L = toScene(m, 14 * S), R = toScene(m, W - 14 * S), [TL, TR] = beside(m);
    const stops = [{ x: TL, face: 1, pause: PAUSE_T }, { x: R, face: 0, pause: PAUSE_END }, { x: TR, face: -1, pause: PAUSE_T }, { x: L, face: 0, pause: PAUSE_END }];
    const v = (PACE * S) / m.m[0];
    let i = x0 < TL ? 0 : x0 < TR ? 1 : 2, x = x0, face = i === 2 ? -1 : 1, walked = 0;
    for (let n = 0; n < 400; n++) {
      const s = stops[i], dist = Math.abs(s.x - x), dir = s.x >= x ? 1 : -1, dur = dist / v;
      if (tau < dur) return { x: x + dir * v * tau, face: dir, frame: WALK[Math.floor((walked + tau) / STEP) % 4] };
      tau -= dur; walked += dur; x = s.x; face = s.face || dir;
      if (tau < s.pause) {
        const blink = s.pause > 1 && tau > 0.9 && tau < 1.02;
        return { x, face, frame: blink ? 'blink' : 'stand' };
      }
      tau -= s.pause; i = (i + 1) % 4;
    }
    return { x, face, frame: 'stand' };
  };

  function update(inp: WaveInput) {
    size();
    const { caption, mall } = inp;
    const vis = mall ? Math.max(0, Math.min(1, mall.alpha)) : 0;
    const rect = caption && inp.captionO > 0.004 ? caption.getBoundingClientRect() : null;
    // (the caption's last place is kept, so a hop that outlasts the caption doesn't jump)
    if (rect) lastRect = { right: rect.right, width: rect.width, top: rect.top };
    const box = rect || lastRect;
    const peekX = box ? box.right - Math.min(box.width * 0.2, 70 * S / 3 + 40) : W * 0.7;
    // the edge he hides behind: the tops of the first line's letters (not the line box, which starts higher)
    const fs = rect && caption ? parseFloat(getComputedStyle(caption.querySelector('strong') || caption).fontSize) || 0 : 0;
    if (fs) lastFs = fs;
    const edge = box ? box.top + lastFs * 0.3 : 0;
    clear();

    // reduced motion: no pop, no loop, no walk. A still wave over the caption while it shows; after it, he stands on the Mall
    if (inp.reduce) {
      phase = 'hidden';
      if (rect && inp.captionO > 0.5) draw('waveA', peekX, edge + (SPRITE_H - REVEAL) * S, 1, edge);
      else if (inp.side > 0 && mall && vis > 0.05) {
        const [X, Y] = toScreen(mall, mall.testudoX - mall.testudoHalf - (11 * S) / mall.m[0]);
        draw('stand', X, Y, 1, null, vis);
      }
      return;
    }

    let e: number;
    if (inp.pin !== null) { e = inp.pin; landXs = null; }
    else {
      const shown = rect !== null && inp.captionO > 0.5;
      if (phase === 'hidden' && shown && inp.side === 0) { phase = 'run'; t0 = inp.now; landXs = null; }
      e = (inp.now - t0) / 1000;
      if (phase === 'run' && e < HOP && inp.captionO < 0.35) {
        // the caption is leaving while he's still at it: back down behind it, or (scrolling on) straight to the hop
        if (inp.side > 0) { t0 = inp.now - HOP * 1000; e = HOP; }
        else { phase = 'duck'; duckT = inp.now; duckFrom = revealAt(e); }
      }
      if (phase === 'run' && e > HOP + 0.4 && vis < 0.05) phase = 'hidden';   // College Park has gone by
      if (phase === 'duck') {
        const k = (inp.now - duckT) / 220, r = Math.round(duckFrom * (1 - Math.min(1, k)) / 3) * 3;
        if (k >= 1 || !rect) { phase = 'hidden'; return; }
        draw('stand', peekX, edge + (SPRITE_H - r) * S, 1, edge);
        return;
      }
      if (phase !== 'run') return;
    }

    if (e < HOP) {
      if (!rect) return;
      const r = revealAt(e);
      if (r <= 0) return;
      const name = e < WAVE0 ? (e > WAVE0 - 0.25 && e < WAVE0 - 0.13 ? 'blink' : 'stand') : e < WAVE1 ? (Math.floor((e - WAVE0) / SWAP) % 2 ? 'waveB' : 'waveA') : 'stand';
      draw(name, peekX, edge + (SPRITE_H - r) * S, 1, edge);
      return;
    }

    // the hop: up over the caption's edge, then down to the lawn
    const y0 = edge + (SPRITE_H - REVEAL) * S, apex = edge - 9 * S;
    const tUp = Math.sqrt((2 * (y0 - apex)) / G);
    let gx: number, gy: number;
    if (mall && landXs !== null) [gx, gy] = toScreen(mall, landXs);
    else if (mall) [gx, gy] = toScreen(mall, landAt(mall, peekX));
    else { gx = peekX - 30 * S; gy = H + 40 * S; }
    const tDown = Math.sqrt((2 * Math.max(0, gy - apex)) / G), T = tUp + tDown, tau = e - HOP;
    if (tau < T) {
      const k = tau / T, x = peekX + (gx - peekX) * k;
      const y = tau < tUp ? apex + 0.5 * G * (tUp - tau) ** 2 : apex + 0.5 * G * (tau - tUp) ** 2;
      const face = gx < peekX ? -1 : 1;
      draw(tau < tUp ? 'hop' : 'drop', x, y, face, tau < tUp * 0.8 && y > edge ? edge : null, rect ? 1 : vis);
      return;
    }
    if (!mall || vis <= 0.01) return;
    if (landXs === null && inp.pin === null) landXs = toScene(mall, gx);
    const x0 = landXs ?? toScene(mall, gx);   // (QA's held clock works it out afresh each frame)
    const tw = tau - T;
    if (tw < LAND) { const [X, Y] = toScreen(mall, x0); draw('land', X, Y, gx < peekX ? -1 : 1, null, vis); return; }
    const at = walkAt(mall, x0, tw - LAND);
    const [X, Y] = toScreen(mall, at.x);
    draw(at.frame, X, Y, at.face, null, vis);
  }
  function revealAt(e: number) {
    if (e < DELAY) return 0;
    if (e < DELAY + RISE) return RISE_STEPS[Math.min(RISE_STEPS.length - 1, Math.floor(((e - DELAY) / RISE) * RISE_STEPS.length))];
    if (e > WAVE1 && e < HOP) return REVEAL - 2;   // a crouch before the hop
    return REVEAL;
  }
  return { update, clear };
}
