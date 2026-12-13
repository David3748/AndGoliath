// The little 8-bit David from Sling (design 02b "Linen, more muscular": src/components/sling/game/david-linen.ts),
// for the homepage: he peeks up from behind the College Park caption, waves, hops down to the Mall and walks it.
// His pixels are the game's own; the frames the game doesn't have (a one-armed wave, a walk) are built from its
// 'stand' frame, and the curls that trail behind or above his head in the game's motion frames are cut off,
// so only the main poof of curls is left (the game's separate curl trail, drawCurlTrail, isn't drawn at all).
import { LINEN_ROWS, LINEN_KEY, LINEN_W, LINEN_OX, handOf } from '../sling/game/david-linen';
import { drawCord, drawPouch } from '../sling/game/engine-art';
import { projectLine, unprojectLine } from './spatial/projection';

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
// He lives on his own canvas, at the screen's own device pixels: each sprite pixel is a whole number of device
// pixels (K), so he's crisp at any devicePixelRatio, and he's placed to the device pixel, so his feet keep to a
// ground that moves smoothly (scrolling, the camera's slow turn) instead of snapping in whole sprite pixels.
// He's over the painted fall and under the 3D Goliath and the words.
// He first pops up behind the College Park caption, waves and hops down to the Mall; from then on, whenever a
// city's ground is on screen he drops in from the sky (he's falling too) and walks it, the sling in his hand.
// His clock at the caption (seconds after it shows):
const DELAY = 0.35, RISE = 0.4, WAVE0 = 1.15, WAVE1 = 3.25, HOP = 3.45, SWAP = 0.175;
const REVEAL = 14;                       // sprite rows that show over the caption's top edge (head, wave and chest)
const RISE_STEPS = [4, 9, 15, 14];       // a whole-pixel pop with a one-pixel overshoot
const G = 2400;                          // his gravity, CSS px/s²
const GONE = 0.3;                        // a ground this faded (the next city over it) is one he's left
const LAND = 0.18, STEP = 0.12, PACE = 18, PAUSE_T = 1.8, PAUSE_END = 0.7;   // PACE: sprite px a second

/** A city's walkable line as the fall drew it: m maps its units to CSS px (the camera's turn included). */
export interface Ground { si: number; city: string; alpha: number; walkY: number; stops: { x: number; half: number }[]; range?: [number, number]; night?: boolean; m: [number, number, number, number, number, number]; projection?: [number, number, number, number, number, number]; pixelScale?: number }
export interface WaveCapture { image: HTMLCanvasElement; rect: {x:number;y:number;width:number;height:number}; foot:{x:number;y:number}; si:number }
export interface WaveInput {
  now: number;                 // ms
  pin: number | null;          // QA: his clock held at this many seconds (?wd=)
  caption: HTMLElement | null; // the College Park caption
  captionO: number;            // its opacity this frame
  side: -1 | 0 | 1;            // -1 the fall is before the caption's span, 1 past it, 0 within it
  floor: number;               // CSS y of the page's bottom bar: a ground below it isn't one he can be seen on
  grounds: Ground[];           // the cities' grounds drawn this frame (none when the painted fall is off)
  reduce: boolean;
}
// the game's frame each of these borrows his hand from
const HAND_OF: Record<string, string> = { hop: 'peak', drop: 'fall', land: 'squash' };

