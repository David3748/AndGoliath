// Sling 2: the fight's pixels at 320x180. The end of Pier 26 on the Hudson at night in the rain:
// Jersey City's lights low across the water, Goliath wading in the river (the old engine's posable
// 16-bit Goliath, bronze helm and crest, scale corslet, shield and spear), the pier's planks and two old
// timber piles, his javelin, the stomp's swell, the rubble and its shadow, the glint at his brow.
import type { Ctx } from '../api';
import { R, P, L, PAL, dither, hash } from '../pix';
import { drawGoliath16 } from '../../art16-goliath';
import { drawDavidFrame as drawFrame, handOf, curlOf, RUN, setCurlTint, drawCurlTrail } from '../david-linen';
import { drawCord, drawPouch } from '../engine-art';
import { heart, stoneIcon, text, textW } from '../hud';
import { Fight, Mover, GX, GY, WATER, TUNE, clamp, pivotOf, SW, SH } from './logic';

let bg: HTMLCanvasElement | null = null;
/** The sky, the moon and Jersey City (cached: it never changes). */
function backdrop(): HTMLCanvasElement {
  if (bg) return bg;
  bg = document.createElement('canvas'); bg.width = SW; bg.height = SH;
  const g = bg.getContext('2d')!;
  // the sky in dithered bands: navy at the top to a plum glow over the river
  const bands = [0, 12, 1, 24, 2];
  for (let y = 0; y < WATER; y++) {
    const u = y / WATER, k = Math.min(bands.length - 2, Math.floor(u * (bands.length - 1))), f = u * (bands.length - 1) - k;
    dither(g, 0, y, SW, 1, bands[k], bands[k + 1], f);
  }
  for (let i = 0; i < 70; i++) { const x = Math.floor(hash(i, 3) * SW), y = Math.floor(hash(i, 7) * 90); P(g, x, y, hash(i, 9) > 0.8 ? 41 : 43); }
  // the moon behind thin cloud
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y <= 36 && (x + 2) ** 2 + (y - 1) ** 2 > 22) P(g, 60 + x, 26 + y, x + y < -2 ? 41 : 11);
  for (let x = 30; x < 110; x++) if (hash(x, 1) > 0.3) P(g, x, 31 + Math.round(Math.sin(x * 0.2) * 1.2), 3);
  // Jersey City across the river: low towers, a few lit windows, a red beacon
  for (let x = 0; x < SW; x += 1) {
    const h = 6 + Math.floor(hash(Math.floor(x / 9), 11) * 22) + (x > 150 && x < 190 ? 18 : 0);
    R(g, x, WATER - h, 1, h, 13);
    if (x % 3 === 0 && hash(x, WATER - h) > 0.7) for (let y = WATER - h + 2; y < WATER - 2; y += 3) if (hash(x, y) > 0.6) P(g, x, y, hash(x, y + 1) > 0.5 ? 9 : 10);
  }
  for (let x = 0; x < SW; x++) if (hash(x, 2) > 0.5) P(g, x, WATER - 1, 14);
  // Manhattan's towers behind the pier, dark and close
  for (let x = 0; x < 92; x++) {
    const h = 40 + Math.floor(hash(Math.floor(x / 13), 21) * 70);
    R(g, x, WATER - h, 1, h, 1);
    if (x % 4 === 1 && hash(Math.floor(x / 13), 5) > 0.3) for (let y = WATER - h + 3; y < WATER - 8; y += 4) if (hash(x, y) > 0.55) P(g, x, y, hash(x, y + 2) > 0.7 ? 11 : 9);
  }
  return bg;
}

export interface Look { t: number; flash: number; touch?: boolean }

