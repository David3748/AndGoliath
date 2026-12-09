// College Park's sky and parallax: a December blue hour, slate going to a sodium-amber horizon where
// Route 1 glows; crows streaming home; a light flurry. Far: the Route 1 towers and their cranes, then the
// wooded rises. Mid: the downtown strip (R. J. Bentley's, the bagel place), then campus brick with white
// cupolas, the water tower and the chapel spire glimpsed rooms ahead. Near: bare trees, lamps with their
// light pooled in dither, Route 1's far lanes with headlights. Set (parallax 1): the storefronts behind
// the sidewalk. Fore: the station's headhouse and the Purple Line portal (they hide the train's ends) and
// snow. Everything static is pre-rendered once into wide strips; only lights and motion paint per frame.
import type { Ctx, Layer } from '../../api';
import { R, P, L, E, poly, dither, hash, PAL } from '../../pix';
import { glow, txt } from './decor';

const T = 16, LEVEL_W = 220 * T;
const STREET_CAM = 204;                       // camY when standing on the street (rooms at rows 12-23)

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; return [c, g];
}

// ── the sky ────────────────────────────────────────────────────────────────────────────────
const BANDS = [0, 45, 12, 13, 14, 44, 5, 6, 31, 32];
let skyC: HTMLCanvasElement | null = null;
function skyCanvas() {
  if (skyC) return skyC;
  const [c, g] = canvas(320, 260);
  const n = BANDS.length;
  for (let y = 0; y < 260; y++) {
    const u = Math.min(0.999, Math.max(0, (y - 10) / 215)) * (n - 1), i = Math.floor(u), f = u - i;
    const a = BANDS[i], b = BANDS[Math.min(n - 1, i + 1)];
    if (f > 0.6) dither(g, 0, y, 320, 1, a, b, (f - 0.6) / 0.4); else R(g, 0, y, 320, 1, a);
  }
  for (let k = 0; k < 46; k++) {                   // few stars: the town washes them out
    const x = Math.floor(hash(k, 3) * 320), y = Math.floor(hash(3, k) * 90);
    P(g, x, y, k % 7 === 0 ? 41 : k % 3 ? 15 : 42);
    if (k % 13 === 0) { P(g, x - 1, y, 14); P(g, x + 1, y, 14); P(g, x, y - 1, 14); P(g, x, y + 1, 14); }
  }
  // a thin waxing moon
  E(g, 252, 34, 6, 6, 18); E(g, 254, 32, 6, 6, 0); E(g, 252, 34, 6, 6, 18); E(g, 255, 33, 5, 6, 0);
  P(g, 247, 31, 41); P(g, 247, 36, 41);
  // long flat clouds lit amber from below
  for (const [x, y, w] of [[18, 70, 90], [150, 96, 120], [60, 120, 70], [210, 128, 100], [-10, 140, 60]] as number[][]) {
    R(g, x, y, w, 2, 44); R(g, x + 8, y - 1, w - 20, 1, 44); R(g, x + 4, y + 2, w - 10, 1, y > 110 ? 7 : 5);
  }
  skyC = c; return c;
}
const crows = (g: Ctx, t: number, camY: number) => {
  for (let i = 0; i < 18; i++) {
    const sp = 9 + hash(i, 9) * 6, x = ((hash(i, 1) * 420 - t * sp) % 420 + 420) % 420 - 50;
    const y = 30 + hash(1, i) * 40 + Math.sin(t * 0.6 + i) * 3 + (204 - camY) * 0.03;
    const w = Math.floor(t * 5 + i) % 4 < 2;
    P(g, Math.round(x), Math.round(y), 1);
    if (w) { P(g, Math.round(x) - 1, Math.round(y) - 1, 1); P(g, Math.round(x) + 1, Math.round(y) - 1, 1); }
    else { P(g, Math.round(x) - 1, Math.round(y), 1); P(g, Math.round(x) + 1, Math.round(y), 1); }
  }
};
export function sky(g: Ctx, t: number, _camX: number, camY: number) {
  const oy = Math.round(Math.min(80, Math.max(0, (STREET_CAM - camY) * 0.04)));
  g.drawImage(skyCanvas(), 0, -70 + oy);
  crows(g, t, camY);
}

