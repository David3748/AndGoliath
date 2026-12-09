// Sling 2: the two hand-made pixel fonts of the shell (title cards, menus).
// - BIG: a 5x7 display face, smoothed with Scale3x into 15x21 letters with 3 px strokes, then lit
//   (warm top, the city's accent at the foot), outlined and dropped onto a shadow. For city names.
// - SMALL: a proportional 6 px face with lowercase, descenders, quotes, dashes and accents (composed from
//   the base letter and a mark), for David's reviews, locations and menus. Every character renders:
//   unknown ones fall back to their unaccented letter, then to a small box.
import { PAL } from './pix';
import type { Ctx } from './api';

// ── the display face (5x7 base) ──
const BIG_SRC: Record<string, string> = {
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.#### #.... #.... #.... #.... #.... .####',
  D: '###.. #..#. #...# #...# #...# #..#. ###..',
  E: '##### #.... #.... ####. #.... #.... #####',
  F: '##### #.... #.... ####. #.... #.... #....',
  G: '.#### #.... #.... #..## #...# #...# .####',
  H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '### .#. .#. .#. .#. .#. ###',
  J: '...# ...# ...# ...# ...# #..# .##.',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
  L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
  N: '#...# ##..# ##..# #.#.# #..## #..## #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# .#.#. .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# ##.## #...#',
  X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
  Z: '##### ....# ...#. ..#.. .#... #.... #####',
  '0': '.###. #...# #..## #.#.# ##..# #...# .###.',
  '1': '.#. ##. .#. .#. .#. .#. ###',
  '2': '.###. #...# ....# ...#. ..#.. .#... #####',
  '3': '####. ....# ....# .###. ....# ....# ####.',
  '4': '#...# #...# #...# ##### ....# ....# ....#',
  '5': '##### #.... #.... ####. ....# ....# ####.',
  '6': '.###. #.... #.... ####. #...# #...# .###.',
  '7': '##### ....# ...#. ..#.. .#... .#... .#...',
  '8': '.###. #...# #...# .###. #...# #...# .###.',
  '9': '.###. #...# #...# .#### ....# ....# .###.',
  '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
  '.': '. . . . . . #',
  ',': '. . . . . # #',
  "'": '# # . . . . .',
  '!': '# # # # # . #',
  '?': '.###. #...# ...#. ..#.. ..#.. ..... ..#..',
  '-': '... ... ... ### ... ... ...',
  ':': '. # . . . # .',
  ' ': '... ... ... ... ... ... ...',
};

type Bits = { w: number; h: number; b: Uint8Array };
function parse(src: string): Bits {
  const rows = src.split(' ');
  const w = rows[0].length, h = rows.length, b = new Uint8Array(w * h);
  rows.forEach((r, y) => { for (let x = 0; x < w; x++) b[y * w + x] = r[x] === '#' ? 1 : 0; });
  return { w, h, b };
}
/** AdvMAME3x / Scale3x: a 1-bit bitmap tripled with its diagonals smoothed. */
function scale3x(s: Bits): Bits {
  const W = s.w * 3, H = s.h * 3, o = new Uint8Array(W * H);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? 0 : s.b[y * s.w + x]);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), G = at(x - 1, y + 1), H2 = at(x, y + 1), I = at(x + 1, y + 1);
    let e = [E, E, E, E, E, E, E, E, E];
    if (B !== H2 && D !== F) {
      e = [
        D === B ? D : E,
        (D === B && E !== C) || (B === F && E !== A) ? B : E,
        B === F ? F : E,
        (D === B && E !== G) || (D === H2 && E !== A) ? D : E,
        E,
        (B === F && E !== I) || (H2 === F && E !== C) ? F : E,
        D === H2 ? D : E,
        (D === H2 && E !== I) || (H2 === F && E !== G) ? H2 : E,
        H2 === F ? F : E,
      ];
    }
    for (let j = 0; j < 9; j++) o[(y * 3 + Math.floor(j / 3)) * W + x * 3 + (j % 3)] = e[j];
  }
  return { w: W, h: H, b: o };
}
const BIG = new Map<string, Bits>();
function bigGlyph(ch: string): Bits {
  let g = BIG.get(ch);
  if (!g) {
    const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
    g = scale3x(parse(BIG_SRC[base] ?? BIG_SRC['?']));
    BIG.set(ch, g);
  }
  return g;
}
export const BIG_H = 21;
export function bigW(s: string, track = 3) {
  let w = 0; for (const ch of Array.from(s)) w += (ch === ' ' ? 8 : bigGlyph(ch).w) + track; return Math.max(0, w - track);
}
/** Each letter's x offset within a word set in the big face. */
export function bigLayout(s: string, track = 3): { ch: string; x: number; w: number }[] {
  const out: { ch: string; x: number; w: number }[] = []; let x = 0;
  for (const ch of Array.from(s)) { const w = ch === ' ' ? 8 : bigGlyph(ch).w; out.push({ ch, x, w }); x += w + track; }
  return out;
}
export interface BigStyle { top: number; mid: number; foot: number; edge: number; shadow: number; glint?: number; sweep?: number }
/**
 * One big letter at (x, y) (its top-left), lit from above: a 1 px glint on top edges, a warm top third,
 * the mid colour, the accent at the foot, a 1 px outline and a 2 px drop shadow.
 */