/** The whole screen for a frame. sx, sy: the shake. */
export function drawArena(g: Ctx, f: Fight, m: Mover, v: Look, sx: number, sy: number) {
  const t = v.t;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(backdrop(), 0, 0);
  g.translate(-sx, -sy);
  // the river behind him
  water(g, t, WATER, true);
  // Goliath
  const p = f.pose(), pose = { lean: p.lean, spearArm: 0, shieldArm: 1 - p.guard, helmUp: f.helmUp(), fall: f.fall(), hurt: f.gs === 'hurt' ? Math.max(0, 1 - f.gt * 2) : 0 };
  drawGoliath16(g, GX, GY + p.lift, 1.2, pose, 13, 0.14);
  // his javelin: held back at the shoulder through the tell (and the line it'll take), then thrown
  const j = f.jav;
  if (f.gs === 'tele' && f.atk === 'thrust') {
    const [hx, hy] = f.spearHand(), [tx, ty] = f.target, dx = tx - hx, dy = ty - hy, Ln = Math.hypot(dx, dy) || 1, ux = dx / Ln, uy = dy / Ln;
    const u = clamp(f.gt / f.gd), back = 4 + 6 * u;
    javelin(g, hx - ux * back, hy - uy * back, ux, uy);
    // the aim: a dotted line that firms up as he draws back (the tell reads before the sound ends)
    if (Math.floor(t * 20) % 2 || u > 0.6) for (let s = 30; s < Ln + 20; s += 5) P(g, Math.round(hx + ux * s), Math.round(hy + uy * s), u > 0.7 ? 39 : 38);
  }
  if (j.on) javelin(g, j.x, j.y, j.ux, j.uy, j.stuck > 0 ? Math.sin(j.stuck * 60) * Math.max(0, 1 - j.stuck * 3) : 0);
  // the glint before the window, the bare brow during it
  if (f.gs === 'glint' || f.gs === 'roar') {
    const [bx, by] = f.brow(), u = f.gs === 'glint' ? clamp(f.gt / f.gd) : 1, r = f.gs === 'glint' ? 1 + Math.round(u * 4) : 2;
    for (let k = 1; k <= r; k++) { P(g, bx + k, by, 41); P(g, bx - k, by, 41); P(g, bx, by + k, k < 3 ? 41 : 11); P(g, bx, by - k, k < 3 ? 41 : 11); }
    P(g, bx, by, 40); if (f.gs === 'roar') { P(g, bx - 1, by - 1, 11); P(g, bx + 1, by + 1, 11); }
  }
  // the river in front of his shins, his wake, the stomp's swell
  water(g, t, WATER, false);
  for (let k = -16; k <= 16; k++) if ((k + Math.floor(t * 12)) % 5 === 0) P(g, GX - 4 + k, WATER + 1 + Math.round(Math.abs(k) / 8), 18);
  if (f.gs === 'tele' && f.atk === 'stomp') {
    const u = clamp(f.gt / f.gd);
    for (let k = 0; k < 3; k++) { const rr = ((t * 30 + k * 7) % 20) * (0.5 + u); for (let a = -1; a <= 1; a += 0.1) P(g, Math.round(GX - 4 + Math.cos(a * 1.4 + Math.PI / 2) * rr * 1.6), WATER + 2 + Math.round(Math.sin(a + 1.6) * rr * 0.25), u > 0.6 ? 41 : 18); }
  }
  if (f.wave.on) swell(g, f.wave.x, t, f);
  // the pier, its piles, and what his stomps broke
  pier(g, f, t);
  for (const b of f.broke) {
    const dy = b.t * b.t * 120, rot = b.t * (b.pile ? 1 : 3);
    if (b.y + dy > WATER + 20) continue;
    for (let x = b.x0; x < b.x1; x += 4) R(g, x + Math.round(Math.sin(rot + x) * b.t * 6), b.y + dy + Math.round((x - b.x0) * Math.sin(rot) * 0.3), 4, 3, b.pile ? 30 : 31);
  }
  // the rock and where it will land
  const rk = f.rock;
  if (rk.on) {
    const u = clamp(rk.t / 1.05), w = 2 + Math.round(u * 5);
    if (Math.floor(t * 16) % 2 || u > 0.5) { for (let k = -w; k <= w; k++) P(g, Math.round(rk.tx + k), Math.round(rk.ty) + 1, k % 2 ? 1 : 39); }
    const x = Math.round(rk.x), y = Math.round(rk.y), a = Math.floor(t * 10) % 2;
    R(g, x - 3, y - 2, 6, 5, 1); R(g, x - 2, y - 2, 5, 4, a ? 16 : 15); R(g, x - 2, y - 2, 2, 1, 42); P(g, x + 1, y + 1, 13);
  }
  // David's planted Ys
  for (const s of m.planted) { R(g, s.x, s.y - 6, 1, 6, 31); P(g, s.x - 1, s.y - 7, 31); P(g, s.x + 1, s.y - 7, 31); }
  drawDavid(g, f, m, t);
  // the stone
  const s = f.stone;
  if (s.on) {
    const k = 0.012; for (let i = 3; i >= 1; i--) P(g, Math.round(s.x - s.vx * k * i), Math.round(s.y - s.vy * k * i), i === 1 ? 11 : 10);
    R(g, Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2, 41);
  }
  if (f.clangAt) { const c = f.clangAt, r = 2 + c.t * 20; for (let a = 0; a < 6.28; a += 0.8) P(g, Math.round(c.x + Math.cos(a) * r), Math.round(c.y + Math.sin(a) * r), c.t < 0.15 ? 41 : 11); }
  rain(g, t, f);
  g.setTransform(1, 0, 0, 1, 0, 0);
  hud(g, f, t);
  if (v.flash > 0) { g.globalAlpha = Math.min(1, v.flash); g.fillStyle = PAL[41]; g.fillRect(0, 0, SW, SH); g.globalAlpha = 1; }
}

