// Sling 2: the menus, drawn in pixels at 320x180. The title screen (David whirling his sling on a hill at
// the plum hour, Goliath across the river; "&GOLIATH" over a big SLING; Continue / Journey / Settings), the
// journey map (home in Maryland, across the US, over the Atlantic to Europe and down to Italy, then back
// to New York for Goliath: each city a node with its stones, locked ones dim, David hopping between them)
// and settings. Keys (arrows, Enter/Space/Z, Esc), mouse and touch all work.
import { R, P, PAL, E, poly, hash, dither } from './pix';
import { SW, SH, type Ctx } from './api';
import type { InputState } from '../core';
import { cities, type City } from '../../../data/cities';
import { JOURNEY, PACK_BY_ID } from './cities';
import { bigLayout, bigChar, bigW, small, smallW, label, labelW, type BigStyle } from './letters';
import { ratingStone } from './title';
import { drawDavidFrame, RUN } from './player-art';
import { drawGoliath16 } from '../art16-goliath';
import type { Save } from './save';
import type { Music } from './music';

// ── input ──
export interface Nav { up: boolean; down: boolean; left: boolean; right: boolean; ok: boolean; back: boolean; tap: [number, number] | null; hover: [number, number] | null }
export function nav(inp: InputState): Nav {
  const p = (...c: string[]) => c.some((k) => inp.pressed.has(k));
  const f = inp.ptrs.find((q) => q.fresh);
  return {
    up: p('ArrowUp', 'KeyW'), down: p('ArrowDown', 'KeyS'), left: p('ArrowLeft', 'KeyA'), right: p('ArrowRight', 'KeyD'),
    ok: p('Enter', 'Space', 'KeyZ', 'KeyJ', 'NumpadEnter'), back: p('Escape', 'Backspace', 'KeyX', 'KeyQ'),
    tap: f ? [f.x / 4, f.y / 4] : null, hover: inp.hover ? [inp.hover[0] / 4, inp.hover[1] / 4] : null,
  };
}
const inBox = (pt: [number, number] | null, x: number, y: number, w: number, h: number) => !!pt && pt[0] >= x && pt[0] < x + w && pt[1] >= y && pt[1] < y + h;

/** A small pixel panel: a 1 px outline, a dark fill, a lit top edge. */
export function panel(g: Ctx, x: number, y: number, w: number, h: number, fill = 45, lit = 13) {
  R(g, x + 1, y, w - 2, h, 1); R(g, x, y + 1, w, h - 2, 1); R(g, x + 1, y + 1, w - 2, h - 2, fill); R(g, x + 1, y + 1, w - 2, 1, lit);
}
/** A menu row: the stone cursor when selected. Returns its hit box. */
export function menuItem(g: Ctx, s: string, cx: number, y: number, sel: boolean, t: number, dim = false): [number, number, number, number] {
  const w = labelW(s, 2), x = Math.round(cx - w / 2);
  if (sel) {
    const bob = Math.round(Math.sin(t * 6) * 1);
    ratingStone(g, x - 12 + bob, y, 1); ratingStone(g, x + w + 5 - bob, y, 1);
  }
  label(g, s, x, y, dim ? 5 : sel ? 41 : 43, 0, 2);
  return [x - 14, y - 3, w + 28, 12];
}