// ── a strip layer: pre-rendered, drawn at its parallax, with live lights on top ─────────────────
interface Strip { c: HTMLCanvasElement | null; w: number; h: number; base: number; skirt?: number; build(g: Ctx): void; live?(g: Ctx, ox: number, oy: number, t: number): void }
function stripLayer(parallax: number, s: Strip, pyIn?: number): Layer {
  const py = pyIn ?? 0.5 * parallax, oyRef = Math.round(STREET_CAM * py);
  return {
    parallax, parallaxY: py,
    paint(g, ox, oy, t) {
      if (!s.c) { const [c, cg] = canvas(s.w, s.h); s.build(cg); s.c = c; }
      const dy = s.base + oyRef - oy - s.h;              // the strip's bottom sits at screen y `base` on the street
      g.drawImage(s.c, -ox, dy);
      if (s.skirt !== undefined && dy + s.h < 180) R(g, 0, dy + s.h, 320, 180 - dy - s.h, s.skirt);   // below the strip: its ground colour
      s.live?.(g, -ox, dy, t);
    },
  };
}
/** Layer x of something that should sit at screen x `sx` when the camera's left edge is at tile `tx`. */
const ax = (p: number, tx: number, sx: number) => Math.round(tx * T * p + sx);

// building helpers (background: no outlines, flat ramps; light from the left)
function block(g: Ctx, x: number, y: number, w: number, h: number, fill: number, lit: number, dark: number) {
  R(g, x, y, w, h, fill); R(g, x, y, 1, h, lit); R(g, x + w - 1, y, 1, h, dark); R(g, x, y, w, 1, lit);
}
function windows(g: Ctx, x: number, y: number, w: number, h: number, dx: number, dy: number, on: number, off: number, seed: number, rate = 0.35) {
  for (let j = y; j + 2 < y + h; j += dy) for (let i = x; i + 2 < x + w; i += dx) R(g, i, j, 2, 2, hash(i + seed, j) < rate ? on : off);
}
function cupola(g: Ctx, cx: number, y: number, s: number, c: number, lit: number) {
  R(g, cx - 3 * s, y - 3 * s, 6 * s, 3 * s, c); R(g, cx - 3 * s, y - 3 * s, 1, 3 * s, lit);
  R(g, cx - 2 * s, y - 6 * s, 4 * s, 3 * s, c); R(g, cx - s, y - 5 * s, 2 * s, 2 * s, 33);
  poly(g, c, [cx - 3 * s, y - 6 * s, cx, y - 9 * s, cx + 3 * s, y - 6 * s]);
  R(g, cx, y - 12 * s, 1, 3 * s, c);
}
function bareTree(g: Ctx, x: number, y: number, h: number, c: number, seed: number) {
  R(g, x, y - h, 2, h, c);
  const br = (bx: number, by: number, len: number, a: number, d: number) => {
    if (d > 4 || len < 2) return;
    const ex = bx + Math.cos(a) * len, ey = by - Math.sin(a) * len;
    L(g, Math.round(bx), Math.round(by), Math.round(ex), Math.round(ey), c);
    br(ex, ey, len * 0.7, a + 0.45 + hash(seed, d) * 0.3, d + 1); br(ex, ey, len * 0.68, a - 0.5 - hash(d, seed) * 0.3, d + 1);
  };
  br(x + 1, y - h + 2, h * 0.5, Math.PI / 2, 0);
}

