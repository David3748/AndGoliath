// The Writing pages' sky: the homepage's dusk, held still. Painted once per screen size
// onto canvases (sky, three skyline plates), in the site's tokens, with real halftone
// (dots grow where the ink is darker), cel-shaded clouds, an upside-down city hanging
// from the top edge and a cyan/pink misregistered near plate. Nothing is downloaded.

type Pen = CanvasRenderingContext2D;

export const INK = '#0B0A14';
export const PAL = {
  bg: '#1A1328', panel: '#1A1D2E', fg: '#F8F8F2', primary: '#FFB2DD', violet: '#B39DFF',
  pink: '#FF79C6', cyan: '#8BE9FD', amber: '#FFC27D', yellow: '#F1FA8C',
};

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
};

// sky stops: deep plum at the zenith, violet, lavender haze, a pink dusk band at the horizon
const SKY: [number, string][] = [
  [0, '#150f22'], [0.22, '#221836'], [0.46, '#3a2b5c'], [0.66, '#5f4b8e'],
  [0.8, '#8d78bd'], [0.9, '#b994cb'], [1, '#d7a6c9'],
];
function skyAt(t: number) {
  for (let i = 1; i < SKY.length; i++) if (t <= SKY[i][0]) {
    const [a, ca] = SKY[i - 1], [b, cb] = SKY[i];
    return mix(ca, cb, (t - a) / (b - a));
  }
  return SKY[SKY.length - 1][1];
}

export interface Plate { canvas: HTMLCanvasElement; depth: number }

function makeCanvas(w: number, h: number, dpr: number) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const x = c.getContext('2d')!;
  x.scale(dpr, dpr);
  return [c, x] as const;
}