// ── the journey's geography ──
const usX = (lon: number) => 14 + (lon + 124) * 4.95, usY = (lat: number) => 30 + (49 - lat) * 5;
const euX = (lon: number) => 420 + (lon + 10) * 8, euY = (lat: number) => 13 + (62 - lat) * 5.5;
const US = (pts: number[]) => pts.flatMap((v, i) => (i % 2 === 0 ? [usX(v)] : [usY(v)]));
const EU = (pts: number[]) => pts.flatMap((v, i) => (i % 2 === 0 ? [euX(v)] : [euY(v)]));
const LAND = [
  US([-131, 56, -130, 55, -127, 50, -124.7, 48.4, -123.9, 46.2, -124.1, 42, -122.4, 37.8, -120.6, 34.6, -117.1, 32.5, -114.7, 32.7, -111, 31.3, -108.2, 31.3, -106.5, 31.8, -104.5, 29.6, -103, 29, -101.4, 29.8, -99.5, 27.5, -97.4, 25.9, -97.2, 27.8, -94.7, 29.4, -90, 29.2, -89.2, 30.3, -85.4, 29.7, -84, 30.1, -82.7, 28, -81.8, 26.1, -80.4, 25.2, -80.1, 26.9, -81.3, 30.6, -81.1, 32.1, -79.1, 33.4, -76.5, 34.7, -75.6, 35.9, -76, 37, -75.9, 38.1, -75.2, 38.8, -74, 40, -73.9, 40.6, -71.9, 41.3, -70, 41.7, -70.6, 42.6, -70.2, 43.7, -67, 44.8, -66, 45, -64, 45.5, -61, 45.6, -60, 46.5, -64, 48.5, -66, 50, -60, 50.3, -57, 51.5, -56, 53, -60, 56, -62, 58, -131, 58]),
  EU([-9.3, 43, -8.9, 38.7, -9, 37, -6.3, 36.5, -5.6, 36, -2, 36.7, 0, 38.7, 0.9, 41, 3.2, 42, 3.1, 43.1, 4.7, 43.4, 7.5, 43.8, 8.8, 44.4, 10.2, 43.9, 11.2, 42.4, 12.5, 41.3, 14.3, 40.6, 15.7, 40, 16.2, 38, 16, 38, 16.6, 38.8, 17.1, 39, 16.5, 39.7, 17.2, 40.5, 18.5, 40.1, 18, 40.7, 16.5, 41.5, 15.8, 41.9, 14, 42.5, 13.6, 43.5, 12.3, 44.6, 12.4, 45.4, 13.7, 45.7, 15, 45, 16, 43.5, 19.4, 41.9, 20, 39.6, 21, 38.5, 22.5, 36.5, 23.1, 37.5, 24, 38.2, 23, 40, 26, 40.8, 28.9, 41, 34, 41, 34, 60, 28, 59.5, 23.5, 59.2, 21, 57, 21.2, 55.2, 18.5, 54.8, 14.2, 53.9, 12.5, 54.4, 10.9, 54.4, 9.8, 55, 10.5, 56.5, 10.6, 57.7, 8.6, 57.1, 8.1, 55.5, 8.6, 53.9, 7, 53.5, 4.8, 52.9, 3.5, 51.4, 1.6, 50.9, 1.5, 50.1, -1.2, 49.4, -1.9, 48.7, -4.7, 48.6, -4.3, 47.8, -2.2, 47.1, -1.2, 46, -1.4, 44.5, -1.8, 43.4, -4.5, 43.4, -7.9, 43.8]),
  EU([5, 62, 5, 60, 5.6, 58.9, 7, 58, 8.2, 58.1, 10.6, 59.1, 11.2, 58.9, 12, 57.5, 12.8, 56, 14.2, 55.4, 16, 56.2, 16.6, 57.5, 18.8, 59.4, 17.3, 61, 17.4, 62.4, 21.5, 63.3, 25, 65.5, 34, 66, 34, 70, 5, 70, 7, 64]),
  EU([11, 55.3, 12.5, 55.1, 12.6, 56, 11.6, 56]),
  EU([-5.7, 50.1, -3, 50.7, 1.4, 51.2, 1.7, 52.7, 0.2, 53.5, -0.2, 54.5, -1.6, 55.6, -2, 57.6, -3.4, 58.6, -5, 58.6, -6.2, 57.5, -5.6, 55.4, -4.9, 54.8, -3.1, 53.9, -3.1, 53.3, -4.7, 52.8, -5.3, 51.8, -3, 51.5, -4.5, 51.3]),
  EU([-6, 52.2, -6, 54, -7.3, 55.3, -8.5, 54.5, -10, 53.5, -9.8, 51.5, -8, 51.8]),
  EU([12.4, 38, 15.6, 38.3, 15.1, 36.7]),
  EU([8.2, 41, 9.8, 41, 9.6, 39.1, 8.4, 39]),
  EU([-24, 66.5, -14, 66.5, -13.5, 65, -18, 63.4, -22.5, 63.8]),
];
const LAKES = [
  US([-92, 46.7, -84.5, 46.5, -85, 47.9, -88.5, 48.4, -90, 47.8]),
  US([-87.8, 42.2, -86.3, 42.4, -86, 44.5, -85, 45.8, -86.8, 46, -88, 44.7, -87.6, 43]),
  US([-84.5, 45.9, -82.5, 43, -81.6, 44.5, -80.5, 45, -83.5, 46.2]),
  US([-83.4, 41.7, -78.9, 42.9, -79.8, 42.9, -83, 42.1]),
  US([-79.2, 43.3, -76.2, 43.6, -76.5, 44.2, -79.5, 43.7]),
];
const WORLD_W = 700;
/** Node positions on the map (real geography; the Maryland four and Italy spread a little to read). */
const NODE: Record<string, [number, number]> = {
  'ellicott-city': [237, 80], baltimore: [250, 75], 'college-park': [249, 89], 'washington-dc': [236, 94],
  chicago: [usX(-87.6), usY(41.9)], sf: [usX(-122.4), usY(37.8)], boston: [usX(-71.06) + 2, usY(42.36) - 4], nyc: [263, 64],
  london: [euX(-0.13), euY(51.5)], bergen: [euX(5.32), euY(60.39)], copenhagen: [euX(12.57), euY(55.68)],
  prague: [euX(14.42), euY(50.08)], vienna: [euX(16.37), euY(48.21)], budapest: [euX(19.04), euY(47.5)],
  madrid: [euX(-3.7), euY(40.42)], milan: [euX(9.19), euY(45.46)], florence: [euX(11.26) - 4, euY(43.77) - 2],
  orvieto: [euX(12.1) + 1, euY(42.72) + 2], rome: [euX(12.5) + 4, euY(41.9) + 6],
};
const nodeOf = (id: string): [number, number] => NODE[id] ?? [WORLD_W / 2, 90];
/** The road between two nodes: a flight arcs up (longer = higher). */
function road(a: [number, number], b: [number, number], u: number): [number, number] {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), lift = d > 60 ? Math.min(60, d * 0.22) : d * 0.12;
  const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * lift;
  return [x, y];
}

