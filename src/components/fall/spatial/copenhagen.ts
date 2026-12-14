// Copenhagen as a real place to fall into: Nyhavn's canal running across the frame (along X), the famous
// sunlit north row facing the camera across the water, the south quay where little David lands and walks,
// and the copper-and-brick city behind, with Vor Frelsers Kirke's black-and-gold corkscrew and the Marble
// Church's ribbed dome. Every house is built, not painted: walls, cornices, standing window surrounds with
// the glass set back behind them, sills, doors with steps, steep tile roofs with real verges, dormers,
// chimneys, gable fronts, a stepped and a Baroque gable. Palette and details follow ../copenhagen.ts.
// World metres, ground Y = 0, +X east along the canal, -Z north (away from the camera).
// See docs/art-direction/spatial-copenhagen.md for the plan, counts and landmark coordinates.
import * as THREE from 'three';
import type { CityKit, CitySpec, Surface, XYZ } from './types';

const PI = Math.PI, HALF = PI / 2;
const INK = '#1a1c30', HAZE = '#5d6092', NIGHT = '#2a2e51';
const TRIM = '#efe6d6', TRIM_SHADE = '#cfc3b4', STONE = '#a59cab', FLAG = '#7b728a';
const GLASS = '#262a4c', GLASS_SKY = '#4a5284';
const WARM = ['#ffd9a0', '#ffe9b8', '#FFB86C', '#f6c77a'];
const TILE = '#b4493a', BLACK_TILE = '#3a3040', SLATE = '#3a3d5c', COPPER = '#6fa898', IRON = '#22222e', GOLD = '#e3a845', SPIRE = '#231e2b';
const BRICK = '#8e3b2d', SANDSTONE = '#d8c6a4', COBBLE = '#4a4560', WATER = '#2a3062';
// Nyhavn's fronts: ochre, oxblood, blue, yellow, orange, old pink, green, cream, brick, sand
const NYHAVN = ['#d8913a', '#b5402e', '#5877b0', '#e5bb4b', '#dd6a33', '#d39c94', '#6d9566', '#e4d8bf', '#8d5242', '#cdb06a'];
const DOORS = ['#2f5a4a', '#1e2a50', '#6b2a2a', '#2b2440', '#3c416e'];
const AWNINGS = ['#2f4f6a', '#7a2e2e', '#1e2a50', '#6b2a2a', '#2f5a4a'];

function hex(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a: string, b: string, k: number) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

/** Filled by buildCopenhagen, for the inspector and the art-direction counts. */
export const copenhagenStats = { parts: 0, windows: 0, strips: 0, bespokeTriangles: 0, heroFacades: 0, houses: 0, boats: 0 };

type Roof = 'eaves' | 'front' | 'step' | 'baroque' | 'cross';
type LOD = 0 | 1 | 2;
interface Frame { p: (u: number, v: number, n: number) => XYZ; sz: (a: number, b: number, c: number) => XYZ; rot?: XYZ }
interface House {
  x: number; w: number; zf: number; s: 1 | -1; floors: number; col: string; roof: Roof; lod: LOD; seed: number;
  depth?: number; roofCol?: string; brick?: boolean; cafe?: boolean; awning?: string; lit?: number; low?: boolean; dormers?: number;
  sideWin?: 1 | -1; rearStrips?: boolean;
}