function javelin(g: Ctx, x: number, y: number, ux: number, uy: number, wob = 0) {
  const nx = -uy, ny = ux;
  for (let s = 0; s < 26; s++) P(g, Math.round(x - ux * s + nx * wob * s * 0.05), Math.round(y - uy * s + ny * wob * s * 0.05), s < 4 ? 42 : s < 6 ? 16 : 31);
  P(g, Math.round(x + ux), Math.round(y + uy), 41);
}

function water(g: Ctx, t: number, top: number, back: boolean) {
  if (back) { R(g, 0, top, SW, SH - top, 13); return; }
  R(g, 0, top + 2, SW, SH - top - 2, 13);
  for (let y = top; y < SH; y += 2) {
    const ph = t * (1 + (y - top) * 0.05) + y;
    for (let x = 0; x < SW; x += 1) { const w = Math.sin(x * 0.13 + ph) + Math.sin(x * 0.031 - ph * 0.7); if (w > 1.3) P(g, x, y, y < top + 3 ? 16 : 14); else if (w < -1.5) P(g, x, y, 12); }
  }
  // the lights' long reflections
  for (const [lx, c] of [[20, 10], [70, 9], [168, 9], [230, 10], [300, 9]] as const) for (let y = top + 2; y < SH; y += 2) if (hash(lx, y + Math.floor(t * 8)) > 0.45) R(g, lx + Math.round(Math.sin(y + t * 3) * 2), y, 2, 1, c);
  for (let x = 0; x < SW; x++) if (Math.sin(x * 0.4 + t * 3) > 0.6) P(g, x, top, 18);
}

function swell(g: Ctx, wx: number, t: number, f: Fight) {
  const on = f.onFloor(wx, -1e3, 1e3);
  const y = on ? on.y : WATER;
  for (let k = -6; k <= 10; k++) {
    const h = Math.max(0, 4 - Math.abs(k) * 0.6) * (on ? 0.6 : 1);
    const x = Math.round(wx + k);
    if (on) { if (Math.abs(k) < 4) { P(g, x, y - Math.round(h) - 1, 41); } }
    else { R(g, x, Math.round(y - h), 1, Math.ceil(h), k < 0 ? 18 : 16); P(g, x, Math.round(y - h) - 1, 41); }
  }
  if (Math.floor(t * 30) % 2) P(g, Math.round(wx - 2), y - 6, 41);
}

function pier(g: Ctx, f: Fight, t: number) {
  const pr = f.floors[0];
  if (pr.x1 > pr.x0) {
    const y = pr.y;
    // pilings under the deck, down into the river
    for (let x = 6; x < pr.x1 - 2; x += 14) { R(g, x, y + 4, 4, WATER - y - 2, 1); R(g, x + 1, y + 4, 2, WATER - y - 3, 30); }
    R(g, 0, y + 4, pr.x1, 2, 1);
    // the deck: planks, lit edges, a ragged end once he's broken it
    R(g, 0, y, pr.x1, 4, 1); R(g, 0, y, pr.x1, 1, 32); R(g, 0, y + 1, pr.x1, 2, 31);
    for (let x = 0; x < pr.x1; x += 7) P(g, x, y + 1, 30);
    if (pr.x1 < 124) for (let k = 0; k < 4; k++) P(g, pr.x1 - 1 + (k % 2), y + k, 1);
    // a lamp at the deck's end-rail, glowing in the rain
    const lx = 18;
    R(g, lx, y - 26, 1, 26, 1); R(g, lx - 2, y - 28, 5, 3, 1); R(g, lx - 1, y - 27, 3, 1, Math.floor(t * 2) % 7 ? 11 : 10);
    g.globalAlpha = 0.18; for (let r = 3; r < 12; r += 3) { g.fillStyle = PAL[10]; g.fillRect(lx - r, y - 27 - r * 0.6, r * 2, r * 1.2); } g.globalAlpha = 1;
    // the bollards and a coil of rope
    R(g, 40, y - 3, 3, 3, 1); P(g, 41, y - 3, 16); R(g, 96, y - 3, 3, 3, 1); P(g, 97, y - 3, 16);
  }
  for (const fl of f.floors.slice(1)) if (fl.x1 > fl.x0) {
    R(g, fl.x0, fl.y, fl.x1 - fl.x0, WATER - fl.y + 2, 1);
    R(g, fl.x0 + 1, fl.y + 1, fl.x1 - fl.x0 - 2, WATER - fl.y, 30);
    for (let y = fl.y + 3; y < WATER; y += 5) R(g, fl.x0 + 1, y, fl.x1 - fl.x0 - 2, 1, 2);
    R(g, fl.x0, fl.y, fl.x1 - fl.x0, 1, 32);
  }
}