let worldCanvas: HTMLCanvasElement | null = null;
function mapCanvas() {
  if (worldCanvas) return worldCanvas;
  const c = document.createElement('canvas'); c.width = WORLD_W; c.height = SH;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  // the sea: deep navy, a dithered swell toward the top
  R(g, 0, 0, WORLD_W, SH, 0);
  dither(g, 0, 0, WORLD_W, 30, 45, 0, 0.5);
  // land: a shadow 1 px down, the coast lit, a mottled fill
  const shape = (i: number, off: number) => { for (const L of LAND) poly(g, i, L.map((v, k) => (k % 2 ? v + off : v))); };
  shape(1, 2); shape(13, 0);
  const img = g.getImageData(0, 0, WORLD_W, SH).data;
  const land = (x: number, y: number) => { if (x < 0 || y < 0 || x >= WORLD_W || y >= SH) return false; const i = (y * WORLD_W + x) * 4; return img[i] === 0x32 && img[i + 1] === 0x3b; };
  for (let y = 0; y < SH; y++) for (let x = 0; x < WORLD_W; x++) {
    if (!land(x, y)) continue;
    const edge = !land(x, y - 1) || !land(x - 1, y), shore = !land(x, y + 1) || !land(x + 1, y);
    const h2 = hash(x, y), far = hash(x >> 3, y >> 3);
    let col = 13;
    if (h2 > 0.965) col = far > 0.5 ? 14 : 44;
    if (edge) col = 15; else if (shore) col = 12;
    P(g, x, y, col);
  }
  for (const L of LAKES) poly(g, 12, L);
  // mountains: the Rockies, the Appalachians, the Alps, the Pyrenees, Norway's spine
  const MT = ['..#..', '.#a#.', '#aab#'];
  const peak = (x: number, y: number) => MT.forEach((r, j) => { for (let i = 0; i < 5; i++) { const k = r[i]; if (k !== '.') P(g, Math.round(x) - 2 + i, Math.round(y) - 2 + j, k === '#' ? (i < 2 ? 16 : 14) : k === 'a' ? 15 : 13); } });
  for (const [lo, la] of [[-114, 47], [-111, 44.5], [-108, 42.5], [-106, 39.5], [-105.5, 37], [-112.5, 40], [-117, 45], [-121.5, 41], [-119, 37.5], [-82, 36.5], [-79.5, 38.6], [-84, 35]]) peak(usX(lo), usY(la));
  for (const [lo, la] of [[7, 46], [9.5, 46.4], [12, 47], [14, 46.8], [0.5, 42.7], [8, 61.5], [10, 62.6], [14, 64.5], [-4, 40.7], [24, 47]]) peak(euX(lo), euY(la));
  // the sea's coast glow: a 1 px lighter ring offshore
  const img2 = g.getImageData(0, 0, WORLD_W, SH).data;
  const isSea = (x: number, y: number) => { const i = (y * WORLD_W + x) * 4; return img2[i] === 0x10 || img2[i] === 0x1b; };
  for (let y = 1; y < SH - 1; y++) for (let x = 1; x < WORLD_W - 1; x++) {
    if (!isSea(x, y)) continue;
    if (!isSea(x + 1, y) || !isSea(x - 1, y) || !isSea(x, y + 1) || !isSea(x, y - 1)) P(g, x, y, 12);
  }
  // compass rose in the Atlantic
  const cx = 360, cy = 128;
  for (let i = -7; i <= 7; i++) { P(g, cx + i, cy, Math.abs(i) > 5 ? 13 : 14); P(g, cx, cy + i, Math.abs(i) > 5 ? 13 : 14); }
  for (let i = -3; i <= 3; i++) { P(g, cx + i, cy + i, 13); P(g, cx + i, cy - i, 13); }
  P(g, cx, cy - 9, 42); P(g, cx - 1, cy - 10, 42); P(g, cx + 1, cy - 10, 42); P(g, cx - 1, cy - 11, 42); P(g, cx + 1, cy - 9, 42);
  small(g, 'ATLANTIC', 334, 146, 13, -1, 2);
  worldCanvas = c;
  return c;
}

type Mode = 'title' | 'map' | 'settings' | 'choose' | 'erase';

export interface MenuHooks {
  play(id: string, fromLamp: boolean): void;
  touch(): boolean;
  settingsChanged(): void;
  /** Settings opened from the pause menu return there. */
  closeSettings?: () => void;
}

export class Menu {
  mode: Mode = 'title';
  t = 0;
  sel = 0;
  cur = 0;              // the selected journey index on the map
  davidAt: [number, number];
  hop: { from: [number, number]; to: [number, number]; u: number; dur: number } | null = null;
  camX = 0;
  face = 1;
  setSel = 0;
  chooseSel = 0;
  fromPause = false;
  flash = 0;