export function buildCopenhagen(kit: CityKit): CitySpec {
  const S = copenhagenStats;
  S.parts = S.windows = S.strips = S.bespokeTriangles = S.heroFacades = S.houses = S.boats = 0;
  const B = (at: XYZ, size: XYZ, color: string, surface: Surface = 'plaster', rotate?: XYZ) => { S.parts++; kit.box({ at, size, color, surface, rotate }); };
  const Pn = (at: XYZ, size: XYZ, color: string, surface: Surface = 'flat', rotate?: XYZ) => { S.parts++; kit.panel({ at, size, color, surface, rotate }); };
  const Cy = (at: XYZ, size: XYZ, color: string, surface: Surface = 'metal', rotate?: XYZ) => { S.parts++; kit.cylinder({ at, size, color, surface, rotate }); };
  const Co = (at: XYZ, size: XYZ, color: string, surface: Surface = 'metal', rotate?: XYZ) => { S.parts++; kit.cone({ at, size, color, surface, rotate }); };
  const G = (at: XYZ, size: XYZ, color: string, surface: Surface = 'roof', rotate?: XYZ) => { S.parts++; kit.gable({ at, size, color, surface, rotate }); };
  const mesh = (geo: THREE.BufferGeometry, surface: Surface, color: string) => {
    const m = new THREE.Mesh(geo, kit.material(surface, color));
    const idx = geo.getIndex(); S.bespokeTriangles += (idx ? idx.count : geo.getAttribute('position').count) / 3;
    kit.add(m); return m;
  };
  // a rod between two points (rigging, chains, anchor arms)
  const UP = new THREE.Vector3(0, 1, 0);
  const rod = (p: XYZ, q: XYZ, t: number, color: string, surface: Surface = 'metal', round = true) => {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const len = d.length(); d.normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d), 'XYZ');
    (round ? Cy : B)([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [t, len, t], color, surface, [e.x, e.y, e.z]);
  };
  // a facade's frame: u along the street (world x, or z on a side wall), v up, n outward from the wall
  const front = (zf: number, s: 1 | -1): Frame => ({ p: (u, v, n) => [u, v, zf + s * n], sz: (a, b, c) => [a, b, c], rot: s > 0 ? undefined : [0, PI, 0] });
  const side = (xf: number, s: 1 | -1): Frame => ({ p: (u, v, n) => [xf + s * n, v, u], sz: (a, b, c) => [c, b, a], rot: [0, s * HALF, 0] });

  // ---- windows and doors: the glass sits on the wall, the surround stands proud of it, so it reads recessed ----
  const win = (F: Frame, u: number, y0: number, ww: number, wh: number, lod: LOD, lit: number, r: () => number, trim = TRIM) => {
    const on = r() < lit, yc = y0 + wh / 2;
    Pn(F.p(u, yc, .02), [ww, wh, 1], on ? WARM[Math.floor(r() * WARM.length)] : r() < .3 ? GLASS_SKY : GLASS, on ? 'light' : 'glass', F.rot);
    S.windows++;
    if (lod === 0) {
      B(F.p(u, y0 + wh + .13, .09), F.sz(ww + .44, .26, .18), trim);                               // the lintel
      B(F.p(u - ww / 2 - .08, yc, .07), F.sz(.16, wh, .14), trim);                                  // the reveals
      B(F.p(u + ww / 2 + .08, yc, .07), F.sz(.16, wh, .14), trim);
      B(F.p(u, y0 - .07, .14), F.sz(ww + .4, .13, .28), trim);                                      // the sill
      B(F.p(u, yc, .04), F.sz(.06, wh, .05), trim);                                                 // the glazing bars
      B(F.p(u, y0 + wh * .62, .04), F.sz(ww, .06, .05), trim);
      if(Math.sin(u*8+y0*2.1)>.72 && y0>3){
        B(F.p(u,y0-.025,.27),F.sz(ww+.14,.2,.39),'#723935','plaster');
        for(let j=-1;j<=1;j++)B(F.p(u+j*ww*.29,y0+.09,.28),F.sz(ww*.29,.21+.11*Math.cos(j+u),.3),j===0?'#e7525a':'#3e6b4d','plaster');
      }
    } else if (lod === 1) {
      B(F.p(u, y0 + wh + .1, .07), F.sz(ww + .3, .2, .14), trim);
      B(F.p(u, y0 - .06, .1), F.sz(ww + .3, .12, .2), trim);
    }
  };
  const door = (F: Frame, u: number, lod: LOD, r: () => number) => {
    Pn(F.p(u, 1.85, .02), [1.15, 2.3, 1], DOORS[Math.floor(r() * DOORS.length)], 'plaster', F.rot);
    const fan = r() < .35;
    Pn(F.p(u, 3.2, .02), [1.15, .38, 1], fan ? WARM[0] : GLASS, fan ? 'light' : 'glass', F.rot);
    if (lod === 0) {
      B(F.p(u - .7, 2.05, .07), F.sz(.22, 3, .14), TRIM); B(F.p(u + .7, 2.05, .07), F.sz(.22, 3, .14), TRIM);
      B(F.p(u, 3.5, .16), F.sz(1.8, .2, .32), TRIM);                                               // the hood
      B(F.p(u, .17, .55), F.sz(1.8, .34, 1.1), STONE, 'stone'); B(F.p(u, .5, .3), F.sz(1.6, .32, .6), STONE, 'stone');
    } else B(F.p(u, .25, .4), F.sz(1.6, .5, .8), STONE, 'stone');
  };

  // ---- the townhouse ----
  const house = (h: House) => {
    S.houses++; if (h.lod === 0) S.heroFacades++;
    const r = random(h.seed), F = front(h.zf, h.s), D = h.depth ?? 12, w = h.w, cx = h.x + w / 2, lod = h.lod;
    const surf: Surface = h.brick ? 'brick' : 'plaster', wall = h.col, dark = mix(wall, INK, .38), roofCol = h.roofCol ?? (r() < .12 ? BLACK_TILE : mix(TILE, '#7d3330', r() * .5));
    const g = 3.6, st = h.low ? 2.75 : 3, eave = g + st * (h.floors - 1) + .55, lit = h.lit ?? .1, LIFT = .28;
    B(F.p(cx, eave / 2, -D / 2), F.sz(w, eave, D), wall, surf);                                        // the walls
    B(F.p(cx, .45, .06), F.sz(w, .9, .12), dark, 'stone');                                           // the plinth
    if (lod < 2) B(F.p(cx, g - .08, .07), F.sz(w, .22, .14), TRIM);                                  // the string course
    B(F.p(cx, eave - .42, .2), F.sz(w, .5, .4), TRIM);                                                // the cornice
    if (lod === 0) {
      B(F.p(cx, eave - .82, .1), F.sz(w, .18, .2), TRIM_SHADE);
      B(F.p(cx, eave - .28, .38), F.sz(w, .16, .31), TRIM,'plaster',[.38,0,0]);
      for(let x=h.x+.23;x<h.x+w-.1;x+=.56)B(F.p(x,eave-.72,.28),F.sz(.195,.25,.21),TRIM,'plaster');
      for(const dx of [-1,1])for(let j=0;j<6;j++)
        B(F.p(cx+dx*(w/2-.24),.35+j*.54,.116),F.sz(j%2?.45:.67,.47,.24),mix(wall,TRIM,.54),'stone');
    }
    // windows in even bays, the door in an end bay
    const bays = Math.max(2, Math.round(w / 2.35)), bw = w / bays, ww = Math.min(1.25, bw * .52);
    const doorBay = r() < .5 ? 0 : bays - 1;
    for (let f = 0; f < h.floors; f++) {
      const y0 = f === 0 ? 1.25 : g + st * (f - 1) + .62, wh = f === 0 ? 1.85 : f === 1 ? 1.95 : f === h.floors - 1 ? 1.5 : 1.75;
      for (let j = 0; j < bays; j++) {
        const u = h.x + bw * (j + .5);
        if (f === 0 && j === doorBay) { door(F, u, lod, r); continue; }
        if (f === 0 && h.cafe) { win(F, u, .95, Math.min(bw * .74, 1.9), 2.15, lod, .9, r); continue; }
        win(F, u, y0, ww, wh, lod, lit, r);
        if (f === 0 && lod === 0) { Pn(F.p(u, .5, .13), [ww * .8, .42, 1], r() < .3 ? WARM[2] : GLASS, 'glass', F.rot); S.windows++; }   // the cellar
      }
    }
    if (h.cafe) {                                                                                     // the café's awning
      const aw = h.awning ?? AWNINGS[Math.floor(r() * AWNINGS.length)];
      B(F.p(cx, 3.12, .95), F.sz(w - .6, .08, 1.9), aw, 'flat', h.s === 1 ? [.32, 0, 0] : [-.32, 0, 0]);
      B(F.p(cx, 2.72, 1.86), F.sz(w - .6, .3, .05), aw, 'flat');
    }
    if (lod === 0) {
      for (let f = 1; f < h.floors; f++) {                                                            // the iron wall anchors
        const y = g + st * (f - 1) - .1;
        B(F.p(h.x + .38, y, .04), F.sz(.09, .62, .06), IRON, 'metal'); B(F.p(h.x + w - .38, y, .04), F.sz(.09, .62, .06), IRON, 'metal');
      }
      Cy(F.p(h.x + w - .14, (eave - .3) / 2, .14), [.15, eave - .3, .15], '#4a4f62', 'metal');      // the downpipe
    }
    if (h.sideWin) {                                                                                  // a corner house's windows on its end wall
      const xf = h.sideWin > 0 ? h.x + w : h.x, SF = side(xf, h.sideWin), z0 = Math.min(h.zf, h.zf + h.s * -D);
      const sb = Math.max(2, Math.round(D / 2.6)), sbw = D / sb;
      for (let f = 1; f < h.floors; f++) for (let j = 0; j < sb; j++) win(SF, z0 + sbw * (j + .5), g + st * (f - 1) + .62, ww, 1.75, 1, lit, r);
      B(SF.p(h.zf + h.s * -D / 2, eave - .42, .2), SF.sz(D, .5, .4), TRIM);
    }
    if (h.rearStrips) {                                                                               // the courtyard side, as rows of dark glass
      const RF = front(h.zf + h.s * -D, h.s === 1 ? -1 : 1);
      for (let f = 1; f < h.floors; f++) { Pn(RF.p(cx, g + st * (f - 1) + 1.4, .02), [w * .78, 1.3, 1], mix(GLASS, HAZE, .2), 'glass', RF.rot); S.strips++; }
    }

    // ---- the roof ----
    const chimney = (u: number, n: number, y: number) => {
      const c = r() < .5 ? TRIM_SHADE : mix(BRICK, wall, .25);
      B(F.p(u, y, n), F.sz(.85, 2.6, .65), c, r() < .5 ? 'plaster' : 'brick');
      B(F.p(u, y + 1.38, n), F.sz(1.05, .18, .85), mix(c, INK, .25));
    };
    const dormer = (u: number, k: number, td: number, dw: number, dh: number, dd: number) => {
      const yb = eave + LIFT + k * td - .32, n = -(td + dd / 2);
      B(F.p(u, yb + dh / 2, n), F.sz(dw, dh, dd), mix(roofCol, INK, .28), 'roof');                  // the cheeks
      B(F.p(u, yb + dh / 2 + .05, -td + .04), F.sz(dw - .14, dh - .2, .08), lod === 2 ? TRIM_SHADE : TRIM);
      const on = r() < lit * 1.4;
      Pn(F.p(u, yb + dh / 2 + .02, -td + .1), [dw * .6, dh * .6, 1], on ? WARM[1] : GLASS, on ? 'light' : 'glass', F.rot); S.windows++;
      G(F.p(u, yb + dh + .38, n + .12), [dw + .36, .76, dd + .24], roofCol, 'roof');               // its own little roof
    };
    const eavesRoof = (pitch: number) => {
      const k = Math.tan(pitch), oh = .42, rh = k * D / 2, rH = k * (D / 2 + oh);
      G(F.p(cx, eave + rh / 2, -D / 2), [D, rh, w], wall, surf, [0, HALF, 0]);                       // the gable walls at the ends
      G(F.p(cx, eave + LIFT - k * oh + rH / 2, -D / 2), [D + 2 * oh, rH, w - .14], roofCol, 'roof', [0, HALF, 0]);
      const nd = h.dormers ?? (lod === 0 ? (w > 8 ? 2 : 1) : r() < .6 ? 1 : 0);
      for (let i = 0; i < nd; i++) dormer(h.x + w * (i + .5) / nd, k, .95, lod === 2 ? 1.3 : 1.5, 2.1, 2.8);
      if (lod === 0 && D >= 11) dormer(cx + (r() - .5) * w * .3, k, 3.5, 1, 1.35, 1.6);                // the little upper dormer
      const nc = lod === 2 ? (r() < .5 ? 1 : 0) : 1 + (r() < .45 ? 1 : 0);
      for (let i = 0; i < nc; i++) chimney(h.x + w * (nc === 1 ? (r() < .5 ? .22 : .78) : .2 + i * .6), -D / 2 + (r() - .5) * 1.5, eave + rh + LIFT + .1);
      return { k, rh };
    };
    const frontRoof = (pitch: number, setback: number, coping: boolean) => {
      const k = Math.tan(pitch), oh = .32, rh = k * w / 2, rH = k * (w / 2 + oh), L = D - setback;
      G(F.p(cx, eave + rh / 2, -(setback + L / 2)), [w, rh, L], wall, surf);
      G(F.p(cx, eave + LIFT - k * oh + rH / 2, -(setback + .12 + (L + .1) / 2)), [w + 2 * oh, rH, L + .1], roofCol, 'roof');
      if (coping) {
        const len = Math.hypot(w / 2 + .25, rh + .2), a = Math.atan2(rh, w / 2);
        B(F.p(h.x + w / 4, eave + rh / 2 + .12, .04), F.sz(len, .28, .36), TRIM, 'plaster', [0, 0, a]);
        B(F.p(h.x + 3 * w / 4, eave + rh / 2 + .12, .04), F.sz(len, .28, .36), TRIM, 'plaster', [0, 0, -a]);
      }
      if (r() < .8 || lod < 2) chimney(cx + (r() - .5) * .8, -D * .62, eave + rh + LIFT - .2);
      return { k, rh };
    };

    if (h.roof === 'eaves') eavesRoof(48 * PI / 180);
    else if (h.roof === 'front') {                                                                    // the gable to the street, with its loft door and hoist beam
      const { rh } = frontRoof(54 * PI / 180, 0, true);
      if (lod < 2) {
        win(F, cx - w * .17, eave + .5, ww * .8, 1.3, lod, lit, r); win(F, cx + w * .17, eave + .5, ww * .8, 1.3, lod, lit, r);
        if (rh > 3.6) win(F, cx, eave + rh * .52, ww * .7, 1.05, lod, lit * .5, r);
        if (lod === 0) B(F.p(cx, eave + rh * .8, .55), F.sz(.26, .26, 1.1), '#3a2a24', 'flat');
      }
    } else if (h.roof === 'step') {                                                                   // the stepped brick gable, sandstone caps
      const { rh } = frontRoof(54 * PI / 180, .7, false), n = 4, sh = rh / n;
      for (let i = 0; i < n; i++) {
        const wi = w * (1 - i / (n + .5));
        B(F.p(cx, eave + sh * (i + .5), -.3), F.sz(wi, sh, .6), wall, surf);
        for (const sx of [-1, 1]) B(F.p(cx + sx * (wi / 2 - .35), eave + sh * (i + 1) + .1, -.3), F.sz(.85, .2, .8), SANDSTONE, 'stone');
      }
      Co(F.p(cx, eave + rh + .7, -.3), [.45, 1.2, .45], SANDSTONE, 'stone');
      if (lod < 2) win(F, cx, eave + .35, ww * .85, Math.min(1.7, sh * 2 - .7), lod, lit, r, SANDSTONE);
    } else if (h.roof === 'baroque') {                                                                // the curved Baroque gable: two tiers, volutes, a pediment
      const { rh } = frontRoof(52 * PI / 180, .7, false);
      const w1 = w * .8, h1 = rh * .5, w2 = w * .46, h2 = rh * .38, y2 = eave + h1 + .2;
      B(F.p(cx, eave + h1 / 2, -.3), F.sz(w1, h1, .6), wall, surf);
      B(F.p(cx, eave + h1 + .1, -.22), F.sz(w1 + .3, .22, .76), TRIM);
      for (const sx of [-1, 1]) Cy(F.p(cx + sx * (w1 / 2 + .3), eave + .5, -.24), [.95, .5, .95], TRIM, 'plaster', [HALF, 0, 0]);
      B(F.p(cx, y2 + h2 / 2, -.3), F.sz(w2, h2, .6), wall, surf);
      for (const sx of [-1, 1]) Cy(F.p(cx + sx * (w2 / 2 + .28), y2 + .4, -.24), [.7, .5, .7], TRIM, 'plaster', [HALF, 0, 0]);
      G(F.p(cx, y2 + h2 + .5, -.3), [w2 + .6, 1, .72], TRIM, 'plaster');
      Co(F.p(cx, y2 + h2 + 1.35, -.3), [.35, .8, .35], GOLD, 'metal');
      if (lod < 2) { win(F, cx, eave + .35, ww, Math.min(1.6, h1 - .7), lod, lit, r); win(F, cx, y2 + .3, ww * .6, Math.max(.6, h2 - .7), lod, lit, r); }
    } else {                                                                                          // 'cross': the wall dormer rising through the cornice
      eavesRoof(48 * PI / 180);
      const cw = Math.max(2.8, w * .42), ch = 3.1, dd = 4.6, rh2 = cw * .5;
      B(F.p(cx, eave + (ch - .6) / 2, -dd / 2), F.sz(cw, ch + .6, dd), wall, surf);
      B(F.p(cx, eave + ch - .2, .16), F.sz(cw + .3, .4, .32), TRIM);
      G(F.p(cx, eave + ch + rh2 / 2, -dd / 2), [cw, rh2, dd], wall, surf);
      G(F.p(cx, eave + ch + LIFT - .1 + (rh2 + .3) / 2, -(.12 + dd / 2)), [cw + .5, rh2 + .3, dd], roofCol, 'roof');
      const len = Math.hypot(cw / 2 + .2, rh2 + .15), a = Math.atan2(rh2, cw / 2);
      B(F.p(cx - cw / 4, eave + ch + rh2 / 2 + .1, .04), F.sz(len, .22, .3), TRIM, 'plaster', [0, 0, a]);
      B(F.p(cx + cw / 4, eave + ch + rh2 / 2 + .1, .04), F.sz(len, .22, .3), TRIM, 'plaster', [0, 0, -a]);
      if (lod < 2) { win(F, cx - cw * .22, eave + .25, ww * .8, 1.7, lod, lit, r); win(F, cx + cw * .22, eave + .25, ww * .8, 1.7, lod, lit, r); }
    }
  };

  // ---- the ground: quays, the canal, the square ----
  const CANAL = { x0: -88, x1: 100, zN: -25, zS: -7 };
  const NZ = -34;                                                                                     // the north row's fronts
  B([0, -1.5, -77.5], [200, 3, 105], COBBLE, 'stone');                                               // north: the quay and the city
  B([0, -1.5, 24], [200, 3, 62], mix(COBBLE, '#5a5370', .35), 'stone');                              // south: the quay and the square
  B([-94, -1.5, -16], [12, 3, 18], COBBLE, 'stone');                                                 // the canal's head
  Pn([(CANAL.x0 + CANAL.x1) / 2, -1.3, -16], [CANAL.x1 - CANAL.x0, 18, 1], WATER, 'water', [-HALF, 0, 0]);
  B([(CANAL.x0 + CANAL.x1) / 2, -2.6, -16], [CANAL.x1 - CANAL.x0, 2, 18], NIGHT, 'flat');            // under the water
  for (const [z, zc] of [[CANAL.zN, CANAL.zN - .45], [CANAL.zS, CANAL.zS + .45]] as const) {         // granite quay walls and copings
    B([6, -1.45, z], [188, 2.9, .3], '#5a5368', 'stone');
    B([6, .07, zc], [188, .16, .95], STONE, 'stone');
  }
  B([CANAL.x0, -1.45, -16], [.3, 2.9, 18.6], '#5a5368', 'stone'); B([CANAL.x0 - .45, .07, -16], [.95, .16, 18.6], STONE, 'stone');
  // flagstone bands: along the north row, along both quay edges, and the square's walk
  Pn([0, .02, -33.1], [200, 1.6, 1], FLAG, 'stone', [-HALF, 0, 0]);
  Pn([6, .02, -26.6], [188, .9, 1], FLAG, 'stone', [-HALF, 0, 0]);
  Pn([6, .02, -5.4], [188, .9, 1], FLAG, 'stone', [-HALF, 0, 0]);
  Pn([0, .02, -2.5], [200, 1.8, 1], mix(FLAG, COBBLE, .35), 'stone', [-HALF, 0, 0]);                  // the walking line
  Pn([0, .021, 18], [3.2, 34, 1], mix(FLAG, COBBLE, .5), 'stone', [-HALF, 0, 0]);
  // landing steps down to the water, under where David lands
  for (let i = 0; i < 4; i++) B([0, -.95 - .3 * i + .6, CANAL.zS - .25 - .5 * i], [7, 1.2, .5], i ? '#6b6378' : STONE, 'stone');

  // granite seams across the quays and a grid in the square: the lines that make the ground read as a plane in the drop
  for (let x = -98; x <= 98; x += 3.5) {
    Pn([x, .015, -.5], [.22, 12.6, 1], mix(FLAG, COBBLE, .3), 'stone', [-HALF, 0, 0]);
    if (Math.abs(x) > 1) Pn([x, .015, -29.6], [.2, 8.6, 1], mix(FLAG, COBBLE, .3), 'stone', [-HALF, 0, 0]);
  }
  for (let z = 8; z <= 38; z += 5) Pn([0, .016, z], [40, .22, 1], mix(FLAG, COBBLE, .35), 'stone', [-HALF, 0, 0]);
  for (let x = -18; x <= 18; x += 6) Pn([x, .016, 22], [.22, 32, 1], mix(FLAG, COBBLE, .35), 'stone', [-HALF, 0, 0]);
  // Copenhagen's bicycles, parked along the railings and under the north row
  const BIKES = ['#1a1c30', '#3f5d8a', '#c2453c', '#2f6a52', '#e3b04b', '#d9d2ee', '#1a1c30'];
  const bike = (x: number, z: number, c: string) => {
    for (const dx of [-.55, .55]) Cy([x + dx, .36, z], [.7, .04, .7], IRON, 'metal', [HALF, 0, 0]);
    rod([x - .55, .36, z], [x - .1, .9, z], .05, c); rod([x - .1, .9, z], [x + .45, .88, z], .05, c);
    rod([x - .1, .9, z], [x + .02, .36, z], .05, c); rod([x + .02, .36, z], [x + .45, .88, z], .05, c);
    rod([x + .45, .88, z], [x + .55, .36, z], .05, c); B([x - .12, .97, z], [.24, .05, .1], IRON, 'metal');
    B([x + .47, 1.02, z], [.06, .05, .56], IRON, 'metal');
  };
  { const r = random(515); let i = 0;
    for (const x0 of [-42, -30, 20, 31, 44]) for (let k = 0; k < 3; k++) bike(x0 + k * .9 + r() * .3, -4.75 + (k % 2) * .25, BIKES[i++ % BIKES.length]);
    for (const x0 of [-66, -58, 58, 66, 84]) for (let k = 0; k < 2; k++) bike(x0 + k * .9, NZ + 1.4 + (k % 2) * .2, BIKES[i++ % BIKES.length]);
  }
  // ---- the north row: twelve hero fronts facing the camera across the water, then simpler fronts ----
  type Hero = [number, number, string, Roof, Partial<House>];
  const HEROES: Hero[] = [
    [8.6, 4, '#d8913a', 'eaves', { cafe: true, awning: '#2f4f6a', dormers: 2 }],
    [6.4, 3, '#b5402e', 'front', { low: true, depth: 11 }],
    [9.4, 4, '#5877b0', 'eaves', { cafe: true, awning: '#7a2e2e', dormers: 3, roofCol: COPPER }],
    [7.2, 5, '#e5bb4b', 'baroque', { depth: 13 }],
    [8.2, 4, '#dd6a33', 'cross', {}],
    [6.2, 3, '#d39c94', 'front', { low: true, depth: 11 }],
    [10.2, 4, '#e4d8bf', 'eaves', { cafe: true, awning: '#1e2a50', dormers: 2, roofCol: SLATE }],
    [7.0, 4, '#6d9566', 'eaves', { dormers: 1 }],
    [8.0, 5, '#8d5242', 'step', { brick: true, depth: 13 }],
    [6.8, 3, '#cdb06a', 'eaves', { low: true, dormers: 1, cafe: true, awning: '#6b2a2a', depth: 10 }],
    [9.0, 4, '#c4553a', 'eaves', { dormers: 2 }],
    [7.4, 4, '#7d93b8', 'front', {}],
  ];
  const H0 = -HEROES.reduce((a, h) => a + h[0], 0) / 2;
  let hx = H0;
  const cafes: number[] = [];
  HEROES.forEach(([w, floors, col, roof, o], i) => {
    const zf = NZ + [0, .25, -.1, .15, 0, .3, -.15, .1, -.2, .25, 0, .15][i];
    house({ x: hx, w, zf, s: 1, floors, col, roof, lod: 0, seed: 101 + i * 17, lit: .12, ...o });
    if (o.cafe && Math.abs(hx + w / 2) > 18) cafes.push(hx + w / 2);
    hx += w;
  });
  const runRow = (x0: number, x1: number, zf: number, s: 1 | -1, seed: number, cool: number, corner?: 'start' | 'end') => {
    const r = random(seed); let x = x0, prev = -1, i = 0;
    while (x < x1 - .5) {
      let w = 6.4 + r() * 3.8; if (x1 - x - w < 6) w = x1 - x;
      let c = Math.floor(r() * NYHAVN.length); if (c === prev) c = (c + 3) % NYHAVN.length; prev = c;
      const q = r(), roof: Roof = q < .68 ? 'eaves' : q < .88 ? 'front' : 'cross';
      const first = x === x0, last = x + w >= x1 - .01;
      house({
        x, w, zf: zf + (r() - .5) * .5, s, floors: 3 + Math.floor(r() * 2.6), col: mix(NYHAVN[c], HAZE, cool), roof, lod: 1, seed: seed * 7 + i,
        depth: 11 + r() * 2.5, roofCol: r() < .14 ? COPPER : r() < .12 ? SLATE : undefined, brick: NYHAVN[c] === '#8d5242', lit: .1,
        sideWin: corner === 'end' && last ? 1 : corner === 'start' && first ? -1 : undefined, rearStrips: s === -1,
      });
      x += w; i++;
    }
  };
  runRow(-100, H0, NZ, 1, 11, .06);
  runRow(hx, 100, NZ, 1, 12, .06);
  // the south row, across the canal from them, in the shade: its fronts face the water, its backs face the camera
  const SZ = 6;
  runRow(-100, -20, SZ, -1, 13, .16, 'end');
  runRow(20, 100, SZ, -1, 14, .16, 'start');

  // ---- the quays' furniture ----
  // bollards and their chains along the north quay; railings along the south quay, open at the landing steps
  let prevB: XYZ | null = null;
  for (let x = -86; x <= 98; x += 7) {
    if (Math.abs(x - 56) < 4) { prevB = null; continue; }
    const at: XYZ = [x, .45, CANAL.zN - .55];
    Cy(at, [.42, .75, .42], IRON); Cy([x, .87, at[2]], [.5, .12, .5], IRON);
    if(prevB){
      const sag=(t:number):XYZ=>[x-7+7*t,.73-1.54*t*(1-t),at[2]];
      for(let j=0;j<7;j++)rod(sag(j/7),sag((j+1)/7),.055,IRON,'metal',false);
    }
    prevB = at;
    if (Math.abs(x) > 6) { Cy([x + 3.5, .4, CANAL.zS + .5], [.4, .7, .4], IRON); Cy([x + 3.5, .8, CANAL.zS + .5], [.48, .1, .48], IRON); }
  }
  for (const [a, b] of [[-86, -5], [5, 53], [59, 99]] as const) {
    const z = CANAL.zS + 1.1;
    for (let x = a; x <= b; x += 2) Cy([x, .55, z], [.08, 1.1, .08], IRON);
    B([(a + b) / 2, 1.1, z], [b - a, .08, .1], IRON, 'metal'); B([(a + b) / 2, .62, z], [b - a, .05, .06], IRON, 'metal');
  }
  // quay lamps: cast iron posts with a warm lantern, the only street light
  const lamp = (x: number, z: number) => {
    Cy([x, .3, z], [.42, .6, .42], IRON); Cy([x, 2.4, z], [.15, 3.6, .15], IRON); Cy([x, 4.15, z], [.3, .12, .3], IRON);
    kit.orb?.({at:[x,4.54,z],size:[.593,.769,.593],color:WARM[0],surface:'light'});
    for(let i=0;i<4;i++){
      const a=i*HALF+.45;
      rod([x+.14*Math.cos(a),4.16,z+.14*Math.sin(a)],[x+.284*Math.cos(a),4.92,z+.284*Math.sin(a)],.035,IRON,'metal',false);
    }
    Cy([x,4.86,z],[.67,.11,.67],IRON);
    Co([x, 5.12, z], [.78, .48, .78], IRON); Co([x, 5.5, z], [.12, .35, .12], IRON);
  };
  for (const x of [-94, -73, -52, -31, -10, 11, 32, 50, 74, 95]) lamp(x, CANAL.zN - 1.6);
  for (const x of [-84, -60, -36, -14, 14, 36, 62, 84]) lamp(x, CANAL.zS + 1.6);
  // café parasols and tables before the cafés
  cafes.forEach((x, i) => {
    for (const dx of [-2, 2]) {
      const z = NZ + 3.4 + (dx > 0 ? .2 : 0);
      Cy([x + dx, 1.2, z], [.08, 2.4, .08], IRON); Co([x + dx, 2.55, z], [2.8, .7, 2.8], i % 2 ? TRIM : '#7a2e2e', 'flat');
      Cy([x + dx, .75, z], [.8, .06, .8], TRIM_SHADE, 'flat'); Cy([x + dx, .37, z], [.08, .75, .08], IRON);
    }
  });
  // two benches on the south quay, facing the water
  for (const x of [-24, 26]) { B([x, .45, -4.4], [2, .08, .5], '#5a3e2e', 'flat'); B([x, .8, -4.1], [2, .5, .06], '#5a3e2e', 'flat'); for (const dx of [-.85, .85]) B([x + dx, .22, -4.3], [.08, .45, .5], IRON, 'metal'); }
  // the memorial anchor at the canal's head
  {
    const ax = -93, az = -16;
    B([ax, .6, az], [2.4, 1.2, 2.4], '#8d8597', 'stone'); B([ax, 1.25, az], [2, .1, 2], STONE, 'stone');
    Cy([ax, 3.4, az], [.34, 4.2, .34], IRON); B([ax, 5.2, az], [.3, .3, 3.2], IRON, 'metal');
    rod([ax, 1.6, az], [ax - 1.5, 2.9, az], .3, IRON); rod([ax, 1.6, az], [ax + 1.5, 2.9, az], .3, IRON);
    for (const sx of [-1, 1]) B([ax + sx * 1.5, 2.9, az], [.6, .5, .12], IRON, 'metal', [0, 0, sx * .6]);
    Cy([ax, 5.75, az], [.8, .1, .8], IRON, 'metal', [HALF, 0, 0]);
  }
  // the footbridge across the canal near the harbour end
  {
    const bx = 56, zc = -16;
    B([bx, .1, zc], [4.6, .45, 20], '#4a4f7a', 'metal');
    for (const z of [-19.5, -12.5]) B([bx, -.9, z], [3.6, 1.6, 1.2], '#5a5368', 'stone');
    for (const sx of [-1, 1]) {
      for (let z = zc - 9.5; z <= zc + 9.5; z += 1.9) Cy([bx + sx * 2.2, .85, z], [.08, 1.1, .08], IRON);
      B([bx + sx * 2.2, 1.42, zc], [.1, .08, 19.4], IRON, 'metal'); B([bx + sx * 2.2, .85, zc], [.06, .05, 19.4], IRON, 'metal');
    }
  }
  // Reflections are painted continuously in nyhavn.ts, not overlapping cards.

  // ---- the boats: old wooden ships with their masts, and a low canal-tour boat ----
  const boat = (x: number, z: number, L: number, beam: number, dir: 1 | -1, masts: number, k: number) => {
    S.boats++;
    const hulls = ['#1d1a24', '#22403a', '#1e2a50', '#4a2228', '#e9e1d0'], strakes = ['#e6dcc6', '#d9a640', '#f2ecf6', '#d9a640', '#c2453c'];
    const hull = hulls[k % 5], strake = strakes[k % 5], wood = '#b08656', y = -.45, hl = L * .78, cx = x - dir * L * .11;
    // Loft transverse sections. Tuck the stern, carry the beam well forward,
    // then pick up the sheer at the stem. Face order flips on the far quay.
    const sections=[[-.5,.06,.23],[-.47,.62,.18],[-.41,.84,.12],[-.29,.98,.05],
      [-.11,1,0],[.13,.99,.02],[.24,.93,.10],[.32,.79,.19],[.41,.49,.32],[.50,0,.6]];
    const surface=(points:number[],c:string,s:Surface)=>{
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      g.computeVertexNormals();mesh(g,s,c);
    };
    const shell:number[]=[],stripe:number[]=[],deck:number[]=[];
    for(let i=1;i<sections.length;i++){
      const p=(j:number,s:number,t:number):XYZ=>{
        const [u,r,h]=sections[j];
        return [x+dir*L*u*(.944+.056*t),y-1.06+t*(1.97+h),z+s*r*beam*.5*(.59+t*.41)];
      };
      const quad=(out:number[],a:XYZ,b:XYZ,c:XYZ,d:XYZ,sign:number)=>{
        if(sign>0)out.push(...a,...b,...c,...a,...c,...d);else out.push(...a,...c,...b,...a,...d,...c);
      };
      for(const s of [-1,1]){
        quad(shell,p(i-1,s,0),p(i,s,0),p(i,s,.89),p(i-1,s,.89),s*dir);
        quad(stripe,p(i-1,s,.89),p(i,s,.89),p(i,s,1),p(i-1,s,1),s*dir);
      }
      quad(deck,p(i-1,1,1),p(i,1,1),p(i,-1,1),p(i-1,-1,1),dir);
    }
    surface(shell,hull,'plaster');surface(stripe,strake,'plaster');surface(deck,'#926341','flat');
    for(let i=-3;i<=3;i++)B([x,y+.957,z+i*.39],[L*(.69-.058*Math.abs(i)),.019,.03],'#55332e','flat');
    for(const s of [-1,1]){
      rod([x+dir*.30*L,.63,z+s*beam*.41],[x+dir*.34*L,.2,z+s*beam*.435],.34,INK,'metal',false);
      B([x,y+1.1,z+s*beam*.47],[L*.43,.13,.12],strake,'plaster');
    }
    // Hollow deck rail follows the sheer, short returns at the stern.
    for(const s of [-1,1]){
      const stanchion=(t:number,h:number):XYZ=>[x+t*L,y+.955+h+t*t*.93,z+s*beam*(.45-.89*t*t)];
      for(let j=0;j<=8;j++){
        const t=(j-4)*.09;
        rod(stanchion(t,-.074),stanchion(t,.58),.053,IRON,'metal',false);
        if(j>0)rod(stanchion(t-.09,.58),stanchion(t,.58),.083,TRIM,'plaster',false);
      }
      if(Math.abs(x)<48){
        for(const t of [-.21,.16]){
          const f=stanchion(t,-.17);
          const tyre=new THREE.TorusGeometry(.321,.097,5,14);
          tyre.translate(f[0],f[1],z+s*beam*.51);
          mesh(tyre,'metal',INK);
          rod(stanchion(t,.56),[f[0],f[1]+.24,z+s*beam*.51],.052,wood,'flat',false);
        }
      }
    }
    kit.box({at:[cx-dir*hl*.2,y+1.4,z],size:[L*.16,1,beam*.5],color:wood,surface:'flat',profile:'fillet'});                         // the deckhouse
    if(masts===0){
      kit.box({at:[cx,y+1.5,z],size:[beam*.82,1.01,hl*.8],rotate:[0,HALF,0],color:mix(GLASS_SKY,'#9aa6d0',.3),surface:'glass',profile:'fillet'});
      for(let i=-3;i<=3;i++){
        const tx=cx+hl*i*.104;
        for(const s of [-1,1])rod([tx,y+1.01,z+s*beam*.415],[tx,y+1.91,z+s*beam*.399],.093,TRIM,'plaster',false);
        B([tx,y+2.02,z],[.084,.095,beam*.765],TRIM,'plaster');
      }
      return;
    }
    B([cx-dir*hl*.2,y+1.93,z],[L*.19,.13,beam*.59],TRIM_SHADE,'plaster');
    for(const s of [-1,1]){
      for(const dx of [-.042,.042])B([cx-dir*hl*.2+L*dx,y+1.54,z+beam*s*.256],[L*.059,.42,.07],k%2?WARM[1]:GLASS,k%2?'light':'glass');
    }
    const top = y + .9;
    const mastAt = (mx: number, H: number) => {
      Cy([mx, top + H / 2, z], [.3, H, .3], wood, 'flat'); Cy([mx, top + H + 1.2, z], [.16, 2.4, .16], wood, 'flat');
      B([mx, top + H - .3, z], [.18, .14, 2.2], wood, 'flat');                                           // the crosstrees
      Cy([mx - dir * L * .17, top + 2.2, z], [.18, L * .34, .18], wood, 'flat', [0, 0, HALF]);          // the boom
      Cy([mx - dir * L * .17, top + 2.55, z], [.52,L*.32,.52], '#e8dcc4','flat',[0,0,HALF]);                     // the furled sail
      for(let j=0;j<6;j++){
        const u=mx-dir*L*(.04+j*.05);
        Cy([u,top+2.55,z],[.62,.081,.62],'#544438','flat',[0,0,HALF]);
      }
      for (const sz of [-1, 1]) rod([mx, top + H - .3, z + sz * 1.1], [mx, top, z + sz * (beam / 2 - .1)], .05, IRON);   // the shrouds
      return top + H;
    };
    const mainX = cx + dir * L * .1, mh = mastAt(mainX, 11 + L * .35);
    const bowTip: XYZ = [cx + dir * (hl / 2 + L * .22 + 3.4), y + 1.4, z];
    rod([cx + dir * (hl / 2 + L * .2), y + .7, z], bowTip, .2, wood, 'flat');                          // the bowsprit
    rod([mainX, mh, z], bowTip, .05, IRON);                                                             // the forestay
    if (masts > 1) { const mz = mastAt(cx - dir * L * .24, 8 + L * .25); rod([mainX, mh - .5, z], [cx - dir * L * .24, mz, z], .05, IRON); }
    rod([mainX, mh, z], [cx - dir * (hl / 2 - .2), y + .9, z], .05, IRON);                              // the backstay
    const fx = cx - dir * (hl / 2 + .2);                                                                // the Dannebrog at the stern
    Cy([fx, y + 2, z], [.07, 2.2, .07], wood, 'flat');
    B([fx - dir * .6, y + 2.75, z], [1.2, .8, .04], '#c8102e', 'flat');
    B([fx - dir * .45, y + 2.75, z], [.14, .8, .06], '#f6f1ff', 'flat'); B([fx - dir * .6, y + 2.75, z], [1.2, .14, .06], '#f6f1ff', 'flat');
  };
  // north quay (bows west), south quay (bows east); none with a mast over the middle, where David falls
  const NORTH: [number, number, number][] = [[-80, 15, 2], [-62, 13, 1], [-42, 17, 2], [-24, 12, 1], [21, 14, 1], [40, 16, 2], [74, 18, 2], [91, 11, 0]];
  const SOUTH: [number, number, number][] = [[-74, 13, 1], [-53, 16, 2], [-36, 11, 1], [-21, 14, 0], [24, 13, 1], [42, 15, 2], [72, 12, 1], [90, 16, 1]];
  NORTH.forEach(([x, L, m], i) => boat(x, CANAL.zN + 2.6, L, 4.2, -1, m, i));
  SOUTH.forEach(([x, L, m], i) => boat(x, CANAL.zS - 2.5, L, 4, 1, m, i + 2));

  // ---- the city behind: perimeter blocks in haze, their street fronts toward the camera ----
  const SITES = [[28, 92, -118, -80], [-70, -24, -134, -86]];     // Vor Frelsers Kirke, the Marble Church
  const clear = (x0: number, x1: number, z0: number, z1: number) => !SITES.some(([a, b, c, d]) => x0 < b && x1 > a && z0 < d && z1 > c);
  const seg = (x0: number, x1: number, z0: number, z1: number, alongX: boolean, floors: number, col: string, roofCol: string, haze: number, face: 'win' | 'strip' | 'none', r: () => number) => {
    if (!clear(x0, x1, z0, z1)) return;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = x1 - x0, lz = z1 - z0, eave = 3.4 + floors * 3;
    const c = mix(col, HAZE, haze), rc = mix(roofCol, HAZE, haze * .8), span = alongX ? lz : lx, len = alongX ? lx : lz;
    const k = 1.05, oh = .3, rh = k * span / 2, rH = k * (span / 2 + oh), rot: XYZ | undefined = alongX ? [0, HALF, 0] : undefined;
    B([cx, eave / 2, cz], [lx, eave, lz], c, 'plaster');
    G([cx, eave + rh / 2, cz], [span, rh, len], c, 'plaster', rot);
    G([cx, eave + .25 - k * oh + rH / 2, cz], [span + 2 * oh, rH, len - .1], rc, 'roof', rot);
    if (alongX) B([cx, eave - .3, z1 + .12], [lx, .35, .24], mix(TRIM_SHADE, HAZE, haze), 'plaster');
    if (r() < .45) B([cx + (r() - .5) * lx * .6, eave + rh + .5, cz + (r() - .5) * 2], [.8, 2.4, .7], mix(TRIM_SHADE, HAZE, haze), 'plaster');
    if (face !== 'none' && alongX) {
      // Roof windows and ridge caps interrupt the silhouette in the high shot.
      B([cx,eave+rh+.29,cz],[len,.31,.38],mix(rc,TRIM_SHADE,.3),'roof');
      for(let j=0;j<Math.floor(len/3.9);j++){
        const u=x0+2.2+j*3.9;
        B([u,eave+2.13,z1-1.95],[1.47,1.93,2.04],mix(rc,HAZE,.18),'roof');
        Pn([u,eave+2.22,z1-.918],[1.04,1.21,1],GLASS,'glass');
        G([u,eave+3.45,z1-1.95],[1.79,.75,2.42],mix(rc,INK,.18),'roof');
      }
    }
    if (face === 'win' && alongX) {
      const F = front(z1, 1), bays = Math.max(2, Math.round(lx / 3.3)), bw = lx / bays;
      for (let f = 0; f < floors; f++) for (let j = 0; j < bays; j++) win(F, x0 + bw * (j + .5), 3.6 + f * 3 - (f ? 0 : 2), 1.05, 1.6, 2, .07, r);
    } else if (face === 'strip' && alongX) {
      for (let f = 0; f < floors; f++) { Pn([cx, 2.3 + f * 3, z1 + .02], [lx * .84, 1.1, 1], mix(GLASS, HAZE, haze), 'glass'); S.strips++; }
    }
  };
  const block = (x0: number, x1: number, z0: number, z1: number, haze: number, seed: number, face: 'win' | 'strip' | 'none') => {
    const r = random(seed), dw = 10, pick = () => NYHAVN[Math.floor(r() * NYHAVN.length)];
    const roofPick = () => (r() < .22 ? COPPER : r() < .15 ? SLATE : r() < .12 ? BLACK_TILE : mix(TILE, '#7d3330', r() * .6));
    for (const [za, zb, f] of [[z1 - dw, z1, face], [z0, z0 + dw, 'none']] as const) {
      let x = x0;
      while (x < x1 - .5) { let l = 8 + r() * 8; if (x1 - x - l < 7) l = x1 - x; seg(x, x + l, za, zb, true, 3 + Math.floor(r() * 3), pick(), roofPick(), haze, f, r); x += l; }
    }
    for (const xa of [x0, x1 - dw]) seg(xa, xa + dw, z0 + dw, z1 - dw, false, 3 + Math.floor(r() * 3), pick(), roofPick(), haze, 'none', r);
  };
  const XS: [number, number][] = [[-100, -79], [-73, -43], [-37, -7], [-1, 23], [29, 59], [65, 100]];
  XS.forEach(([a, b], i) => { block(a, b, -82, -54, .2, 300 + i, 'win'); block(a, b, -118, -88, .36, 400 + i, 'win'); });
  { const r = random(77); for (let x = -100; x < 100;) { const l = 10 + r() * 14; seg(x, Math.min(100, x + l), -130, -122, true, 3 + Math.floor(r() * 3), NYHAVN[Math.floor(r() * 10)], r() < .3 ? COPPER : TILE, .5, 'none', r); x += l + 2; } }
  // behind the south row, out of the camera's sight except as roofs: the blocks and the square's far side
  [[-100, -62], [-56, -26], [26, 56], [62, 100]].forEach(([a, b], i) => block(a, b, 26, 55, .08, 500 + i, 'none'));
  block(-20, 20, 40, 55, .08, 520, 'none');

  // Side streets pass the frame edges during the half roll. Continue both
  // quays through the periphery rather than exposing a cut end to the model.
  B([0,-4,-93],[680,2,394],'#434565','stone');
  for(const s of [-1,1]){
    B([s*194,-1.5,-77.5],[188,3,105],COBBLE,'stone');
    B([s*194,-1.5,24],[188,3,62],COBBLE,'stone');
    if(s===1)Pn([194,-1.3,-16],[188,18,1],WATER,'water',[-HALF,0,0]);
    else B([-194,-1.5,-16],[188,3,18],COBBLE,'stone');
    for(let i=0;i<4;i++){
      const a=104+i*37;
      block(s>0?a:-a-31,s>0?a+31:-a,-77,-34,.37+i*.12,652+i,'strip');
      block(s>0?a:-a-31,s>0?a+31:-a,-119,-87,.51+i*.08,712+i,'none');
    }
  }
  // ---- far horizon: low hazy roofs beyond the city so the first high frames aren't empty (cheap; remove freely) ----
  B([0, -1.5, -230], [640, 3, 200], mix(COBBLE, HAZE, .5), 'stone');
  { const r = random(91); for (let z = -140; z > -250; z -= 22) for (let x = -170; x < 170;) { const l = 16 + r() * 22, d = 10 + r() * 8; seg(x, x + l, z - d, z, true, 2 + Math.floor(r() * 4), NYHAVN[Math.floor(r() * 10)], r() < .35 ? COPPER : TILE, Math.min(.85, .6 + (-140 - z) / 400), 'none', r); x += l + 4 + r() * 8; } }

  // ---- Vor Frelsers Kirke: brick church, sandstone tower, the black spire wound with its golden stair ----
  const tx = 40, tz = -96;
  {
    B([66, 8.5, tz], [40, 17, 17], BRICK, 'brick');                                                  // the nave, east of the tower
    G([66, 17 + 4.9, tz], [17, 9.8, 40], BRICK, 'brick', [0, HALF, 0]);
    G([66, 17.3 - .55 + 10.4 / 2, tz], [18, 10.4, 39.8], TILE, 'roof', [0, HALF, 0]);
    B([68, 8.5, -96], [14, 17, 32], BRICK, 'brick');                                                  // the transept
    G([68, 17 + 4, -96], [14, 8, 32], BRICK, 'brick');
    G([68, 17.3 - .45 + 8.6 / 2, -96.1], [15, 8.6, 32.2], TILE, 'roof');
    for (const x of [50, 56, 79, 84]) { Pn([x, 8, tz + 8.52], [2, 6.4, 1], GLASS, 'glass'); B([x, 11.35, tz + 8.6], [2.6, .35, .2], SANDSTONE, 'stone'); S.windows++; }
    for (const x of [64.5, 71.5]) { Pn([x, 7.5, -79.98], [2, 6.4, 1], GLASS, 'glass'); S.windows++; }
    Cy([68, 19.5, -79.9], [2.6, .2, 2.6], GLASS, 'glass', [HALF, 0, 0]);
    B([68, 2.4, -79.85], [3, 4.8, .3], SANDSTONE, 'stone'); Pn([68, 2.1, -79.68], [2, 4, 1], '#2b2440', 'plaster');
    for (const x of [61.4, 74.6]) B([x, 8.5, -79.9], [.9, 17, .5], SANDSTONE, 'stone');
    // the tower, two brick stages with sandstone quoins and bands
    B([tx, 18, tz], [12, 36, 12], BRICK, 'brick');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { B([tx + sx * 5.75, 18, tz + sz * 5.75], [1.1, 36, 1.1], SANDSTONE, 'stone'); B([tx + sx * 4.8, 41, tz + sz * 4.8], [1, 10, 1], SANDSTONE, 'stone'); }
    for (const y of [12, 24, 36]) B([tx, y, tz], [12.6, .7, 12.6], SANDSTONE, 'stone');
    B([tx, 41, tz], [10, 10, 10], BRICK, 'brick');
    B([tx, 46.4, tz], [11.4, .9, 11.4], SANDSTONE, 'stone');
    const faces: [number, number, XYZ | undefined][] = [[0, 1, undefined], [0, -1, [0, PI, 0]], [1, 0, [0, HALF, 0]], [-1, 0, [0, -HALF, 0]]];
    for (const [fx, fz, rot] of faces) {
      const at = (half: number, off: number, y: number, n = 0): XYZ => [tx + fx * (half + n) + fz * off, y, tz + fz * (half + n) - fx * off];
      for (const off of [-1.8, 1.8]) {
        Pn(at(5, off, 41.5, .02), [1.5, 4.6, 1], '#141320', 'flat', rot);
        for(let j=0;j<6;j++)B(at(5,off,39.55+j*.64,.095),[1.55,.17,.22],'#74554d','plaster',rot);
        for(let j=0;j<8;j++){
          const corner=(k:number)=>at(5,off+.92*Math.cos(k*PI/8),43.8+.92*Math.sin(k*PI/8),.14);
          rod(corner(j),corner(j+1),.29,SANDSTONE,'stone',false);
        }
      }
      Pn(at(6, 0, 17, .02), [1.6, 5, 1], GLASS, 'glass', rot); S.windows++;
      const disc: XYZ = fz ? [HALF, 0, 0] : [0, 0, HALF];                                               // the clock
      Cy(at(6, 0, 29.5, .06), [4.4, .12, 4.4], GOLD, 'metal', disc); Cy(at(6, 0, 29.5, .12), [3.6, .12, 3.6], SPIRE, 'metal', disc);
      for(let i=0;i<12;i++){
        const a=i*PI/6;
        rod(at(6,1.31*Math.sin(a),29.5+1.31*Math.cos(a),.22),
            at(6,1.68*Math.sin(a),29.5+1.68*Math.cos(a),.22),.14,GOLD,'light',false);
      }
      rod(at(6,0,29.5,.27),at(6,-.86,30.05,.27),.18,GOLD,'light',false);
      rod(at(6,0,29.5,.27),at(6,1.24,30.24,.27),.13,GOLD,'light',false);
      for(const y of [24.6,35.35,45.7])B(at(y>38?5:6,0,y,.15),[y>38?11:12.5,.21,.57],TRIM_SHADE,'stone',rot);
    }
    Pn([tx, 2.6, tz + 6.02], [2.8, 5.2, 1], '#2b2440', 'plaster'); B([tx, 5.4, tz + 6.15], [3.6, .5, .3], SANDSTONE, 'stone');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) Co([tx + sx * 5.3, 47.75, tz + sz * 5.3], [.9, 1.8, .9], SANDSTONE, 'stone');
    // the spire: a dark drum and gallery, the tapering shaft, and four turns of stair winding up it anticlockwise
    Cy([tx, 48.2, tz], [8.8, 2.6, 8.8], SPIRE); Cy([tx, 49.55, tz], [9.8, .22, 9.8], GOLD);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; Cy([tx + 4.75 * Math.sin(a), 50.15, tz + 4.75 * Math.cos(a)], [.09, 1, .09], GOLD); }
    const Y0 = 49.4, H = 37.6, R0 = 3.9;
    Co([tx, Y0 + H / 2, tz], [R0 * 2, H, R0 * 2], SPIRE);
    const shaftR = (y: number) => R0 * (1 - (y - Y0) / H);
    const N = 256, turns = 4, ya = 50.2, yb = 83.2, thick = .45;
    const top: number[] = [], under: number[] = [], edge: number[] = [], railPts: THREE.Vector3[] = [];
    const ring = (i: number) => {
      const t = i / N, y = ya + (yb - ya) * t, a = t * turns * 2 * PI, ri = shaftR(y) - .25, ro = shaftR(y) + 1.5 - .6 * t;
      const c = Math.cos(a), s = -Math.sin(a);
      return { y, c, s, ri, ro };
    };
    for (let i = 0; i < N; i++) {
      const A = ring(i), Bq = ring(i + 1);
      const v = (q: typeof A, rr: number, dy: number) => [tx + q.c * rr, q.y + dy, tz + q.s * rr];
      const quad = (arr: number[], p: number[][]) => arr.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
      quad(top, [v(A, A.ri, 0), v(A, A.ro, 0), v(Bq, Bq.ro, 0), v(Bq, Bq.ri, 0)]);
      quad(under, [v(A, A.ri, -thick), v(A, A.ro, -thick), v(Bq, Bq.ro, -thick), v(Bq, Bq.ri, -thick)].reverse());
      quad(edge, [v(A, A.ro, -thick), v(A, A.ro, 0), v(Bq, Bq.ro, 0), v(Bq, Bq.ro, -thick)].reverse());
      if (i % 2 === 0) railPts.push(new THREE.Vector3(tx + A.c * (A.ro - .08), A.y + .95, tz + A.s * (A.ro - .08)));
      if (i % 4 === 0) Cy([tx + A.c * (A.ro - .08), A.y + .48, tz + A.s * (A.ro - .08)], [.07, .96, .07], GOLD);
    }
    const geo = (arr: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); return g; };
    mesh(geo(top), 'metal', '#3a3140');
    mesh(geo(under), 'metal', SPIRE);
    mesh(geo(edge), 'metal', GOLD);                                                                     // the gilt fascia: the helix you read from far away
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 320, .08, 4, false), 'metal', GOLD);
    // the gilt globe and the Christ with his banner
    const globe = mesh(new THREE.SphereGeometry(1.5, 14, 10), 'metal', GOLD); globe.position.set(tx, 88.2, tz);
    Cy([tx, 90.7, tz], [.55, 2.2, .55], GOLD); Cy([tx, 92.05, tz], [.42, .45, .42], GOLD);
    Cy([tx + .55, 91.3, tz], [.09, 3.6, .09], GOLD); B([tx + 1, 92.6, tz], [.9, .6, .05], GOLD, 'metal');
  }

  // ---- Frederik's Church, the Marble Church: the pale rotunda, paired columns round the drum, the ribbed copper dome ----
  {
    const mx = -48, mz = -112, marble = mix('#e9e2d4', HAZE, .18), marbleD = mix('#bfb6a8', HAZE, .25), copper = mix(COPPER, HAZE, .12);
    Cy([mx, 11, mz], [36, 22, 36], marble, 'stone');
    Cy([mx, 22.4, mz], [37.4, .9, 37.4], marbleD, 'stone');
    Cy([mx, 24.3, mz], [33, 3, 33], marble, 'stone');
    Cy([mx, 29, mz], [30, 6.4, 30], marble, 'stone');
    Cy([mx, 32.4, mz], [32, .7, 32], marbleD, 'stone');
    for (let i = 0; i < 12; i++) for (const d of [-.07, .07]) { const a = (i + .5) / 12 * 2 * PI + d; Cy([mx + 15.7 * Math.sin(a), 29, mz + 15.7 * Math.cos(a)], [.7, 6.2, .7], marble, 'stone'); }
    for (let i = 0; i < 12; i++) {                                                                       // tall windows on the facets, two storeys
      const a = (i + .5) / 12 * 2 * PI; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .7) continue;
      for (const y of [6.5, 15.5]) { Pn([mx + 17.42 * Math.sin(a), y, mz + 17.42 * Math.cos(a)], [2.2, 4.6, 1], mix(GLASS, HAZE, .15), 'glass', [0, a, 0]); S.windows++; }
    }
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      const point=(dx:number,y:number,r:number):XYZ=>[mx+r*Math.sin(a)+dx*Math.cos(a),y,mz+r*Math.cos(a)-dx*Math.sin(a)];
      B(point(0,29,15.18),[2.3,4.74,.59],GLASS,'glass',[0,a,0]);
      B(point(0,29,15.51),[.14,4.74,.09],TRIM,'stone',[0,a,0]);
      B(point(0,30,15.53),[2.34,.15,.12],TRIM,'stone',[0,a,0]);
      B(point(0,25.95,15.41),[3.12,.42,1.1],marbleD,'stone',[0,a,0]);
      B(point(0,32,15.41),[3.12,.47,1.1],marbleD,'stone',[0,a,0]);
    }
    const dome = mesh(new THREE.SphereGeometry(15, 32, 10, 0, 2 * PI, 0, HALF), 'metal', copper);
    dome.position.set(mx, 32.7, mz); dome.scale.set(1, 1.12, 1);
    for (let i = 0; i < 12; i++) {                                                                       // the gilt ribs
      const a = i / 12 * 2 * PI, pts: THREE.Vector3[] = [];
      for (let j = 0; j <= 12; j++) { const ph = j / 12 * HALF * .94, r = 15.15; pts.push(new THREE.Vector3(mx + r * Math.sin(ph) * Math.sin(a), 32.7 + 1.12 * r * Math.cos(ph), mz + r * Math.sin(ph) * Math.cos(a))); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, .22, 3, false), 'metal', mix(GOLD, HAZE, .12));
    }
    Cy([mx, 51, mz], [5.2, 3.8, 5.2], marble, 'stone');                                                 // the lantern
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; Cy([mx + 2.75 * Math.sin(a), 51, mz + 2.75 * Math.cos(a)], [.3, 3.6, .3], marbleD, 'stone'); }
    Cy([mx, 53.1, mz], [6, .4, 6], copper); Co([mx, 54.6, mz], [5.2, 2.6, 5.2], copper);
    Cy([mx, 56.4, mz], [.8, .8, .8], GOLD); Co([mx, 58, mz], [.35, 2.6, .35], GOLD);
    // the portico toward the camera
    B([mx, .6, mz + 21], [22, 1.2, 8], marbleD, 'stone');
    for (let i = 0; i < 6; i++) Cy([mx - 8.5 + 3.4 * i, 8.7, mz + 24], [1.3, 15, 1.3], marble, 'stone');
    B([mx, 9, mz + 18.6], [18, 18, 2], marble, 'stone'); Pn([mx, 4.2, mz + 19.62], [3.4, 6.8, 1], '#2b2440', 'plaster');
    B([mx, 17.3, mz + 21.4], [21.4, 2.2, 7.4], marble, 'stone');
    G([mx, 20.6, mz + 21.4], [21.8, 4.4, 7.6], marble, 'stone');
  }

  // ---- a copper needle far off (Nikolaj), to give the skyline a second, quieter point ----
  {
    const nx = -84, nz = -124, b = mix(BRICK, HAZE, .45), cu = mix(COPPER, HAZE, .3);
    B([nx, 14, nz], [9, 28, 9], b, 'brick'); B([nx, 28.3, nz], [9.8, .7, 9.8], mix(SANDSTONE, HAZE, .4), 'stone');
    Cy([nx, 30.6, nz], [7, 4, 7], cu); Cy([nx, 34.1, nz], [5, 3, 5], cu); Co([nx, 48.6, nz], [4.6, 26, 4.6], cu);
    Cy([nx, 61.9, nz], [.7, .7, .7], GOLD);
  }

  return {
    name: 'Copenhagen',
    fall: [95, 5.8],
    // the south quay's flagstone walk, two metres in from the water: ground all the way, lamps at x = ±14
    walk: { y: .3, z: -2.5, left: -17, right: 17, stops: [{ x: -14, half: 1.2 }, { x: 14, half: 1.2 }] },
    focus: [tx, 66, tz],
  };
}
