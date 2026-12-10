// Sling 2: the pixel HUD (hearts, smooth stones x/5, sparks, Y stakes), a 3x5 pixel font, sign bubbles,
// the tally, and the touch controls (◀ ▶ bottom-left; JUMP, SLING, STAKE bottom-right) drawn in pixels.
import { R, P, PAL, sprite } from './pix';
import { SW, SH, type Ctx } from './api';
import type { InputState, Ptr } from '../core';

const FONT: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', '!': '010010010000010',
  '?': '110001010000010', ':': '000010000010000', '-': '000000111000000', '/': '001001010100100', "'": '010010000000000', '&': '010101010101011',
  '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110', '4': '101101111001001', '5': '111100110001110',
  '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110', 'x': '000101010101000', '+': '000010111010000',
  '(': '010100100100010', ')': '010001001001010', '%': '101001010100101', '←': '000010111010000', '→': '000010111010000', '↑': '010111010010010',
};
export function textW(s: string) { return s.length * 4 - 1; }
export function text(g: Ctx, s: string, x: number, y: number, col: number, shadow = -1) {
  if (shadow >= 0) text(g, s, x + 1, y + 1, shadow);
  g.fillStyle = PAL[col];
  let cx = Math.round(x);
  for (const ch of Array.from(s.toUpperCase())) {
    const f = FONT[ch] || FONT[' '];
    for (let i = 0; i < 15; i++) if (f[i] === '1') g.fillRect(cx + (i % 3), Math.round(y) + Math.floor(i / 3), 1, 1);
    cx += 4;
  }
}

// ── icons ──
const HEART = [' aa aa ', 'abbabba', 'abccbba', 'abbbbba', ' abbba ', '  aba  ', '   a   '];
const HEART_E = [' aa aa ', 'a  a  a', 'a     a', 'a     a', ' a   a ', '  a a  ', '   a   '];
const STONE = [' aaa ', 'abbca', 'abbba', 'adbba', ' aaa '];
const SPARK = ['  a  ', ' aba ', 'abcba', ' aba ', '  a  '];
const YICON = ['a   a', 'ab ba', ' aba ', '  a  ', '  a  ', '  a  '];
export function heart(g: Ctx, x: number, y: number, full: boolean) { sprite(g, full ? HEART : HEART_E, full ? { a: 1, b: 39, c: 40 } : { a: 5 }, x, y); }
const STONE_E2 = [' aaa ', 'abbba', 'abbba', 'abbba', ' aaa '];
export function stoneIcon(g: Ctx, x: number, y: number, full: boolean) { sprite(g, full ? STONE : STONE_E2, full ? { a: 1, b: 41, c: 11, d: 43 } : { a: 42, b: 2 }, x, y); }
export function sparkIcon(g: Ctx, x: number, y: number) { sprite(g, SPARK, { a: 9, b: 10, c: 11 }, x, y); }
export function yIcon(g: Ctx, x: number, y: number, on = true) { sprite(g, YICON, on ? { a: 36, b: 37 } : { a: 5, b: 5 }, x, y); }

export interface HudState { hearts: number; maxHearts: number; stones: number; stonesTotal: number; sparks: number; stakes: number; title: string; accent: number; time: number; flashStone: number; flashSpark: number }
export function drawHud(g: Ctx, s: HudState) {
  // a quiet strip, no box: hearts left, stones, sparks, stakes right
  for (let i = 0; i < s.maxHearts; i++) heart(g, 5 + i * 9, 5, i < s.hearts);
  const sx = 5 + s.maxHearts * 9 + 6;
  const px = sx + 5 * 7 + 7;
  // a dark backing plate under the stones and sparks so they read over any city's wall or sky
  plate(g, sx - 4, 3, px + 7 + textW('x00') + 4 - (sx - 4), 11);
  for (let i = 0; i < Math.max(5, s.stonesTotal); i++) stoneIcon(g, sx + i * 7, 6, i < s.stones);
  if (s.flashStone > 0) for (let i = 0; i < 5; i++) if (i === s.stones - 1 && Math.floor(s.flashStone * 12) % 2) R(g, sx + i * 7, 6, 5, 5, 11);
  sparkIcon(g, px, 6);
  text(g, 'x' + String(s.sparks % 100).padStart(2, '0'), px + 7, 6, s.flashSpark > 0 ? 11 : 41, 1);
  if (s.stakes > 0) plate(g, SW - 29, 3, 25, 10);
  for (let i = 0; i < 3; i++) yIcon(g, SW - 26 + i * 7, 5, i < s.stakes);
}
/** A rounded near-black plate with a 1-px outline, mostly opaque, for HUD readouts. */
function plate(g: Ctx, x: number, y: number, w: number, h: number) {
  g.globalAlpha = 0.78;
  R(g, x + 1, y, w - 2, h, 45); R(g, x, y + 1, w, h - 2, 45);
  g.globalAlpha = 0.9;
  R(g, x + 1, y - 1, w - 2, 1, 1); R(g, x + 1, y + h, w - 2, 1, 1); R(g, x - 1, y + 1, 1, h - 2, 1); R(g, x + w, y + 1, 1, h - 2, 1);
  P(g, x, y, 1); P(g, x + w - 1, y, 1); P(g, x, y + h - 1, 1); P(g, x + w - 1, y + h - 1, 1);
  g.globalAlpha = 1;
}

