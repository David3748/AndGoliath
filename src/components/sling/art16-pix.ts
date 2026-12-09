// 16-bit pieces for the sling game: the palette of sample 03 ("Plum Hour", GPT-6.2 Astra), a
// quantizer that locks a low-res frame to it, David as a pixel figure built from the Library
// figure's own joints (so every pose the engine uses animates), Goliath as a pre-rendered sprite,
// and a 3x5 pixel font for signs. Everything here works in 320x180 low-res pixels.

// ── the palette ─────────────────────────────────────────────────────────────────────────
export const PAL16 = ['101322', '242038', '33283f', '42344e', '534058', '66506a', '8b6a84', 'af7b91', 'd89698', 'eeb19c', 'f5d9b6', 'fff0ce', '232a46', '323b58', '4b5876', '67768d', '83949a', 'a4b5ac', 'c6cbb5', '223640', '314950', '416260', '597977', '80a09a', '513044', '713e56', '99546b', 'bc6c80', 'df8690', 'f1aca8', '734f46', '996955', 'cb906c', 'f5b889', '68558e', '846bc0', 'b39dff', 'e1cbff', 'ae407c', 'ff79c6', 'ffd2e8', 'f8f8f2', '9793a5', 'bdb0ae', '58465e', '1b1d30'];
export const hex16 = (i: number) => '#' + PAL16[i];
const RGB = PAL16.map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);

// A lookup from 15-bit colour to the nearest palette entry (perceptual-ish weights), built once.
let LUT: Uint8Array | null = null;
function lut() {
  if (LUT) return LUT;
  LUT = new Uint8Array(32768);
  for (let i = 0; i < 32768; i++) {
    const r = ((i >> 10) & 31) * 8.226, g = ((i >> 5) & 31) * 8.226, b = (i & 31) * 8.226;
    let best = 0, bd = 1e9;
    for (let k = 0; k < RGB.length; k++) {
      const dr = r - RGB[k][0], dg = g - RGB[k][1], db = b - RGB[k][2];
      const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11 + Math.abs((r + g + b) - (RGB[k][0] + RGB[k][1] + RGB[k][2])) * 0.4;
      if (d < bd) { bd = d; best = k; }
    }
    LUT[i] = best;
  }
  return LUT;
}
/** Lock a canvas region to the palette, in place. */
export function quantize(c: CanvasRenderingContext2D, w: number, h: number) {
  const L = lut();
  const img = c.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const k = L[((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)];
    const p = RGB[k]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// ── a tiny pixel grid for sprites ────────────────────────────────────────────────────────
export class Grid {
  a: Int8Array;
  constructor(public w: number, public h: number) { this.a = new Int8Array(w * h).fill(-1); }
  set(x: number, y: number, c: number) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c; }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.a[y * this.w + x] : -1; }
  line(x0: number, y0: number, x1: number, y1: number, c: number, wd = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (wd <= 1) this.set(x, y, c);
      else for (let dy = 0; dy < wd; dy++) for (let dx = 0; dx < wd; dx++) this.set(x - (wd - 1) / 2 + dx, y - (wd - 1) / 2 + dy, c);
    }
  }
  disc(x: number, y: number, r: number, c: number) {
    for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r + 0.3) this.set(xx, yy, c);
  }
  /** A 1-px outline in colour c around everything drawn. */
  outline(c: number) {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.a[y * this.w + x] >= 0) continue;
      if (this.get(x - 1, y) >= 0 || this.get(x + 1, y) >= 0 || this.get(x, y - 1) >= 0 || this.get(x, y + 1) >= 0) add.push(y * this.w + x);
    }
    for (const i of add) this.a[i] = c;
  }
  /** Draw onto a low-res context with (ox, oy) at grid (0, 0); flip mirrors about column fx. */
  blit(g: CanvasRenderingContext2D, ox: number, oy: number) {
    let cur = -2;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const v = this.a[y * this.w + x]; if (v < 0) continue;
      if (v !== cur) { g.fillStyle = hex16(v); cur = v; }
      g.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

// ── a 3x5 pixel font for signs ───────────────────────────────────────────────────────────
const FONT: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', ' ': '000000000000000', '.': '000000000000010', '&': '010101010101011',
};
export function pixText(g: CanvasRenderingContext2D, s: string, x: number, y: number, col: number) {
  g.fillStyle = hex16(col);
  let cx = Math.round(x);
  for (const ch of Array.from(s.toUpperCase())) {
    const f = FONT[ch] || FONT[' '];
    for (let i = 0; i < 15; i++) if (f[i] === '1') g.fillRect(cx + (i % 3), Math.round(y) + Math.floor(i / 3), 1, 1);
    cx += 4;
  }
  return cx - x;
}