export function bigChar(g: Ctx, ch: string, x: number, y: number, st: BigStyle, cut = 1) {
  if (ch === ' ') return;
  const b = bigGlyph(ch), on = (i: number, j: number) => i >= 0 && j >= 0 && i < b.w && j < b.h && b.b[j * b.w + i] === 1;
  const rows = Math.ceil(b.h * cut);
  const px = (i: number, j: number, c: number) => { g.fillStyle = PAL[c]; g.fillRect(x + i, y + j, 1, 1); };
  // shadow, then outline, then fill
  for (let j = -1; j <= b.h + 2; j++) for (let i = -1; i <= b.w + 2; i++) {
    if (j >= rows + 2) continue;
    if (!on(i, j) && on(i - 1, j - 2)) px(i, j, st.shadow);
  }
  for (let j = -1; j <= b.h; j++) for (let i = -1; i <= b.w; i++) {
    if (j >= rows + 1 || on(i, j)) continue;
    if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) px(i, j, st.edge);
  }
  for (let j = 0; j < Math.min(rows, b.h); j++) for (let i = 0; i < b.w; i++) {
    if (!on(i, j)) continue;
    let c = j < 7 ? st.top : j < 15 ? st.mid : st.foot;
    if (j === 7 || j === 15) c = ((i + j) & 1) ? c : (j === 7 ? st.top : st.mid);   // dithered seams
    if (!on(i, j - 1)) c = st.glint ?? 41;
    else if (!on(i + 1, j) && j > 1) c = j < 15 ? st.mid : st.foot;
    if (st.sweep !== undefined) { const d = x + i + (y + j) * 0.6 - st.sweep; if (d >= 0 && d < 3) c = d < 1 ? 11 : 41; }
    px(i, j, c);
  }
}
export function bigText(g: Ctx, s: string, x: number, y: number, st: BigStyle, track = 3) {
  for (const l of bigLayout(s, track)) bigChar(g, l.ch, x + l.x, y, st);
}