// ── far: the Route 1 towers with cranes, then wooded rises (0.1) ─────────────────────────────
const P_FAR = 0.1;
const far = stripLayer(P_FAR, {
  c: null, w: Math.ceil(LEVEL_W * P_FAR) + 340, h: 110, base: 118, skirt: 13,
  build(g) {
    const H = 110;
    // rolling wooded rises along the whole width
    for (let x = 0; x < 700; x++) {
      const y = 66 + Math.round(Math.sin(x * 0.013) * 6 + Math.sin(x * 0.041 + 1) * 3 + hash(x >> 2, 7) * 2);
      R(g, x, y, 1, H - y, 13); if ((x >> 1) % 3 === 0) P(g, x, y - 1, 13);
    }
    // the towers on Route 1: big blocks with a few lit floors, cranes over the Purple Line works
    const towers: [number, number, number][] = [[30, 28, 40], [64, 22, 54], [92, 30, 36], [128, 18, 46], [150, 26, 30], [190, 20, 24]];
    for (const [x, w, h] of towers) { block(g, x, 70 - h, w, h + 40, 13, 14, 12); windows(g, x + 2, 72 - h, w - 4, h, 3, 4, 32, 12, x, 0.18); }
    const crane = (x: number, top: number) => { R(g, x, top, 2, 70 - top, 14); R(g, x - 26, top, 44, 1, 14); L(g, x, top - 6, x - 24, top, 14); L(g, x + 1, top - 6, x + 16, top, 14); R(g, x - 2, top - 7, 6, 2, 14); R(g, x - 20, top + 1, 1, 16, 14); };
    crane(110, 16); crane(176, 26);
    // the hill line beyond campus, darker, with a radio mast
    R(g, 400, 30, 1, 40, 13); P(g, 400, 29, 25);
    void H;
  },
  live(g, ox, oy, t) {
    // crane and mast warning lights blinking, out of phase
    const on = Math.floor(t * 1.1) % 2 === 0;
    if (on) { P(g, ox + 110, oy + 9, 27); P(g, ox + 400, oy + 29, 27); } else { P(g, ox + 176, oy + 19, 27); }
  },
});