  constructor(public save: Save, public music: Music, public hooks: MenuHooks) {
    const last = save.continueTo();
    this.cur = Math.max(0, JOURNEY.indexOf(last ?? JOURNEY[0]));
    this.davidAt = [...nodeOf(JOURNEY[this.cur])];
    this.camX = this.camTarget();
  }
  city(id: string): City { return cities.find((c) => c.id === id) ?? { id, name: id, location: '', latitude: 0, longitude: 0, region: 'us', nearHome: false, review: '', rating: 0 }; }
  openMap() { this.mode = 'map'; this.t = 0; const last = this.save.continueTo(); if (last) this.jumpTo(JOURNEY.indexOf(last)); }
  openTitle() { this.mode = 'title'; this.t = 0; this.sel = 0; }
  openSettings(fromPause: boolean) { this.mode = 'settings'; this.fromPause = fromPause; this.setSel = 0; }
  jumpTo(i: number) { if (i < 0) return; this.cur = i; this.davidAt = [...nodeOf(JOURNEY[i])]; this.hop = null; this.camX = this.camTarget(); }
  camTarget() { const [x] = nodeOf(JOURNEY[this.cur]); return Math.max(0, Math.min(WORLD_W - SW, x - SW / 2)); }

  step(dt: number, inp: InputState) {
    this.t += dt; if (this.flash > 0) this.flash -= dt;
    const n = nav(inp);
    if (this.mode === 'title') this.stepTitle(n);
    else if (this.mode === 'map') this.stepMap(n, dt);
    else if (this.mode === 'settings' || this.mode === 'erase') this.stepSettings(n);
    else if (this.mode === 'choose') this.stepChoose(n);
    if (this.hop) {
      this.hop.u += dt / this.hop.dur;
      if (this.hop.u >= 1) { this.davidAt = [...this.hop.to]; this.hop = null; }
      else this.davidAt = road(this.hop.from, this.hop.to, this.hop.u);
    }
    this.camX += (this.camTarget() - this.camX) * Math.min(1, dt * 5);
  }

  // ── the title screen ──
  titleItems() { return [this.save.started() ? 'CONTINUE' : 'BEGIN', 'JOURNEY', 'SETTINGS']; }
  private titleBoxes: [number, number, number, number][] = [];
  private stepTitle(n: Nav) {
    const items = this.titleItems();
    if (n.up) { this.sel = (this.sel + items.length - 1) % items.length; this.music.sound('move'); }
    if (n.down) { this.sel = (this.sel + 1) % items.length; this.music.sound('move'); }
    if (n.hover) this.titleBoxes.forEach((b, i) => { if (inBox(n.hover, ...b) && this.sel !== i) { this.sel = i; } });
    let go = n.ok && this.t > 0.3;
    if (n.tap) this.titleBoxes.forEach((b, i) => { if (inBox(n.tap, ...b)) { this.sel = i; go = true; } });
    if (!go) return;
    this.music.sound('select');
    if (this.sel === 0) {
      const id = this.save.continueTo();
      if (id) { const run = this.save.city(id).run; this.hooks.play(id, !!run); }
    } else if (this.sel === 1) this.openMap();
    else this.openSettings(false);
  }