/** A sign's bubble: short lines, centred over (x, y). */
export function bubble(g: Ctx, msg: string, x: number, y: number, a = 1) {
  if (a <= 0) return;
  const lines = wrapPx(msg, 30);
  const w = Math.max(...lines.map(textW)) + 8, h = lines.length * 7 + 5;
  const bx = Math.round(Math.max(2, Math.min(SW - w - 2, x - w / 2))), by = Math.round(y - h - 6 + (1 - a) * 4);
  R(g, bx + 1, by, w - 2, h, 1); R(g, bx, by + 1, w, h - 2, 1);
  R(g, bx + 1, by + 1, w - 2, h - 2, 45);
  R(g, bx + 1, by + 1, w - 2, 1, 13);
  const tx = Math.round(Math.max(bx + 3, Math.min(bx + w - 4, x)));
  R(g, tx - 1, by + h, 3, 1, 1); P(g, tx, by + h + 1, 1); P(g, tx, by + h, 45);
  lines.forEach((l, i) => text(g, l, bx + 4, by + 3 + i * 7, 41));
}
function wrapPx(s: string, max: number) {
  const out: string[] = []; let cur = '';
  for (const w of s.split(/\s+/)) { if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur);
  return out;
}

// ── touch controls ──
export interface Btn { id: string; x: number; y: number; r: number; label: string }
export const BTNS: Btn[] = [
  { id: 'l', x: 24, y: 150, r: 16, label: '' },
  { id: 'r', x: 62, y: 150, r: 16, label: '' },
  { id: 'stake', x: 222, y: 154, r: 12, label: 'STAKE' },
  { id: 'sling', x: 252, y: 122, r: 16, label: 'SLING' },
  { id: 'jump', x: 287, y: 144, r: 17, label: 'JUMP' },
];
/** Which buttons the fingers hold (logical 1280x720 pointers -> low-res). */
export function touchHeld(inp: InputState): Set<string> {
  const held = new Set<string>();
  const hit = (p: Ptr) => {
    const x = p.x / 4, y = p.y / 4;
    let best: Btn | null = null, bd = 1e9;
    for (const b of BTNS) { const d = Math.hypot(x - b.x, y - b.y); if (d < b.r + 10 && d < bd) { bd = d; best = b; } }
    // the left thumb's half: slide between ◀ and ▶
    if (!best && x < 90 && y > 110) best = x < 38 ? BTNS[0] : BTNS[1];
    return best;
  };
  for (const p of inp.ptrs) if (p.touch) {
    // a finger that went down on SLING keeps it held while it drags away to aim
    if (onSling(p)) { held.add('sling'); continue; }
    const b = hit(p); if (b) held.add(b.id);
  }
  return held;
}
const onSling = (p: Ptr) => { const b = BTNS[3]; return Math.hypot(p.x0 / 4 - b.x, p.y0 / 4 - b.y) < b.r + 10; };
/** Touch aim: drag the finger that holds SLING toward where you want to fly; past ~7 px (low-res) it picks one
 *  of 8 directions. Forgiving: once aimed it stays aimed until the finger comes back within 4 px, a sector
 *  holds until the drag is 10 degrees past its edge, and a new direction must hold 3 steps (50 ms) before it
 *  counts, so the little slide a thumb makes as it lifts never re-aims the shot at the last moment. */
