// Procedural skylines for the dusk pages (Projects, Gallery): the same layered,
// hazed cities the homepage falls past, drawn as SVG paths so they stay crisp and cheap.
// Every building is merged into one path per layer, and lit windows into one path per colour,
// so a whole city is a handful of DOM nodes.

export type Mood = 'dusk' | 'night';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const f = (n: number) => Math.round(n * 10) / 10;
const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;

type Kind = 'block' | 'setback' | 'spire' | 'dome' | 'gables' | 'clock' | 'tank' | 'obelisk' | 'mast';

export interface Layer {
  body: string;               // all building silhouettes, one path
  rim: string;                // a sliver of rim light down each building's lit side
  windows: Record<string, string>; // lit windows by colour
  dark: string;               // unlit window grid (subtle)
}

export interface Skyline { width: number; height: number; layers: Layer[] }

const NEON = ['#FF79C6', '#8BE9FD', '#B39DFF', '#F1FA8C', '#FFB86C'];

interface LayerSpec { seed: number; base: number; minH: number; maxH: number; minW: number; maxW: number; gap: number; windows: number; kinds: Kind[]; landmarks?: { x: number; kind: Kind; h: number; w: number }[] }

function building(kind: Kind, x: number, w: number, h: number, base: number, r: () => number, L: Layer, spec: LayerSpec) {
  const top = base - h;
  const parts: string[] = [];
  let faceTop = top; // where the windowed face starts
  switch (kind) {
    case 'setback': {
      // a stepped tower: two or three tiers, each narrower
      parts.push(rect(x, top + h * 0.28, w, h * 0.72 + 2));
      const w2 = w * 0.72, x2 = x + (w - w2) / 2;
      parts.push(rect(x2, top + h * 0.1, w2, h * 0.2));
      const w3 = w * 0.42, x3 = x + (w - w3) / 2;
      parts.push(rect(x3, top, w3, h * 0.12));
      if (r() < 0.7) parts.push(rect(x + w / 2 - 1, top - h * 0.12, 2, h * 0.12));
      faceTop = top + h * 0.28;
      break;
    }
    case 'spire': {
      // art-deco needle: shaft, crown, needle
      parts.push(rect(x, top + h * 0.22, w, h * 0.78 + 2));
      const cw = w * 0.6, cx = x + (w - cw) / 2;
      parts.push(rect(cx, top + h * 0.1, cw, h * 0.13));
      parts.push(`M${f(cx + 2)} ${f(top + h * 0.1)}L${f(x + w / 2)} ${f(top - h * 0.05)}L${f(cx + cw - 2)} ${f(top + h * 0.1)}z`);
      parts.push(rect(x + w / 2 - 0.9, top - h * 0.3, 1.8, h * 0.26));
      faceTop = top + h * 0.22;
      break;
    }
    case 'dome': {
      // drum + dome + lantern (the Capitol, the Duomo)
      const dh = Math.min(h * 0.45, w * 0.55);
      parts.push(rect(x, top + dh + w * 0.12, w, h - dh - w * 0.12 + 2));
      const dw = w * 0.62, dx = x + (w - dw) / 2;
      parts.push(rect(dx, top + dh * 0.62, dw, dh * 0.4 + w * 0.12));
      parts.push(`M${f(dx - 2)} ${f(top + dh * 0.66)}A${f(dw / 2 + 2)} ${f(dh * 0.62)} 0 0 1 ${f(dx + dw + 2)} ${f(top + dh * 0.66)}z`);
      parts.push(rect(x + w / 2 - 2.5, top - dh * 0.05, 5, dh * 0.12));
      parts.push(rect(x + w / 2 - 0.8, top - dh * 0.22, 1.6, dh * 0.2));
      faceTop = top + dh + w * 0.12;
      break;
    }
    case 'gables': {
      // a row of stepped/pointed Nordic gables
      const n = Math.max(2, Math.round(w / 22)), gw = w / n;
      for (let i = 0; i < n; i++) {
        const gx = x + i * gw, gh = h * (0.75 + r() * 0.25), gt = base - gh, peak = gw * (0.5 + r() * 0.35);
        parts.push(rect(gx, gt + peak, gw + 0.4, gh - peak + 2));
        if (r() < 0.5) parts.push(`M${f(gx)} ${f(gt + peak)}L${f(gx + gw / 2)} ${f(gt)}L${f(gx + gw + 0.4)} ${f(gt + peak)}z`);
        else {
          // crow-stepped
          const s = peak / 3;
          parts.push(`M${f(gx)} ${f(gt + peak)}v${f(-s)}h${f(gw * 0.16)}v${f(-s)}h${f(gw * 0.16)}v${f(-s)}h${f(gw * 0.36)}v${f(s)}h${f(gw * 0.16)}v${f(s)}h${f(gw * 0.16 + 0.4)}v${f(s)}z`);
        }
      }
      faceTop = top + h * 0.45;
      break;
    }
    case 'clock': {
      // a clock tower with a pyramid cap
      parts.push(rect(x, top + h * 0.18, w, h * 0.82 + 2));
      parts.push(rect(x - 1.5, top + h * 0.15, w + 3, h * 0.05));
      parts.push(`M${f(x)} ${f(top + h * 0.16)}L${f(x + w / 2)} ${f(top - h * 0.06)}L${f(x + w)} ${f(top + h * 0.16)}z`);
      parts.push(rect(x + w / 2 - 0.7, top - h * 0.14, 1.4, h * 0.1));
      faceTop = top + h * 0.3;
      break;
    }
    case 'tank': {
      // a block with a rooftop water tower
      parts.push(rect(x, top, w, h + 2));
      const tx = x + w * (0.2 + r() * 0.4), tw = Math.min(14, w * 0.3);
      parts.push(rect(tx, top - 12, tw, 9));
      parts.push(`M${f(tx - 1)} ${f(top - 12)}L${f(tx + tw / 2)} ${f(top - 17)}L${f(tx + tw + 1)} ${f(top - 12)}z`);
      parts.push(rect(tx + 1, top - 3, 1.2, 3));
      parts.push(rect(tx + tw - 2.2, top - 3, 1.2, 3));
      break;
    }
    case 'obelisk': {
      parts.push(`M${f(x + w * 0.3)} ${f(base + 2)}L${f(x + w * 0.38)} ${f(top + w * 0.25)}L${f(x + w / 2)} ${f(top)}L${f(x + w * 0.62)} ${f(top + w * 0.25)}L${f(x + w * 0.7)} ${f(base + 2)}z`);
      faceTop = base;
      break;
    }
    case 'mast': {
      parts.push(rect(x, top, w, h + 2));
      parts.push(rect(x + w * 0.5 - 0.8, top - h * 0.35, 1.6, h * 0.35));
      parts.push(rect(x + w * 0.5 - 3, top - h * 0.18, 6, 1.4));
      break;
    }
    default:
      parts.push(rect(x, top, w, h + 2));
      if (r() < 0.35) parts.push(rect(x + w * 0.15, top - 5, w * 0.3, 5));
  }
  L.body += parts.join('');
  // rim light down the left edge (key light is low on the left, like the homepage's dusk)
  if (kind !== 'obelisk') L.rim += rect(x, faceTop, Math.max(1.2, w * 0.05), base - faceTop);
  // windows
  if (spec.windows > 0 && kind !== 'obelisk' && kind !== 'gables') {
    const cw = 4.5, ch = 6, gx = 3.2, gy = 4.5;
    const cols = Math.floor((w - 6) / (cw + gx));
    const rows = Math.floor((base - faceTop - 10) / (ch + gy));
    const ox = x + (w - cols * (cw + gx) + gx) / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = r();
      const wx = ox + i * (cw + gx), wy = faceTop + 6 + j * (ch + gy);
      if (v < spec.windows) {
        const c = r() < 0.72 ? '#ffd9a8' : NEON[Math.floor(r() * NEON.length)];
        L.windows[c] = (L.windows[c] || '') + rect(wx, wy, cw, ch);
      } else if (v < spec.windows + 0.3) L.dark += rect(wx, wy, cw, ch);
    }
  }
}