// ── the sky plate ────────────────────────────────────────────────────────────
function paintSky(x: Pen, w: number, h: number, phone: boolean) {
  const g = x.createLinearGradient(0, 0, 0, h);
  SKY.forEach(([t, c]) => g.addColorStop(t, c));
  x.fillStyle = g; x.fillRect(0, 0, w, h);

  // soft dusk bloom low on the right, cool glow top-left (the writing page's old aurora, kept)
  const bloom = (cx: number, cy: number, r: number, col: string, a: number) => {
    const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    rg.addColorStop(0, col.replace(')', `,${a})`).replace('rgb', 'rgba'));
    rg.addColorStop(1, col.replace(')', ',0)').replace('rgb', 'rgba'));
    x.fillStyle = rg; x.fillRect(0, 0, w, h);
  };
  bloom(w * 0.82, h * 0.86, Math.max(w, h) * 0.55, 'rgb(255,143,201)', 0.28);
  bloom(w * 0.14, h * 0.1, Math.max(w, h) * 0.42, 'rgb(158,223,244)', 0.09);

  // the low sun, set behind the haze: banded like a print, halftone on its lower half
  const sx = w * (phone ? 0.7 : 0.74), sy = h * (phone ? 0.8 : 0.77), sr = Math.min(w, h) * (phone ? 0.2 : 0.15);
  x.save();
  x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.clip();
  const sg = x.createLinearGradient(0, sy - sr, 0, sy + sr);
  sg.addColorStop(0, '#ffd6ea'); sg.addColorStop(0.55, '#ffb2dd'); sg.addColorStop(1, '#f58cc4');
  x.fillStyle = sg; x.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  // cut bands
  x.fillStyle = skyAt(sy / h);
  for (let i = 0; i < 6; i++) {
    const y = sy + sr * (0.12 + i * 0.16), th = sr * (0.025 + i * 0.016);
    x.fillRect(sx - sr, y, sr * 2, th);
  }
  x.restore();
  x.globalAlpha = 0.5; x.strokeStyle = '#ffd6ea'; x.lineWidth = 1;
  x.beginPath(); x.arc(sx, sy, sr + 7, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
  x.globalAlpha = 1;

  // crescent moon, top right, with a cyan ghost
  const mx = w * (phone ? 0.78 : 0.86), my = h * (phone ? 0.12 : 0.16), mr = phone ? 13 : 17;
  // a crescent cut on its own little canvas, so the bite is truly empty
  const crescent = (dx: number, col: string, a: number) => {
    const m = document.createElement('canvas'); m.width = m.height = Math.ceil(mr * 2 + 8);
    const mc = m.getContext('2d')!; const o = mr + 4;
    mc.fillStyle = col; mc.beginPath(); mc.arc(o, o, mr, 0, Math.PI * 2); mc.fill();
    mc.globalCompositeOperation = 'destination-out';
    mc.beginPath(); mc.arc(o + mr * 0.5, o - mr * 0.28, mr * 0.86, 0, Math.PI * 2); mc.fill();
    x.save(); x.globalAlpha = a; x.drawImage(m, mx + dx - o, my - o); x.restore();
  };
  crescent(-2.5, PAL.cyan, 0.5); crescent(2, PAL.pink, 0.4); crescent(0, '#fff3dc', 1);

  // stars, held still, a few crossed ones
  const r = rng(7);
  for (let i = 0; i < (phone ? 60 : 130); i++) {
    const px = r() * w, py = Math.pow(r(), 1.7) * h * 0.55, s = r();
    x.globalAlpha = 0.25 + s * 0.6; x.fillStyle = s > 0.85 ? '#ffe2f1' : '#e9e2ff';
    if (s > 0.94) { x.fillRect(px - 3, py - 0.5, 6, 1); x.fillRect(px - 0.5, py - 3, 1, 6); }
    else x.fillRect(px, py, s > 0.6 ? 1.6 : 1, s > 0.6 ? 1.6 : 1);
  }
  x.globalAlpha = 1;

  // cel-shaded clouds: a lit lavender top, a hard shadow band, a pink rim
  const cloud = (cx: number, cy: number, s: number, seed: number, lit: string, shade: string) => {
    const cr = rng(seed);
    const lobes: [number, number, number][] = [];
    const n = 5 + Math.floor(cr() * 3);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      lobes.push([cx + (t - 0.5) * s * 2.6, cy - Math.sin(t * Math.PI) * s * (0.35 + cr() * 0.25), s * (0.32 + Math.sin(t * Math.PI) * 0.38 + cr() * 0.12)]);
    }
    const path = () => {
      x.beginPath();
      lobes.forEach(([lx, ly, lr]) => { x.moveTo(lx + lr, ly); x.arc(lx, ly, lr, 0, Math.PI * 2); });
      x.rect(cx - s * 1.3, cy - 1, s * 2.6, s * 0.28);
    };
    x.save();
    path(); x.clip();
    x.fillStyle = lit; x.fillRect(cx - s * 2, cy - s * 2, s * 4, s * 3);
    x.fillStyle = shade; x.fillRect(cx - s * 2, cy - s * 0.02, s * 4, s * 2);
    // halftone in the shadow band
    x.fillStyle = 'rgba(40,25,70,.12)';
    for (let yy = cy; yy < cy + s * 0.3; yy += 4) for (let xx = cx - s * 1.5 + ((yy / 4) % 2) * 2; xx < cx + s * 1.5; xx += 4) {
      x.beginPath(); x.arc(xx, yy, 0.6 + (yy - cy) / (s * 0.3) * 1.1, 0, Math.PI * 2); x.fill();
    }
    x.restore();
    x.save(); x.globalAlpha = 0.55; x.strokeStyle = '#ffd6ea'; x.lineWidth = 1.2;
    x.beginPath(); const [lx, ly, lr] = lobes[Math.floor(n / 2)]; x.arc(lx, ly, lr - 2, Math.PI * 1.15, Math.PI * 1.7); x.stroke(); x.restore();
  };
  if (phone) {
    // the homepage's soft cloud tones: a pale lavender body over a lilac (or pink) shadow band
    x.globalAlpha = 0.86;
    cloud(w * 0.2, h * 0.47, 44, 3, '#e4dbf5', '#cbb9e8');
    cloud(w * 0.86, h * 0.6, 38, 9, '#ecd9ee', '#e2b9d6');
  } else {
    x.globalAlpha = 0.86;
    cloud(w * 0.12, h * 0.44, 60, 3, '#ddd2f2', '#c4b2e4');
    cloud(w * 0.62, h * 0.53, 46, 5, '#e4dbf5', '#cbb9e8');
    cloud(w * 0.93, h * 0.36, 52, 9, '#d6caee', '#bba8de');
    cloud(w * 0.36, h * 0.66, 34, 11, '#ecd9ee', '#e2b9d6');
  }
  x.globalAlpha = 1;

  // the upside-down city hanging from the top edge (the homepage's leap, remembered)
  hangingCity(x, w, h, phone);

  // halftone over the whole sky: ink dots grow toward the dark zenith
  const step = phone ? 6 : 7;
  x.fillStyle = 'rgba(8,6,18,.34)';
  for (let row = 0, y = 0; y < h * 0.7; row++, y += step * 0.866) {
    const dark = clamp(1 - y / (h * 0.7));
    const rad = step * 0.5 * Math.pow(dark, 1.4) * 0.8;
    if (rad < 0.35) continue;
    x.beginPath();
    for (let xx = (row % 2) * step * 0.5; xx < w; xx += step) { x.moveTo(xx + rad, y); x.arc(xx, y, rad, 0, Math.PI * 2); }
    x.fill();
  }
  // light Ben-Day dots in the haze band
  x.fillStyle = 'rgba(255,214,234,.16)';
  for (let row = 0, y = h * 0.62; y < h; row++, y += 5 * 0.866) {
    const lit = Math.sin(clamp((y - h * 0.62) / (h * 0.38)) * Math.PI);
    const rad = 1.25 * lit;
    if (rad < 0.3) continue;
    x.beginPath();
    for (let xx = (row % 2) * 2.5; xx < w; xx += 5) { x.moveTo(xx + rad, y); x.arc(xx, y, rad, 0, Math.PI * 2); }
    x.fill();
  }
}