// ── mid: the downtown strip, the station, campus brick and cupolas; glimpses of what's ahead (0.3) ──
const P_MID = 0.3;
const mid = stripLayer(P_MID, {
  c: null, w: Math.ceil(LEVEL_W * P_MID) + 340, h: 130, base: 128, skirt: 2,
  build(g) {
    const H = 130, GND = 112;
    R(g, 0, GND, this.w, H - GND, 2);
    // downtown College Park (camera tiles 0-60): two- and three-storey brick, signs lit
    let x = ax(P_MID, 0, -10);
    const shops: [number, number, string, number][] = [[46, 34, "RJ BENTLEY'S", 33], [30, 26, 'PIZZA', 27], [40, 44, 'BOOKS', 37], [34, 30, 'BAGELS', 33], [52, 38, 'TERPS', 27], [36, 28, 'NOODLES', 23], [44, 34, 'BAR', 33]];
    for (const [w, h, s, c] of shops) {
      block(g, x, GND - h, w, h, 25, 26, 24); R(g, x - 1, GND - h - 2, w + 2, 2, 44);
      windows(g, x + 3, GND - h + 4, w - 6, h - 16, 5, 6, 33, 24, x, 0.5);
      R(g, x + 2, GND - 11, w - 4, 7, 1); txt(g, s.slice(0, Math.floor((w - 4) / 4)), x + 3, GND - 10, c);
      R(g, x + 3, GND - 4, w - 6, 4, 45); x += w + 3;
    }
    // the station's canopy and the line's portal (camera tiles 55-85)
    const sx = ax(P_MID, 62, 60);
    R(g, sx, GND - 26, 90, 4, 35); R(g, sx, GND - 26, 90, 1, 36); for (let i = 4; i < 90; i += 20) R(g, sx + i, GND - 22, 2, 22, 14);
    // the water tower glimpsed from Route 1 and the station (camera tiles 40-100), then ahead on campus
    const tw = (cx: number, base: number, s: number) => {
      for (const d of [-9, -3, 3, 9]) L(g, cx + d * s, base, cx + Math.round(d * 0.6) * s, base - 22 * s, 15);
      L(g, cx - 9 * s, base - 6 * s, cx + 7 * s, base - 14 * s, 14); L(g, cx + 9 * s, base - 6 * s, cx - 7 * s, base - 14 * s, 14);
      E(g, cx, base - 28 * s, 9 * s, 6 * s, 16); R(g, cx - 9 * s, base - 28 * s, 18 * s, 6 * s, 16); E(g, cx, base - 34 * s, 8 * s, 3 * s, 17);
      R(g, cx - 8 * s, base - 30 * s, 2 * s, 6 * s, 17); R(g, cx - 10 * s, base - 22 * s, 20 * s, 1, 14);
    };
    tw(ax(P_MID, 50, 250), GND, 1);
    // campus: Georgian halls with white cupolas (camera tiles 85-220)
    x = ax(P_MID, 84, 0);
    const halls: [number, number, boolean][] = [[70, 34, true], [54, 28, false], [84, 38, true], [60, 30, false], [76, 36, true], [64, 30, true], [90, 40, true], [58, 28, false], [70, 34, true]];
    for (const [w, h, cup] of halls) {
      block(g, x, GND - h, w, h, 25, 26, 24);
      poly(g, 13, [x - 2, GND - h, x + w / 2, GND - h - 10, x + w + 2, GND - h]);
      R(g, x - 2, GND - h, w + 4, 1, 43);
      windows(g, x + 4, GND - h + 4, w - 8, h - 8, 6, 8, 33, 24, x, 0.42);
      // a white portico on the bigger ones
      if (w > 70) { const px = x + w / 2 - 12; poly(g, 42, [px - 2, GND - h + 2, px + 12, GND - h - 6, px + 26, GND - h + 2]); for (let i = 0; i < 4; i++) R(g, px + 1 + i * 7, GND - h + 2, 2, h - 2, 43); }
      if (cup) cupola(g, Math.round(x + w / 2), GND - h - 8, 2, 43, 41);
      x += w + 10;
    }
    // the chapel's spire glimpsed ahead from the tower and the creek (camera tiles 100-160)
    const cx = ax(P_MID, 120, 250), cb = GND - 20;
    block(g, cx - 18, cb - 10, 36, 30, 25, 26, 24); poly(g, 13, [cx - 20, cb - 10, cx, cb - 24, cx + 20, cb - 10]);
    R(g, cx - 5, cb - 40, 10, 30, 42); R(g, cx - 3, cb - 52, 6, 12, 43); poly(g, 43, [cx - 4, cb - 52, cx, cb - 76, cx + 4, cb - 52]);
    R(g, cx - 2, cb - 48, 4, 5, 33);
    // the dome of the Xfinity Center, low and far behind the halls
    E(g, ax(P_MID, 150, 80), GND - 30, 30, 9, 13);
  },
  live(g, ox, oy, t) {
    // the tower's beacon and the chapel's lit belfry, as they'd blink from afar
    if (Math.floor(t * 1.2) % 2 === 0) { const x = ox + ax(P_MID, 50, 250); P(g, x, oy + 112 - 38, 27); }
    // neon flicker downtown
    if (Math.floor(t * 9) % 31 === 0) R(g, ox + ax(P_MID, 0, -10) + 3, oy + 102, 20, 5, 1);
  },
});

