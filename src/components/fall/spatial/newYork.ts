// Looking downtown from Fifth and 31st. +X is west, -Z is south along the grid.
// Cross streets at z -45 and -129. Detail to the north and avenue faces;
// the camera travels 35 metres down the middle of Fifth during the descent.
// Distances past 30th are compressed for the lens, not a cadastral reconstruction.
//
// A façade is built as relief, not as a texture: a dark window field set back behind protruding
// piers and spandrels (prewar), deep continuous piers over recessed metal spandrels (Deco), or thin
// mullions and floor bands over glass (curtain wall). That reads as windows at distance, costs
// N + M boxes instead of N × M, and gives real parallax and occlusion when the camera moves past at
// a grazing angle. Lit windows (~3%, clustered by floor) and drawn shades are separate panels.
//
// Nothing solid stands in the corridor x ∈ [-18, 18], z ∈ [-40, 45] above the street furniture.
import type { CityKit, CitySpec, Surface, XYZ } from './types';

const PI = Math.PI;

// ---- the palette: masonry in warm greys and reds, shadows going plum and blue, light kept for windows ----
const C = {
  lime: '#9b909f', limeD: '#7b7186', limeW: '#a7978c',
  brick: '#6c3f45', brickD: '#55323b', brickTan: '#86645a', brickBuff: '#977f70',
  deco: '#8b879a', decoPier: '#aca6b6', decoSpand: '#3a3450', decoW: '#a39486', decoWPier: '#bcab98',
  glass: '#2b3c5a', glassBronze: '#3a3240', glassBand: '#46536f', mullion: '#6c788f', louver: '#25293a',
  void: '#1a1c2e', shadeA: '#3b3348', shadeB: '#4b3e4f', shadeC: '#2f3446',
  iron: '#1c1d2b', metal: '#58596b', steel: '#a9a8b8', copper: '#5d7b77', bronze: '#8d7a55',
  tar: '#34303f', bulkhead: '#5a5162',
  wood: '#5f4441', woodD: '#45312f',
  asphalt: '#2a2b38', sidewalk: '#6c6877', curb: '#8c8798', paint: '#cbc6d3', busLane: '#6e3a3c', bikeLane: '#3c5c50',
  plaster: '#7e7487', party: '#5d3a40', ghost: '#7d5a50', ghostInk: '#9f8070', stain: '#40292f',
  taxi: '#e1b13d', carGlass: '#1d2235',
};
const LIT = ['#ffc58c', '#ffd8a6', '#f2a46e', '#ffc58c', '#ffd8a6'];
const LIT_COOL = '#b9cde0';
const SHOP = ['#f3b27a', '#f6c894', '#eaa070'];
const AWNING = ['#5b2b35', '#2c4a45', '#2b3354', '#6a4a2e'];
const CARS = ['#2c2f45', '#6b6f80', '#4a2f3c', '#c9c4cf', '#25324a', '#3d3a44'];

type Axis = 'x' | 'z';
/** A building face: the plane `axis = at`, its outward normal pointing `dir` along that axis. */
interface Face { axis: Axis; at: number; dir: 1 | -1 }
const face = (axis: Axis, at: number, dir: 1 | -1): Face => ({ axis, at, dir });

interface GridStyle {
  bay: number; floor: number;
  pier: number; pierN: number; pierC: string; pierS?: Surface;
  major?: number; majorN?: number; majorW?: number;
  spand: number; spandN: number; spandC: string; spandS?: Surface;
  voidC?: string; voidS?: Surface;
  lit?: number; shades?: number;
}