  // ── the map ──
  private mapBoxes: { play: [number, number, number, number]; back: [number, number, number, number]; prev: [number, number, number, number]; next: [number, number, number, number] } = { play: [0, 0, 0, 0], back: [0, 0, 0, 0], prev: [0, 0, 0, 0], next: [0, 0, 0, 0] };
  private move(d: number) {
    const i = this.cur + d;
    if (i < 0 || i >= JOURNEY.length) { this.music.sound('locked'); return; }
    const from: [number, number] = [...this.davidAt], to = nodeOf(JOURNEY[i]);
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
    this.hop = { from, to, u: 0, dur: Math.min(0.9, 0.22 + dist / 260) };
    this.face = to[0] >= from[0] ? 1 : -1;
    this.cur = i; this.music.sound('move');
  }
  private tryPlay() {
    const id = JOURNEY[this.cur];
    if (!this.save.unlocked(id)) { this.music.sound('locked'); this.flash = 0.4; return; }
    this.music.sound('select');
    if (this.save.city(id).run) { this.mode = 'choose'; this.chooseSel = 0; return; }
    this.hooks.play(id, false);
  }
  private stepMap(n: Nav, dt: number) {
    void dt;
    if (n.back) { this.music.sound('back'); this.openTitle(); return; }
    if (n.left || n.up) this.move(-1);
    if (n.right || n.down) this.move(1);
    if (n.ok && this.t > 0.2) this.tryPlay();
    if (n.tap) {
      const B = this.mapBoxes;
      if (inBox(n.tap, ...B.back)) { this.music.sound('back'); this.openTitle(); return; }
      if (inBox(n.tap, ...B.play)) { this.tryPlay(); return; }
      if (inBox(n.tap, ...B.prev)) { this.move(-1); return; }
      if (inBox(n.tap, ...B.next)) { this.move(1); return; }
      // a node: the nearest within reach
      const wx = n.tap[0] + Math.round(this.camX), wy = n.tap[1];
      let best = -1, bd = 12;
      JOURNEY.forEach((id, i) => { const [x, y] = nodeOf(id); const d = Math.hypot(x - wx, y - wy); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { if (best === this.cur) this.tryPlay(); else this.move(best - this.cur); }
    }
  }
  private chooseBoxes: [number, number, number, number][] = [];
  private stepChoose(n: Nav) {
    if (n.back) { this.mode = 'map'; this.music.sound('back'); return; }
    if (n.up || n.down) { this.chooseSel = 1 - this.chooseSel; this.music.sound('move'); }
    if (n.hover) this.chooseBoxes.forEach((b, i) => { if (inBox(n.hover, ...b)) this.chooseSel = i; });
    let go = n.ok;
    if (n.tap) { let hit = false; this.chooseBoxes.forEach((b, i) => { if (inBox(n.tap, ...b)) { this.chooseSel = i; go = true; hit = true; } }); if (!hit) { this.mode = 'map'; return; } }
    if (!go) return;
    const id = JOURNEY[this.cur];
    this.music.sound('select');
    if (this.chooseSel === 1) this.save.clearRun(id);
    this.mode = 'map';
    this.hooks.play(id, this.chooseSel === 0);
  }

  // ── settings ──
  setItems(): string[] { return ['MUSIC', 'SOUND', 'MUTE', 'OPEN ALL CITIES', 'ERASE PROGRESS', 'BACK']; }
  private setBoxes: [number, number, number, number][] = [];
  private closeSettings() {
    this.music.sound('back');
    if (this.fromPause && this.hooks.closeSettings) { this.hooks.closeSettings(); return; }
    this.openTitle(); this.sel = 2;
  }
  private stepSettings(n: Nav) {
    const S = this.save.s, items = this.setItems();
    if (this.mode === 'erase') {
      if (n.ok || (n.tap && inBox(n.tap, 100, 100, 120, 16))) { this.save.reset(); this.music.sound('back'); this.mode = 'settings'; this.jumpTo(0); return; }
      if (n.back || n.tap || n.up || n.down) { this.mode = 'settings'; return; }
      return;
    }
    if (n.back) { this.closeSettings(); return; }
    if (n.up) { this.setSel = (this.setSel + items.length - 1) % items.length; this.music.sound('move'); }
    if (n.down) { this.setSel = (this.setSel + 1) % items.length; this.music.sound('move'); }
    if (n.hover) this.setBoxes.forEach((b, i) => { if (inBox(n.hover, ...b)) this.setSel = i; });
    let dx = (n.right ? 1 : 0) - (n.left ? 1 : 0), act = n.ok;
    if (n.tap) this.setBoxes.forEach((b, i) => { if (inBox(n.tap, ...b)) { this.setSel = i; if (i < 2) dx = n.tap![0] > b[0] + b[2] / 2 + 20 ? 1 : n.tap![0] < b[0] + b[2] / 2 + 20 && n.tap![0] > b[0] + 60 ? -1 : 0; if (i >= 2) act = true; } });
    const k = this.setSel;
    if (k === 0 && dx) { S.music = Math.max(0, Math.min(1, Math.round((S.music + dx * 0.1) * 10) / 10)); this.changed(); }
    if (k === 1 && dx) { S.sfx = Math.max(0, Math.min(1, Math.round((S.sfx + dx * 0.1) * 10) / 10)); this.changed(); this.music.sound('move'); }
    if (k === 2 && (act || dx)) { S.mute = !S.mute; this.changed(); }
    if (k === 3 && (act || dx)) { S.openAll = !S.openAll; S.openAllChosen = true; this.changed(); if (S.openAll) this.music.sound('unlock'); }
    if (k === 4 && act) { this.mode = 'erase'; this.music.sound('locked'); }
    if (k === 5 && act) this.closeSettings();
  }
  private changed() { this.save.write(); this.hooks.settingsChanged(); }

  // ── drawing ──
  draw(g: Ctx) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.mode === 'title') this.drawTitle(g);
    else if (this.mode === 'map' || this.mode === 'choose') { this.drawMap(g); if (this.mode === 'choose') this.drawChoose(g); }
    else this.drawSettings(g, true);
  }