// ── near: bare trees, lamps, Route 1's far lanes with headlights; low mist on campus (0.6) ──────
const P_NEAR = 0.6;
const NEAR_LAMPS: number[] = [];
const near = stripLayer(P_NEAR, {
  c: null, w: Math.ceil(LEVEL_W * P_NEAR) + 340, h: 120, base: 140, skirt: 45,
  build(g) {
    const H = 120, GND = 104;
    R(g, 0, GND, this.w, H - GND, 45);
    R(g, 0, GND, this.w, 1, 2);
    // Route 1's far lanes (camera tiles 0-60)
    const r1 = ax(P_NEAR, 60, 320);
    R(g, 0, GND - 2, r1, 2, 2);
    // trees all along, sparse downtown, denser on campus
    for (let x = 10; x < this.w; x += 26) {
      const onCampus = x > ax(P_NEAR, 80, 0);
      if (!onCampus && hash(x, 2) < 0.6) continue;
      if (hash(x, 5) < 0.25) continue;
      bareTree(g, x + Math.floor(hash(x, 1) * 8), GND, 22 + Math.floor(hash(1, x) * 20), 13, x);
    }
    for (let x = 30; x < this.w; x += 96) NEAR_LAMPS.push(x + Math.floor(hash(x, 4) * 20));
    for (const x of NEAR_LAMPS) { R(g, x, GND - 30, 1, 30, 1); R(g, x - 1, GND - 33, 3, 3, 1); }
    // low campus mist, dithered
    const c0 = ax(P_NEAR, 80, 0);
    for (let x = c0; x < this.w; x += 1) { const h = 6 + Math.round(Math.sin(x * 0.03) * 3); dither(g, x, GND - h, 1, h, 45, 13, 0.25); }
  },
  live(g, ox, oy, t) {
    const GND = oy + 104;
    for (const x of NEAR_LAMPS) { const X = ox + x; if (X < -30 || X > 350) continue; P(g, X, GND - 32, 11); glow(g, X, GND - 31, 14, 33, 0.3); }
    // traffic on Route 1's far lanes: pairs of headlights going north, taillights south
    const r1 = ox + ax(P_NEAR, 60, 320);
    if (r1 > 0) {
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 ? 1 : -1, sp = 46 + i * 7;
        const x = (((dir * t * sp + i * 97) % 420) + 420) % 420 - 40;
        if (x > r1) continue;
        const y = GND - 4 + (i % 2);
        R(g, Math.round(x), y - 3, 12, 3, 1);
        P(g, Math.round(x) + (dir > 0 ? 11 : 0), y - 1, dir > 0 ? 11 : 27);
        if (dir > 0) glow(g, Math.round(x) + 14, y - 1, 5, 10, 0.4);
      }
    }
  },
});

// ── set: the storefronts right behind Route 1's sidewalk (parallax 1, tiles 0-60) ────────────────
const setLayer = stripLayer(1, {
  c: null, w: 61 * T, h: 12 * T, base: 132,
  build(g) {
    const B = 12 * T;                                        // the strip's bottom = the street's top
    const front = (x: number, w: number, h: number, sign: string, sc: number, brick: number) => {
      R(g, x, B - h, w, h, brick); R(g, x, B - h, w, 2, 43); R(g, x, B - h + 2, w, 1, 24); R(g, x, B - h, 1, h, 26);
      for (let j = B - h + 8; j < B - 40; j += 18) for (let i = x + 6; i + 10 < x + w; i += 16) { R(g, i, j, 9, 12, 43); R(g, i + 1, j + 1, 7, 10, hash(i, j) < 0.6 ? 32 : 13); R(g, i + 1, j + 1, 7, 4, hash(i, j) < 0.6 ? 33 : 14); R(g, i + 4, j + 1, 1, 10, 43); }
      R(g, x + 2, B - 36, w - 4, 8, 1); txt(g, sign, x + 4, B - 35, sc);
      R(g, x + 3, B - 26, w - 6, 26, 1); R(g, x + 4, B - 25, w - 8, 25, 13); R(g, x + 4, B - 25, w - 8, 12, 32); R(g, x + 4, B - 25, 6, 25, 14);
      for (let i = x + 4; i < x + w - 4; i += 12) R(g, i, B - 25, 1, 25, 1);
    };
    front(0, 72, 92, 'THE BAGEL PLACE', 33, 25);
    front(76, 60, 76, 'RATSIES', 27, 30);
    front(140, 92, 110, "RJ BENTLEY'S", 33, 25);
    front(236, 64, 84, 'CVS', 27, 24);
    // a gap of construction fence along the Purple Line works
    for (let x = 304; x < 420; x += 2) { R(g, x, B - 22, 1, 22, (x >> 1) % 2 ? 15 : 14); }
    R(g, 304, B - 22, 116, 1, 16); R(g, 304, B - 12, 116, 1, 15);
    R(g, 330, B - 18, 40, 9, 41); txt(g, 'PURPLE LINE', 331, B - 16, 35);
    front(424, 80, 100, 'TERRAPIN ROW', 41, 13);
    front(508, 60, 70, 'NOODLES', 23, 30);
    // the 104 bus waiting downtown, behind the shelter
    R(g, 200, B - 30, 80, 26, 41); R(g, 200, B - 22, 80, 8, 13); R(g, 200, B - 12, 80, 3, 26); E(g, 214, B - 3, 4, 3, 1); E(g, 266, B - 3, 4, 3, 1);
    txt(g, '104', 270, B - 28, 25);
  },
  live(g, ox, oy, t) {
    // the bagel shop's OPEN sign and a flickering upstairs window
    const on = Math.floor(t * 2) % 7 !== 0;
    R(g, ox + 46, oy + 12 * T - 22, 16, 6, on ? 1 : 1); txt(g, 'OPEN', ox + 47, oy + 12 * T - 21, on ? 27 : 24);
    if (on) glow(g, ox + 54, oy + 12 * T - 19, 10, 27, 0.3);
  },
}, 1);