let ta: { id: number; k: number; cand: number; n: number } | null = null;
export function touchAim(inp: InputState): { l: boolean; r: boolean; u: boolean; d: boolean } | null {
  const p = inp.ptrs.find((q) => q.touch && onSling(q));
  if (!p) { ta = null; return null; }
  if (!ta || ta.id !== p.id) ta = { id: p.id, k: -1, cand: -1, n: 0 };
  const dx = (p.x - p.x0) / 4, dy = (p.y - p.y0) / 4, dist = Math.hypot(dx, dy);
  let k = -1;
  if (dist >= (ta.k >= 0 ? 4 : 7)) {
    const a = Math.atan2(dy, dx);
    k = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;   // 0 = right, 2 = down, 6 = up
    if (ta.k >= 0 && k !== ta.k) {
      const c = (ta.k * Math.PI) / 4, off = Math.abs((((a - c) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
      if (off < Math.PI / 8 + (10 * Math.PI) / 180) k = ta.k;
    }
  }
  if (k === ta.k) ta.n = 0;
  else { if (k === ta.cand) ta.n++; else { ta.cand = k; ta.n = 1; } if (ta.n >= 3) { ta.k = k; ta.n = 0; } }
  return aimOf(ta.k);
}
function aimOf(k: number) {
  if (k < 0) return null;
  return { r: k === 7 || k === 0 || k === 1, d: k >= 1 && k <= 3, l: k >= 3 && k <= 5, u: k >= 5 && k <= 7 };
}
/** The direction the SLING finger aims now (0 = right ... 6 = up), or -1. */
export const touchAimSector = () => (ta ? ta.k : -1);
export function freshTouch(inp: InputState, id: string) {
  for (const p of inp.ptrs) if (p.touch && p.fresh) { const x = p.x / 4, y = p.y / 4; const b = BTNS.find((q) => q.id === id)!; if (Math.hypot(x - b.x, y - b.y) < b.r + 10) return true; }
  return false;
}
export function drawTouch(g: Ctx, held: Set<string>, stakes: number) {
  for (const b of BTNS) {
    const on = held.has(b.id), dim = b.id === 'stake' && stakes <= 0;
    // a soft dark disc, a thin ring, the label inside; pressed, it fills lavender
    g.globalAlpha = on ? 0.55 : 0.32; disc(g, b.x, b.y, b.r, on ? 35 : 0); g.globalAlpha = 1;
    g.globalAlpha = on ? 0.95 : dim ? 0.35 : 0.6; ring(g, b.x, b.y, b.r, on ? 41 : 43, -1);
    g.globalAlpha = dim ? 0.45 : on ? 1 : 0.85;
    const c = on ? 41 : 42;
    if (b.id === 'l' || b.id === 'r') {
      const s = b.id === 'l' ? -1 : 1;
      for (let i = 0; i < 6; i++) R(g, b.x - s * 3 + s * i, b.y - 5 + i, 1, 11 - i * 2, c);
    } else text(g, b.label, Math.round(b.x - textW(b.label) / 2), b.y - 2, c, 0);
    if (b.id === 'stake') for (let i = 0; i < 3; i++) P(g, b.x - 2 + i * 2, b.y + 5, i < stakes ? 37 : 3);
    g.globalAlpha = 1;
    // holding SLING: a rose of 8 ticks round it, the aimed one long and lit (none lit = the neutral up-forward)
    if (b.id === 'sling' && on) {
      const k = touchAimSector();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, ux = Math.cos(a), uy = Math.sin(a), lit = i === k;
        g.globalAlpha = lit ? 1 : 0.75;
        for (let r = b.r + 3; r <= b.r + (lit ? 10 : 5); r++) { P(g, Math.round(b.x + ux * r), Math.round(b.y + uy * r) + 1, 1); P(g, Math.round(b.x + ux * r), Math.round(b.y + uy * r), lit ? 39 : 42); }
      }
      g.globalAlpha = 1;
    }
  }
}
function disc(g: Ctx, x: number, y: number, r: number, c: number) {
  for (let yy = -r; yy <= r; yy++) { const w = Math.floor(Math.sqrt(r * r - yy * yy)); R(g, x - w, y + yy, w * 2 + 1, 1, c); }
}
function ring(g: Ctx, x: number, y: number, r: number, c: number, fill: number) {
  for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
    const d = Math.sqrt(xx * xx + yy * yy);
    if (fill >= 0 && d < r - 1 && ((xx + yy) & 1) === 0) P(g, x + xx, y + yy, fill);
    if (d >= r - 0.5 && d < r + 0.5) P(g, x + xx, y + yy, c);
  }
}
export { SH };