function hangingCity(x: Pen, w: number, h: number, phone: boolean) {
  const r = rng(41);
  const base = 0, maxH = h * (phone ? 0.13 : 0.17);
  // two hanging plates, far (paler) then near
  [[0.42, '#3b2d5f', '#5a4a86'], [0.75, '#2a1f45', '#46386e']].forEach(([depth, face, edge], li) => {
    let px = -20;
    while (px < w + 20) {
      const bw = (phone ? 14 : 18) + r() * (phone ? 26 : 38);
      const bh = maxH * (0.25 + r() * 0.75) * (depth as number);
      x.fillStyle = face as string;
      x.fillRect(px, base, bw, bh);
      // setbacks and a hanging spire
      if (r() < 0.5) { const iw = bw * 0.6; x.fillRect(px + (bw - iw) / 2, bh - 1, iw, bh * 0.18); }
      if (r() < 0.25) { x.fillRect(px + bw / 2 - 0.75, bh, 1.5, bh * 0.35); }
      // lit edge
      x.fillStyle = edge as string; x.fillRect(px + bw - 2, base, 2, bh);
      // windows (tiny, sparse)
      if (li === 1) for (let yy = 6; yy < bh - 4; yy += 6) for (let xx = px + 3; xx < px + bw - 4; xx += 5) {
        const v = r();
        if (v < 0.08) { x.fillStyle = v < 0.02 ? PAL.cyan : v < 0.05 ? PAL.primary : PAL.amber; x.globalAlpha = 0.7; x.fillRect(xx, yy, 2, 2.5); x.globalAlpha = 1; }
      }
      px += bw + r() * 6;
    }
  });
  // haze over its tips
  const g = x.createLinearGradient(0, 0, 0, maxH * 1.3);
  g.addColorStop(0, 'rgba(26,19,40,0)'); g.addColorStop(1, 'rgba(34,24,54,.85)');
  x.fillStyle = g; x.fillRect(0, 0, w, maxH * 1.3);
}