  /** The title scene (also the settings backdrop). */
  drawScene(g: Ctx, t: number) {
    // plum-hour sky in bands, stars, a sliver of moon
    const bands = [45, 0, 12, 13, 3, 4, 25, 26, 27];
    bands.forEach((c, i) => { const y0 = Math.floor(i * 13), y1 = Math.floor((i + 1) * 13); R(g, 0, y0, SW, y1 - y0, c); if (i + 1 < bands.length) dither(g, 0, y1 - 3, SW, 3, c, bands[i + 1], 0.5); });
    R(g, 0, 117, SW, 63, 27);
    for (let i = 0; i < 46; i++) { const x = Math.floor(hash(i, 1) * SW), y = Math.floor(hash(i, 2) * 70); if (hash(i, 3) + 0.25 * Math.sin(t * 1.7 + i * 2) > 0.4) P(g, x, y, hash(i, 4) > 0.85 ? 41 : 42); }
    E(g, 46, 30, 6, 6, 10); E(g, 49, 28, 6, 6, 45); P(g, 41, 30, 11); P(g, 42, 33, 11);
    // two long cloud streaks low over the horizon, drifting
    for (let i = 0; i < 2; i++) { const x = ((hash(i, 7) * 400 + t * (2 + i)) % 440) - 80, y = 98 + i * 7; R(g, x, y, 80 + i * 20, 1, 26); R(g, x + 14, y + 1, 46 + i * 9, 1, 26); }
    // far ridge and Goliath on it, across the river
    poly(g, 3, [0, 122, 40, 110, 90, 116, 150, 104, 210, 108, 260, 96, 320, 104, 320, 130, 0, 130]);
    poly(g, 2, [0, 128, 60, 120, 130, 126, 190, 116, 250, 120, 320, 112, 320, 134, 0, 134]);
    const breathe = Math.sin(t * 0.9) * 0.02;
    drawGoliath16(g, 266, 119, 0.5, { lean: breathe, spearArm: 0, shieldArm: 0.6, helmUp: 0 }, 3, 0.55);
    // the river with the moon's glints, darker toward the near bank
    R(g, 0, 132, SW, 48, 12); R(g, 0, 150, SW, 30, 0); dither(g, 0, 146, SW, 4, 12, 0, 0.5);
    for (let i = 0; i < 34; i++) { const x = Math.floor((hash(i, 9) * SW + t * (4 + hash(i, 6) * 5)) % SW), y = 134 + Math.floor(hash(i, 5) * 40); R(g, x, y, 2 + Math.floor(hash(i, 8) * 6), 1, y > 150 ? 12 : (Math.floor(t * 2 + i) % 3) ? 13 : 4); }
    for (let i = 0; i < 6; i++) R(g, 266 - 6 + Math.floor(hash(i, 3) * 12), 136 + i * 3, 4 + i, 1, 26);
    // David's hill, near black, his sling whirling overhead
    poly(g, 1, [-10, SH, -10, 150, 30, 140, 70, 138, 110, 146, 140, 158, 170, SH]);
    const dx = 72, dy = 139;
    const ph = t * Math.PI * 2 / 0.55, hand: [number, number] = [dx + 3, dy - 21];
    const px = hand[0] + Math.cos(ph) * 9, py = hand[1] - 3 + Math.sin(ph) * 3.5;
    const blur = [0.18, 0.36, 0.54];
    blur.forEach((b, i) => { const q = ph - b; P(g, Math.round(hand[0] + Math.cos(q) * 9), Math.round(hand[1] - 3 + Math.sin(q) * 3.5), i === 0 ? 38 : 35); });
    if (Math.sin(ph) < 0) { drawCordLine(g, hand, [px, py]); P(g, Math.round(px), Math.round(py), 41); }
    drawDavidFrame(g, 'brace', dx, dy, 1);
    if (Math.sin(ph) >= 0) { drawCordLine(g, hand, [px, py]); R(g, Math.round(px) - 1, Math.round(py) - 1, 2, 2, 41); }
  }

  private drawTitle(g: Ctx) {
    const t = this.t;
    this.drawScene(g, t);
    // the logo: &GOLIATH over a big SLING in the sling's lavender
    const a = Math.min(1, t / 0.6);
    g.globalAlpha = a;
    const amp = '&GOLIATH';
    label(g, amp, Math.round(SW / 2 - labelW(amp, 4) / 2), 18, 42, 0, 4);
    g.globalAlpha = 1;
    const st: BigStyle = { top: 38, mid: 37, foot: 36, edge: 1, shadow: 0, glint: 41 };
    const sw = (t - 1) % 5; if (t > 1 && sw < 1.1) st.sweep = 70 + sw * 230;
    const word = 'SLING', x0 = Math.round(SW / 2 - bigW(word, 4) / 2);
    bigLayout(word, 4).forEach((l, i) => {
      const u = Math.max(0, Math.min(1, (t - 0.15 - i * 0.07) / 0.35));
      if (u <= 0) return;
      const dy = Math.round(-12 * Math.pow(1 - u, 3) + (u < 1 ? Math.sin(u * Math.PI) * 2 : 0));
      bigChar(g, l.ch, x0 + l.x, 28 + dy, st, Math.min(1, u * 1.6));
    });
    const tag = 'five smooth stones, nineteen cities, one giant';
    const ta = Math.max(0, Math.min(1, (t - 0.8) / 0.5));
    g.globalAlpha = ta; small(g, tag, Math.round(SW / 2 - smallW(tag) / 2), 56, 42, 0); g.globalAlpha = 1;
    // the menu
    const items = this.titleItems();
    if (t > 0.9) {
      const ma = Math.min(1, (t - 0.9) / 0.4); g.globalAlpha = ma;
      this.titleBoxes = items.map((s, i) => menuItem(g, s, SW / 2, 82 + i * 13, i === this.sel, t));
      g.globalAlpha = 1;
    }
    const n = this.save.totalStones();
    if (n > 0) { ratingStone(g, 6, SH - 11, 1); small(g, '× ' + n, 16, SH - 11, 42, 1); }
    const hint = this.hooks.touch() ? '' : 'ARROWS + ENTER';
    if (hint) label(g, hint, SW - labelW(hint, 1) - 6, SH - 10, 44, -1, 1);
  }