export function makeWaveDavid(cv: HTMLCanvasElement) {
  const g = cv.getContext('2d')!;
  const frames = paintFrames();
  // S: CSS px per sprite px (K / dpr), K: device px per sprite px (a whole number)
  let S = 2, K = 2, baseS = 2, baseK = 2, dpr = 1, W = 0, H = 0;
  const captureCanvas=document.createElement('canvas');const captureCtx=captureCanvas.getContext('2d')!;
  let foot:{x:number;y:number}|null=null, sceneForDraw=-1;
  let dirty: [number, number, number, number] | null = null;   // device px drawn since the last clear
  let lastRect: { right: number; width: number; top: number } | null = null, lastFs = 0;
  // 'pop': at the caption (t0); 'duck': back behind it; 'ground': on scene gsi since enterT, arrived by hopping
  // off the caption or dropping from the sky, landing at scene x landXs
  let mode: 'hidden' | 'pop' | 'duck' | 'ground' = 'hidden', popped = false, seen = false;
  let t0 = 0, duckT = 0, duckFrom = 0, gsi = -1, enterT = 0, via: 'hop' | 'sky' = 'sky', landXs: number | null = null;

  const size = () => {
    const w = window.innerWidth, h = window.innerHeight, r = window.devicePixelRatio || 1;
    if (w === W && h === H && r === dpr) return;
    W = w; H = h; dpr = r;
    K = Math.max(1, Math.round(Math.max(2, Math.min(3, Math.round(Math.min(W, H) / 300))) * dpr)); S = K / dpr; baseK=K;baseS=S;
    cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
    cv.style.width = cv.width / dpr + 'px'; cv.style.height = cv.height / dpr + 'px';
    g.imageSmoothingEnabled = false; dirty = null;
  };
  const clear = () => { if (dirty) { g.setTransform(1, 0, 0, 1, 0, 0); const [x0, y0, x1, y1] = dirty; g.clearRect(x0, y0, x1 - x0, y1 - y0); dirty = null; } };
  /** a frame with his feet's centre at CSS px (x, y), the sling in his back hand (its pouch at dx, dy from the hand);
   *  clipBelow hides whatever is below that CSS y */
  let night = false;   // under a night sky (London) he's dimmed like the city
  // where he was last drawn (CSS px, his chest), so the big guy can look at him
  let seenAt: { x: number; y: number } | null = null;
  const draw = (name: string, x: number, y: number, face: number, clipBelow: number | null, alpha: number, pouch: [number, number] = [0, 7]) => {
    foot = {x,y};
    if (alpha > 0.3) seenAt = { x, y: y - 9 * K / dpr };
    const img = frames[name][face < 0 ? 1 : 0];
    const ox = face < 0 ? SPRITE_W - 1 - SPRITE_OX : SPRITE_OX;
    // his feet's centre to the device pixel; the sprite drawn from there in whole K-pixel blocks
    const fx = Math.round(x * dpr), fy = Math.round(y * dpr);
    const box: [number, number, number, number] = [Math.max(0, fx - 34 * K), Math.max(0, fy - 44 * K), Math.min(cv.width, fx + 34 * K), Math.min(cv.height, fy + 14 * K)];
    dirty = dirty ? [Math.min(dirty[0], box[0]), Math.min(dirty[1], box[1]), Math.max(dirty[2], box[2]), Math.max(dirty[3], box[3])] : box;
    g.save(); g.globalAlpha = alpha;
    // (clipped on a sprite row's edge, so no row is cut in half)
    if (clipBelow !== null) { const cy = fy - Math.round((fy - clipBelow * dpr) / K) * K; g.beginPath(); g.rect(0, 0, cv.width, cy); g.clip(); }
    g.setTransform(K, 0, 0, K, fx, fy);
    g.drawImage(img, -ox, -img.height);
    // the sling (Sling's own cord and pouch): from his back hand, the pouch swinging under it
    const [hx, hy] = handOf(HAND_OF[name] || 'stand'), ax = hx * face, ay = -2 + hy;
    const px = ax + pouch[0] * face, py = ay + pouch[1];
    drawCord(g, ax, ay, px, py - (pouch[1] > 0 ? 1 : -1)); drawPouch(g, px, py, false);
    if (night) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(28,26,72,.38)'; g.fillRect(-20, -40, 40, 44); }
    g.restore();
  };

  // a ground: its units <-> CSS px, along his walking line
  const toScreen = (gr: Ground, xs: number) => { if(gr.projection)return projectLine(gr.projection,xs);const [a, b, c, d, e, f] = gr.m; return [a * xs + c * gr.walkY + e, b * xs + d * gr.walkY + f] as const; };
  const toScene = (gr: Ground, X: number) => { if(gr.projection)return unprojectLine(gr.projection,X);const [a, , c, , e] = gr.m; return (X - c * gr.walkY - e) / a; };
  const groundScale=(gr?:Ground)=>{K=gr?.pixelScale!==undefined?Math.max(1,Math.round(gr.pixelScale*dpr)):baseK;S=K/dpr;sceneForDraw=gr?.si??-1;};
  const pad = (gr: Ground) => (11 * S) / gr.m[0];
  /** the stretch he walks: the screen less a margin, within the ground's own range */
  const ends = (gr: Ground) => {
    const L = toScene(gr, 14 * S), R = toScene(gr, W - 14 * S), [r0, r1] = gr.range || [-1e9, 1e9];
    const l = Math.max(L, r0 + pad(gr)), r = Math.min(R, r1 - pad(gr));
    return l < r ? [l, r] : [L, R];
  };
  /** where he lands: at screen x X, but never on a landmark */
  const landAt = (gr: Ground, X: number) => {
    const [l, r] = ends(gr);
    let xs = Math.max(l, Math.min(r, toScene(gr, X)));
    for (const st of gr.stops) { const q = (16 * S) / gr.m[0]; if (xs > st.x - st.half - q && xs < st.x + st.half + q) xs = xs > st.x ? st.x + st.half + q : st.x - st.half - q; }
    return xs;
  };
  /** where he is on his walk, `tau` seconds after landing at x0: edge to edge and back, stopping beside each
   *  landmark (facing it) on the way, and a moment at each end */
  const walkAt = (gr: Ground, x0: number, tau: number) => {
    const [L, R] = ends(gr), p = pad(gr);
    const stops = gr.stops.filter((st) => st.x - st.half - p > L && st.x + st.half + p < R).sort((a, b) => a.x - b.x);
    const way = [
      ...stops.map((st) => ({ x: st.x - st.half - p, face: 1, pause: PAUSE_T })), { x: R, face: -1, pause: PAUSE_END },
      ...stops.slice().reverse().map((st) => ({ x: st.x + st.half + p, face: -1, pause: PAUSE_T })), { x: L, face: 1, pause: PAUSE_END },
    ];
    // set off toward the nearest landmark (or the far end)
    const near = stops.slice().sort((a, b) => Math.abs(a.x - x0) - Math.abs(b.x - x0))[0];
    const dir0 = near ? (near.x < x0 ? -1 : 1) : (x0 < (L + R) / 2 ? 1 : -1);
    let i = way.findIndex((wp, k) => (dir0 > 0 ? k <= stops.length : k > stops.length) && (wp.x - x0) * dir0 > 0);
    if (i < 0) i = dir0 > 0 ? stops.length : way.length - 1;
    const v = (PACE * S) / gr.m[0];
    let x = x0, walked = 0;
    for (let n = 0; n < 400; n++) {
      const wp = way[i], dist = Math.abs(wp.x - x), dir = wp.x >= x ? 1 : -1, dur = dist / v;
      if (tau < dur) return { x: x + dir * v * tau, face: dir, frame: WALK[Math.floor((walked + tau) / STEP) % 4], moving: walked + tau };
      tau -= dur; walked += dur; x = wp.x;
      if (tau < wp.pause) return { x, face: wp.pause === PAUSE_T ? wp.face : dir, frame: wp.pause > 1 && tau > 0.9 && tau < 1.02 ? 'blink' : 'stand', moving: -1 };
      tau -= wp.pause; i = (i + 1) % way.length;
    }
    return { x, face: 1, frame: 'stand', moving: -1 };
  };
  const swing = (moving: number, face: number): [number, number] => moving < 0 ? [0, 7] : [-1 + Math.round(Math.sin(moving * Math.PI / (2 * STEP)) * 1.4) * face, 7];

  function update(inp: WaveInput) {
    seenAt = null;foot=null;sceneForDraw=-1;
    size();K=baseK;S=baseS;
    const { caption } = inp;
    const rect = caption && inp.captionO > 0.004 ? caption.getBoundingClientRect() : null;
    // (the caption's last place is kept, so a hop that outlasts the caption doesn't jump)
    if (rect) lastRect = { right: rect.right, width: rect.width, top: rect.top };
    const box = rect || lastRect;
    const peekX = box ? box.right - Math.min(box.width * 0.2, 70 * S / 3 + 40) : W * 0.7;
    // the edge he hides behind: the tops of the first line's letters (not the line box, which starts higher)
    const fs = rect && caption ? parseFloat(getComputedStyle(caption.querySelector('strong') || caption).fontSize) || 0 : 0;
    if (fs) lastFs = fs;
    const edge = box ? box.top + lastFs * 0.3 : 0;
    const vis = (gr: Ground | undefined) => (gr ? Math.max(0, Math.min(1, gr.alpha)) : 0);
    // how much of him shows on a ground: he fades with it, and is gone (and leaves) once the next city covers it,
    // so he never stands on a street that has faded out under another city
    const seenOn = (gr: Ground | undefined) => Math.max(0, Math.min(1, (vis(gr) - GONE) / 0.4));
    // a ground he can drop onto: in view, its line above the bottom bar (on a phone a city's ground comes up
    // from below the screen well after the city itself shows)
    const dropX = (gr: Ground) => W * (gr.si % 2 ? 0.3 : 0.7);
    const inView = (gr: Ground) => { const y = toScreen(gr, landAt(gr, dropX(gr)))[1]; return y < inp.floor - 6 && y > H * 0.3; };
    const best = inp.grounds.reduce<Ground | undefined>((b, gr) => (!b || gr.alpha > b.alpha ? gr : b), undefined);
    const cp = inp.grounds.find((gr) => gr.city === 'College Park');
    clear(); night = false;
    if (rect && inp.captionO > 0.5) seen = true;

    // reduced motion: no pop, no loop, no walk. A still wave over the caption while it shows; once he's said hello,
    // he stands still on whichever city is under the fall (beside its landmark, if it has one)
    if (inp.reduce) {
      if (rect && inp.captionO > 0.5) { draw('waveA', peekX, edge + (SPRITE_H - REVEAL) * S, 1, edge, 1); return; }
      if ((seen || inp.side > 0) && best && seenOn(best) > 0) {
        groundScale(best);
        const st = best.stops[0], xs = st ? st.x - st.half - pad(best) : toScene(best, W * 0.3);
        const [X, Y] = toScreen(best, xs); night = !!best.night;
        if (Y < inp.floor) draw('stand', X, Y, 1, null, seenOn(best));
      }
      return;
    }

    // ---- what he's doing (QA's ?wd= runs his clock from the page instead of the wall clock)
    const now = inp.pin !== null ? inp.pin * 1000 : inp.now;
    let e = 0, gr: Ground | undefined;
    {
      const shown = rect !== null && inp.captionO > 0.5;
      if (mode === 'hidden' && !popped && shown && inp.side === 0) { mode = 'pop'; t0 = now; }
      if (mode === 'pop') {
        e = (now - t0) / 1000;
        if (e < HOP && inp.captionO < 0.35) {
          // the caption is leaving while he's still at it: back down behind it, or (scrolling on) straight to the hop
          if (inp.side > 0) { t0 = now - HOP * 1000; e = HOP; }
          else { mode = 'duck'; duckT = now; duckFrom = revealAt(e); }
        }
        if (mode === 'pop' && e >= HOP) { mode = 'ground'; popped = true; via = 'hop'; gsi = cp ? cp.si : -1; enterT = t0 + HOP * 1000; landXs = null; }
      }
      if (mode === 'duck') {
        const k = (now - duckT) / 220, r = Math.round(duckFrom * (1 - Math.min(1, k)) / 3) * 3;
        if (k >= 1 || !rect) { mode = 'hidden'; return; }
        draw('stand', peekX, edge + (SPRITE_H - r) * S, 1, edge, 1);
        return;
      }
      if (mode === 'ground') {
        gr = inp.grounds.find((x) => x.si === gsi);
        // his city has gone by (or the hop from the caption found no ground): off he goes
        if ((!gr || vis(gr) <= GONE) && (now - enterT > 1500 || !gr)) { mode = 'hidden'; gr = undefined; }
      }
      // after his hello, every city that comes under the fall gets a visit: he drops in from the sky
      if (mode === 'hidden' && popped && best && vis(best) > 0.6 && inView(best)) { mode = 'ground'; gr = best; gsi = best.si; via = 'sky'; enterT = now; landXs = null; }
      if (mode === 'hidden') return;
    }

    if (mode === 'pop') {
      if (!rect) return;
      const r = revealAt(e);
      if (r <= 0) return;
      const name = e < WAVE0 ? (e > WAVE0 - 0.25 && e < WAVE0 - 0.13 ? 'blink' : 'stand') : e < WAVE1 ? (Math.floor((e - WAVE0) / SWAP) % 2 ? 'waveB' : 'waveA') : 'stand';
      draw(name, peekX, edge + (SPRITE_H - r) * S, 1, edge, 1);
      return;
    }

    // ---- the way in: a hop off the caption, or a drop from above the frame; then he lands and walks
    const tau = (now - enterT) / 1000;
    groundScale(gr);
    night = !!gr?.night;
    let sx: number, sy: number, apex: number;
    if (via === 'hop') { sx = peekX; sy = edge + (SPRITE_H - REVEAL) * S; apex = edge - 9 * S; }
    else { sx = gr ? dropX(gr) : W * 0.5; sy = apex = -6 * S; }
    const tUp = Math.sqrt((2 * Math.max(0, sy - apex)) / G);
    let gx: number, gy: number;
    if (gr && landXs !== null) [gx, gy] = toScreen(gr, landXs);
    else if (gr) [gx, gy] = toScreen(gr, landAt(gr, via === 'hop' ? sx - 60 * S : sx));
    else { gx = sx - 30 * S; gy = H + 40 * S; }
    const tDown = Math.sqrt((2 * Math.max(0, gy - apex)) / G), T = tUp + tDown;
    const face0 = gx < sx ? -1 : 1, a = seenOn(gr);
    if (tau < T) {
      const k = tau / T, x = via === 'hop' ? sx + (gx - sx) * k : gx;
      const y = tau < tUp ? apex + 0.5 * G * (tUp - tau) ** 2 : apex + 0.5 * G * (tau - tUp) ** 2;
      const rising = tau < tUp;
      draw(rising ? 'hop' : 'drop', x, y, face0, rising && tau < tUp * 0.8 && y > edge ? edge : null, via === 'hop' && rect ? 1 : Math.max(a, 0.6), rising ? [-1, 6] : [-1, -7]);
      return;
    }
    if (!gr || a <= 0.01) return;
    if (landXs === null) landXs = toScene(gr, gx);
    const x0 = landXs;
    const tw = tau - T;
    if (tw < LAND) { const [X, Y] = toScreen(gr, x0); draw('land', X, Y, face0, null, a, [-1, 5]); return; }
    const at = walkAt(gr, x0, tw - LAND);
    const [X, Y] = toScreen(gr, at.x);
    draw(at.frame, X, Y, at.face, null, a, swing(at.moving, at.face));
  }
  function revealAt(e: number) {
    if (e < DELAY) return 0;
    if (e < DELAY + RISE) return RISE_STEPS[Math.min(RISE_STEPS.length - 1, Math.floor(((e - DELAY) / RISE) * RISE_STEPS.length))];
    if (e > WAVE1 && e < HOP) return REVEAL - 2;   // a crouch before the hop
    return REVEAL;
  }
  const capture=():WaveCapture|null=>{
    if(!dirty||!foot||sceneForDraw<0)return null;
    const [x0,y0,x1,y1]=dirty,w=x1-x0,h=y1-y0;if(w<=0||h<=0)return null;
    if(captureCanvas.width!==w||captureCanvas.height!==h){captureCanvas.width=w;captureCanvas.height=h;}
    captureCtx.setTransform(1,0,0,1,0,0);captureCtx.clearRect(0,0,w,h);captureCtx.imageSmoothingEnabled=false;captureCtx.drawImage(cv,x0,y0,w,h,0,0,w,h);
    return {image:captureCanvas,rect:{x:x0/dpr,y:y0/dpr,width:w/dpr,height:h/dpr},foot:{...foot},si:sceneForDraw};
  };
  return { update, clear, where: () => seenAt, capture };
}