// ── the small face (cap height 6, x-height 4, descenders 2) ──
// Rows from the cap top; letters shorter than 8 rows are padded below. '|' separates rows.
const SM_SRC: Record<string, string> = {
  A: '.##.|#..#|#..#|####|#..#|#..#', B: '###.|#..#|###.|#..#|#..#|###.', C: '.###|#...|#...|#...|#...|.###',
  D: '###.|#..#|#..#|#..#|#..#|###.', E: '####|#...|###.|#...|#...|####', F: '####|#...|###.|#...|#...|#...',
  G: '.###|#...|#...|#.##|#..#|.###', H: '#..#|#..#|####|#..#|#..#|#..#', I: '###|.#.|.#.|.#.|.#.|###',
  J: '..##|...#|...#|...#|#..#|.##.', K: '#..#|#.#.|##..|#.#.|#..#|#..#', L: '#...|#...|#...|#...|#...|####',
  M: '#...#|##.##|#.#.#|#...#|#...#|#...#', N: '#..#|##.#|#.##|#..#|#..#|#..#', O: '.##.|#..#|#..#|#..#|#..#|.##.',
  P: '###.|#..#|#..#|###.|#...|#...', Q: '.##.|#..#|#..#|#..#|#.#.|.#.#', R: '###.|#..#|#..#|###.|#.#.|#..#',
  S: '.###|#...|.##.|...#|...#|###.', T: '#####|..#..|..#..|..#..|..#..|..#..', U: '#..#|#..#|#..#|#..#|#..#|.##.',
  V: '#...#|#...#|#...#|.#.#.|.#.#.|..#..', W: '#...#|#...#|#...#|#.#.#|##.##|#...#', X: '#..#|#..#|.##.|.##.|#..#|#..#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..', Z: '####|...#|..#.|.#..|#...|####',
  a: '....|....|.###|#..#|#..#|.###', b: '#...|#...|###.|#..#|#..#|###.', c: '...|...|.##|#..|#..|.##',
  d: '...#|...#|.###|#..#|#..#|.###', e: '....|....|.##.|####|#...|.###', f: '.##|#..|###|#..|#..|#..',
  g: '....|....|.###|#..#|#..#|.###|...#|.##.', h: '#...|#...|###.|#..#|#..#|#..#', i: '#|.|#|#|#|#',
  j: '.#|..|.#|.#|.#|.#|.#|#.', k: '#..|#..|#.#|##.|#.#|#.#', l: '#|#|#|#|#|#',
  m: '.....|.....|####.|#.#.#|#.#.#|#.#.#', n: '....|....|###.|#..#|#..#|#..#', o: '....|....|.##.|#..#|#..#|.##.',
  p: '....|....|###.|#..#|#..#|###.|#...|#...', q: '....|....|.###|#..#|#..#|.###|...#|...#', r: '...|...|#.#|##.|#..|#..',
  s: '....|....|.###|##..|..##|###.', t: '...|.#.|###|.#.|.#.|..#', u: '....|....|#..#|#..#|#..#|.###',
  v: '...|...|#.#|#.#|#.#|.#.', w: '.....|.....|#...#|#...#|#.#.#|.#.#.', x: '....|....|#..#|.##.|.##.|#..#',
  y: '....|....|#..#|#..#|#..#|.###|...#|.##.', z: '....|....|####|..#.|.#..|####',
  '0': '.##.|#..#|#.##|##.#|#..#|.##.', '1': '.#.|##.|.#.|.#.|.#.|###', '2': '.##.|#..#|..#.|.#..|#...|####',
  '3': '###.|...#|.##.|...#|...#|###.', '4': '#..#|#..#|####|...#|...#|...#', '5': '####|#...|###.|...#|...#|###.',
  '6': '.##.|#...|###.|#..#|#..#|.##.', '7': '####|...#|..#.|.#..|.#..|.#..', '8': '.##.|#..#|.##.|#..#|#..#|.##.',
  '9': '.##.|#..#|#..#|.###|...#|.##.',
  '.': '.|.|.|.|.|#', ',': '.|.|.|.|.|#|#', ';': '.|.|#|.|.|#|#', ':': '.|.|#|.|.|#', '!': '#|#|#|#|.|#',
  '?': '.##.|#..#|..#.|.#..|....|.#..', "'": '#|#', '"': '#.#|#.#', '“': '.#.#|#.#.|##.#', '”': '#.##|.#.#|#.#.', '‘': '.#|#.|##', '’': '##|.#|#.', '-': '...|...|...|###', '–': '....|....|....|####',
  '—': '......|......|......|######', '(': '.#|#.|#.|#.|#.|.#', ')': '#.|.#|.#|.#|.#|#.', '/': '...#|..#.|..#.|.#..|.#..|#...',
  '&': '.#..|#.#.|.#..|#.##|#..#|.##.', '+': '...|...|.#.|###|.#.', '=': '...|...|###|...|###', '%': '#..#|...#|..#.|.#..|#...|#..#',
  '°': '.#.|#.#|.#.', '*': '.....|#.#.#|.###.|#.#.#', '#': '.#.#.|#####|.#.#.|#####|.#.#.', '$': '.###|#.#.|.###|..##|###.|.#..',
  '@': '.###.|#...#|#.###|#.#.#|#.##.|.###.', '_': '....|....|....|....|....|....|####', '<': '..#|.#.|#..|.#.|..#', '>': '#..|.#.|..#|.#.|#..',
  '[': '##|#.|#.|#.|#.|##', ']': '##|.#|.#|.#|.#|##', '…': '.....|.....|.....|.....|.....|#.#.#', '·': '.|.|.|#', '•': '..|..|##|##',
  '×': '...|...|#.#|.#.|#.#', '→': '.....|..#..|...#.|#####|...#.|..#..', '←': '.....|..#..|.#...|#####|.#...|..#..',
  '↑': '.#.|###|#.#|.#.|.#.|.#.', '↓': '.#.|.#.|.#.|#.#|###|.#.', 'ß': '.##.|#..#|#.#.|#..#|#..#|#.#.',
  'æ': '.......|.......|.##.##.|...##..|.#####.|#..#...|.##.###', 'ø': '.....|....#|.###.|#.#.#|##..#|.###.|#....', 'Ø': '.###.#|#...#.|#..#.#|#.#..#|.#...#|#.###.',
  'Æ': '.######|#..#...|#..###.|####...|#..#...|#..####', 'œ': '.......|.......|.##.##.|#..####|#..#...|.##.###',
};
// curly quotes and primes draw as their straight shapes, tilted a little
const ALIAS: Record<string, string> = { 'ʼ': "'", '`': "'", '´': "'", '„': '”', '«': '<', '»': '>', '‐': '-', '‑': '-', '‒': '–', '−': '-', ' ': ' ' };
interface SG { w: number; rows: string[] }
const SM = new Map<string, SG>();
for (const [k, v] of Object.entries(SM_SRC)) { const rows = v.split('|'); SM.set(k, { w: rows[0].length, rows }); }
// accents: marks over x-height letters sit on row 0 (lowercase) or row -2 (capitals)
const MARKS: Record<string, string[]> = {
  '́': ['..#', '.#.'], '̀': ['#..', '.#.'], '̂': ['.#.', '#.#'], '̈': ['#.#', '...'], '̃': ['.##', '##.'],
  '̊': ['.#.', '#.#'], '̌': ['#.#', '.#.'], '̄': ['###', '...'], '̆': ['#.#', '.#.'], '̋': ['.#.#', '#.#.'],
};
const CEDILLA = ['.#', '#.'];
export const SMALL_LH = 10;