  private drawMap(g: Ctx) {
    const t = this.t, cx = Math.round(this.camX);
    g.drawImage(mapCanvas(), -cx, 0);
    // the sea's glints
    for (let i = 0; i < 60; i++) {
      const wx = Math.floor((hash(i, 21) * WORLD_W + t * 3 * (1 + hash(i, 22))) % WORLD_W), wy = Math.floor(hash(i, 23) * SH);
      const x = wx - cx; if (x < -4 || x > SW) continue;
      if ((wx > 290 && wx < 420) || wy > 150 || wy < 20) R(g, x, wy, 2 + (i % 3), 1, Math.floor(t * 1.5 + i) % 4 ? 12 : 13);
    }
    // the roads: done ones lit gold, the rest dotted; flights arc
    for (let i = 0; i + 1 < JOURNEY.length; i++) {
      const a = nodeOf(JOURNEY[i]), b = nodeOf(JOURNEY[i + 1]);
      const done = this.save.city(JOURNEY[i]).done;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(4, Math.round(d / 3));
      for (let k = 1; k < steps; k++) {
        if (!done && k % 2) continue;
        const [x, y] = road(a, b, k / steps);
        const xx = Math.round(x) - cx; if (xx < -2 || xx > SW + 2) continue;
        P(g, xx, Math.round(y) + 1, 1); P(g, xx, Math.round(y), done ? 9 : 43);
      }
    }
    // the nodes
    JOURNEY.forEach((id, i) => {
      const [x0, y0] = nodeOf(id), x = Math.round(x0) - cx, y = Math.round(y0);
      if (x < -10 || x > SW + 10) return;
      const built = !!PACK_BY_ID[id], open = this.save.unlocked(id), c = this.save.city(id), me = i === this.cur;
      if (!built) { R(g, x - 2, y - 1, 5, 3, 1); R(g, x - 1, y - 2, 3, 5, 1); P(g, x, y, 4); return; }
      const glow = open && !c.done && Math.floor(t * 2.5 + i) % 2 === 0;
      R(g, x - 3, y - 2, 7, 6, 1); R(g, x - 2, y - 3, 5, 8, 1);
      const [hi, mid, lo] = c.done ? [11, 9, 32] : open ? [41, glow ? 41 : 42, 43] : [6, 5, 3];
      R(g, x - 2, y - 2, 5, 5, mid); R(g, x - 2, y - 2, 5, 1, hi); P(g, x - 2, y - 1, hi); R(g, x - 1, y + 2, 4, 1, lo); P(g, x + 2, y + 1, lo);
      if (c.done) P(g, x, y, 10);
      if (id === 'nyc') { R(g, x - 1, y - 1, 3, 3, open ? 39 : 24); }
      if (c.done) for (let s2 = 0; s2 < 5; s2++) P(g, x - 2 + s2, y - 6, s2 < c.stones ? 41 : 2);
      if (me) { R(g, x - 5, y + 5, 11, 1, 1); }
    });
    // David on his node (or on the road)
    const [dxw, dyw] = this.davidAt, moving = !!this.hop;
    const fr = moving ? RUN[Math.floor(t * 14) % RUN.length] : 'stand';
    drawDavidFrame(g, fr, Math.round(dxw) - cx, Math.round(dyw) - 3, this.face);

    // header
    R(g, 0, 0, SW, 13, 45); R(g, 0, 13, SW, 1, 1);
    label(g, 'THE JOURNEY', 24, 4, 42, 0, 2);
    const back = '‹ BACK';
    label(g, '<', 8, 4, 43, 0, 1);
    this.mapBoxes.back = [0, 0, 22, 14]; void back;
    const tot = this.save.totalStones(), ts = '× ' + tot;
    ratingStone(g, SW - 14 - smallW(ts), 3, tot > 0 ? 1 : 0); small(g, ts, SW - 5 - smallW(ts), 4, 41, 0);
    const done = JOURNEY.filter((id) => this.save.city(id).done).length;
    const ds = done + ' / ' + JOURNEY.length + ' CITIES';
    label(g, ds, Math.round(SW / 2 + 20 - labelW(ds, 1) / 2), 4, 43, 0, 1);

    // the info panel
    const id = JOURNEY[this.cur], city = this.city(id), c = this.save.city(id);
    const built = !!PACK_BY_ID[id], open = this.save.unlocked(id);
    const py = SH - 40;
    panel(g, 4, py, SW - 8, 37);
    const chap = id === 'nyc' ? 'THE LAST CITY' : 'CHAPTER ' + (this.cur + 1);
    label(g, chap, 12, py + 5, 43, -1, 2);
    label(g, city.name, 12, py + 15, open ? 41 : 42, 0, 2);
    small(g, city.location, 12, py + 25, 43, -1);
    // stones and record
    const sx = 132;
    for (let s = 0; s < 5; s++) ratingStone(g, sx + s * 9, py + 6, s < c.stones ? 1 : 0);
    small(g, c.stones + '/5', sx + 47, py + 6, c.stones === 5 ? 9 : 42, -1);
    const rec = c.done ? (c.bestTime !== null ? 'BEST ' + fmtTime(c.bestTime) : 'DONE') + (c.deaths ? '   FALLS ' + c.deaths : '') : c.run ? 'A LAMP IS LIT' : open ? 'NOT YET WALKED' : built ? 'LOCKED' : 'STILL BEING BUILT';
    label(g, rec, sx, py + 17, c.done ? 9 : c.run ? 33 : 43, -1, 1);
    small(g, 'rated ' + city.rating + ' / 5', sx, py + 26, 5, -1);
    // play button
    const bw = 58, bx = SW - 8 - bw - 4, by = py + 7;
    if (open) {
      const pulse = Math.floor(t * 2.5) % 2 === 0;
      panel(g, bx, by, bw, 22, this.flash > 0 ? 25 : 12, 14);
      const s = c.run ? 'GO ON' : c.done ? 'AGAIN' : 'PLAY';
      label(g, s, bx + Math.round(bw / 2 - labelW(s, 2) / 2) - 3, by + 8, pulse ? 41 : 11, 1, 2);
      P(g, bx + bw - 9, by + 10, 41); P(g, bx + bw - 9, by + 9, 41); P(g, bx + bw - 9, by + 11, 41); P(g, bx + bw - 8, by + 10, 41); P(g, bx + bw - 9, by + 8, 41); P(g, bx + bw - 9, by + 12, 41); P(g, bx + bw - 8, by + 9, 41); P(g, bx + bw - 8, by + 11, 41); P(g, bx + bw - 7, by + 10, 41);
    } else {
      panel(g, bx, by, bw, 22, this.flash > 0 ? 25 : 45, 3);
      const s = built ? 'LOCKED' : 'SOON';
      label(g, s, bx + Math.round(bw / 2 - labelW(s, 2) / 2), by + 8, 5, -1, 2);
    }
    this.mapBoxes.play = [bx, by, bw, 22];
    // arrows at the screen's sides for touch
    const ay = 78;
    if (this.cur > 0) { arrow(g, 6, ay, -1, 43); }
    if (this.cur < JOURNEY.length - 1) { arrow(g, SW - 10, ay, 1, 43); }
    this.mapBoxes.prev = [0, ay - 16, 22, 34]; this.mapBoxes.next = [SW - 22, ay - 16, 22, 34];
  }