function layer(spec: LayerSpec, width: number): Layer {
  const r = rng(spec.seed);
  const L: Layer = { body: '', rim: '', windows: {}, dark: '' };
  const marks = (spec.landmarks || []).slice().sort((a, b) => a.x - b.x);
  let x = -40;
  while (x < width + 40) {
    const lm = marks.find((m) => m.x >= x && m.x < x + spec.maxW);
    if (lm) {
      building(lm.kind, lm.x, lm.w, lm.h, spec.base, r, L, spec);
      marks.splice(marks.indexOf(lm), 1);
      x = lm.x + lm.w + spec.gap;
      continue;
    }
    const kind = spec.kinds[Math.floor(r() * spec.kinds.length)];
    let w = spec.minW + r() * (spec.maxW - spec.minW);
    let h = spec.minH + Math.pow(r(), 1.6) * (spec.maxH - spec.minH);
    if (kind === 'spire') { w *= 0.8; h *= 1.25; }
    if (kind === 'gables') { w *= 1.4; h *= 0.5; }
    if (kind === 'clock') { w = Math.max(16, w * 0.45); h *= 1.15; }
    if (kind === 'obelisk') { w = 18; h = spec.maxH * 1.1; }
    building(kind, x, w, h, spec.base, r, L, spec);
    x += w + (r() < 0.3 ? 0 : spec.gap * r());
  }
  return L;
}