// ── skyline plates ───────────────────────────────────────────────────────────
interface SkylineOpts { seed: number; base: number; minH: number; maxH: number; minW: number; maxW: number; face: string; shade: string; rim: string; lit: number; win: number; ink?: boolean }

function skyline(x: Pen, w: number, o: SkylineOpts) {
  const r = rng(o.seed);
  const shapes: (() => void)[] = [];
  const windows: [number, number, number, number, string][] = [];
  let px = -10;
  x.beginPath();
  while (px < w + 10) {
    const bw = o.minW + r() * (o.maxW - o.minW);
    const tall = r() < 0.16 ? 1.35 : 1;
    const bh = (o.minH + r() * (o.maxH - o.minH)) * tall;
    const top = o.base - bh;
    x.rect(px, top, bw, bh + 2);
    const kind = r();
    if (kind < 0.28) { // setback crown
      const iw = bw * (0.5 + r() * 0.25), ih = bh * (0.08 + r() * 0.1);
      x.rect(px + (bw - iw) / 2, top - ih, iw, ih + 1);
      if (r() < 0.6) { x.rect(px + bw / 2 - 1, top - ih - bh * 0.18, 2, bh * 0.18 + 1); }
    } else if (kind < 0.42) { // spire
      x.moveTo(px + bw * 0.25, top + 1); x.lineTo(px + bw / 2, top - bh * 0.28); x.lineTo(px + bw * 0.75, top + 1); x.closePath();
    } else if (kind < 0.56) { // water tank on legs
      const tx = px + bw * (0.2 + r() * 0.4), tw = Math.min(14, bw * 0.3);
      x.rect(tx, top - tw * 1.1, tw, tw * 0.85);
      x.moveTo(tx + tw * 0.5 + tw * 0.6, top - tw * 1.1); x.arc(tx + tw * 0.5, top - tw * 1.1, tw * 0.6, 0, Math.PI, true); x.closePath();
      x.rect(tx + 1, top - tw * 0.3, 1.5, tw * 0.3 + 1); x.rect(tx + tw - 2.5, top - tw * 0.3, 1.5, tw * 0.3 + 1);
    } else if (kind < 0.66) { // dome
      x.moveTo(px + bw * 0.85, top + 1); x.arc(px + bw / 2, top + 1, bw * 0.35, 0, Math.PI, true); x.closePath();
    } else if (kind < 0.8) { // antenna
      x.rect(px + bw * 0.7, top - bh * 0.22, 1.5, bh * 0.22 + 1);
    }
    // windows
    const cols = Math.max(2, Math.floor(bw / o.win));
    const cw = bw / cols;
    for (let yy = top + o.win; yy < o.base - o.win * 0.6; yy += o.win * 1.35) {
      for (let c = 0; c < cols; c++) {
        const v = r();
        if (v < o.lit) {
          const col = v < o.lit * 0.12 ? PAL.cyan : v < o.lit * 0.38 ? PAL.primary : PAL.amber;
          windows.push([px + c * cw + cw * 0.28, yy, Math.max(1.2, cw * 0.42), Math.max(1.6, o.win * 0.5), col]);
        }
      }
    }
    // the shaded return on the right side of each tower
    const rx = px, rw = bw;
    shapes.push(() => { x.fillStyle = o.shade; x.fillRect(rx + rw * 0.72, top, rw * 0.28, bh); x.fillStyle = o.rim; x.fillRect(rx, top, 1.5, bh); });
    px += bw + (r() < 0.3 ? r() * 8 : -2);
  }
  x.rect(-10, o.base, w + 20, 4000);
  return { shapes, windows };
}