  private drawChoose(g: Ctx) {
    g.globalAlpha = 0.6; R(g, 0, 0, SW, SH, 0); g.globalAlpha = 1;
    const w = 168, h = 52, x = Math.round(SW / 2 - w / 2), y = 56;
    panel(g, x, y, w, h);
    const id = JOURNEY[this.cur];
    label(g, this.city(id).name, Math.round(SW / 2 - labelW(this.city(id).name, 2) / 2), y + 7, 42, 0, 2);
    this.chooseBoxes = ['GO ON FROM THE LAMP', 'START THE CITY OVER'].map((s, i) => menuItem(g, s, SW / 2, y + 22 + i * 13, i === this.chooseSel, this.t));
  }

  drawSettings(g: Ctx, scene: boolean) {
    if (scene) { this.drawScene(g, this.t); g.globalAlpha = 0.55; R(g, 0, 0, SW, SH, 0); g.globalAlpha = 1; }
    const S = this.save.s, w = 200, h = 112, x = Math.round(SW / 2 - w / 2), y = 30;
    panel(g, x, y, w, h);
    label(g, 'SETTINGS', Math.round(SW / 2 - labelW('SETTINGS', 3) / 2), y + 8, 42, 0, 3);
    const items = this.setItems();
    this.setBoxes = items.map((s, i) => {
      const yy = y + 24 + i * 13, sel = i === this.setSel;
      if (sel) { ratingStone(g, x + 8, yy, 1); }
      label(g, s, x + 20, yy, sel ? 41 : 43, 0, 1);
      const vx = x + 110;
      if (i < 2) {
        const v = i === 0 ? S.music : S.sfx;
        for (let k = 0; k < 10; k++) { R(g, vx + k * 7, yy, 5, 6, 1); R(g, vx + k * 7 + 1, yy + 1, 3, 4, k < Math.round(v * 10) ? (S.mute ? 5 : 37) : 45); }
      } else if (i === 2) label(g, S.mute ? 'ON' : 'OFF', vx, yy, S.mute ? 39 : 43, 0, 1);
      else if (i === 3) label(g, S.openAll ? 'ON' : 'OFF', vx, yy, S.openAll ? 9 : 43, 0, 1);
      return [x + 4, yy - 3, w - 8, 12] as [number, number, number, number];
    });
    const hint = this.hooks.touch() ? 'TAP A BAR TO SET IT' : '← → TO SET   ESC TO GO BACK';
    label(g, hint, Math.round(SW / 2 - labelW(hint, 1) / 2), y + h + 8, 43, 0, 1);
    if (this.mode === 'erase') {
      g.globalAlpha = 0.7; R(g, 0, 0, SW, SH, 0); g.globalAlpha = 1;
      panel(g, 70, 78, 180, 44, 24, 25);
      const m = 'ERASE EVERY CITY AND STONE?';
      label(g, m, Math.round(SW / 2 - labelW(m, 1) / 2), 86, 41, 0, 1);
      menuItem(g, 'YES, ERASE', SW / 2, 104, true, this.t);
    }
  }
}

function arrow(g: Ctx, x: number, y: number, d: number, col: number) {
  for (let i = 0; i < 4; i++) { R(g, x + (d > 0 ? i : 3 - i), y - 3 + i, 1, 7 - i * 2, 1); }
  for (let i = 0; i < 3; i++) { R(g, x + (d > 0 ? i : 3 - i) + (d > 0 ? 0 : 0), y - 2 + i, 1, 5 - i * 2, col); }
}
function drawCordLine(g: Ctx, a: [number, number], b: [number, number]) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i <= n; i++) P(g, Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), 43);
}
export function fmtTime(s: number) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
void PAL;
