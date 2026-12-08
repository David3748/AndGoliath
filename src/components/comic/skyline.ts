// Seeded city silhouettes for the comic backdrop: one path per layer for the
// buildings, one for their halftone-shaded sides, and one per window colour.
// Deterministic, so the server and the browser draw the same skyline.

export const SKY_W = 2400;
export const SKY_H = 520;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Kind = 'box' | 'setback' | 'spire' | 'dome' | 'gable' | 'clock' | 'obelisk' | 'water' | 'stack';

export interface LayerOpts {
  seed: number;
  minH: number;
  maxH: number;
  minW: number;
  maxW: number;
  gap?: number;
  windows?: number; // 0..1 chance a window is lit
  pitch?: [number, number]; // window grid spacing
  win?: [number, number]; // window size
  landmarks?: Kind[]; // extra weight for these kinds
}

export interface Layer {
  body: string;
  shade: string;
  rim: string;
  windows: { warm: string; pink: string; cyan: string; lav: string };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const rect = (x: number, y: number, w: number, h: number) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z`;

export function makeLayer(o: LayerOpts): Layer {
  const R = rng(o.seed);
  const body: string[] = [];
  const shade: string[] = [];
  const rim: string[] = [];
  const win = { warm: [] as string[], pink: [] as string[], cyan: [] as string[], lav: [] as string[] };
  const base: Kind[] = ['box', 'box', 'setback', 'setback', 'stack', 'gable', 'water', 'spire'];
  const kinds = base.concat(o.landmarks || [], o.landmarks || []);
  let x = -30;
  let last: Kind = 'box';
  while (x < SKY_W + 30) {
    let k = kinds[Math.floor(R() * kinds.length)];
    if ((k === 'dome' || k === 'clock' || k === 'obelisk') && k === last) k = 'box';
    last = k;
    let w = o.minW + R() * (o.maxW - o.minW);
    let h = o.minH + Math.pow(R(), 1.3) * (o.maxH - o.minH);
    if (k === 'obelisk') { w = Math.max(18, w * 0.22); h = Math.min(o.maxH * 1.15, h * 1.5 + 40); }
    if (k === 'clock') { w = Math.max(30, w * 0.38); h = h * 1.25 + 30; }
    if (k === 'gable') { h = h * 0.6; }
    if (k === 'dome') { w = Math.max(w, o.maxW * 0.9); h = h * 0.55; }
    const top = SKY_H - h;
    body.push(rect(x, top, w, h + 2));
    // shaded side, a third of the face
    shade.push(rect(x + w * 0.66, top, w * 0.34, h + 2));
    let roofTop = top;
    if (k === 'setback' || k === 'spire' || k === 'stack') {
      const tiers = k === 'stack' ? 3 : 2;
      let tw = w, tx = x, ty = top;
      for (let i = 1; i < tiers; i++) {
        const nw = tw * (0.55 + R() * 0.2);
        const nx = tx + (tw - nw) / 2;
        const nh = h * (0.12 + R() * 0.12);
        body.push(rect(nx, ty - nh, nw, nh + 1));
        shade.push(rect(nx + nw * 0.66, ty - nh, nw * 0.34, nh + 1));
        tw = nw; tx = nx; ty -= nh;
      }
      roofTop = ty;
      if (k === 'spire') {
        const sw = tw * 0.4, sx = tx + (tw - sw) / 2, sh = h * 0.25;
        body.push(`M${r1(sx)} ${r1(ty)}L${r1(sx + sw / 2)} ${r1(ty - sh)}L${r1(sx + sw)} ${r1(ty)}z`);
        body.push(rect(sx + sw / 2 - 1.2, ty - sh - h * 0.12, 2.4, h * 0.12 + 2));
        rim.push(rect(sx + sw / 2 - 2.5, ty - sh - h * 0.12 - 3, 5, 5));
        roofTop = ty - sh;
      }
    } else if (k === 'gable') {
      const rh = w * (0.45 + R() * 0.25);
      body.push(`M${r1(x - 2)} ${r1(top + 1)}L${r1(x + w / 2)} ${r1(top - rh)}L${r1(x + w + 2)} ${r1(top + 1)}z`);
      shade.push(`M${r1(x + w / 2)} ${r1(top - rh)}L${r1(x + w + 2)} ${r1(top + 1)}L${r1(x + w / 2)} ${r1(top + 1)}z`);
      // chimney
      if (R() < 0.6) body.push(rect(x + w * 0.68, top - rh * 0.75, w * 0.1, rh * 0.5));
      roofTop = top - rh;
    } else if (k === 'dome') {
      const dw = w * 0.62, dx = x + (w - dw) / 2;
      const drum = h * 0.18;
      body.push(rect(dx + dw * 0.06, top - drum, dw * 0.88, drum + 1));
      const dt = top - drum;
      const dh = dw * 0.55;
      body.push(`M${r1(dx)} ${r1(dt + 1)}C${r1(dx)} ${r1(dt - dh * 0.75)} ${r1(dx + dw * 0.32)} ${r1(dt - dh)} ${r1(dx + dw / 2)} ${r1(dt - dh)}C${r1(dx + dw * 0.68)} ${r1(dt - dh)} ${r1(dx + dw)} ${r1(dt - dh * 0.75)} ${r1(dx + dw)} ${r1(dt + 1)}z`);
      shade.push(`M${r1(dx + dw / 2)} ${r1(dt - dh)}C${r1(dx + dw * 0.68)} ${r1(dt - dh)} ${r1(dx + dw)} ${r1(dt - dh * 0.75)} ${r1(dx + dw)} ${r1(dt + 1)}L${r1(dx + dw * 0.62)} ${r1(dt + 1)}C${r1(dx + dw * 0.62)} ${r1(dt - dh * 0.6)} ${r1(dx + dw * 0.56)} ${r1(dt - dh * 0.95)} ${r1(dx + dw / 2)} ${r1(dt - dh)}z`);
      // ribs and lantern
      body.push(rect(dx + dw / 2 - dw * 0.06, dt - dh - dw * 0.16, dw * 0.12, dw * 0.17));
      body.push(`M${r1(dx + dw / 2 - dw * 0.05)} ${r1(dt - dh - dw * 0.16)}L${r1(dx + dw / 2)} ${r1(dt - dh - dw * 0.27)}L${r1(dx + dw / 2 + dw * 0.05)} ${r1(dt - dh - dw * 0.16)}z`);
      roofTop = dt - dh;
    } else if (k === 'clock') {
      const cap = w * 0.95;
      body.push(`M${r1(x - 3)} ${r1(top + 1)}L${r1(x + w / 2)} ${r1(top - cap)}L${r1(x + w + 3)} ${r1(top + 1)}z`);
      body.push(rect(x + w / 2 - 1, top - cap - 16, 2, 18));
      rim.push(`M${r1(x + w / 2)} ${r1(top + w * 0.6)}m-${r1(w * 0.26)} 0a${r1(w * 0.26)} ${r1(w * 0.26)} 0 1 0 ${r1(w * 0.52)} 0a${r1(w * 0.26)} ${r1(w * 0.26)} 0 1 0 -${r1(w * 0.52)} 0z`);
      roofTop = top - cap;
    } else if (k === 'obelisk') {
      body.push(`M${r1(x)} ${r1(top + 1)}L${r1(x + w / 2)} ${r1(top - w * 0.9)}L${r1(x + w)} ${r1(top + 1)}z`);
      rim.push(rect(x + w / 2 - 2, top + 6, 4, 4));
      roofTop = top - w * 0.9;
    } else if (k === 'water') {
      const tw = Math.min(28, w * 0.3), tx = x + w * (0.2 + R() * 0.4), th = tw * 0.9;
      body.push(rect(tx + 2, top - 12, 2, 13), rect(tx + tw - 4, top - 12, 2, 13));
      body.push(rect(tx, top - 12 - th, tw, th));
      body.push(`M${r1(tx - 2)} ${r1(top - 12 - th)}L${r1(tx + tw / 2)} ${r1(top - 12 - th - tw * 0.4)}L${r1(tx + tw + 2)} ${r1(top - 12 - th)}z`);
      roofTop = top - 12 - th;
    }
    // aircraft warning light on the tallest roofs
    if (h > o.maxH * 0.72 && R() < 0.5) rim.push(rect(x + w / 2 - 2, roofTop - 5, 4, 4));

    // windows
    if (o.windows && k !== 'obelisk') {
      const [px, py] = o.pitch || [14, 18];
      const [ww, wh] = o.win || [6, 8];
      const cols = Math.floor((w - 10) / px);
      const rows = Math.floor((h - 16) / py);
      const ox = x + (w - cols * px) / 2 + (px - ww) / 2;
      // some buildings are dark, some are busy
      const busy = R() < 0.25 ? 0.1 : R() < 0.5 ? o.windows : o.windows * 1.6;
      for (let r = 0; r < rows; r++) {
        // lit floors come in runs
        const floorBias = R() < 0.18 ? 2.2 : 1;
        for (let c = 0; c < cols; c++) {
          if (R() > busy * floorBias) continue;
          const wx = ox + c * px, wy = top + 12 + r * py;
          const p = rect(wx, wy, ww, wh);
          const q = R();
          if (q < 0.62) win.warm.push(p);
          else if (q < 0.76) win.lav.push(p);
          else if (q < 0.88) win.pink.push(p);
          else win.cyan.push(p);
        }
      }
    }
    x += w + (o.gap ?? 0) + (R() < 0.3 ? R() * 26 : 0) - (R() < 0.35 ? R() * 10 : 0);
  }
  return {
    body: body.join(''),
    shade: shade.join(''),
    rim: rim.join(''),
    windows: { warm: win.warm.join(''), pink: win.pink.join(''), cyan: win.cyan.join(''), lav: win.lav.join('') },
  };
}

// Cel-shaded dusk cloud: puffs on a flat base. Returns the cloud and its shadow band.
export function makeCloud(seed: number, w: number) {
  const R = rng(seed);
  const n = 4 + Math.floor(R() * 3);
  const parts: string[] = [];
  const baseY = 0;
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const cx = step * (i + 0.5) + (R() - 0.5) * step * 0.4;
    const mid = 1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2 + 0.6);
    const rr = step * (0.55 + mid * 0.55 + R() * 0.2);
    const cy = baseY - rr * 0.45;
    parts.push(`M${r1(cx - rr)} ${r1(cy)}a${r1(rr)} ${r1(rr)} 0 1 0 ${r1(rr * 2)} 0a${r1(rr)} ${r1(rr)} 0 1 0 ${r1(-rr * 2)} 0z`);
  }
  // base slab wound the same way as the puffs' arcs, so the nonzero fill doesn't punch holes where they overlap
  const bx = step * 0.2, by = baseY - step * 0.5, bw = w - step * 0.4, bh = step * 0.5;
  parts.push(`M${r1(bx)} ${r1(by)}v${r1(bh)}h${r1(bw)}v${r1(-bh)}z`);
  return parts.join('');
}