function paintSkyline(x: Pen, w: number, o: SkylineOpts, ghost: boolean) {
  if (ghost) {
    // misregistered plates: cyan pulled left, pink pushed right, then the key plate
    x.save(); x.globalAlpha = 0.5; x.translate(-2.5, 0.5); x.fillStyle = '#4fd8f2'; skyline(x, w, o); x.fill(); x.restore();
    x.save(); x.globalAlpha = 0.45; x.translate(2.5, -0.5); x.fillStyle = '#ff5fb8'; skyline(x, w, o); x.fill(); x.restore();
  }
  x.fillStyle = o.face;
  const { shapes, windows } = skyline(x, w, o);
  x.fill();
  // clip to the silhouette for the shading passes
  x.save();
  skyline(x, w, o); x.clip();
  shapes.forEach((s) => s());
  // shadow halftone rising from the street
  const top = o.base - o.maxH * 1.4;
  x.fillStyle = o.ink ? 'rgba(0,0,0,.45)' : 'rgba(10,8,22,.28)';
  for (let row = 0, y = top; y < o.base + 40; row++, y += 4 * 0.866) {
    const t = clamp((y - top) / (o.base + 40 - top));
    const rad = 1.9 * Math.pow(t, 1.6);
    if (rad < 0.3) continue;
    x.beginPath();
    for (let xx = (row % 2) * 2; xx < w; xx += 4) { x.moveTo(xx + rad, y); x.arc(xx, y, rad, 0, Math.PI * 2); }
    x.fill();
  }
  windows.forEach(([wx, wy, ww, wh, col]) => { x.fillStyle = col; x.globalAlpha = 0.85; x.fillRect(wx, wy, ww, wh); });
  x.globalAlpha = 1;
  x.restore();
}

export function paintDusk(w: number, h: number, dpr: number): Plate[] {
  const phone = w < 700;
  const s = phone ? 0.75 : 1;
  const [sky, sx] = makeCanvas(w, h, dpr);
  paintSky(sx, w, h, phone);

  const plates: Plate[] = [{ canvas: sky, depth: 0 }];
  const layers: (SkylineOpts & { depth: number; ghost: boolean; haze: number })[] = [
    { seed: 3, base: h * 0.96, minH: h * 0.08, maxH: h * 0.24, minW: 26 * s, maxW: 64 * s, face: '#7d68ab', shade: '#6f5b9c', rim: '#a993d6', lit: 0.05, win: 7 * s, depth: 0.25, ghost: false, haze: 0.35 },
    { seed: 17, base: h * 1.0, minH: h * 0.06, maxH: h * 0.17, minW: 30 * s, maxW: 78 * s, face: '#3d2e62', shade: '#33265a', rim: '#6a56a0', lit: 0.12, win: 8 * s, depth: 0.55, ghost: false, haze: 0.12 },
    { seed: 29, base: h * 1.03, minH: h * 0.04, maxH: h * 0.11, minW: 40 * s, maxW: 96 * s, face: '#140f22', shade: '#0d0a18', rim: '#4b3a74', lit: 0.16, win: 9 * s, depth: 1, ghost: true, haze: 0, ink: true },
  ];
  layers.forEach((o) => {
    const [c, x] = makeCanvas(w, h, dpr);
    paintSkyline(x, w, o, o.ghost);
    if (o.haze) {
      // atmospheric haze over the far plates
      const g = x.createLinearGradient(0, o.base - o.maxH * 1.4, 0, h);
      g.addColorStop(0, `rgba(185,148,203,${o.haze})`); g.addColorStop(1, `rgba(185,148,203,${o.haze * 0.3})`);
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
    }
    plates.push({ canvas: c, depth: o.depth });
  });
  return plates;
}

// a small tile of paper grain, used as a CSS background (it boils on twos in CSS)
export function grainTile(size = 160) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d')!;
  const img = x.createImageData(size, size);
  const r = rng(99);
  for (let i = 0; i < size * size; i++) {
    const v = r() * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

// a tiny city strip for panels (Cities card): returns an SVG path-free description
export function miniSkyline(seed: number, width: number, height: number) {
  const r = rng(seed);
  const out: { x: number; y: number; w: number; h: number; cap: number }[] = [];
  let px = 0;
  while (px < width) {
    const w = 8 + r() * 20, h = height * (0.3 + r() * 0.7);
    out.push({ x: px, y: height - h, w, h, cap: r() });
    px += w + (r() < 0.3 ? 2 : -1);
  }
  return out;
}