export function makeSkyline(mood: Mood): Skyline {
  const width = 1600, height = 520;
  const night = mood === 'night';
  const specs: LayerSpec[] = night
    ? [
        // Gallery: the European cities of the photos (Florence's dome, Bergen/Copenhagen gables, Vienna spires)
        { seed: 71, base: 470, minH: 120, maxH: 300, minW: 34, maxW: 90, gap: 10, windows: 0, kinds: ['block', 'spire', 'gables', 'clock', 'block'], landmarks: [{ x: 1040, kind: 'dome', h: 300, w: 150 }, { x: 260, kind: 'spire', h: 330, w: 46 }] },
        { seed: 23, base: 495, minH: 70, maxH: 210, minW: 30, maxW: 80, gap: 8, windows: 0.1, kinds: ['gables', 'block', 'clock', 'gables', 'tank'], landmarks: [{ x: 560, kind: 'clock', h: 250, w: 30 }] },
        { seed: 9, base: 520, minH: 40, maxH: 130, minW: 40, maxW: 110, gap: 4, windows: 0.16, kinds: ['gables', 'block', 'gables', 'tank'] },
      ]
    : [
        // Projects: New York and Washington at dusk (needles, setbacks, the Capitol, the Monument)
        { seed: 5, base: 470, minH: 140, maxH: 330, minW: 34, maxW: 86, gap: 9, windows: 0, kinds: ['setback', 'spire', 'block', 'mast'], landmarks: [{ x: 300, kind: 'spire', h: 400, w: 58 }] },
        { seed: 44, base: 495, minH: 90, maxH: 250, minW: 32, maxW: 84, gap: 8, windows: 0.08, kinds: ['setback', 'block', 'tank', 'mast', 'block'], landmarks: [{ x: 1150, kind: 'obelisk', h: 270, w: 20 }, { x: 760, kind: 'dome', h: 200, w: 160 }] },
        { seed: 17, base: 520, minH: 40, maxH: 150, minW: 40, maxW: 120, gap: 5, windows: 0.13, kinds: ['block', 'tank', 'block', 'setback'] },
      ];
  return { width, height, layers: specs.map((s) => layer(s, width)) };
}

// Cel-shaded cumulus: a lit top over a shadowed belly, flat-bottomed, as the homepage's dusk clouds.
export interface Cloud { x: number; y: number; s: number }
export function cloudPath(c: Cloud, lit: boolean) {
  const puffs = [[-48, 0, 26], [-20, -14, 32], [16, -20, 36], [50, -6, 28], [76, 4, 18], [-70, 8, 14]];
  const k = lit ? 0.86 : 1;
  const dy = lit ? -7 : 0;
  return puffs.map(([px, py, pr]) => {
    const cx = c.x + px * c.s, cy = c.y + (py + dy) * c.s, rr = pr * c.s * k;
    return `M${f(cx - rr)} ${f(cy)}a${f(rr)} ${f(rr)} 0 1 0 ${f(rr * 2)} 0a${f(rr)} ${f(rr)} 0 1 0 ${f(-rr * 2)} 0z`;
  }).join('');
}