/** Linen David (as in the cities): his curls trail behind his head against his motion, then him. */
function drawDavidFrame(g: Ctx, frame: string, x: number, y: number, face: number, m?: Mover) {
  if (m) {
    const [hx, hy] = curlOf(frame), ax = x + hx * face, ay = y - 2 + hy, sp = Math.hypot(m.vx, m.vy);
    const dx = sp > 20 ? -m.vx / sp : -face * 0.6, dy = sp > 20 ? -m.vy / sp : 0.5, k = 2 + Math.min(1.5, sp / 120);
    const pts: [number, number][] = [];
    for (let i = 1; i <= 3; i++) pts.push([ax + dx * k * i, ay + dy * k * i]);
    drawCurlTrail(g, pts);
  }
  drawFrame(g, frame, x, y, face);
}
function drawDavid(g: Ctx, f: Fight, m: Mover, t: number) {
  if (f.inv > 0 && m.hurtT <= 0 && Math.floor(t * 20) % 2 === 0 && !f.result) return;
  // the curls are the HUD: pink-white while the sling whirls, a flash as it lets go, dull with no stone ready
  setCurlTint(f.relT >= 0 && f.relT < 0.1 ? 'flash' : f.whirling ? 'ready' : f.ready() || f.result ? 'normal' : 'spent');
  const x = Math.round(m.x), y = Math.round(m.y);
  if (f.whirling) {
    const frame = m.ground ? 'brace' : 'braceAir', [hx0, hy0] = handOf(frame), hx = x + hx0, hy = y - 2 + hy0;
    const [cx, cy] = pivotOf(m), sp = clamp((f.om - TUNE.om0) / (TUNE.om1 - TUNE.om0));
    const N = Math.round(3 + sp * 12);
    for (let a = N; a >= 1; a--) { const ph = f.phi - a * 0.09; P(g, Math.round(cx + Math.cos(ph) * TUNE.rad), Math.round(cy + Math.sin(ph) * TUNE.rad), a < 4 ? 41 : a < 8 ? 11 : 10); }
    const [px, py] = f.pouch(m);
    drawDavidFrame(g, frame, x, y, 1, m);
    drawCord(g, hx, hy, px, py); drawPouch(g, px, py, sp > 0.9);
    R(g, Math.round(px) - 1, Math.round(py) - 1, 2, 2, 41);
    return;
  }
  let frame = 'stand';
  if (f.result === 'lose' && f.hearts <= 0) frame = 'hurt';
  else if (f.result === 'win') frame = f.resultT > 0.5 && Math.floor(f.resultT * 4) % 2 ? 'cheer1' : 'cheer0';
  else if (m.hurtT > 0 || f.heroHit > 0.6) frame = 'hurt';
  else if (!m.ground) frame = m.vy < -90 ? 'jumpUp' : m.vy < 70 ? 'peak' : 'fall';
  else if (m.landT < 0.08) frame = 'squash';
  else if (Math.abs(m.vx) > 10) frame = RUN[Math.floor(m.runPh) % 6];
  else frame = Math.floor(t * 1.5) % 2 ? 'breathe' : 'stand';
  drawDavidFrame(g, frame, x, y, f.result === 'lose' ? -1 : 1, m);
  if (f.relT >= 0 && f.relT < 0.12) { const [hx, hy] = handOf('stand'); L(g, x + hx, y - 2 + hy, x + hx + 6, y - 2 + hy - 8, 11); }
}

function rain(g: Ctx, t: number, f: Fight) {
  for (let i = 0; i < 70; i++) {
    const sp = 260 + hash(i, 1) * 80, x0 = hash(i, 2) * (SW + 60), y = ((hash(i, 3) * 400 + t * sp) % 220) - 20, x = Math.round(x0 - y * 0.25);
    L(g, x, Math.round(y), x - 1, Math.round(y) + 4, hash(i, 4) > 0.7 ? 16 : 15);
  }
  const pr = f.floors[0];
  for (let i = 0; i < 6; i++) { const k = Math.floor(t * 12) + i * 17, x = Math.floor(hash(k, 5) * Math.max(1, pr.x1)); if (pr.x1 > 0) { P(g, x, pr.y - 1, 16); P(g, x + 1, pr.y - 2, 15); } }
}

function hud(g: Ctx, f: Fight, t: number) {
  for (let i = 0; i < 3; i++) heart(g, 6 + i * 10, 6, i < f.hearts);
  const n = f.stones + (f.stone.on ? 0 : 0), x0 = 6;
  if (f.stones0 <= 8) for (let i = 0; i < f.stones0; i++) stoneIcon(g, x0 + i * 9, 17, i < n);
  else { stoneIcon(g, x0, 17, n > 0); text(g, 'x' + n, x0 + 10, 18, 41, 1); }
  const title = 'GOLIATH';
  text(g, title, SW - textW(title) - 6, 6, f.gs === 'roar' && Math.floor(t * 10) % 2 ? 39 : 42, 1);
}