function hash(a: number, b: number, c: number) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function buildNewYork(kit: CityKit): CitySpec {
  let seedN = 1;
  const seed = () => (seedN++) * 7919;

  // ---------- primitives in world bounds and in a façade's own frame (u along it, y up, n out) ----------
  const B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: string, surface?: Surface) =>
    kit.box({ at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)], color, surface });
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, color: string, surface: Surface = 'flat') =>
    kit.panel({ at: [(x0 + x1) / 2, y, (z0 + z1) / 2], size: [Math.abs(x1 - x0), Math.abs(z1 - z0), 0], color, surface, rotate: [-PI / 2, 0, 0] });
  const out = (f: Face, n: number) => f.at + f.dir * n;
  const at3 = (f: Face, u: number, y: number, n: number): XYZ => (f.axis === 'x' ? [out(f, n), y, u] : [u, y, out(f, n)]);
  function fbox(f: Face, u0: number, u1: number, y0: number, y1: number, n0: number, n1: number, color: string, surface?: Surface) {
    const a = out(f, n0), b = out(f, n1);
    if (f.axis === 'x') B(Math.min(a, b), Math.max(a, b), y0, y1, u0, u1, color, surface);
    else B(u0, u1, y0, y1, Math.min(a, b), Math.max(a, b), color, surface);
  }
  function fpanel(f: Face, u0: number, u1: number, y0: number, y1: number, n: number, color: string, surface: Surface = 'flat', spin = 0) {
    const ry = f.axis === 'x' ? f.dir * PI / 2 : f.dir > 0 ? 0 : PI;
    kit.panel({ at: at3(f, (u0 + u1) / 2, (y0 + y1) / 2, n), size: [Math.abs(u1 - u0), Math.abs(y1 - y0), 0], color, surface, rotate: [0, ry, spin] });
  }
  /** A bar lying in the façade's plane, from (ua, ya) to (ub, yb): stairs, braces, rails. */
  function fbar(f: Face, ua: number, ya: number, ub: number, yb: number, n: number, ln: number, ly: number, color: string, surface: Surface = 'metal') {
    const du = ub - ua, dy = yb - ya, L = Math.hypot(du, dy), phi = Math.atan2(dy, du);
    const at = at3(f, (ua + ub) / 2, (ya + yb) / 2, n);
    if (f.axis === 'x') kit.box({ at, size: [ln, ly, L], color, surface, rotate: [-phi, 0, 0] });
    else kit.box({ at, size: [L, ly, ln], color, surface, rotate: [0, 0, phi] });
  }
  /** A slab sticking out of the façade, its outer edge dropped by `tilt` radians: awnings, brackets. */
  function ftilt(f: Face, u0: number, u1: number, y: number, n0: number, n1: number, ly: number, tilt: number, color: string, surface: Surface = 'flat') {
    const at = at3(f, (u0 + u1) / 2, y, (n0 + n1) / 2), lu = Math.abs(u1 - u0), ln = Math.abs(n1 - n0);
    if (f.axis === 'x') kit.box({ at, size: [ln, ly, lu], color, surface, rotate: [0, 0, -f.dir * tilt] });
    else kit.box({ at, size: [lu, ly, ln], color, surface, rotate: [f.dir * tilt, 0, 0] });
  }

  const litColor = (r: number) => (r < .1 ? LIT_COOL : LIT[Math.floor(r * 50) % LIT.length]);
  const SHADES = [C.shadeA, C.shadeB, C.shadeC];
  /** One window cell: lit, a drawn shade, or left as the dark field. ~3% lit, clustered on "hot" floors. */
  function cell(f: Face, ua: number, ub: number, ya: number, yb: number, s: number, i: number, j: number, hot: boolean, litK = 1, shades = .06) {
    const r = hash(s, j * 131 + i, 7), p = (hot ? .46 : .058) * litK;
    if (r < p) fpanel(f, ua, ub, ya, yb, .05, litColor(hash(s, i, j)), 'light');
    else if (r < p + shades) { const k = .3 + .45 * hash(s, i, j + 9); fpanel(f, ua, ub, yb - (yb - ya) * k, yb, .045, SHADES[(i + j) % 3], 'flat'); }
  }

  // ---------- façade systems ----------
  function grid(f: Face, u0: number, u1: number, y0: number, y1: number, g: GridStyle) {
    const s = seed();
    const nb = Math.max(1, Math.round((u1 - u0) / g.bay)), bw = (u1 - u0) / nb;
    const nf = Math.max(1, Math.round((y1 - y0) / g.floor)), fh = (y1 - y0) / nf;
    fpanel(f, u0, u1, y0, y1, .02, g.voidC || C.void, g.voidS || 'glass');
    const pa: number[] = [], pb: number[] = [];
    for (let i = 0; i <= nb; i++) {
      const major = !!g.major && i % g.major === 0;
      const w = major ? (g.majorW || g.pier) : g.pier, n = major ? (g.majorN || g.pierN) : g.pierN;
      const a = Math.min(u1 - w, Math.max(u0, u0 + i * bw - w / 2));
      pa.push(a); pb.push(a + w);
      fbox(f, a, a + w, y0, y1, 0, n, g.pierC, g.pierS || 'stone');
    }
    for (let j = 0; j <= nf; j++) {
      const y = y0 + j * fh, a = Math.max(y0, y - g.spand / 2), b = Math.min(y1, y + g.spand / 2);
      if (b - a > .05) fbox(f, u0, u1, a, b, 0, g.spandN, g.spandC, g.spandS || 'stone');
    }
    for (let j = 0; j < nf; j++) {
      const hot = hash(s, j, 11) < .19, ya = y0 + j * fh + g.spand / 2, yb = y0 + (j + 1) * fh - g.spand / 2;
      for (let i = 0; i < nb; i++) if (pa[i + 1] - pb[i] > .3) cell(f, pb[i], pa[i + 1], ya, yb, s, i, j, hot, g.lit === undefined ? 1 : g.lit, g.shades === undefined ? .06 : g.shades);
    }
  }
  const prewar = (pierC: string, pierS: Surface = 'stone'): GridStyle => ({ bay: 2.7, floor: 3.4, pier: 1.25, pierN: .32, pierC, pierS, spand: 1.5, spandN: .3, spandC: pierC, spandS: pierS });
  const decoGrid = (pierC: string, spandC: string): GridStyle => ({ bay: 2.4, floor: 3.6, pier: .55, pierN: .38, major: 2, majorN: .75, majorW: .95, pierC, pierS: 'stone', spand: 1.25, spandN: .1, spandC, spandS: 'metal' });
  const curtain = (glass: string, band: string): GridStyle => ({ bay: 1.55, floor: 3.9, pier: .14, pierN: .22, pierC: C.mullion, pierS: 'metal', spand: .95, spandN: .07, spandC: band, spandS: 'glass', voidC: glass, voidS: 'glass', shades: .09 });

  /** Punched sash windows in a brick wall, with stone lintels and sills, the odd air conditioner. */
  function punched(f: Face, u0: number, u1: number, y0: number, floors: number, fh: number, trim: string) {
    const s = seed(), nb = Math.max(2, Math.round((u1 - u0) / 3)), bw = (u1 - u0) / nb, centers: number[] = [];
    for (let i = 0; i < nb; i++) centers.push(u0 + (i + .5) * bw);
    for (let j = 0; j < floors; j++) {
      const ys = y0 + j * fh + .85, ye = ys + 1.85, hot = hash(s, j, 3) < .14;
      for (let i = 0; i < nb; i++) {
        const uc = centers[i], ww = 1.05;
        fpanel(f, uc - ww / 2, uc + ww / 2, ys, ye, .015, C.void, 'glass');
        fbox(f, uc - ww / 2, uc + ww / 2, ys + .88, ys + .97, 0, .05, '#2a2633', 'metal');
        fbox(f, uc - ww / 2 - .18, uc + ww / 2 + .18, ye, ye + .32, 0, .13, trim, 'stone');
        fbox(f, uc - ww / 2 - .1, uc + ww / 2 + .1, ys - .14, ys, 0, .17, trim, 'stone');
        cell(f, uc - ww / 2, uc + ww / 2, ys, ye, s, i, j, hot, 1.4, .14);
        if (hash(s, i, j + 40) < .08) fbox(f, uc - .36, uc + .36, ys + .02, ys + .5, 0, .6, '#8d8a96', 'metal');
      }
    }
    return centers;
  }

  /** Ground-floor shops: piers, a fascia, glass lit from inside or a roll-down gate, some awnings. */
  function shops(f: Face, u0: number, u1: number, h: number, frameC: string, frameS: Surface = 'stone', width = 7) {
    const s = seed(), n = Math.max(1, Math.round((u1 - u0) / width)), w = (u1 - u0) / n;
    for (let k = 0; k < n; k++) {
      const a = u0 + k * w, b = a + w, ga = a + .45, gb = k === n - 1 ? b - .45 : b;
      fbox(f, a, a + .45, 0, h, 0, .4, frameC, frameS);
      if (k === n - 1) fbox(f, b - .45, b, 0, h, 0, .4, frameC, frameS);
      fbox(f, ga, gb, h - 1.3, h, 0, .3, '#26232f', 'metal');
      fbox(f, ga, gb, 0, .55, 0, .12, frameC, frameS);
      const r = hash(s, k, 3);
      if (r < .62) {
        fpanel(f, ga + .1, gb - .1, .55, h - 1.4, .08, SHOP[k % 3], 'light');
        fbox(f, ga, gb, h - 2.2, h - 2.05, 0, .14, C.iron, 'metal');
        fbox(f, ga + 1.2, ga + 1.34, .55, h - 1.4, 0, .14, C.iron, 'metal');
      } else if (r < .8) {
        fpanel(f, ga + .1, gb - .1, .55, h - 1.4, .06, '#1c2235', 'glass');
        fbox(f, ga, gb, h - 2.2, h - 2.05, 0, .14, C.iron, 'metal');
      } else {
        fpanel(f, ga + .1, gb - .1, .55, h - 1.75, .06, '#59566a', 'metal');
        fbox(f, ga, gb, h - 1.75, h - 1.35, 0, .35, '#4a4858', 'metal');
      }
      if (hash(s, k, 5) < .4) fpanel(f, ga + .8, gb - .8, h - 1.05, h - .35, .31, hash(s, k, 6) < .15 ? LIT_COOL : '#e9b27e', 'light');
      if (r < .8 && hash(s, k, 8) < .5) ftilt(f, ga + .1, gb - .1, h - 1.75, 0, 1.75, .1, .38, AWNING[(k + s) % AWNING.length]);
    }
  }

  /** A projecting cornice: frieze, modillion brackets, bed mould and the crowning slab. */
  function cornice(f: Face, u0: number, u1: number, y: number, d: number, color: string, ext0 = false, ext1 = false, brackets = true, surface: Surface = 'stone') {
    const a = u0 - (ext0 ? d : 0), b = u1 + (ext1 ? d : 0);
    fbox(f, u0, u1, y - 2.1, y - 1.3, 0, .22, color, surface);
    fbox(f, a, b, y - .95, y - .75, 0, d * .8, C.limeD, surface);
    fbox(f, a, b, y - .75, y, 0, d, color, surface);
    if (brackets) for (let u = u0 + .7; u < u1 - .3; u += 1.6) fbox(f, u - .16, u + .16, y - 1.3, y - .95, .2, d * .72, color, surface);
  }
  const belt = (f: Face, u0: number, u1: number, y: number, d: number, color: string) => fbox(f, u0, u1, y - .3, y + .3, 0, d, color, 'stone');

  /** Tar roof, parapet on all four sides. */
  function roof(x0: number, x1: number, z0: number, z1: number, y: number, parC: string, h = 1.1, t = .35, ps: Surface = 'stone') {
    B(x0 + t, x1 - t, y, y + .12, z0 + t, z1 - t, C.tar, 'roof');
    B(x0, x1, y, y + h, z0, z0 + t, parC, ps); B(x0, x1, y, y + h, z1 - t, z1, parC, ps);
    B(x0, x0 + t, y, y + h, z0 + t, z1 - t, parC, ps); B(x1 - t, x1, y, y + h, z0 + t, z1 - t, parC, ps);
  }
  function bulkhead(x: number, z: number, w: number, d: number, h: number, y: number, color = C.bulkhead) {
    B(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, color, 'brick');
    B(x - w / 2 - .15, x + w / 2 + .15, y + h, y + h + .2, z - d / 2 - .15, z + d / 2 + .15, C.tar, 'roof');
  }
  function hvac(x: number, z: number, y: number) {
    B(x - 1.1, x + 1.1, y, y + 1.3, z - .7, z + .7, '#77758a', 'metal');
    kit.cylinder({ at: [x - .5, y + 1.42, z], size: [.9, .25, .9], color: C.iron, surface: 'metal' });
    kit.cylinder({ at: [x + .55, y + 1.42, z], size: [.9, .25, .9], color: C.iron, surface: 'metal' });
  }
  /** The rooftop water tank: steel legs and braces, a cedar tank bound with hoops, a conical cap. */
  function waterTower(x: number, y: number, z: number, s = 1) {
    const leg = 4.2 * s, r = 1.9 * s;
    for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) B(x + dx - .13, x + dx + .13, y, y + leg, z + dz - .13, z + dz + .13, C.iron, 'metal');
    for (const yy of [y + leg * .45, y + leg * .9]) {
      B(x - r, x + r, yy - .06, yy + .06, z - r - .06, z - r + .06, C.iron, 'metal'); B(x - r, x + r, yy - .06, yy + .06, z + r - .06, z + r + .06, C.iron, 'metal');
      B(x - r - .06, x - r + .06, yy - .06, yy + .06, z - r, z + r, C.iron, 'metal'); B(x + r - .06, x + r + .06, yy - .06, yy + .06, z - r, z + r, C.iron, 'metal');
    }
    const truss=face('z',z+r,1);
    for(const sign of [-1,1]){
      fbar(truss,x+sign*r,y+.12,x-sign*r,y+leg,.05,.13,.145,C.iron);
      fbar(face('x',x+sign*r,sign===1?1:-1),z-r,y+.12,z+r,y+leg,.05,.13,.145,C.iron);
    }
    B(x - r - .5, x + r + .5, y + leg, y + leg + .2, z - r - .5, z + r + .5, C.iron, 'metal');
    const t0 = y + leg + .2, th = 5.6 * s, d = 4.8 * s;
    kit.cylinder({ at: [x, t0 + th / 2, z], size: [d, th, d], color: C.wood, surface: 'plaster' });
    for (let k = 1; k <= 4; k++) kit.cylinder({ at: [x, t0 + th * k / 5, z], size: [d + .1, .1, d + .1], color: C.iron, surface: 'metal' });
    for(let i=0;i<24;i++){
      const a=PI*i/12;
      kit.box({at:[x+d*.495*Math.sin(a),t0+th*.5,z+d*.495*Math.cos(a)],size:[.072,th,.073],rotate:[0,a,0],color:'#311f31',surface:'metal'});
    }
    kit.cone({ at: [x, t0 + th + 1, z], size: [d + .5, 2, d + .5], color: '#3a3650', surface: 'roof' });
    kit.cylinder({ at: [x, t0 + th + 2.25, z], size: [.18, .5, .18], color: C.iron, surface: 'metal' });
    B(x - r - .45, x - r - .37, y + leg, t0 + th, z - .3, z - .22, C.iron, 'metal'); B(x - r - .45, x - r - .37, y + leg, t0 + th, z + .22, z + .3, C.iron, 'metal');
  }
  /** An iron fire escape: grated landings, railings and balusters, brackets, switchback stairs, the drop ladder. */
  function fireEscape(f: Face, u0: number, u1: number, levels: number[]) {
    const D = 1.25;
    levels.forEach((y, k) => {
      fbox(f, u0, u1, y - .08, y, 0, D, C.iron, 'metal');
      fbox(f, u0, u1, y, y + .12, D - .06, D, C.iron, 'metal');
      fbox(f, u0, u1, y + .94, y + 1.0, D - .06, D, C.iron, 'metal');
      fbox(f, u0, u0 + .05, y, y + 1, 0, D, C.iron, 'metal'); fbox(f, u1 - .05, u1, y, y + 1, 0, D, C.iron, 'metal');
      for (let u = u0 + .5; u < u1 - .2; u += .5) fbox(f, u - .02, u + .02, y, y + .94, D - .05, D - .01, C.iron, 'metal');
      ftilt(f, u0 + .3, u0 + .38, y - .45, 0, D * 1.05, .06, -.6, C.iron, 'metal');
      ftilt(f, u1 - .38, u1 - .3, y - .45, 0, D * 1.05, .06, -.6, C.iron, 'metal');
      const next = levels[k + 1];
      if (next !== undefined) {
        const L = k % 2 === 0, ua = L ? u0 + .4 : u1 - .4, ub = L ? u1 - 1.3 : u0 + 1.3;
        fbar(f, ua, y, ub, next, .78, .6, .1, C.iron);
        fbar(f, ua, y + .9, ub, next + .9, .48, .05, .05, C.iron);
      }
    });
    const y0 = levels[0], lu = u1 - 1.05;
    fbox(f, lu, lu + .05, y0 - 3.2, y0, .92, .97, C.iron, 'metal'); fbox(f, lu + .5, lu + .55, y0 - 3.2, y0, .92, .97, C.iron, 'metal');
    for (let y = y0 - 3; y < y0; y += .4) fbox(f, lu, lu + .55, y, y + .04, .92, .97, C.iron, 'metal');
  }

  // =====================================================================================
  // THE STREET
  // Avenue: kerbs at x = ±13.5, building lines at x = -20 (left) and +20.5 (right).
  // Cross streets: road z ∈ [-50, -40] (the walk line, z = -45) and z ∈ [-134, -124].
  // Blocks: A z ∈ [-36, 65], B z ∈ [-120, -54], C z ∈ [-180, -138].
  // =====================================================================================
  const AVE = 13.5, WL = -20, WR = 20.5;
  const BLOCKS: [number, number][] = [[-36, 65], [-120, -54], [-180, -138]];
  const CROSS: [number, number][] = [[-50, -40], [-134, -124]];
  const AVE_SW: [number, number][] = [[-40, 65], [-124, -50], [-180, -134]];

  B(-AVE, AVE, -.4, 0, -180, 65, C.asphalt, 'flat');
  for (const [z0, z1] of CROSS) { B(-110, -AVE, -.4, 0, z0, z1, C.asphalt, 'flat'); B(AVE, 110, -.4, 0, z0, z1, C.asphalt, 'flat'); }
  // the lots behind the building lines (rear yards show between back buildings)
  for (const [z0, z1] of BLOCKS) { B(-110, WL, -.4, .1, z0, z1, '#3d3946', 'flat'); B(WR, 110, -.4, .1, z0, z1, '#3d3946', 'flat'); }
  // avenue sidewalks, the left one in A opened for the subway stair (x -17.6…-15.6, z -33…-26.5)
  const SUB = { x0: -17.6, x1: -15.6, z0: -33, z1: -26.5 };
  for (const [z0, z1] of AVE_SW) {
    if (z1 === 65) {
      B(WL, SUB.x0, -.4, .15, z0, z1, C.sidewalk, 'stone'); B(SUB.x1, -AVE, -.4, .15, z0, z1, C.sidewalk, 'stone');
      B(SUB.x0, SUB.x1, -.4, .15, z0, SUB.z0, C.sidewalk, 'stone'); B(SUB.x0, SUB.x1, -.4, .15, SUB.z1, z1, C.sidewalk, 'stone');
    } else B(WL, -AVE, -.4, .15, z0, z1, C.sidewalk, 'stone');
    B(AVE, WR, -.4, .15, z0, z1, C.sidewalk, 'stone');
    B(-AVE - .3, -AVE, -.2, .17, z0, z1, C.curb, 'stone'); B(AVE, AVE + .3, -.2, .17, z0, z1, C.curb, 'stone');
  }
  // cross-street sidewalks, in front of the block fronts
  for (const [z0, z1] of CROSS) for (const [a, b] of [[-110, WL], [WR, 110]]) {
    B(a, b, -.4, .15, z0 - 4, z0, C.sidewalk, 'stone'); B(a, b, -.4, .15, z1, z1 + 4, C.sidewalk, 'stone');
    B(a, b, -.2, .17, z0 - .3, z0, C.curb, 'stone'); B(a, b, -.2, .17, z1, z1 + .3, C.curb, 'stone');
  }
  // lane paint: parking | bike lane | five travel lanes | bus lane | parking. Traffic runs downtown (-Z).
  const PAINT_Y = .012;
  for (const [z0, z1] of BLOCKS.map(([a, b]): [number, number] => [Math.max(-180, a - 4), b === 65 ? 65 : b + 4])) {
    flat(-11, -9, z0, z1, PAINT_Y, C.bikeLane); flat(7, 10.5, z0, z1, PAINT_Y, C.busLane);
    flat(-11.07, -10.93, z0, z1, PAINT_Y * 1.5, C.paint); flat(-9.07, -8.93, z0, z1, PAINT_Y * 1.5, C.paint); flat(6.93, 7.07, z0, z1, PAINT_Y * 1.5, C.paint);
    for (const lx of [-5.8, -2.6, .6, 3.8]) for (let z = z1 - 2; z - 3 > z0 + 1; z -= 12) flat(lx - .07, lx + .07, z - 3, z, PAINT_Y * 1.5, C.paint);
  }
  // crosswalks (zebra), stop bars
  for (const [z0, z1] of CROSS) {
    for (const [c0, c1] of [[z1, z1 + 4], [z0 - 4, z0]]) for (let x = -AVE + .6; x < AVE - .3; x += 1.25) flat(x, x + .6, c0 + .3, c1 - .3, PAINT_Y * 1.5, C.paint);
    for (const cx of [-17.5, 15]) for (let z = z0 + .5; z < z1 - .3; z += 1.25) flat(cx, cx + 3, z, z + .6, PAINT_Y * 1.5, C.paint);
    flat(-AVE + .3, AVE - .3, z1 + 4.4, z1 + 4.9, PAINT_Y * 1.5, C.paint);
  }
  // the subway stair down from the corner: steps, tiled well, railings, the two green globes, a glow below
  {
    const { x0, x1, z0, z1 } = SUB;
    // entered from the +Z end, going down toward the corner, so the lens behind looks down it to the glow
    for (let k = 0; k < 12; k++) B(x0, x1, -4, .15 - (k + 1) * .3, z1 - (k + 1) * .52, z1 - k * .52, '#55525f', 'stone');
    B(x0 - .2, x0, -4, .15, z0, z1, '#7b7a87', 'stone'); B(x1, x1 + .2, -4, .15, z0, z1, '#7b7a87', 'stone'); B(x0 - .2, x1 + .2, -4, .15, z0 - .2, z0, '#7b7a87', 'stone');
    kit.panel({ at: [(x0 + x1) / 2, -2.6, z0 + .02], size: [x1 - x0, 2.6, 0], color: '#d9a674', surface: 'light' });
    for (const x of [x0 - .1, x1 + .1]) {
      B(x - .04, x + .04, 1.0, 1.08, z0, z1, C.iron, 'metal');
      for (let z = z0; z <= z1 + .01; z += 1.08) B(x - .04, x + .04, .15, 1.04, z - .04, z + .04, C.iron, 'metal');
    }
    B(x0 - .1, x1 + .1, 1.0, 1.08, z0 - .14, z0 - .06, C.iron, 'metal');
    for (const x of [x0 - .1, x1 + .1]) {
      kit.cylinder({ at: [x, 1.25, z1 + .05], size: [.12, 2.2, .12], color: '#2f4a3c', surface: 'metal' });
      kit.cylinder({ at: [x, 2.55, z1 + .05], size: [.42, .42, .42], color: '#a6e0b8', surface: 'light' });
    }
    B(x0 - .05, x1 + .05, 1.6, 1.95, z1 + .03, z1 + .09, '#23382f', 'metal');
  }
  // Con Ed steam stack on the walk line (the little David stops at it), and a manhole work site
  for (let k = 0; k < 6; k++) kit.cylinder({ at: [-31, .2 + k * .4, -45], size: [.95, .4, .95], color: k % 2 ? '#d8d2cc' : '#d0703a', surface: 'plaster' });
  kit.cylinder({ at: [-31, 2.45, -45], size: [1.05, .1, 1.05], color: C.iron, surface: 'metal' });
  kit.cylinder({ at: [30, .02, -45], size: [.85, .05, .85], color: C.iron, surface: 'metal' });
  for (const [dx, dz, ry] of [[0, -1.2, 0], [0, 1.2, 0], [-1.2, 0, PI / 2], [1.2, 0, PI / 2]]) {
    kit.box({ at: [30 + dx, .9, -45 + dz], size: [1.6, .22, .06], color: '#d0703a', surface: 'plaster', rotate: [0, ry, 0] });
    kit.box({ at: [30 + dx, .55, -45 + dz], size: [1.6, .16, .06], color: '#d8d2cc', surface: 'plaster', rotate: [0, ry, 0] });
    for (const s of [-.7, .7]) kit.box({ at: [30 + dx + (ry ? 0 : s), .5, -45 + dz + (ry ? s : 0)], size: [.06, 1, .06], color: '#3b3a48', surface: 'metal' });
  }
  for (const [x, z] of [[28.4, -43.6], [31.7, -46.6]]) kit.cone({ at: [x, .36, z], size: [.36, .72, .36], color: '#d0703a', surface: 'plaster' });

  // street lamps (cobra heads on the kerb), hydrants, a mailbox, traffic signals at the walk-line intersection
  function lamp(x: number, z: number) {
    const s = x < 0 ? 1 : -1;
    kit.cylinder({ at: [x, .75, z], size: [.42, 1.2, .42], color: '#2b2d3b', surface: 'metal' });
    kit.cylinder({ at: [x, 4.8, z], size: [.2, 9.2, .2], color: '#2b2d3b', surface: 'metal' });
    B(Math.min(x, x + s * 2.4), Math.max(x, x + s * 2.4), 9.05, 9.2, z - .08, z + .08, '#2b2d3b', 'metal');
    B(x + s * 2.1, x + s * 3.2, 8.95, 9.25, z - .24, z + .24, '#3b3d4d', 'metal');
    B(x + s * 2.2, x + s * 3.1, 8.9, 8.95, z - .18, z + .18, '#ffd9a8', 'light');
  }
  for (const z of [55, 25, -5, -29.5, -62, -92, -117, -146, -172]) lamp(-AVE - .55, z);
  for (const z of [42, 10, -22, -58, -86, -112, -150, -176]) lamp(AVE + .55, z);
  for (const [x, z] of [[-14.2, -37.6], [14.3, -57], [-14.3, 31], [14.3, 4]]) {
    kit.cylinder({ at: [x, .5, z], size: [.32, .7, .32], color: '#7c3a3c', surface: 'metal' });
    kit.cylinder({ at: [x, .9, z], size: [.24, .14, .24], color: '#7c3a3c', surface: 'metal' });
  }
  B(14.6, 15.2, .15, 1.35, -33.4, -32.8, '#2c4677', 'metal');
  function signal(x: number, z: number, toX: number) {
    kit.cylinder({ at: [x, 3.6, z], size: [.26, 7.2, .26], color: '#34364a', surface: 'metal' });
    B(Math.min(x, toX), Math.max(x, toX), 6.9, 7.08, z - .08, z + .08, '#34364a', 'metal');
    for (const sx of [toX + (x - toX) * .15, toX + (x - toX) * .55]) {
      B(sx - .2, sx + .2, 5.9, 6.95, z - .18, z + .18, '#1e2030', 'metal');
      kit.panel({ at: [sx, 6.1, z + .19], size: [.22, .22, 0], color: '#8fe0b2', surface: 'light' });
    }
    B(x - .18, x + .18, 2.6, 3.1, z + .14, z + .4, '#1e2030', 'metal');
    kit.panel({ at: [x, 2.85, z + .41], size: [.2, .2, 0], color: '#f2a46e', surface: 'light' });
  }
  signal(14.4, -52.6, 1.5); signal(-14.4, -52.6, -6.5);

  // traffic: cabs and cars running downtown, a bus in its lane, a box truck, parked cars on both kerbs
  type Kind = 'taxi' | 'sedan' | 'suv' | 'bus' | 'truck';
  function vehicle(x: number, z: number, kind: Kind, heading: Axis = 'z', tint = 0) {
    // The queue waits at the light while a cab runs through the open block.
    // Distance is a function of scroll, so reverse scrubbing retraces every tire.
    const travel:XYZ=heading==='z' && z<=-60 && z>-142 && Math.abs(x)<10
      ? [0,0,kind==='bus'?-16:-23] : [0,0,0];
    const P = (a: number, al: number): [number, number] => (heading === 'z' ? [x + a, z - al] : [x - al, z - a]);
    const part = (a: number, al: number, y: number, wa: number, h: number, wl: number, color: string, surface: Surface = 'metal') => {
      const [px, pz] = P(a, al);
      kit.box({ travel, at: [px, y, pz], size: heading === 'z' ? [wa, h, wl] : [wl, h, wa], color, surface });
    };
    const wheel = (a: number, al: number, d: number) => {
      const [px, pz] = P(a, al);
      kit.cylinder({ travel, at: [px, d / 2, pz], size: [d, .26, d], color: '#15161f', surface: 'metal', rotate: heading === 'z' ? [0, 0, PI / 2] : [PI / 2, 0, 0] });
    };
    part(0,0,.026,kind==='bus'?2.82:2,.016,kind==='bus'?12.55:5.12,'#0c0e22','flat');
    if (kind === 'bus') {
      part(0, 0, 1.85, 2.6, 2.9, 12.2, '#c9c6d3'); part(0, 0, .95, 2.62, .5, 12.22, '#3a5a9a');
      part(0, .2, 2.2, 2.64, 1.05, 11.2, C.carGlass, 'glass'); part(0, -1.5, 3.45, 1.8, .4, 4, '#9c99a8');
      for (const a of [-.95, .95]) part(a, -6.1, 1.0, .35, .2, .04, '#e0533f', 'light');
      for (const [a, al] of [[-1.15, 4], [1.15, 4], [-1.15, -3.6], [1.15, -3.6]]) wheel(a, al, 1.0);
      return;
    }
    if (kind === 'truck') {
      part(0, 2.9, 1.35, 2.2, 1.9, 2.0, '#d7d2dc'); part(0, 3.3, 1.75, 2.22, .7, .9, C.carGlass, 'glass');
      part(0, -1.0, 2.05, 2.45, 3.0, 5.8, '#bdb7c7'); part(0, -1.0, 1.0, 2.47, .3, 5.82, '#6e3a3c');
      for (const a of [-.95, .95]) part(a, -3.92, .9, .3, .15, .04, '#e0533f', 'light');
      for (const [a, al] of [[-1.05, 3], [1.05, 3], [-1.05, -2.6], [1.05, -2.6]]) wheel(a, al, .9);
      return;
    }
    const L = kind === 'suv' ? 4.9 : 4.8, W = kind === 'suv' ? 1.95 : 1.84, body = kind === 'taxi' ? C.taxi : CARS[tint % CARS.length];
    const top = kind === 'suv' ? 1.25 : 1.0;
    part(0, 0, .35 + (top - .35) / 2, W, top - .35, L, body);
    part(0, -.15, top + .24, W - .18, .48, kind === 'suv' ? 3.3 : 2.5, C.carGlass, 'glass');
    part(0, -.15, top + .5, W - .26, .07, kind === 'suv' ? 3.1 : 2.2, body);
    if (kind === 'taxi') {
      part(0, -.1, top + .67, .95, .26, .28, '#f4e2b8', 'light');
      part(0, -2.39, .61, .54,.22,.06,'#ffab32','light');
      part(0,-2.4,.92,1.75,.16,.07,'#f9ac10','flat');
      for(const s of [-1,1])part(s*.92,0,.78,.045,.17,3.6,'#eca40f','flat');
    }
    for (const a of [-.68, .68]) { part(a, -L / 2, .8, .32, .13, .04, '#e0533f', 'light'); part(a, L / 2, .72, .3, .12, .04, '#fff0d0', 'light'); }
    for (const [a, al] of [[-.88, 1.5], [.88, 1.5], [-.88, -1.45], [.88, -1.45]]) wheel(a, al, .66);
  }
  const LANE = [-7.4, -4.2, -1.0, 2.2, 5.4], BUS = 8.75;
  const moving: [number, number, Kind][] = [
    [1, 38, 'taxi'], [3, 24, 'taxi'], [2, 13, 'sedan'], [4, 3, 'taxi'], [0, -9, 'taxi'], [3, -19, 'suv'],
    [2, -31.6, 'taxi'], [1, -32.2, 'taxi'], [4, -31, 'truck'], [0, -32.4, 'sedan'], [3, -32, 'taxi'], [2, -24.5, 'sedan'],
    [0,-57,'sedan'], [4,-59,'taxi'], [2,-66,'taxi'], [3,-62,'suv'], [1, -68, 'taxi'], [3, -82, 'sedan'], [2, -101, 'taxi'], [0, -112, 'taxi'], [4, -150, 'taxi'], [0, -161, 'suv'], [3, -174, 'taxi'], [1, -142, 'taxi'],
  ];
  moving.forEach(([lane, z, kind], i) => vehicle(LANE[lane], z, kind, 'z', i));
  vehicle(BUS, -12, 'bus'); vehicle(BUS, -96, 'bus');
  [50, 44, 18, 12, -2, -18, -60, -66, -96, -160].forEach((z, i) => vehicle(-12.25, z, i % 4 === 2 ? 'taxi' : i % 3 ? 'sedan' : 'suv', 'z', i + 3));
  [55, 48.5, -64, -70.5, -108, -146].forEach((z, i) => vehicle(12.05, z, i % 3 === 1 ? 'suv' : 'sedan', 'z', i + 1));
  vehicle(56, -46.4, 'taxi', 'x'); vehicle(-58, -48.8, 'sedan', 'x', 2); vehicle(-66, -48.8, 'suv', 'x', 4); vehicle(70, -48.8, 'sedan', 'x', 5);
  vehicle(-40, -128.5, 'taxi', 'x'); vehicle(44, -130.5, 'sedan', 'x', 1);

  // =====================================================================================
  // LEFT WALL (facing +X). Far to near: 277 Fifth beyond; L5 loft; L4 Textile Building (turns the
  // corner onto the cross street); the cross street; L3 tenements; L2 the Deco tower; L1 prewar.
  // =====================================================================================
  const AL = face('x', WL, 1);

  // L1 · prewar apartment house, brick over a limestone base, heavy cornice, water tower, door canopy
  {
    const z0 = 30, z1 = 65, top = 61;
    B(-48, WL, 0, 54, z0, z1, C.brick, 'brick'); B(-48, WL, 54, top, z0, z1, C.lime, 'stone');
    grid(AL, z0, z1, 0, 7.4, { ...prewar(C.lime), bay: 3.5, floor: 3.7, spand: 1.6, lit: 1.6 });
    belt(AL, z0, z1, 7.6, .55, C.lime);
    grid(AL, z0, z1, 7.9, 47, prewar(C.brick, 'brick'));
    belt(AL, z0, z1, 47.2, .45, C.lime);
    grid(AL, z0, z1, 47.5, 54, prewar(C.brick, 'brick'));
    grid(AL, z0, z1, 54.2, top - 2.2, { ...prewar(C.lime), pier: 1.0, floor: 2.4 });
    cornice(AL, z0, z1, top, 1.6, C.limeD, true, false);
    roof(-48, WL, z0, z1, top, C.lime);
    waterTower(-38, top + .12, 52); bulkhead(-42, 38, 6, 5, 3.6, top + .12); hvac(-28, 42, top + .12);
    // the canopy from the door to the kerb, on two poles
    B(WL, -14.3, 3.05, 3.35, 45.8, 48.4, '#2b3354', 'plaster');
    for (const z of [46, 48.2]) kit.cylinder({ at: [-14.5, 1.6, z], size: [.09, 3, .09], color: '#a49a78', surface: 'metal' });
    fpanel(AL, 46.2, 48, .2, 2.9, .05, '#e8b882', 'light');
  }

  // L2 · the Deco tower: a street-wall base, three setbacks, a stepped crown with lit slots and a spire
  {
    const g = decoGrid(C.decoPier, C.decoSpand);
    B(-52, WL, 0, 38, -8, 30, C.deco, 'stone');
    shops(AL, -8, 6, 6.4, C.decoPier); shops(AL, 16, 30, 6.4, C.decoPier);
    // the lobby portal: a tall recessed opening, lit inside, a stepped bronze frame
    fbox(AL, 6, 7.4, 0, 9.4, 0, .95, C.decoPier, 'stone'); fbox(AL, 14.6, 16, 0, 9.4, 0, .95, C.decoPier, 'stone');
    fbox(AL, 7.4, 14.6, 7.4, 9.4, 0, .5, C.decoSpand, 'metal'); fpanel(AL, 7.4, 14.6, .15, 7.4, .03, '#f0c79a', 'light');
    for (const u of [9.8, 12.2]) fbox(AL, u - .08, u + .08, .15, 7.4, 0, .2, C.bronze, 'metal');
    for (let k = 0; k < 3; k++) fbox(AL, 6.9 + k * .35, 15.1 - k * .35, 7.4 + k * .35, 7.7 + k * .35, .5, .9 + k * .15, C.bronze, 'metal');
    grid(AL, -8, 30, 6.4, 36, g);
    fbox(AL, -8, 30, 36, 38, 0, .4, C.decoPier, 'stone');
    const tiers: [number, number, number, number, number, number][] = [
      [-52, -25, -5, 27, 38, 70], [-50, -30, -2, 24, 70, 100], [-46, -34, 2, 20, 100, 128],
    ];
    for (const [x0, x1, z0, z1, y0, y1] of tiers) {
      B(x0, x1, y0, y1, z0, z1, C.deco, 'stone');
      grid(face('x', x1, 1), z0, z1, y0 + .6, y1 - 1.8, g);
      grid(face('z', z1, 1), x0, x1, y0 + .6, y1 - 1.8, g);
      fbox(face('x', x1, 1), z0, z1, y1 - 1.8, y1, 0, .45, C.decoPier, 'stone');
      fbox(face('z', z1, 1), x0, x1, y1 - 1.8, y1, 0, .45, C.decoPier, 'stone');
    }
    roof(-52, WL, -8, 30, 38, C.decoPier, 1.3); roof(-52, -25, -5, 27, 70, C.decoPier, 1.3); roof(-50, -30, -2, 24, 100, C.decoPier, 1.3);
    // stepped corner finials on each terrace
    for (const [x, y, z] of [[-20.7, 38, 29.3], [-20.7, 38, -7.3], [-25.7, 70, 26.3], [-25.7, 70, -4.3], [-30.7, 100, 23.3], [-30.7, 100, -1.3]] as XYZ[]) {
      B(x - .7, x + .7, y + 1.3, y + 3.2, z - .7, z + .7, C.decoPier, 'stone'); B(x - .4, x + .4, y + 3.2, y + 4.4, z - .4, z + .4, C.decoPier, 'stone');
    }
    hvac(-40, 30 - 4, 38.1); hvac(-45, 0, 70.1); bulkhead(-46, 20, 5, 4, 3, 100.1);
    // the crown
    B(-44, -36, 128, 136, 4, 18, C.decoPier, 'stone'); B(-42.5, -37.5, 136, 143, 7, 15, C.decoPier, 'stone');
    for (const [x0, x1, z0, z1, y0, y1] of [[-44, -36, 4, 18, 128, 136], [-42.5, -37.5, 7, 15, 136, 143]]) {
      const fxf = face('x', x1, 1), fzf = face('z', z1, 1), n = Math.round((z1 - z0) / 1.6);
      for (let k = 1; k < n; k++) { const u = z0 + k * (z1 - z0) / n; fpanel(fxf, u - .22, u + .22, y0 + 1.2, y1 - 1, .02, '#ffcf96', 'light'); }
      const m = Math.round((x1 - x0) / 1.6);
      for (let k = 1; k < m; k++) { const u = x0 + k * (x1 - x0) / m; fpanel(fzf, u - .22, u + .22, y0 + 1.2, y1 - 1, .02, '#ffcf96', 'light'); }
      for (let k = 0; k <= n; k++) { const u = z0 + k * (z1 - z0) / n; fbox(fxf, u - .2, u + .2, y0, y1 + .6, 0, .3, C.decoPier, 'stone'); }
      for (let k = 0; k <= m; k++) { const u = x0 + k * (x1 - x0) / m; fbox(fzf, u - .2, u + .2, y0, y1 + .6, 0, .3, C.decoPier, 'stone'); }
    }
    kit.cone({ at: [-40, 150, 11], size: [1.6, 14, 1.6], color: C.steel, surface: 'metal' });
  }

  // L3 · three walk-up tenements by the corner: shops, sash windows, fire escapes, bracketed cornices
  {
    const rows: [number, number, number, string, string, boolean][] = [
      [-36, -26, 5, C.brickD, C.limeW, true], [-26, -17, 4, C.brickTan, C.lime, false], [-17, -8, 5, C.brick, C.limeW, true],
    ];
    for (const [z0, z1, floors, col, trim, escape] of rows) {
      const h = 4.2 + floors * 3.2;
      B(-35, WL, 0, h, z0, z1, col, 'brick');
      shops(AL, z0, z1, 4.2, '#3c3446', 'metal', 5);
      const centers = punched(AL, z0 + .2, z1 - .2, 4.2, floors, 3.2, trim);
      cornice(AL, z0, z1, h + 2.1, 1.1, C.limeD, z0 === -36, false, true, 'metal');
      roof(-35, WL, z0, z1, h + .2, col, .8);
      if (escape) {
        const levels: number[] = []; for (let j = 1; j < floors; j++) levels.push(4.2 + j * 3.2);
        fireEscape(AL, centers[0] - .85, centers[1] + .85, levels);
      }
    }
    waterTower(-24.6, 4.2 + 5 * 3.2 + .32, -31, 1.17); bulkhead(-30, -21, 3, 3, 2.6, 17.1);
    // rear extensions and a garage in the yards behind them
    B(-52, -38, 0, 4.5, -34, -22, '#544a58', 'brick'); B(-50, -40, 0, 7.5, -20, -10, '#5b4a50', 'brick');
  }

  // 295 Fifth: a complete block of warm industrial brick between 30th and 31st.
  // The arched penthouse echoes the original storefronts below. All ribs are solid,
  // so the reveal, glazing and shadow separate when the camera drops past the eaves.
  {
    const AZ = face('z', -54, 1), clay='#946053', limestone='#d8b899', frame='#302335';
    B(-59,-20,0,74,-120,-54,clay,'brick');
    const arch=(f:Face,u:number,spring:number,r:number,n:number,thick:number,color:string)=>{
      for(let i=0;i<12;i++){
        const a=i*PI/12,b=(i+1)*PI/12;
        fbar(f,u+Math.cos(a)*r,spring+Math.sin(a)*r,u+Math.cos(b)*r,spring+Math.sin(b)*r,n,.34,thick,color,'stone');
      }
    };
    for(const [f,a,b,count] of [[AL,-120,-54,11],[AZ,-59,-20,7]] as [Face,number,number,number][]){
      const w=(b-a)/count;
      for(let i=0;i<count;i++){
        const u=a+(i+.5)*w,r=w*.396;
        // Semi-circular fanlights under a layered, recessed stone reveal.
        fpanel(f,u-r,u+r,.3,6,.13,'#ffc48e','light');
        kit.cylinder({at:at3(f,u,6,.14),size:[2*r,.1,2*r],rotate:f.axis==='x'?[0,0,PI/2]:[PI/2,0,0],color:'#e79960',surface:'light'});
        arch(f,u,6,r,.35,.49,limestone);
        arch(f,u,6,r-.26,.37,.105,frame);
        for(const k of [-1,1]){
          fbox(f,u+k*r-.25,u+k*r+.25,0,6,.16,.55,limestone);
          fbox(f,u+k*r*.45-.08,u+k*r*.45+.08,.2,6+r*.8,.19,.43,frame,'metal');
        }
        for(const h of [3.45,5.8])fbox(f,u-r,u+r,h,h+.17,.18,.47,frame,'metal');
        fbox(f,u-.19,u+.19,6+r-.3,6+r+.37,.42,.74,limestone);
      }
      belt(f,a,b,9.2,.8,limestone);
      grid(f,a,b,9.5,14.3,{...prewar(limestone),bay:w/2,floor:4.8,pier:.85,spand:1.05});
      belt(f,a,b,14.5,.6,limestone);
      grid(f,a,b,14.8,65.8,{...prewar(clay,'brick'),bay:w/2,floor:3.4,pier:.78,major:2,majorW:1.08,majorN:.54,spand:1.02,lit:1.28});
      for(let j=0;j<15;j++){
        const y=15.32+3.4*j;
        fbox(f,a,b,y-.11,y,0,.38,'#aa826c');
        fbox(f,a,b,y+.99,y+1.09,.08,.15,frame,'metal');
      }
      belt(f,a,b,66.1,.75,limestone);
      grid(f,a,b,66.4,72.6,{...prewar(clay,'brick'),bay:w/2,floor:3.1,pier:.86,spand:.85});
      cornice(f,a,b,74,1.34,limestone,false,true,true);
      for(let i=0;i<=count;i++){
        const u=a+i*w;
        fbox(f,u-.37,u+.37,65.8,74,.25,.66,limestone);
        fbox(f,u-.5,u+.5,71.7,72.3,.35,.92,limestone);
      }
      // Set back two storeys of bronze-ribbed glass behind a planted terrace.
      const loft=face(f.axis,f.at-4,1),step=(b-a-8)/(count-1);
      for(let i=0;i<count-1;i++){
        const u=a+4+(i+.5)*step,r=step*.48;
        fpanel(loft,u-r,u+r,74.2,81,.06,C.glass,'glass');
        // Fill the top half of each arch with strips cut to the reveal.
        for(let j=0;j<12;j++){
          const x0=r*(j/6-1),x1=x0+r/6;
          const rise=Math.sqrt(Math.max(0,r*r-((x0+x1)/2)**2));
          fpanel(loft,u+x0,u+x1,80.99,81+rise,.06,C.glass,'glass');
        }
        arch(loft,u,81,r,.19,.36,'#b48262');
        for(const k of [-1,-.33,.33,1]) fbox(loft,u+k*r-.09,u+k*r+.09,74,81+(Math.abs(k)<.5?r*.86:0),.08,.34,C.bronze,'metal');
        fbox(loft,u-r,u+r,78,78.3,.1,.29,C.bronze,'metal');
        if(f===AL){
          // The barrel shells are open below the spring line, not a row of pipes.
          for(let j=0;j<12;j++){
            const phi=PI*(j+.5)/12;
            kit.box({at:[-39.45,81+r*Math.sin(phi),u+r*Math.cos(phi)],size:[25.1,.14,r*.267],
              rotate:[phi-PI/2,0,0],color:'#986957',surface:'metal'});
          }
          if(i%3===0)fpanel(loft,u-r*.92,u+r*.92,74.2,77.96,.08,'#ffa866','light');
        }
        if(i%2===0){
          fbox(f,u-2,u+2,74,75,-2.4,-1.3,C.iron,'metal');
          for(let j=-1;j<=1;j++)kit.orb?.({at:at3(f,u+j,75.5,-1.9),size:[1.6,1.45+j*.37,1.4],color:'#486056',surface:'plaster'});
        }
      }
    }
    roof(-59,-20,-120,-54,74,limestone,.85);
    B(-55,-24,74,81,-116,-58,C.glass,'glass');
    // North bay returns over the 31st Street terrace.
    for(let k=0;k<6;k++){
      const u=-55+(k+.5)*31/6;
      for(let j=0;j<12;j++){
        const phi=PI*(j+.5)/12;
        kit.box({at:[u+2.48*Math.cos(phi),81+2.48*Math.sin(phi),-60.54],size:[.66,.13,5.14],
          rotate:[0,0,phi-PI/2],color:'#a97964',surface:'metal'});
      }
      if(k===2||k===4)fpanel(face('z',-58,1),u-2.3,u+2.3,78.33,80.86,.08,'#ea976a','light');
    }
    // Bronze storefront canopy and mullions, not an extra text card.
    B(-32,-21,3.78,4.13,-54,-51.8,'#332737','metal');
    B(-32,-21,3.71,3.78,-52.1,-51.8,'#ffcc8b','light');
    for(const x of [-31,-27,-23])kit.box({at:[x,5,-52.86],size:[.055,2.95,.055],rotate:[-.81,0,0],color:C.bronze,surface:'metal'});
    // Bronze medallion and the needle of the flagpole over the Fifth Avenue doors.
    kit.cylinder({at:[-19.23,5.5,-87],size:[1.6,.21,1.6],color:'#ffbe63',surface:'light',rotate:[0,0,PI/2]});
    kit.cylinder({at:[-16,12.5,-87],size:[.12,10,.12],color:C.steel,surface:'metal',rotate:[0,0,-.86]});
  }

  // L5 · brick loft at the far end, its front on the second cross street
  {
    const z0 = -180, z1 = -138, top = 5 + 11 * 3.5;
    const AZ = face('z', z1, 1);
    B(-48, WL, 0, top, z0, z1, C.brickBuff, 'brick');
    shops(AL, z0, z1, 5, C.limeD); shops(AZ, -48, WL, 5, C.limeD);
    grid(AL, z0, z1, 5.4, top - 2, { ...prewar(C.brickBuff, 'brick'), floor: 3.5 });
    grid(AZ, -48, WL, 5.4, top - 2, { ...prewar(C.brickBuff, 'brick'), floor: 3.5 });
    cornice(AL, z0, z1, top, 1.4, C.limeD, false, true); cornice(AZ, -48, WL, top, 1.4, C.limeD, false, true);
    roof(-48, WL, z0, z1, top, C.brickBuff); waterTower(-34, top + .12, -160); hvac(-40, -150, top + .12);
  }

  // =====================================================================================
  // RIGHT WALL (facing -X). Near to far: R1 glass tower on pilotis; R2 the notch (a two-storey
  // taxpayer with a rooftop billboard) exposing R3's party wall; R3 the prewar wedding cake; the cross
  // street; R4a brick loft with the fire escape on the walk line; R4b lofts;
  // 262 Fifth beyond.
  // =====================================================================================
  const AR = face('x', WR, -1);

  // R1 · curtain-wall tower lifted on a colonnade over a glass lobby
  {
    const z0 = 16, z1 = 65, x1 = 50, top = 168;
    B(WR, x1, 8, top - 6, z0, z1, C.glass, 'glass');
    B(26, 48, 0, 8, z0 + 2, z1 - 2, C.glass, 'glass');
    kit.panel({ at: [25.98, 3.9, (z0 + z1) / 2], size: [z1 - z0 - 4, 7.4, 0], color: '#e9c08f', surface: 'light', rotate: [0, -PI / 2, 0] });
    for (let z = z0 + 1; z <= z1 - 1; z += 7) B(WR + .4, WR + 1.4, 0, 8, z - .5, z + .5, C.mullion, 'metal');
    fbox(AR, z0, z1, 7.2, 8.4, 0, .4, C.mullion, 'metal');
    const g = curtain(C.glass, C.glassBand), nf = Math.round((top - 6 - 8.4) / 3.9);
    grid(AR, z0, z1, 8.4, top - 6, g);
    for (let j = 13; j < nf; j += 14) { const y = 8.4 + j * (top - 6 - 8.4) / nf; fbox(AR, z0, z1, y, y + 3.9, 0, .16, C.louver, 'metal'); for (let k = 1; k < 4; k++) fbox(AR, z0, z1, y + k * .95, y + k * .95 + .1, 0, .36, C.mullion, 'metal'); }
    B(WR + 1.2, x1 - 1.2, top - 6, top, z0 + 1.2, z1 - 1.2, C.louver, 'metal');
    for (let z = z0 + 2; z < z1 - 1.5; z += 1.2) fbox(face('x', WR + 1.2, -1), z - .08, z + .08, top - 6, top - .3, 0, .25, C.mullion, 'metal');
    roof(WR + 1.2, x1 - 1.2, z0 + 1.2, z1 - 1.2, top, C.mullion, .9);
    B(30, 34, top + .1, top + 2.6, 30, 36, C.metal, 'metal'); B(31.6, 32.4, top + 2.6, top + 3.0, 26, 40, C.metal, 'metal');
  }

  // R2 · the notch: a two-storey taxpayer, shops below, a billboard on a steel frame above
  {
    const z0 = -4, z1 = 16, x1 = 48, top = 9;
    B(WR, x1, 0, top, z0, z1, C.plaster, 'plaster');
    shops(AR, z0, z1, 5.4, C.limeD);
    grid(AR, z0, z1, 5.6, top - .9, { ...prewar(C.plaster, 'plaster'), bay: 3.3, floor: 3, lit: 2 });
    cornice(AR, z0, z1, top + .4, .8, C.limeD, false, false, false);
    roof(WR, x1, z0, z1, top, C.plaster, .9);
    const bz = 4, BF = face('z', bz + .2, 1);
    for (const x of [29.5, 36, 42.5]) B(x - .15, x + .15, top, top + 13.4, bz - .15, bz + .15, C.iron, 'metal');
    for (const [a, b] of [[29.5, 36], [36, 42.5]]) { fbar(BF, a, top + .3, b, top + 4.2, -.35, .1, .1, C.iron); fbar(BF, b, top + .3, a, top + 4.2, -.35, .1, .1, C.iron); }
    B(28, 44, top + 4.3, top + 4.45, bz + .2, bz + 1.4, C.iron, 'metal');
    B(28, 44, top + 4.6, top + 12.4, bz - .1, bz + .2, '#2f3552', 'metal');
    fpanel(BF, 28.3, 43.7, top + 4.9, top + 12.1, .01, '#3d3350', 'flat');
    fpanel(BF, 28.3, 35, top + 4.9, top + 12.1, .02, '#b98f6a', 'flat');
    for (const [a, b, y] of [[30, 34.2, 10.4], [30, 33.2, 9.2], [36.5, 42.6, 11.2], [36.5, 41.2, 9.9], [36.5, 42, 8.7]]) fpanel(BF, a, b, top + y - .35, top + y + .35, .03, '#e6dccf', 'flat');
    for (let x = 29.5; x < 43.5; x += 2.8) { B(x - .05, x + .05, top + 12.4, top + 13.3, bz + .2, bz + .9, C.iron, 'metal'); B(x - .25, x + .25, top + 12.95, top + 13.1, bz + .75, bz + 1.05, '#ffe0b0', 'light'); }
  }

  // R3 · prewar "wedding cake": brick over limestone, two setbacks, a copper-capped cupola. Its +Z
  // party wall stands exposed over the notch: blank brick, a ghost sign, the stain of a gone roof.
  {
    const z0 = -36, z1 = -4, x1 = 52;
    B(WR, x1, 0, 56, z0, z1, C.brick, 'brick');
    shops(AR, z0, z1, 6, C.lime);
    grid(AR, z0, z1, 6.3, 13, { ...prewar(C.lime), floor: 3.35 });
    belt(AR, z0, z1, 13.3, .5, C.lime);
    grid(AR, z0, z1, 13.6, 52, prewar(C.brick, 'brick'));
    grid(AR, z0, z1, 52.2, 55, { ...prewar(C.lime), floor: 2.8 });
    cornice(AR, z0, z1, 56.4, 1.6, C.limeD, false, true);
    const PW = face('z', z1, 1);
    fpanel(PW, 27, 47.5, 29, 44, .02, C.ghost, 'flat');
    for (const [a, b, y, h] of [[28.5, 46, 40, 2.6], [28.5, 40, 35.6, 2.2], [28.5, 43.5, 31.5, 2]]) fpanel(PW, a, b, y, y + h, .03, C.ghostInk, 'flat');
    fpanel(PW, 22.5, 34, 12.2, 12.55, .02, C.stain, 'flat', .55); fpanel(PW, 34, 45.5, 12.2, 12.55, .02, C.stain, 'flat', -.55);
    fpanel(PW, 21, 47, 9.15, 9.5, .02, C.stain, 'flat');
    for (const [u, y] of [[23.5, 47], [23.5, 50.5], [49.5, 47], [49.5, 23], [49.5, 26.5]]) {
      fpanel(PW, u - .55, u + .55, y, y + 1.7, .02, C.void, 'glass'); fbox(PW, u - .7, u + .7, y + 1.7, y + 2, 0, .1, C.limeD, 'stone');
    }
    roof(WR, x1, z0, z1, 56.4, C.brick);
    const t2 = { x0: 26, x1: 50, z0: -30, z1: -10, y0: 56.4, y1: 82 }, t3 = { x0: 30, x1: 44, z0: -27, z1: -13, y0: 82, y1: 98 };
    B(t2.x0, t2.x1, t2.y0, t2.y1, t2.z0, t2.z1, C.brick, 'brick');
    grid(face('x', t2.x0, -1), t2.z0, t2.z1, t2.y0 + .6, t2.y1 - 2, prewar(C.brick, 'brick'));
    grid(face('z', t2.z1, 1), t2.x0, t2.x1, t2.y0 + .6, t2.y1 - 2, prewar(C.brick, 'brick'));
    cornice(face('x', t2.x0, -1), t2.z0, t2.z1, t2.y1, 1.0, C.limeD, false, true, false);
    cornice(face('z', t2.z1, 1), t2.x0, t2.x1, t2.y1, 1.0, C.limeD, true, false, false);
    roof(t2.x0, t2.x1, t2.z0, t2.z1, t2.y1, C.lime);
    B(t3.x0, t3.x1, t3.y0, t3.y1, t3.z0, t3.z1, C.lime, 'stone');
    grid(face('x', t3.x0, -1), t3.z0, t3.z1, t3.y0 + .6, t3.y1 - 2, prewar(C.lime));
    grid(face('z', t3.z1, 1), t3.x0, t3.x1, t3.y0 + .6, t3.y1 - 2, prewar(C.lime));
    cornice(face('x', t3.x0, -1), t3.z0, t3.z1, t3.y1, 1.0, C.limeD, false, true, false);
    cornice(face('z', t3.z1, 1), t3.x0, t3.x1, t3.y1, 1.0, C.limeD, true, false, false);
    roof(t3.x0, t3.x1, t3.z0, t3.z1, t3.y1, C.lime);
    B(34, 40, 98, 102.5, -23, -17, C.lime, 'stone');
    for (const [u, f] of [[35.2, face('z', -17, 1)], [38.8, face('z', -17, 1)]] as [number, Face][]) fpanel(f, u - .45, u + .45, 99, 101.6, .02, '#ffcf96', 'light');
    kit.cone({ at: [37, 106.3, -20], size: [7.2, 7.6, 7.2], color: C.copper, surface: 'roof' });
    waterTower(47.2, 82.12, -14, .8); hvac(23.5, -20, 56.5);
  }

  // R4a · brick loft on the corner: shops on both fronts, the fire escape down the cross-street face
  {
    const z0 = -80, z1 = -54, x1 = 46, top = 5.5 + 13 * 3.55;
    const AZ = face('z', z1, 1);
    B(WR, x1, 0, top, z0, z1, C.brickTan, 'brick');
    shops(AR, z0, z1, 5.5, '#4a4256', 'metal'); shops(AZ, WR, x1, 5.5, '#4a4256', 'metal');
    const g: GridStyle = { ...prewar(C.brickTan, 'brick'), bay: 2.6, floor: 3.55, pier: 1.0, spand: 1.4 };
    grid(AR, z0, z1, 5.5, top - 1.6, g); grid(AZ, WR, x1, 5.5, top - 1.6, g);
    cornice(AR, z0, z1, top + .4, 1.5, C.limeD, false, true, true, 'metal'); cornice(AZ, WR, x1, top + .4, 1.5, C.limeD, true, false, true, 'metal');
    const nf = Math.round((top - 1.6 - 5.5) / g.floor), fh = (top - 1.6 - 5.5) / nf;
    const levels: number[] = []; for (let j = 1; j < nf; j++) levels.push(5.5 + j * fh + .05);
    fireEscape(AZ, 22.4, 27.6, levels);
    roof(WR, x1, z0, z1, top + .4, C.brickTan); waterTower(37, top + .52, -67); bulkhead(26, -74, 4, 4, 3, top + .52);
  }

  // Lower loft cornices west of Fifth; keep the skyline clear for 262.
  for(const [a,b,h,col] of [[-120,-102,41,C.lime],[-102,-80,67,C.brickBuff]] as [number,number,number,string][]){
    B(WR,54,0,h,a,b,col,'brick');
    grid(AR,a,b,6,h-1.5,{...prewar(col,'brick'),pier:.86,spand:1.16});
    grid(face('z',b,1),WR,54,6,h-1.5,prewar(col));
    shops(AR,a,b,6,col);cornice(AR,a,b,h,1.2,C.limeD);roof(WR,54,a,b,h,col);
    waterTower(29,h+.15,b-6);hvac(24,a+4,h+.15);
  }

  // NoMad's two slender markers, not the Midtown skyline behind the lens.
  // 277 Fifth: dark exposed perimeter columns, floor-to-ceiling glass,
  // double-height loggias stepping from corner to corner.
  {
    const front=face('z',-139,1),inside=face('x',-21,1);
    B(-48,-21,0,170,-166,-139,C.glass,'glass');
    for(const [f,a] of [[front,-48],[inside,-166]] as [Face,number][]){
      grid(f,a,a+27,1,170,{...curtain('#283857','#413746'),floor:3.25,bay:3,pier:.51,pierC:'#222034',spand:.39,lit:.76});
      for(let k=0;k<4;k++){
        const u=a+(k%2?18:0),y=92+k*19.5;
        fpanel(f,u,u+9,y,y+6.4,.68,'#100f21','flat');
        fbox(f,u,u+9,y,y+.23,.6,1.2,C.steel,'metal');
        fbox(f,u,u+9,y+.23,y+1.18,.9,.96,'#5a607c','glass');
        fbox(f,u,u+9,y+6.15,y+6.34,.68,.95,'#ffc080','light');
      }
    }
    roof(-48,-21,-166,-139,170,C.iron);
    B(-40,-29,170,172,-160,-147,C.iron,'metal');
  }
  // 262 Fifth: silver blade and the open frame above the roof. The deck really
  // is open to the sky, rather than a blue square painted on the elevation.
  {
    const x=25,z=-191,h=196,front=face('z',z,1);
    B(WR,51,0,33,-180,-138,C.brickD,'brick');
    grid(AR,-180,-138,5,32,prewar(C.brickD,'brick'));shops(AR,-180,-138,5,C.lime);
    B(x,x+18,0,h,z-21,z,'#46577a','glass');
    grid(front,x,x+18,1,h,{...curtain('#485778','#7f8495'),bay:4.5,floor:4.34,pier:.14,spand:.27,lit:.62});
    grid(face('x',x,-1),z-21,z,1,h,{...curtain(C.glass,C.steel),floor:4.34,bay:5.25,spand:.27});
    B(x+18,x+23,0,h+13,z-21,z,'#a2a1b4','metal');
    for(const a of [x,x+17.3])for(const b of [z-21,z-.7])B(a,a+.7,0,h+13,b,b+.7,C.steel,'metal');
    B(x,x+23,h+12,h+14,z-21,z,C.steel,'metal');
    fpanel(front,x,x+18,h+11.6,h+12,.04,'#ffd19a','light');
    for(let j=1;j<45;j++)kit.cylinder({at:[x+20.4,j*4.33,z+.1],size:[1.7,.25,1.7],rotate:[PI/2,0,0],color:'#191b38',surface:'metal'});
  }
  // =====================================================================================
  // THE BACK BLOCKS: the rest of the grid out to x = ±110, simpler masses lotted along each block,
  // low mid-block, taller toward the next avenue, roofs dressed, windows left to the surface and a
  // few lit ones on whatever face the camera can see.
  // =====================================================================================
  const BACK_COLORS: [string, Surface][] = [[C.brick, 'brick'], [C.brickD, 'brick'], [C.brickTan, 'brick'], [C.brickBuff, 'brick'], [C.lime, 'stone'], [C.limeD, 'stone'], [C.glass, 'glass']];
  function sprinkle(f: Face, u0: number, u1: number, y0: number, y1: number) {
    const s = seed(), nb = Math.floor((u1 - u0) / 2.8), nf = Math.floor((y1 - y0) / 3.6);
    for (let j = 0; j < nf; j++) {
      const hot = hash(s, j, 1) < .1;
      for (let i = 0; i < nb; i++) if (hash(s, i * 97 + j, 2) < (hot ? .18 : .01)) {
        const u = u0 + (i + .5) * (u1 - u0) / nb, y = y0 + (j + .5) * 3.6;
        fpanel(f, u - .65, u + .65, y - .9, y + .9, .03, litColor(hash(s, i, j)), 'light');
      }
    }
  }
  function backLot(side: 1 | -1, a: number, b: number, z0: number, z1: number, h: number, frontH: number, s: number) {
    const x0 = side > 0 ? a : -b, x1 = side > 0 ? b : -a;
    const [col, surf]: [string, Surface] = h > 80 && hash(s, 1, 1) < .5 ? [C.glass, 'glass'] : BACK_COLORS[Math.floor(hash(s, 2, 2) * 6)];
    const setback = h > 60;
    const hb = setback ? Math.round(h * .72) : h;
    B(x0, x1, 0, hb, z0, z1, col, surf);
    roof(x0, x1, z0, z1, hb, col, .9);
    if (setback) { B(x0 + 3, x1 - 3, hb, h, z0 + 3, z1 - 3, col, surf); roof(x0 + 3, x1 - 3, z0 + 3, z1 - 3, h, col, .9); }
    const front = face('z', z1, 1), inner = side > 0 ? face('x', x0, -1) : face('x', x1, 1);
    if (setback) {
      sprinkle(face('z', z1-3, 1),x0+3,x1-3,hb,h);
      sprinkle(face('x',side>0?x0+3:x1-3,side>0?-1:1),z0+3,z1-3,hb,h);
    }
    if (hb > 60) {
      // the tall ones get their relief too, coarser, on the two faces the lens can see
      const g: GridStyle = surf === 'glass' ? { ...curtain(C.glass, C.glassBand), bay: 3, floor: 4, shades: 0, lit: .8 }
        : { ...prewar(col, surf), bay: 3.4, floor: 3.6, shades: 0, lit: .8 };
      if (frontH < hb-4) grid(front, x0, x1, Math.max(frontH, 6), hb - .5, g);
      grid(inner, z0, z1, 40, hb - .5, g);
    } else {
      if (hb > frontH + 3) sprinkle(front, x0, x1, Math.max(frontH, 4), hb);
      if (hb > 40) sprinkle(inner, z0, z1, 40, hb);
    }
    if (surf === 'brick' && h < 60 && z1 - z0 > 8 && hash(s, 3, 3) < .4) waterTower((x0 + x1) / 2 + (hash(s, 4, 4) - .5) * 4, hb + .12, (z0 + z1) / 2, .8);
    else if (x1 - x0 > 8 && hash(s, 5, 5) < .5) hvac((x0 + x1) / 2, (z0 + z1) / 2, (setback ? h : hb) + .12);
  }
  const backStart: Record<string, number> = { 'L0': 58, 'L1': 62, 'L2': 54, 'R0': 56, 'R1': 60, 'R2': 52 };
  ([-1, 1] as (1 | -1)[]).forEach((side) => BLOCKS.forEach(([z0, z1], bi) => {
    const xin = backStart[(side < 0 ? 'L' : 'R') + bi];
    let z = z1, prevMid = 0, prevOut = 0, lot = 0;
    while (z > z0 + 1) {
      const s = seed(), w = 10 + Math.floor(hash(s, lot, 0) * 12);
      let za = z - w; if (za - z0 < 7) za = z0;
      const xm = xin + Math.round((110 - xin) * (.42 + hash(s, lot, 9) * .2));
      const hm = Math.round((14 + hash(s, lot, 5) * 26) / 3.4) * 3.4;
      const tall = hash(s, lot, 6), ho = Math.round((tall > .85 ? 100 + tall * 30 : 30 + hash(s, lot, 7) * 60) / 3.6) * 3.6;
      backLot(side, xin, xm, za, z, hm, z === z1 ? 0 : prevMid, s);
      backLot(side, xm + .01, 110, za, z, ho, z === z1 ? 0 : prevOut, s + 1);
      prevMid = hm; prevOut = ho; z = za; lot++;
    }
  }));

  // The curb of Fifth: street trees, guards, newspaper boxes and awnings.
  for(const [x,z] of [[-15.4,-57.4],[-15.4,-74],[-15.4,-97],[15.6,-68],[15.6,-89],[15.6,-114]]){
    B(x-1,x+1,.15,.47,z-1,z+1,C.iron,'metal');
    kit.cylinder({at:[x,2.4,z],size:[.31,4.45,.31],color:'#4e3640',surface:'metal'});
    for(let i=0;i<9;i++){
      const a=i*2.4,r=i%3===0?.48:1.56;
      kit.orb?.({at:[x+Math.cos(a)*r,5.2+Math.sin(i*4)*1.19,z+Math.sin(a)*r],
        size:[3.1,3.48,2.91],color:['#4f5f47','#677049','#8b6635','#3c5047'][i%4],surface:'plaster'});
    }
  }
  for(let i=0;i<3;i++)B(-16.3+i*.68,-15.69+i*.68,.15,1.32,-51.6,-51.05,['#352a56','#bb4432','#d59b41'][i],'metal');
  for(const z of [-61,-71,-95])ftilt(AR,z-4,z+4,4.75,0,2.45,.26,.38,'#863347');
  // Commuter silhouettes at the curb, against the light of the storefronts.
  for(const side of [-1,1])for(let i=0;i<33;i++){
    const x=side*(15+3.55*hash(side,i,41)), z=-54-i*1.86+hash(side,i,42);
    const h=1.58+hash(side,i,43)*.35, stride=.10+.48*hash(side,i,44);
    const coat=['#17243c','#392545','#953743','#293052','#bd773d'][i%5];
    const travel:XYZ=[0,0,i%2?2.8:-2.3];
    kit.orb?.({travel,at:[x,h+.03,z],size:[.28,.34,.3],color:C.iron,surface:'plaster'});
    kit.box({travel,at:[x,h*.71,z],size:[.46,h*.44,.31],color:coat,surface:'plaster'});
    for(const k of [-1,1]) {
      kit.box({travel,at:[x+.115*k,h*.30,z+k*stride*.26],size:[.14,h*.44,.14],rotate:[-.6*k*stride,0,0],color:C.iron,surface:'metal'});
      kit.box({travel,at:[x+.263*k,h*.70,z-k*stride*.23],size:[.13,.61,.16],rotate:[.63*k*stride,0,0],color:coat,surface:'plaster'});
    }
  }
  return {
    name: 'New York',
    fall: [137, 6.8],
    walk: { y: .25, z: -45, left: -45, right: 45, stops: [{ x: -31, half: .8 }, { x: 30, half: 1.5 }] },
    focus: [-20, 74, -54],
  };
}