// ── fore: the headhouse at the station, the portal under Campus Drive, a flurry ─────────────────
const foreLayer: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, ox, oy, t) {
    const sx = (tx: number) => Math.round(tx * T - ox), sy = (ty: number) => Math.round(ty * T - oy);
    // the headhouse over the platform's west end, BALTIMORE AVE-UMD on its fascia (covers the train's birth)
    let x = sx(59.5), y = sy(15.6);
    if (x > -120 && x < 340) {
      R(g, x, y, 92, 47, 1); R(g, x + 1, y + 1, 90, 44, 13); R(g, x + 1, y + 1, 90, 2, 15);
      R(g, x + 1, y + 6, 90, 10, 34); R(g, x + 1, y + 6, 90, 1, 36); txt(g, 'BALTIMORE AVE', x + 5, y + 9, 41);
      R(g, x + 1, y + 18, 90, 1, 12); for (let i = x + 6; i < x + 88; i += 14) R(g, i, y + 20, 8, 18, 12);
      R(g, x + 70, y + 20, 14, 8, 37); txt(g, 'M', x + 75, y + 21, 1);
    }
    // the portal: the line dives under Campus Drive (covers the train's end): a granite arch, the tunnel dark
    x = sx(79.6); y = sy(15.6);
    if (x > -120 && x < 340) {
      R(g, x, y, 76, 50, 1); R(g, x + 1, y + 1, 74, 48, 16);
      for (let j = y + 4; j < y + 48; j += 6) { R(g, x + 1, j, 74, 1, 15); for (let i = x + ((j >> 2) & 1 ? 4 : 10); i < x + 74; i += 12) R(g, i, j - 5, 1, 5, 15); }
      R(g, x + 1, y + 1, 74, 2, 18);
      R(g, x + 8, y + 14, 60, 36, 0); E(g, x + 38, y + 15, 30, 7, 0); E(g, x + 38, y + 15, 28, 6, 0);
      for (let i = -28; i <= 28; i += 7) { const yy = y + 15 - Math.round(Math.sqrt(Math.max(0, 1 - (i * i) / 900)) * 7); R(g, x + 38 + i - 2, yy - 3, 5, 3, 18); }
      txt(g, 'CAMPUS DR', x + 21, y + 4, 1);
    }
    // the flurry: a few flakes, slow
    for (let i = 0; i < 34; i++) {
      const fx = ((hash(i, 21) * 360 + Math.sin(t * 0.7 + i) * 10 - ox * 0.15) % 340 + 340) % 340 - 10;
      const fy = ((hash(21, i) * 200 + t * (10 + hash(i, 4) * 12)) % 200) - 10;
      P(g, Math.round(fx), Math.round(fy), i % 5 === 0 ? 41 : 43);
    }
  },
};

export const LAYERS: Layer[] = [far, mid, near, setLayer];
export const FORE: Layer[] = [foreLayer];
void PAL;
