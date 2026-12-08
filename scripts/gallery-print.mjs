// Pre-renders the Gallery's printed plates (public/gallery/print/{thumb,full}) before a build.
// Each photo keeps its own colour; only its deep shadows are re-set as a fine ink halftone, the
// way a comic colourist would hold the blacks, plus a breath of paper grain. Run by `npm run
// build` (prebuild); skips work when the plates are already newer than their photos.
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const src = (size) => path.join(root, 'public', 'gallery', size);
const out = (size) => path.join(root, 'public', 'gallery', 'print', size);

let sharp;
try { sharp = (await import('sharp')).default; } catch {
  console.log('gallery-print: sharp not installed; keeping the committed plates');
  process.exit(0);
}

const INK = [20, 17, 42];                 // the homepage's night ink, a touch of violet
const PITCH = { thumb: 3.6, full: 6.4 };  // screen pitch in source pixels (both ≈ 3px on screen)

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

function boxBlur(a, w, h, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), win = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0; for (let k = -r; k <= r; k++) s += a[y * w + Math.min(w - 1, Math.max(0, k))];
    for (let x = 0; x < w; x++) { t[y * w + x] = s / win; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[Math.min(h - 1, Math.max(0, k)) * w + x];
    for (let y = 0; y < h; y++) { o[y * w + x] = s / win; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  return o;
}

async function plate(file, size) {
  const from = path.join(src(size), file), to = path.join(out(size), file);
  if (fs.existsSync(to) && fs.statSync(to).mtimeMs >= fs.statSync(from).mtimeMs && fs.statSync(to).mtimeMs >= fs.statSync(new URL(import.meta.url)).mtimeMs) return false;
  const { data, info } = await sharp(from).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, n = w * h;
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = (0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2]) / 255;
  const Ls = boxBlur(boxBlur(L, w, h, Math.round(PITCH[size] * 0.5)), w, h, Math.round(PITCH[size] * 0.5));
  const p = PITCH[size] * Math.SQRT2;
  const buf = Buffer.alloc(n * 3);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    // a 45° screen: distance from this pixel to its cell's centre, in cell units
    const u = (x + y) / p, v = (x - y) / p;
    const du = u - Math.round(u), dv = v - Math.round(v);
    const d = Math.sqrt(du * du + dv * dv);
    const cover = smooth(0.2, 0.015, Ls[i]) * 0.62;                    // only the deep shadows take ink
    const r = Math.sqrt(cover) * 0.56;
    const dot = cover > 0.01 ? 1 - smooth(r - 0.07, r + 0.07, d) : 0;
    const a = dot * 0.72;
    const grain = 1 + (hash(x, y) - 0.5) * 0.035;
    for (let c = 0; c < 3; c++) {
      const s = data[i * 3 + c] * grain;
      buf[i * 3 + c] = Math.max(0, Math.min(255, s + (INK[c] - s) * a));
    }
  }
  await sharp(buf, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: size === 'full' ? 86 : 82, mozjpeg: true }).toFile(to);
  return true;
}

for (const size of ['thumb', 'full']) {
  fs.mkdirSync(out(size), { recursive: true });
  let made = 0;
  for (const f of fs.readdirSync(src(size)).filter((f) => /\.jpe?g$/i.test(f))) if (await plate(f, size)) made++;
  console.log(`gallery-print: ${size} ${made} printed`);
}