function smallParts(ch: string): { g: SG | null; marks: string[]; cedilla: boolean; base: string } {
  ch = ALIAS[ch] ?? ch;
  if (ch === ' ') return { g: null, marks: [], cedilla: false, base: ' ' };
  const direct = SM.get(ch);
  if (direct) return { g: direct, marks: [], cedilla: false, base: ch };
  const d = ch.normalize('NFD');
  const base = d[0], marks: string[] = []; let cedilla = false;
  for (const m of d.slice(1)) { if (m === '̧' || m === '̨') cedilla = true; else if (MARKS[m]) marks.push(m); }
  const bg = SM.get(base) ?? SM.get(base.toLowerCase()) ?? SM.get(base.toUpperCase()) ?? null;
  return { g: bg ?? { w: 3, rows: ['###', '#.#', '#.#', '#.#', '#.#', '###'] }, marks, cedilla, base };
}
export function smallCharW(ch: string) { if (ch === ' ' || (ALIAS[ch] ?? ch) === ' ') return 3; return smallParts(ch).g!.w; }
export function smallW(s: string, track = 1) {
  let w = 0; const a = Array.from(s);
  a.forEach((ch, i) => { w += smallCharW(ch) + (i < a.length - 1 ? track : 0); });
  return w;
}
/** The small face at (x, y) = the cap top; returns the width drawn. */
export function small(g: Ctx, s: string, x: number, y: number, col: number, shadow = -1, track = 1): number {
  x = Math.round(x); y = Math.round(y);
  if (shadow >= 0) small(g, s, x + 1, y + 1, shadow, -1, track);
  g.fillStyle = PAL[col];
  let cx = x;
  for (const ch of Array.from(s)) {
    const { g: gl, marks, cedilla, base } = smallParts(ch);
    if (!gl) { cx += 3 + track; continue; }
    gl.rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(cx + i, y + j, 1, 1); });
    const upper = base !== base.toLowerCase() || /[bdfhklt]/.test(base);
    marks.forEach((m, k) => {
      const mk = MARKS[m], ox = Math.floor((gl.w - mk[0].length) / 2 + 0.5), oy = (upper ? -3 : 0) - k * 2;
      mk.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(cx + ox + i, y + oy + j, 1, 1); });
    });
    if (cedilla) CEDILLA.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(cx + Math.floor(gl.w / 2) - 1 + i, y + 6 + j, 1, 1); });
    cx += gl.w + track;
  }
  return cx - x - track;
}
/** Small caps, letterspaced: for locations, chapter numbers and labels. */
export function label(g: Ctx, s: string, x: number, y: number, col: number, shadow = -1, track = 2) { return small(g, s.toUpperCase(), x, y, col, shadow, track); }
export const labelW = (s: string, track = 2) => smallW(s.toUpperCase(), track);

/** Wrap text in the small face to a pixel width, breaking at spaces (and after dashes when it must). */
export function wrapSmall(s: string, maxW: number): string[] {
  const out: string[] = []; let cur = '';
  for (const word of s.split(/\s+/).filter(Boolean)) {
    const next = cur ? cur + ' ' + word : word;
    if (smallW(next) <= maxW || !cur) cur = next; else { out.push(cur); cur = word; }
  }
  if (cur) out.push(cur);
  return out;
}
/**
 * Balanced wrap: the fewest lines that fit, then the narrowest width that keeps that many lines, so a
 * paragraph reads as an even block instead of one long line and a stub.
 */
export function wrapBalanced(s: string, maxW: number): string[] {
  const n = wrapSmall(s, maxW).length;
  let lo = 20, hi = maxW;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (wrapSmall(s, mid).length <= n && wrapSmall(s, mid).every((l) => smallW(l) <= mid || !l.includes(' '))) hi = mid; else lo = mid + 1; }
  return wrapSmall(s, hi);
}
