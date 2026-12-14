// Florence at dawn, as a built set: the Arno running across the frame (along X), the near lungarno's
// parapet and lamps at the bottom of the frame, the Ponte Vecchio crossing lower right on three real
// segmental arches with its goldsmiths' shops hung over the water and the Vasari corridor along its top,
// the far lungarno where the little David walks, and behind it a sea of low hipped terracotta roofs with
// Santa Maria del Fiore rising mid-left: the ribbed octagonal dome on its marble drum, the three tribunes,
// the nave, and Giotto's campanile by the facade. Palazzo Vecchio's tower and the Uffizi stand right,
// the Bargello and the Badia between, San Lorenzo's smaller dome behind, Fiesole's hills last.
// World metres, ground Y = 0, +X east (downstream is -X), -Z north (away from the camera).
// Real relationships, compressed: the landmarks are drawn at ~0.72 of their size and the distances between
// them pulled in so one lens holds river, bridge and cathedral. See docs/art-direction/spatial-florence.md.
import * as THREE from 'three';
import type { CityKit, CitySpec, Surface, XYZ } from './types';

const PI = Math.PI, HALF = PI / 2;
// ---- the dawn palette: warm limestone and terracotta in the key, shadows going plum ----
const STUCCO = ['#dba35c', '#e8c27c', '#c97f4c', '#ead3a4', '#bf6c48', '#d9b07a', '#d4925f', '#e3b98a'];
const CALM = ['#ead3a4', '#e3c79a', '#dcc4a0', '#e8d6b4'];
const TILES = ['#b5523a', '#c2643f', '#a64833', '#b95c3e', '#9e4634'];
const PLUM = '#846075', HAZE = '#c5a8a2', DEEP = '#403147';
const MARBLE = '#efe6d8', MARBLE_SH = '#d9cdc2', GREEN = '#3f6a5a', PINK = '#d99e94';
const PFORTE = '#a97e57', PFORTE_D = '#8a6448', SERENA = '#8f8e9c', SHUTTER = '#4f7458';
const GLASS = '#3a3046', LIT = ['#ffd9a0', '#ffe2b9', '#f2b27a'];
const STONE = '#a8968a', COPING = '#dccab2', PAVING = '#8d7d7c', ROAD = '#6c6070', WATER = '#8a7f9c';
const IRON = '#2a2433', WOOD = '#5a3e3a', GOLD = '#e8b65c', DOME_TILE = '#b9553b';

function hex(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a: string, b: string, k: number) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const pick = <T>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];

/** Filled by buildFlorence, for the inspector and the art-direction counts. */
export const florenceStats = { parts: 0, windows: 0, houses: 0, hips: 0, bespokeTriangles: 0, bespokeMeshes: 0 };

// The set's fixed coordinates, shared with the notes.
const ARNO = { zS: 3, zN: -40, water: -9 };                 // embankment faces and the water level
const DUOMO = { x: -22, z: -108, R: 20 };                    // dome centre, drum corner radius
const BRIDGE = { x: 30, half: 7, road: 3.5 };                // stone structure x 23..37, roadway x 26.5..33.5
const WALK_Z = -45;

type Dir = '+z' | '-z' | '+x' | '-x';
interface Frame { p: (u: number, v: number, n: number) => XYZ; sz: (a: number, b: number, c: number) => XYZ; rot: XYZ; disc: XYZ }
const frame = (d: Dir, at: number): Frame => {
  if (d === '+z') return { p: (u, v, n) => [u, v, at + n], sz: (a, b, c) => [a, b, c], rot: [0, 0, 0], disc: [HALF, 0, 0] };
  if (d === '-z') return { p: (u, v, n) => [u, v, at - n], sz: (a, b, c) => [a, b, c], rot: [0, PI, 0], disc: [HALF, 0, 0] };
  if (d === '+x') return { p: (u, v, n) => [at + n, v, u], sz: (a, b, c) => [c, b, a], rot: [0, HALF, 0], disc: [0, 0, HALF] };
  return { p: (u, v, n) => [at - n, v, u], sz: (a, b, c) => [c, b, a], rot: [0, -HALF, 0], disc: [0, 0, HALF] };
};

/** Collects triangles and turns each to face away from a reference point: bespoke geometry is one-sided. */
class Tris {
  pos: number[] = [];
  tri(a: XYZ, b: XYZ, c: XYZ, ref: XYZ) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const dx = (a[0] + b[0] + c[0]) / 3 - ref[0], dy = (a[1] + b[1] + c[1]) / 3 - ref[1], dz = (a[2] + b[2] + c[2]) / 3 - ref[2];
    if (nx * dx + ny * dy + nz * dz < 0) this.pos.push(...a, ...c, ...b); else this.pos.push(...a, ...b, ...c);
  }
  quad(a: XYZ, b: XYZ, c: XYZ, d: XYZ, ref: XYZ) { this.tri(a, b, c, ref); this.tri(a, c, d, ref); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.computeVertexNormals(); return g; }
}

// A hip roof as a unit prism: base [-.5,.5]^2 at y=-.5, ridge along Z at y=.5 from -r to r. Three ridge lengths.
function hipGeometry(r: number) {
  const t = new Tris(), A: XYZ = [-.5, -.5, -.5], B: XYZ = [.5, -.5, -.5], C: XYZ = [.5, -.5, .5], D: XYZ = [-.5, -.5, .5];
  const R1: XYZ = [0, .5, -r], R2: XYZ = [0, .5, r], o: XYZ = [0, -.2, 0];
  if (r > 0) { t.quad(B, C, R2, R1, o); t.quad(D, A, R1, R2, o); } else { t.tri(B, C, R1, o); t.tri(D, A, R1, o); }
  t.tri(A, B, R1, o); t.tri(C, D, R2, o); t.quad(A, B, C, D, [0, 0, 0]);
  return t.geometry();
}

export function buildFlorence(kit: CityKit): CitySpec {
  const S = florenceStats;
  S.parts = S.windows = S.houses = S.hips = S.bespokeTriangles = S.bespokeMeshes = 0;
  const B = (at: XYZ, size: XYZ, color: string, surface: Surface = 'plaster', rotate?: XYZ) => { S.parts++; kit.box({ at, size, color, surface, rotate }); };
  const Pn = (at: XYZ, size: XYZ, color: string, surface: Surface = 'flat', rotate?: XYZ) => { S.parts++; kit.panel({ at, size, color, surface, rotate }); };
  const Cy = (at: XYZ, size: XYZ, color: string, surface: Surface = 'stone', rotate?: XYZ) => { S.parts++; kit.cylinder({ at, size, color, surface, rotate }); };
  const Co = (at: XYZ, size: XYZ, color: string, surface: Surface = 'roof', rotate?: XYZ) => { S.parts++; kit.cone({ at, size, color, surface, rotate }); };
  const G = (at: XYZ, size: XYZ, color: string, surface: Surface = 'roof', rotate?: XYZ) => { S.parts++; kit.gable({ at, size, color, surface, rotate }); };
  const mesh = (geo: THREE.BufferGeometry, surface: Surface, color: string) => {
    const m = new THREE.Mesh(geo, kit.material(surface, color)); m.raycast = () => {};
    const idx = geo.getIndex(); S.bespokeTriangles += (idx ? idx.count : geo.getAttribute('position').count) / 3; S.bespokeMeshes++;
    kit.add(m); return m;
  };
  const haze = (c: string, z: number) => mix(c, HAZE, Math.max(0, Math.min(.5, (-z - 80) / 160)));
  // hip roofs: instanced in three ridge lengths, one draw each
  const HIPR = [0, .18, .32];
  const hips: { at: XYZ; size: XYZ; rot: number; color: string }[][] = [[], [], []];
  const hip = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, color: string) => {
    const w = x1 - x0, d = z1 - z0, long = Math.max(w, d), short = Math.min(w, d), want = .5 - short / (2 * long);
    let k = 0; HIPR.forEach((r, i) => { if (Math.abs(r - want) < Math.abs(HIPR[k] - want)) k = i; });
    hips[k].push({ at: [(x0 + x1) / 2, y + h / 2, (z0 + z1) / 2], size: d >= w ? [w, h, d] : [d, h, w], rot: d >= w ? 0 : HALF, color });
    S.hips++; S.parts++;
  };

  // Continuous mouldings on pitched roofs, tracery, oars and marble cornices.
  const spar=(a:XYZ,b:XYZ,w:number,h:number,col:string,surf:Surface='stone')=>{
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    B([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],
      [Math.hypot(x,y,z)+.012,h,w],col,surf,[0,Math.atan2(-z,x),Math.atan2(y,Math.hypot(x,z))]);
  };
  const lunette=(f:Frame,x:number,y:number,r:number,n:number,col:string,w=.17)=>{
    const at=(i:number)=>f.p(x+r*Math.cos(PI*i/10),y+r*Math.sin(PI*i/10),n);
    for(let i=0;i<10;i++)spar(at(i),at(i+1),w,w,col);
  };
  // ================= the ground: lungarni, the embankments, the Arno =================
  B([0, -.3, -116], [270, .6, 152], PAVING, 'stone');                                    // the north city, z -40..-192
  B([0, -.3, 37], [270, .6, 68], PAVING, 'stone');                                        // the Oltrarno, z 3..71
  B([0, -.35, -260], [520, .5, 140], mix(HAZE, '#7d8a6a', .35), 'flat');                  // the plain to the hills
  Pn([0, ARNO.water, (ARNO.zS + ARNO.zN) / 2], [300, ARNO.zS - ARNO.zN + 1, 1], WATER, 'water', [-HALF, 0, 0]);
  for (const [z, s] of [[ARNO.zS, 1], [ARNO.zN, -1]] as const) {                           // the embankment walls and their wet line
    B([0, ARNO.water / 2 - .3, z + s * 1.2], [270, -ARNO.water + .6, 2.4], STONE, 'stone');
    B([0, ARNO.water + .35, z - s * .02], [270, .7, .1], mix(STONE, DEEP, .45), 'stone');
    for (let x = -126; x < 130; x += 21) B([x, ARNO.water + 1.7, z - s * .05], [.9, .9, .1], mix(STONE, DEEP, .6), 'stone');   // drains
  }
  // the north lungarno: a raised promenade along the parapet (the walk), the road, the pavement at the palazzi
  B([0, .2, -43.9], [270, .4, 7.8], mix(PAVING, COPING, .25), 'stone');                  // promenade z -40..-47.8, top y .4
  B([0, .02, -49.9], [270, .06, 4.2], ROAD, 'flat');
  for (let x = -128; x < 130; x += 3.2) B([x, .41, -46], [.05, .02, 3.6], mix(PAVING, DEEP, .3), 'flat');                // slab joints
  // the south lungarno, along the bottom of the frame
  B([0, .02, 9], [270, .06, 8], ROAD, 'flat'); B([0, .15, 4.6], [270, .3, 3.2], mix(PAVING, COPING, .2), 'stone');
  // the parapets: rough stone under a pale coping
  const parapet = (z: number, y0: number, gaps: [number, number][]) => {
    let a = -134;
    for (const [g0, g1] of gaps.concat([[134, 135]])) {
      const L = g0 - a, cx = (a + g0) / 2;
      if (L > .5) { B([cx, y0 + .42, z], [L, .84, .6], STONE, 'stone'); B([cx, y0 + .92, z], [L + .1, .16, .78], COPING, 'stone'); }
      a = g1;
    }
  };
  parapet(ARNO.zN - .3, .4, [[BRIDGE.x - BRIDGE.half, BRIDGE.x + BRIDGE.half]]);
  parapet(ARNO.zS + .3, .3, [[BRIDGE.x - BRIDGE.half, BRIDGE.x + BRIDGE.half]]);
  // the lamps: cast-iron posts on the parapet with a warm lantern still lit at dawn
  const lamp = (x: number, z: number, y0: number) => {
    Cy([x, y0 + 1.25, z], [.42, .5, .42], IRON, 'metal'); Cy([x, y0 + 2.9, z], [.14, 3, .14], IRON, 'metal');
    kit.orb?.({at:[x,y0+4.69,z],size:[.528,.71,.528],color:LIT[0],surface:'light'});
    for(const [v,r] of [[1.42,.472],[1.65,.284],[4.32,.357],[4.99,.616]])Cy([x,y0+v,z],[r,.103,r],IRON,'metal');
    for(const s of [-1,1])spar([x+s*.129,y0+4.32,z+.112],[x+s*.232,y0+5,z+.112],.047,.052,IRON,'metal');
    Co([x, y0 + 5.2, z], [.74, .4, .74], IRON, 'metal');
  };
  const lampsN: number[] = [];
  for (let x = -116; x < 128; x += 16) { if (Math.abs(x - BRIDGE.x) < 10) continue; lamp(x, ARNO.zN - .3, .4); lampsN.push(x); }
  for (let x = -124; x < 128; x += 16) if (Math.abs(x - BRIDGE.x) > 10) lamp(x, ARNO.zS + .3, .3);
  // the river: a few skiffs moored at the north wall and a scull from the rowing club pulling upstream
  const skiff = (x: number, z: number, a: number, col: string) => {
    const hull=new Tris();
    for(const s of [-1,1]){
      const pt=(i:number,k:number):XYZ=>{
        const t=i/8-1,u=t*(3.01+k*.17),v=s*(1-t*t)*(.47+.16*k);
        return [x+u*Math.cos(a)+v*Math.sin(a),ARNO.water-.25+k*.411+t*t*.215,z-u*Math.sin(a)+v*Math.cos(a)];
      };
      for(let j=0;j<16;j++){
        for(let k=0;k<2;k++)hull.quad(pt(j,k),pt(j+1,k),pt(j+1,k+1),pt(j,k+1),[x,ARNO.water+.76,z]);
        spar(pt(j,2),pt(j+1,2),.089,.075,COPING,'flat');
      }
      for(const j of [4,8,12])spar(pt(j,2),pt(16-j,2),.039,.053,WOOD,'flat');
    }
    const g=hull.geometry();mesh(g,'flat',col);
    for(const t of [-1.57,0,1.57])B([x+t*Math.cos(a),ARNO.water+.536,z-t*Math.sin(a)],[.35,.09,t===0?1.58:1.22],PFORTE,'flat',[0,a,0]);
  };
  skiff(-58, -37.5, .04, '#3e5a62'); skiff(-50, -37.8, -.03, WOOD); skiff(68, -37.4, .02, '#6a3a34'); skiff(-96, 0, .1, '#3e5a62');
  B([-9, ARNO.water + .15, -21], [9, .22, .42], MARBLE_SH, 'flat', [0, .05, 0]);
  // The four are caught at the same instant just after the catch.
  for(let i=0;i<4;i++){
    const x=-12.2+i*2.1,z=-21-(x+9)*.05,y=ARNO.water,s=i%2?1:-1;
    const jersey=i===0?'#a54e39':'#2c3a5a';
    B([x,y+.61,z],[.4,.6,.4],jersey,'flat',[0,0,-.36]);
    kit.orb?.({at:[x+.12,y+1.05,z],size:[.31,.36,.31],color:WOOD,surface:'flat'});
    spar([x+.09,y+.8,z],[x+.45,y+.64,z-s*.16],.13,.12,PFORTE,'flat');
    spar([x+.45,y+.64,z-s*.16],[x-.94,y+.09,z+s*2.68],.065,.07,WOOD,'flat');
    spar([x-.94,y+.09,z+s*2.68],[x-1.13,y+.01,z+s*3.11],.21,.1,jersey,'flat');
  }

  // ================= the fabric: stucco palazzi, persiane, the gronda, low hips of coppi =================
  const win = (F: Frame, u: number, y0: number, ww: number, wh: number, lod: number, lit: number, r: () => number) => {
    const q = r(), yc = y0 + wh / 2;
    if (q < lit) Pn(F.p(u, yc, .03), [ww, wh, 1], pick(LIT, r), 'light', F.rot);
    else if (q < lit + .56) Pn(F.p(u, yc, .03), [ww, wh, 1], mix(SHUTTER, PLUM, r() * .25), 'flat', F.rot);       // closed persiane
    else {
      Pn(F.p(u, yc, .03), [ww, wh, 1], GLASS, 'glass', F.rot);
      if (lod === 0) for (const s of [-1, 1]) Pn(F.p(u + s * ww * .78, yc, .05), [ww * .5, wh, 1], SHUTTER, 'flat', F.rot);   // leaves folded back
    }
    S.windows++;
    if(lod===0&&Math.abs(u)<55){
      for(const s of [-1,1])B(F.p(u+s*(ww*.5+.056),yc,.085),F.sz(.115,wh,.155),SERENA,'stone');
      if(q<lit||q>=lit+.56){
        B(F.p(u,yc,.096),F.sz(.065,wh,.1),WOOD,'flat');
        B(F.p(u,yc+.17,.093),F.sz(ww,.061,.11),WOOD,'flat');
      }else{
        B(F.p(u,yc,.078),F.sz(.055,wh,.074),DEEP,'flat');
        for(let j=1;j<=4;j++)B(F.p(u,y0+wh*j/5,.077),F.sz(ww-.1,.049,.073),'#2d4c42','flat');
      }
      if(wh>2&&Math.sin(3.9*u+y0)>.53){
        B(F.p(u,y0-.04,.43),F.sz(1.96,.19,.87),COPING,'stone');
        B(F.p(u,y0+.78,.87),F.sz(1.87,.062,.062),IRON,'metal');
        for(let j=-4;j<=4;j++)B(F.p(u+j*.226,y0+.4,.87),F.sz(.042,.78,.042),IRON,'metal');
        B(F.p(u-.19,y0+.17,.51),F.sz(.87,.31,.4),TILES[1],'plaster');
        for(let j=-2;j<=2;j++)kit.orb?.({at:F.p(u-.19+j*.18,y0+.38+.08*Math.sin(j),.51),
          size:[.24,.25,.26],color:j%2?GREEN:'#a9484a',surface:'plaster'});
      }
    }
    if (lod === 0) { B(F.p(u, y0 + wh + .14, .1), F.sz(ww + .5, .26, .2), SERENA, 'stone'); B(F.p(u, y0 - .08, .14), F.sz(ww + .46, .15, .28), SERENA, 'stone'); }
    else if (lod === 1) B(F.p(u, y0 - .07, .1), F.sz(ww + .3, .14, .2), SERENA, 'stone');
  };
  interface Casa { x0: number; x1: number; z0: number; z1: number; face: Dir; floors: number; col: string; lod: number; seed: number; lit?: number; shops?: boolean; altana?: number; sideWin?: Dir }
  const casa = (h: Casa) => {
    S.houses++;
    const r = random(h.seed), lod = h.lod, W = h.x1 - h.x0, D = h.z1 - h.z0, cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
    const g = 4.4, st = 3.4, H = g + st * (h.floors - 1) + .7, wall = h.col, lit = h.lit ?? .06;
    B([cx, H / 2, cz], [W, H, D], wall, 'plaster');
    const faceAt = h.face === '+z' ? h.z1 : h.face === '-z' ? h.z0 : h.face === '+x' ? h.x1 : h.x0;
    const along = h.face === '+z' || h.face === '-z' ? [h.x0, h.x1] : [h.z0, h.z1];
    const L = along[1] - along[0], F = frame(h.face, faceAt);
    const facade = (F: Frame, a0: number, len: number, shops: boolean) => {
      const bays = Math.max(1, Math.round(len / 3.4)), bw = len / bays, ww = Math.min(1.15, bw * .42);
      if (lod < 2) B(F.p(a0 + len / 2, g / 2, .1), F.sz(len, g, .2), mix(wall, PFORTE, .45), 'stone');     // the rusticated ground floor
      if (lod === 0) for (let f = 1; f < h.floors; f++) B(F.p(a0 + len / 2, g + st * (f - 1) - .05, .1), F.sz(len, .16, .2), SERENA, 'stone');   // string courses
      for (let j = 0; j < bays; j++) {
        const u = a0 + bw * (j + .5);
        if (lod < 2) {                                                                              // the ground floor's arched openings
          const sw = Math.min(2.6, bw * .62), q = r(), col = shops && q < .2 ? pick(LIT, r) : q < .55 ? WOOD : GLASS, surf: Surface = shops && q < .2 ? 'light' : 'flat';
          Pn(F.p(u, 1.45, .22), [sw, 2.9, 1], col, surf, F.rot);
          if(lod===0){
            Cy(F.p(u,2.9,.207),[sw,.06,sw],col,surf,F.disc);
            if(Math.abs(u)<62){
              lunette(F,u,2.9,sw*.5+.1,.31,COPING,.23);
              for(const s of [-1,1]){
                B(F.p(u+s*(sw*.5+.1),1.46,.29),F.sz(.22,2.92,.3),COPING,'stone');
                B(F.p(u+s*(sw*.5+.1),2.87,.32),F.sz(.34,.22,.39),SERENA,'stone');
              }
              B(F.p(u,1.49,.28),F.sz(.095,2.97,.095),WOOD,'flat');
              B(F.p(u,2.87,.29),F.sz(sw,.12,.12),WOOD,'flat');
              if(shops&&q<.52){
                const cloth=q<.2?'#954637':'#42675c';
                spar(F.p(u-sw*.58,2.62,1.27),F.p(u+sw*.58,2.62,1.27),.12,.28,cloth,'plaster');
                for(let j=-3;j<=3;j++)B(F.p(u+j*sw*.164,2.91,.77),
                  [sw*.166,.085,1.21],j%2===0?CALM[0]:cloth,'plaster',[.48,F.rot[1],0]);
              }
            }
          }
          S.windows++;
        }
        for (let f = 1; f < h.floors; f++) win(F, u, g + st * (f - 1) + .55, ww, f === h.floors - 1 ? 1.55 : 2.05, lod, lit, r);
      }
    };
    facade(F, along[0], L, !!h.shops);
    if (h.sideWin) {                                                                                // a corner palazzo shows a second front
      const sF = frame(h.sideWin, h.sideWin === '+x' ? h.x1 : h.sideWin === '-x' ? h.x0 : h.sideWin === '+z' ? h.z1 : h.z0);
      const sa = h.sideWin === '+x' || h.sideWin === '-x' ? [h.z0, h.z1] : [h.x0, h.x1];
      facade(sF, sa[0], sa[1] - sa[0], false);
    }
    // the gronda: the deep eaves on their rafters, the shadow under them, then the low hip of coppi
    const oh = lod === 2 ? .8 : 1.15;
    B([cx, H - .2, cz], [W + 2 * oh, .4, D + 2 * oh], mix(wall, PLUM, .55), 'plaster');
    if (lod === 0) B([cx, H - .52, cz], [W + .6, .25, D + .6], mix(wall, DEEP, .55), 'plaster');
    const roof = haze(pick(TILES, r), cz), rh = Math.tan(.38) * Math.min(W, D) / 2 + .2;
    hip(h.x0 - oh, h.x1 + oh, h.z0 - oh, h.z1 + oh, H, rh, roof);
    // Tuscan chimneys: a stucco stack under its own little tiled roof
    const nc = lod === 2 ? (r() < .5 ? 1 : 0) : 1 + (r() < .5 ? 1 : 0);
    for (let i = 0; i < nc; i++) {
      const px = h.x0 + W * (.2 + .6 * r()), pz = h.z0 + D * (.25 + .5 * r()), yb = H + rh * .2, yt = H + rh * .85 + 2;
      B([px, (yb + yt) / 2, pz], [.75, yt - yb, .75], mix(wall, '#f0e2c8', .3));
      B([px, yt + .1, pz], [1.2, .22, 1.2], roof, 'roof');
    }
    // an altana: the open roof loggia, four posts under a tiled roof
    if (lod < 2 && r() < (h.altana ?? .14)) {
      const ax = cx + (r() - .5) * W * .3, az = cz + (r() - .5) * D * .3, aw = Math.min(5, W * .5), ad = Math.min(3.6, D * .4), ay = H + rh * .55;
      B([ax, ay + .1, az], [aw + .2, .2, ad + .2], mix(wall, PLUM, .2));
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B([ax + sx * (aw / 2 - .2), ay + 1.4, az + sz * (ad / 2 - .2)], [.35, 2.6, .35], mix(wall, '#f4e6cc', .3));
      B([ax, ay + 1.3, az - ad / 2 + .15], [aw, 2.4, .3], mix(wall, PLUM, .3));
      hip(ax - aw / 2 - .4, ax + aw / 2 + .4, az - ad / 2 - .4, az + ad / 2 + .4, ay + 2.7, 1, roof);
    }
    return H;
  };
  // a run of palazzi along a street front: widths, heights and colours vary, never two alike side by side
  const row = (x0: number, x1: number, zf: number, face: '+z' | '-z', depth: number, seed: number, o: { lod: number; floors: [number, number]; calm?: [number, number]; lit?: number; shops?: boolean; altana?: number; ends?: boolean }) => {
    const r = random(seed); let x = x0, i = 0, prev = -1;
    while (x < x1 - 3) {
      let w = 8 + r() * 9; if (x1 - x - w < 6) w = x1 - x;
      let c = Math.floor(r() * STUCCO.length); if (c === prev) c = (c + 3) % STUCCO.length; prev = c;
      const mid = x + w / 2, calm = o.calm && mid > o.calm[0] && mid < o.calm[1];
      const zz = zf + (r() - .5) * .6, z0 = face === '+z' ? zz - depth : zz, z1 = face === '+z' ? zz : zz + depth;
      const first = i === 0, last = x + w >= x1 - .01;
      casa({
        x0: x, x1: x + w, z0, z1, face, floors: o.floors[0] + Math.floor(r() * (o.floors[1] - o.floors[0] + 1)),
        col: haze(calm ? pick(CALM, r) : STUCCO[c], zf), lod: o.lod, seed: seed * 31 + i, lit: o.lit, shops: o.shops, altana: o.altana,
        sideWin: o.ends && last ? '+x' : o.ends && first ? '-x' : undefined,
      });
      x += w; i++;
    }
  };
  // ---- the far lungarno: the hero row behind the walk; calm creams directly behind the actor ----
  row(-124, BRIDGE.x - 6, -52, '+z', 13, 11, { lod: 0, floors: [4, 5], calm: [-22, 20], lit: .07, shops: true, altana: .25, ends: true });
  // ---- the Oltrarno row, along the bottom edge of the frame: backs to the camera's side, fronts to the river ----
  row(-124, -24, ARNO.zS + 13, '-z', 12, 21, { lod: 1, floors: [4, 5], lit: .05, ends: true });
  row(BRIDGE.x + 12, 124, ARNO.zS + 13, '-z', 12, 22, { lod: 1, floors: [3, 5], lit: .05 });
  row(-124, -26, 36, '-z', 12, 23, { lod: 2, floors: [3, 4] }); row(26, 124, 36, '-z', 12, 24, { lod: 2, floors: [3, 4] });
  row(-124, -28, 66, '+z', 12, 25, { lod: 2, floors: [3, 4] }); row(28, 124, 66, '+z', 12, 26, { lod: 2, floors: [3, 4] });
  // ---- the blocks behind: every street front faces the camera (+z) or turns its back (-z) ----
  const KEEP_OUT: [number, number, number, number][] = [
    [-82, 18, -150, -68],          // the cathedral and its piazza
    [38, 96, -128, -46],           // the Uffizi, Piazza della Signoria and Palazzo Vecchio
    [34, 50, -146, -126],          // the Bargello and the Badia
    [-90, -46, -186, -152],        // San Lorenzo
  ];
  const free = (x0: number, x1: number, z0: number, z1: number) => KEEP_OUT.every(([a, b, c, d]) => x1 <= a || x0 >= b || z1 <= c || z0 >= d);
  const blockRow = (zf: number, face: '+z' | '-z', depth: number, seed: number, lod: number) => {
    const r = random(seed); let x = -126;
    while (x < 124) {
      const len = 22 + r() * 18, x1 = Math.min(126, x + len), z0 = face === '+z' ? zf - depth : zf, z1 = face === '+z' ? zf : zf + depth;
      // split the block at the keep-out edges, then build its palazzi
      let a = x;
      while (a < x1 - 4) {
        let b = a + 8 + r() * 8; if (x1 - b < 6) b = x1;
        if (free(a, b, z0, z1)) casa({ x0: a, x1: b, z0, z1, face, floors: 3 + Math.floor(r() * 3), col: haze(pick(STUCCO, r), zf), lod, seed: seed * 97 + Math.round(a * 7), lit: .05, altana: .12 });
        a = b;
      }
      x = x1 + 5 + r() * 3;                                                                          // the street
    }
  };
  blockRow(-70, '+z', 9, 31, 1); blockRow(-88, '-z', 8, 32, 2);
  blockRow(-96, '+z', 9, 33, 1); blockRow(-114, '-z', 8, 34, 2);
  blockRow(-122, '+z', 9, 35, 2); blockRow(-140, '-z', 8, 36, 2);
  blockRow(-148, '+z', 10, 37, 2); blockRow(-168, '-z', 10, 38, 2);
  // medieval tower houses in pietraforte, standing over the roofs
  const torre = (x: number, z: number, w: number, h: number, seed: number) => {
    const r = random(seed), col = haze(r() < .5 ? PFORTE : PFORTE_D, z);
    B([x, h / 2, z], [w, h, w], col, 'stone');
    for (let y = 6; y < h - 3; y += 5.5) Pn([x + (r() - .5) * w * .4, y, z + w / 2 + .02], [.6, 1.4, 1], GLASS, 'glass');
    if (r() < .5) { B([x, h + .3, z], [w + .5, .6, w + .5], col, 'stone'); for (const s of [-1, 1]) for (const t of [-1, 0, 1]) { B([x + s * w / 2, h + 1.1, z + t * w / 3], [.5, 1, .7], col, 'stone'); B([x + t * w / 3, h + 1.1, z + s * w / 2], [.7, 1, .5], col, 'stone'); } }
    else hip(x - w / 2 - .5, x + w / 2 + .5, z - w / 2 - .5, z + w / 2 + .5, h, 1.6, haze(TILES[2], z));
  };
  torre(-96, -78, 5.5, 30, 1); torre(-48, -152, 5, 28, 2); torre(108, -76, 5, 26, 3); torre(26, -84, 4.6, 27, 4); torre(-112, -132, 5, 25, 5);
  torre(BRIDGE.x - 9.5, -56, 6, 24, 6);                                                             // at the bridge head, west of the street
  casa({ x0: 36.5, x1: 44.5, z0: -62, z1: -50, face: '+z', floors: 5, col: STUCCO[5], lod: 1, seed: 909, shops: true, sideWin: '-x' });   // and east of it

  // ================= the Ponte Vecchio =================
  {
    const x0 = BRIDGE.x - BRIDGE.half, x1 = BRIDGE.x + BRIDGE.half, spring = ARNO.water + 1, deck = 0, rise = 3.8;
    // spans along the bridge, as z ranges (south to north): 11.8 + pier 3.2 + 13 + pier 3.2 + 11.8 = 43
    const spans: [number, number][] = [[3, -8.8], [-12, -25], [-28.2, -40]];
    const piers: [number, number][] = [[-8.8, -12], [-25, -28.2]];
    // the spandrel wall, its three arch barrels cut through: one extrusion across the bridge's width
    const u = (z: number) => -z;                                                                     // shape coordinate along the bridge
    const shape = new THREE.Shape(), base = ARNO.water - .6;
    shape.moveTo(u(ARNO.zS + 1.5), base); shape.lineTo(u(ARNO.zS + 1.5), deck); shape.lineTo(u(ARNO.zN - 1.5), deck); shape.lineTo(u(ARNO.zN - 1.5), base);
    const arc = (za: number, zb: number, R0: number, n: number, out: [number, number][]) => {   // from the north springing back to the south
      const a = u(za), b = u(zb), L = b - a, R = (L * L / 4 + rise * rise) / (2 * rise), m = (a + b) / 2, cy = spring + rise - R, h0 = Math.asin(L / 2 / R);
      for (let i = 0; i <= n; i++) { const t = HALF - h0 + 2 * h0 * i / n; out.push([m + Math.cos(t) * (R + R0), cy + Math.sin(t) * (R + R0)]); }
    };
    for (let i = spans.length - 1; i >= 0; i--) {
      const [za, zb] = spans[i], pts: [number, number][] = [];
      shape.lineTo(u(zb), base); shape.lineTo(u(zb), spring);
      arc(za, zb, 0, 16, pts); pts.forEach(([a, b]) => shape.lineTo(a, b));
      shape.lineTo(u(za), base);
    }
    const toWorld = (geo: THREE.BufferGeometry, x: number) => geo.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1));
    const sp = toWorld(new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: 4 }), x0); sp.computeVertexNormals();
    mesh(sp, 'stone', mix(STONE, '#c9a47c', .35));
    // the voussoirs: a pale ring standing proud round each arch, both faces
    const rings = new Tris();
    for (const [za, zb] of spans) {
      const inner: [number, number][] = [], outer: [number, number][] = []; arc(za, zb, 0, 16, inner); arc(za, zb, .85, 16, outer);
      for (const [xf, s] of [[x0, -1], [x1, 1]] as const) {
        const xa = xf, xb = xf + s * .22, ref: XYZ = [xf - s * 2, spring, (za + zb) / 2];
        for (let i = 0; i < 16; i++) {
          const P = (q: [number, number], x: number): XYZ => [x, q[1], -q[0]];
          rings.quad(P(inner[i], xb), P(inner[i + 1], xb), P(outer[i + 1], xb), P(outer[i], xb), ref);                  // the face
          rings.quad(P(outer[i], xa), P(outer[i + 1], xa), P(outer[i + 1], xb), P(outer[i], xb), [xf, spring - 20, (za + zb) / 2]);   // the extrados edge
        }
      }
    }
    mesh(rings.geometry(), 'stone', mix(COPING, STONE, .2));
    // the piers' pointed cutwaters, upstream and down
    for (const [za, zb] of piers) for (const [x, s] of [[x0, -1], [x1, 1]] as const) {
      const w = za - zb; B([x + s * .1, (base + spring + 1.6) / 2, (za + zb) / 2], [w / Math.SQRT2, spring + 1.6 - base, w / Math.SQRT2], mix(STONE, '#b08e6c', .3), 'stone', [0, PI / 4, 0]);
      B([x + s * .1, spring + 1.75, (za + zb) / 2], [w / Math.SQRT2 + .1, .3, w / Math.SQRT2 + .1], COPING, 'stone', [0, PI / 4, 0]);
    }
    // the deck's cornice along both sides and the paving of the street over it
    for (const x of [x0, x1]) B([x, deck - .25, (ARNO.zS + ARNO.zN) / 2], [.7, .5, ARNO.zS - ARNO.zN + 3], COPING, 'stone');
    B([BRIDGE.x, deck + .03, (ARNO.zS + ARNO.zN) / 2], [BRIDGE.road * 2, .06, ARNO.zS - ARNO.zN + 3], mix(ROAD, PAVING, .4), 'flat');
    // the botteghe: the goldsmiths' houses either side of the street, the outer part hung over the water on brackets
    const SHOPS = ['#d9a25a', '#e3b764', '#c9753f', '#cf8f6a', '#e6cf9c', '#b9643e', '#dcae73', '#d49a5c'];
    const r = random(77), TERRACE: [number, number] = [-22.6, -14.4];
    for (const s of [-1, 1] as const) {
      const inner = BRIDGE.x + s * BRIDGE.road, outer = BRIDGE.x + s * (BRIDGE.half + 2.2), xm = (inner + outer) / 2, dx = Math.abs(outer - inner);
      const ox = BRIDGE.x + s * (BRIDGE.half + 1.1);                                                 // the hung part's centre
      for (const [za, zb] of [[ARNO.zS + 1, TERRACE[1]], [TERRACE[0], ARNO.zN - 1]] as const) {
        let z = za;
        while (z > zb + 1) {
          let d = 3.4 + r() * 3.4; if (z - d < zb + 2.4) d = z - zb;
          const zc = z - d / 2, top = s > 0 ? 5.2 + r() * .6 : 5.6 + r() * 3.6, hang = r() < .3 ? 0 : 1 + r() * 1.2, wall = pick(SHOPS, r);
          B([xm, top / 2, zc], [dx, top, d - .08], wall, 'plaster');
          if (hang > 0) {
            B([ox, -hang / 2, zc], [2.2, hang, d - .08], mix(wall, PLUM, .15), 'plaster');              // the overhang below the deck
            for (const k of [-1, 1]) B([ox + s * .25, -hang - .9, zc + k * (d / 2 - .45)], [.22, 2.2, .22], WOOD, 'flat', [0, 0, s * .62]);   // the sporti
            B([ox, -hang - .08, zc], [2.3, .16, d], WOOD, 'flat');
          } else B([ox, -.25, zc], [2.3, .5, d], WOOD, 'flat');                                         // a shop sitting on a bare timber floor
          const F = frame(s > 0 ? '+x' : '-x', outer);                                                // the river side: shuttered windows, one lit for the jewellers' morning
          for (let y = 1.6; y < top - 1.6; y += 2.7) { const on = r() < .18; Pn(F.p(zc, y + .6, .03), [Math.min(1.3, d * .35), 1.3, 1], on ? pick(LIT, r) : r() < .5 ? SHUTTER : GLASS, on ? 'light' : 'flat', F.rot); S.windows++; }
          if(s<0){
            // Morning river face: framed shutters, projecting casements,
            // old joist ends and the running copper drain.
            const shade=zc<-27?'#446458':'#593b2d';
            for(let y=2.2;y<top-1;y+=2.7){
              const ww=Math.min(1.3,d*.35);
              for(const k of [-1,1]){
                B(F.p(zc+k*(ww*.5+.25),y,.135),F.sz(.48,1.45,.16),shade,'plaster');
                for(const v of [-.41,.41])B(F.p(zc+k*(ww*.5+.25),y+v,.23),F.sz(.45,.082,.085),WOOD,'flat');
              }
              B(F.p(zc,y,.13),F.sz(.08,1.32,.14),WOOD,'flat');
              B(F.p(zc,y-.74,.2),F.sz(ww+.43,.18,.41),COPING,'stone');
            }
            for(let v=-d/2+.21;v<d/2;v+=.61)B(F.p(zc+v,top-.58,.39),F.sz(.14,.21,.92),WOOD,'flat');
            B(F.p(zc+d*.5-.19,top*.47,.18),F.sz(.13,top+.74,.17),PFORTE_D,'metal');
            B(F.p(zc,top-.42,.72),F.sz(d+.1,.19,.19),PFORTE_D,'metal');
          }
          if (hang > 1.2) { Pn(F.p(zc, -hang / 2, .03), [d * .5, Math.min(1.1, hang - .5), 1], r() < .35 ? LIT[2] : '#4a3640', 'flat', F.rot); S.windows++; }
          const Fi = frame(s > 0 ? '-x' : '+x', inner);                                              // the street side: the wooden madia, closed
          Pn(Fi.p(zc, 1.5, .03), [d * .72, 2.4, 1], r() < .3 ? LIT[1] : WOOD, 'flat', Fi.rot);
          // a lean-to of coppi sloping out over the river
          const roof = pick(TILES, r); B([xm + s * .3, top + .35, zc], [dx + 1.4, .3, d + .2], roof, 'roof', [0, 0, -s * .2]);
          if (s < 0 && r() < .3) { B([xm, top + 1.4, zc], [.7, 1.8, .7], wall); B([xm, top + 2.4, zc], [1.1, .2, 1.1], roof, 'roof'); }
          z -= d;
        }
      }
    }
    // the Vasari corridor along the east (upstream) side, over the shops: ochre, small square windows, its own roof
    const cx0 = BRIDGE.x + 2.6, cx1 = BRIDGE.x + BRIDGE.half + 1.8, ccx = (cx0 + cx1) / 2, cw = cx1 - cx0, CB = 6.6, CT = 10.4, CORR = '#d8b27a';
    const cz0 = ARNO.zS + 4.8, cz1 = ARNO.zN - 7.8;
    B([ccx, (CB + CT) / 2, (cz0 + cz1) / 2], [cw, CT - CB, cz0 - cz1], CORR, 'plaster');
    B([ccx, CB - .15, (cz0 + cz1) / 2], [cw + .3, .3, cz0 - cz1], mix(CORR, PLUM, .4), 'plaster');
    G([ccx, CT + .55, (cz0 + cz1) / 2], [cw + .9, 1.1, cz0 - cz1 + .6], TILES[1], 'roof');
    for (let z = cz0 - 1.6; z > cz1 + 1; z -= 2.9) for (const [d, at] of [['+x', cx1], ['-x', cx0]] as const) {
      if (d === '-x' && z < TERRACE[1] && z > TERRACE[0]) continue;
      const F = frame(d, at); Pn(F.p(z, CB + 2, .03), [1.05, 1.2, 1], mix(SHUTTER, GLASS, .5), 'flat', F.rot); S.windows++;
    }
    // the middle: the open terrace, the corridor carried over it on three arches, its three big windows
    for (let i = 0; i <= 3; i++) B([cx0 + .6, CB / 2, TERRACE[1] - i * (TERRACE[1] - TERRACE[0]) / 3], [1.1, CB, 1.1], COPING, 'stone');
    for (let i = 0; i < 3; i++) {
      const zc = TERRACE[1] - (i + .5) * (TERRACE[1] - TERRACE[0]) / 3;
      const vf=frame('-x',cx0);
      lunette(vf,zc,CB-1.54,1.32,.075,COPING,.33);
      for(const s of [-1,1])B(vf.p(zc+s*1.29,CB-1.48,-.44),vf.sz(1.01,.33,1.45),MARBLE_SH,'stone');
      for(const offset of [-.6,0,.6])B(vf.p(zc+offset,CB+1.91,.14),vf.sz(.083,2.23,.17),WOOD,'flat');
      B(vf.p(zc,CB+2.32,.16),vf.sz(2.18,.083,.18),WOOD,'flat');
      Pn([cx0 - .02, CB + 1.9, zc], [2, 2.2, 1], LIT[1], 'light', [0, -HALF, 0]); S.windows++;
    }
    B([BRIDGE.x - BRIDGE.road + .2, .55, (TERRACE[0] + TERRACE[1]) / 2], [.4, 1.1, TERRACE[1] - TERRACE[0]], COPING, 'stone');   // the terrace's balustrade
    Cy([BRIDGE.x - 2, 1.2, (TERRACE[0] + TERRACE[1]) / 2], [.9, 2.4, .9], MARBLE, 'stone'); B([BRIDGE.x - 2, 2.8, (TERRACE[0] + TERRACE[1]) / 2], [.6, .9, .5], '#6f5a48', 'metal');   // Cellini on his plinth
    // the Mannelli tower at the south end, the corridor carried round it on corbels
    { const tx = cx1 + 4.4, tz = ARNO.zS + 7.5, tw = 7.6, th = 19;
      B([tx, th / 2, tz], [tw, th, tw], PFORTE, 'stone');
      for (const [y, dz] of [[5, 0], [11, 1.5], [15.5, -1]]) Pn([tx + dz, y, tz + tw / 2 + .02], [1.2, 2, 1], GLASS, 'glass');
      B([tx, th + .35, tz], [tw + .8, .7, tw + .8], PFORTE_D, 'stone');
      for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { B([tx + i * 2.6, th + 1.2, tz + s * (tw / 2 + .2)], [1.2, 1.1, .6], PFORTE, 'stone'); B([tx + s * (tw / 2 + .2), th + 1.2, tz + i * 2.6], [.6, 1.1, 1.2], PFORTE, 'stone'); }
      B([(cx0 + tx - tw / 2) / 2 + .6, (CB + CT) / 2, cz0 + 1.2], [tx - tw / 2 - cx0 + 1.2, CT - CB, 2.2], CORR, 'plaster');
    }
    // at the north end the corridor turns downstream-east along the lungarno on its arcade, into the Uffizi
    { const z0 = ARNO.zN - 1.2, z1 = ARNO.zN - 7.8, zc = (z0 + z1) / 2, xa = cx0, xb = 46;
      B([(xa + xb) / 2, (CB + CT) / 2, zc], [xb - xa, CT - CB, z0 - z1], CORR, 'plaster');
      G([(xa + xb) / 2, CT + .55, zc], [z0 - z1 + .8, 1.1, xb - xa], TILES[1], 'roof', [0, HALF, 0]);
      for (let x = xa + 1.5; x < xb; x += 3.2) { B([x, CB / 2, z0 - .4], [.8, CB, .8], CORR, 'plaster'); Pn([x + 1.6, CB + 2, z0 + .02], [1.05, 1.2, 1], mix(SHUTTER, GLASS, .5), 'flat'); S.windows++; }
    }
  }

  // ================= Santa Maria del Fiore =================
  // a ribbed octagonal vault: Brunelleschi's pointed fifth, raised on the corners, one flat sail facing the camera
  const vault = (cx: number, cy: number, cz: number, R0: number, sq: number, rTop: number, rot0: number, sails: number[], col: string, ribCol: string, ribW: number) => {
    const N = 14, aMax = Math.acos((rTop / R0 + .6) / 1.6);
    const prof = (i: number) => { const a = aMax * i / N; return { R: R0 * (-.6 + 1.6 * Math.cos(a)), y: cy + 1.6 * R0 * Math.sin(a) * sq }; };
    const at = (R: number, y: number, th: number): XYZ => [cx + R * Math.sin(th), y, cz + R * Math.cos(th)];
    const tiles = new Tris(), ribs = new Tris(), M = 4;
    for (const k of sails) {
      const ta = rot0 + k * PI / 4, tb = ta + PI / 4;
      for (let i = 0; i < N; i++) {
        const p0 = prof(i), p1 = prof(i + 1), ref: XYZ = [cx, (p0.y + p1.y) / 2, cz];
        const row = (p: { R: number; y: number },course:number) => Array.from({ length: M + 1 }, (_, j) => {
          const A = at(p.R, p.y, ta), Bp = at(p.R, p.y, tb), t = j / M, bulge = 1 + .035 * Math.sin(PI * t) * (1 - course / N);
          return [cx + ((A[0] + (Bp[0] - A[0]) * t) - cx) * bulge, p.y, cz + ((A[2] + (Bp[2] - A[2]) * t) - cz) * bulge] as XYZ;
        });
        const r0 = row(p0,i), r1 = row(p1,i+1);
        // Low maintenance openings pierce the copper-red sails. Work in
        // the profile's own frame so the roofs follow the dome's curvature.
        if(R0>16 && (k===0||k===1||k===7||k===2) && [2,6,10].includes(i)){
          const A=r0[M/2],D=r1[M/2],yaw=(ta+tb)/2;
          const slope=Math.atan2(Math.hypot(D[0]-A[0],D[2]-A[2]),D[1]-A[1]);
          const rr=.94-i*.027;
          const point=(u:number,v:number,h:number):XYZ=>{
            const d=h*Math.cos(slope)-v*Math.sin(slope);
            return [A[0]+u*Math.cos(yaw)+d*Math.sin(yaw),A[1]+v*Math.cos(slope)+h*Math.sin(slope),A[2]-u*Math.sin(yaw)+d*Math.cos(yaw)];
          };
          const hole=new Tris(),ref=point(0,0,-1);
          hole.quad(point(-rr,0,.18),point(rr,0,.18),point(rr,rr*1.29,.18),point(-rr,rr*1.29,.18),ref);
          mesh(hole.geometry(),'glass',GLASS);
          for(const s of [-1,1]){
            spar(point(s*rr,0,.17),point(s*rr,rr*1.29,.17),.17,.21,TILES[1],'roof');
            spar(point(s*rr*1.25,rr*1.28,.26),point(0,rr*1.58,.32),.21,.21,PFORTE,'stone');
          }
        }
        for (let j = 0; j < M; j++) tiles.quad(r0[j], r0[j + 1], r1[j + 1], r1[j], ref);
      }
    }
    // the white ribs on the corners: a raised strip that tapers toward the lantern
    const corners: number[] = []; sails.forEach(k => { for (const c of [k, k + 1]) { const m = sails.length === 8 ? c % 8 : c; if (corners.indexOf(m) < 0) corners.push(m); } });
    for (const k of corners) {
      const th = rot0 + k * PI / 4, t: XYZ = [Math.cos(th), 0, -Math.sin(th)];
      const pts: XYZ[][] = [];
      for (let i = 0; i <= N; i++) {
        const p = prof(i), q = prof(Math.min(N, i + 1)), pp = prof(Math.max(0, i - 1)), dR = q.R - pp.R, dy = q.y - pp.y, l = Math.hypot(dR, dy);
        const nR = dy / l, ny = -dR / l, w = ribW * (1 - .45 * i / N), hh = ribW * .45, P = at(p.R, p.y, th);
        const n: XYZ = [nR * Math.sin(th), ny, nR * Math.cos(th)];
        const off = (s: number, h: number): XYZ => [P[0] + t[0] * s * w + n[0] * h, P[1] + n[1] * h, P[2] + t[2] * s * w + n[2] * h];
        pts.push([off(-1, -.15), off(-1, hh), off(1, hh), off(1, -.15), [P[0] + n[0] * hh * .3, P[1] + n[1] * hh * .3, P[2] + n[2] * hh * .3]]);
      }
      for (let i = 0; i < N; i++) {
        const a = pts[i], b = pts[i + 1], ref = a[4];
        for (let e = 0; e < 3; e++) ribs.quad(a[e], a[e + 1], b[e + 1], b[e], ref);
      }
    }
    mesh(tiles.geometry(), 'roof', col); mesh(ribs.geometry(), 'stone', ribCol);
    return prof(N).y;
  };
  // an octagonal ring of marble faces (a drum, a base, a tribune's wall), one box per face
  const octRing = (cx: number, cz: number, R: number, y0: number, y1: number, rot0: number, faces: number[], col: string, t = 1.2, surf: Surface = 'stone') => {
    const ap = R * Math.cos(PI / 8), side = 2 * R * Math.sin(PI / 8);
    for (const k of faces) { const th = rot0 + (k + .5) * PI / 4; B([cx + (ap - t / 2) * Math.sin(th), (y0 + y1) / 2, cz + (ap - t / 2) * Math.cos(th)], [side + t * .42, y1 - y0, t], col, surf, [0, th, 0]); }
  };
  const ALL = [0, 1, 2, 3, 4, 5, 6, 7], R0 = DUOMO.R, dx = DUOMO.x, dz = DUOMO.z, ROT = -PI / 8;
  const BASE_TOP = 29, DRUM_TOP = 40;
  {
    // the crossing's octagon, then the drum with an oculus in a green ring on every face
    octRing(dx, dz, R0 + 1.4, 0, BASE_TOP, ROT, ALL, MARBLE_SH);
    octRing(dx, dz, R0 + 1.9, BASE_TOP - .5, BASE_TOP + .4, ROT, ALL, MARBLE, 1.6);                // the cornice the drum stands on
    octRing(dx, dz, R0, BASE_TOP, DRUM_TOP, ROT, ALL, MARBLE);
    octRing(dx, dz, R0 + .5, DRUM_TOP - 1, DRUM_TOP, ROT, ALL, MARBLE_SH, 1.6);
    octRing(dx, dz, R0 + .25, BASE_TOP + 3.2, BASE_TOP + 3.6, ROT, ALL, GREEN, 1.4);
    const ap = R0 * Math.cos(PI / 8);
    for (let k = 0; k < 8; k++) {
      const th = ROT + (k + .5) * PI / 4, s = Math.sin(th), c = Math.cos(th);
      Cy([dx + (ap + .05) * s, BASE_TOP + 6.2, dz + (ap + .05) * c], [4.6, .3, 4.6], GREEN, 'stone', [0, th + HALF, HALF]);
      Cy([dx + (ap + .2) * s, BASE_TOP + 6.2, dz + (ap + .2) * c], [3.2, .3, 3.2], GLASS, 'glass', [0, th + HALF, HALF]);
      for (const e of [-1, 1]) {                                                                       // the green-framed panels either side
        const u = e * 2 * R0 * Math.sin(PI / 8) * .38;
        B([dx + ap * s + u * c + .1 * s, BASE_TOP + 6, dz + ap * c - u * s + .1 * c], [.35, 7, .3], GREEN, 'stone', [0, th, 0]);
      }
      // Alternating serpentine and Carrara inlay around each oculus;
      // a separate inner flower of stone, not a decal crossing the frame.
      if(k<3||k>5){
        const pt=(u:number,v:number,n:number):XYZ=>[dx+(ap+n)*s+u*c,BASE_TOP+6.2+v,dz+(ap+n)*c-u*s];
        const ring=(i:number,r:number,n:number)=>pt(Math.sin(i*PI/12)*r,Math.cos(i*PI/12)*r,n);
        for(let j=0;j<24;j++){
          spar(ring(j,2.43,.33),ring(j+1,2.43,.33),.26,.26,j%3?MARBLE:PINK);
          spar(ring(j,1.72,.39),ring(j+1,1.72,.39),.16,.16,MARBLE);
          if(j%3===0)spar(ring(j,.3,.42),ring(j,1.55,.42),.115,.115,MARBLE_SH);
        }
        for(const e of [-1,1]){
          for(const x of [3.46,5.1])B(pt(e*x,-.18,.12),[.22,6.5,.25],GREEN,'stone',[0,th,0]);
          for(const v of [-3.32,-1.53,1.41,3.06])B(pt(e*4.27,v,.12),[1.68,.17,.24],GREEN,'stone',[0,th,0]);
          B(pt(e*4.27,-.04,.11),[1.1,2.31,.23],PINK,'stone',[0,th,0]);
        }
        // The one-sided gallery at the base of the cupola was never
        // continued around the other seven sails.
        if(k===1){
          B(pt(0,4.19,.89),[15.17,.41,2.1],MARBLE,'stone',[0,th,0]);
          B(pt(0,5.94,.85),[15.43,.34,2.19],MARBLE_SH,'stone',[0,th,0]);
          for(let j=-7;j<=7;j++){
            B(pt(j,5.08,1.51),[.22,1.64,.27],MARBLE,'stone',[0,th,0]);
            B(pt(j,3.75,1.12),[.32,.69,1.61],MARBLE_SH,'stone',[0,th,0]);
          }
        }
      }
      const tc = ROT + k * PI / 4;                                                                     // the corner pilasters
      B([dx + R0 * Math.sin(tc), (BASE_TOP + DRUM_TOP) / 2, dz + R0 * Math.cos(tc)], [1.2, DRUM_TOP - BASE_TOP, 1.2], MARBLE, 'stone', [0, tc, 0]);
    }
    // the dome, its ribs, the lantern ring
    const top = vault(dx, DRUM_TOP, dz, R0 - .4, .9, 3.2, ROT, ALL, DOME_TILE, MARBLE, .95);
    octRing(dx, dz, 3.6, top - .2, top + .9, ROT, ALL, MARBLE, 1);
    // Manetti's lantern: the octagon of tall arched lights between buttresses with volutes, the fluted cone, the gilt ball and cross
    const ly = top + .9;
    octRing(dx, dz, 2.8, ly, ly + 6.5, ROT, ALL, MARBLE, .9);
    for (let k = 0; k < 8; k++) {
      const th = ROT + (k + .5) * PI / 4, tc = ROT + k * PI / 4;
      Pn([dx + 2.62 * Math.sin(th), ly + 3.3, dz + 2.62 * Math.cos(th)], [1, 4.4, 1], GLASS, 'glass', [0, th, 0]);
      B([dx + 3.4 * Math.sin(tc), ly + 2.9, dz + 3.4 * Math.cos(tc)], [.5, 5.8, 1.8], MARBLE, 'stone', [0, tc, 0]);     // the buttress
      const radial=(r:number,v:number):XYZ=>[dx+r*Math.sin(tc),ly+v,dz+r*Math.cos(tc)];
      spar(radial(4.55,1.19),radial(3.84,4.88),.46,.36,MARBLE);
      spar(radial(3.84,4.88),radial(2.85,6.24),.41,.31,MARBLE);
      spar(radial(2.4,7.51),radial(.49,12.78),.21,.23,MARBLE);
      Cy(radial(4.41,1.19),[1.16,.61,1.16],MARBLE,'stone',[0,tc,HALF]);
      B([dx + 4.1 * Math.sin(tc), ly + .7, dz + 4.1 * Math.cos(tc)], [.5, 1.4, 1.2], MARBLE_SH, 'stone', [0, tc, 0]);  // its volute
    }
    Cy([dx, ly + 7, dz], [6.2, 1, 6.2], MARBLE, 'stone');
    Co([dx, ly + 10.2, dz], [4.4, 5.4, 4.4], MARBLE_SH, 'stone');
    const ball = new THREE.SphereGeometry(1.05, 10, 7); ball.translate(dx, ly + 13.6, dz); mesh(ball, 'metal', GOLD);
    B([dx, ly + 15.6, dz], [.22, 2.6, .22], GOLD, 'metal'); B([dx, ly + 16.1, dz], [1.3, .22, .22], GOLD, 'metal');
    // the four little exedrae (tribune morte) on the drum's base, on the diagonals
    for (const k of [1, 3, 5, 7]) {
      const th = ROT + (k + .5) * PI / 4, ex = dx + (R0 + 1.4) * Math.cos(PI / 8) * Math.sin(th), ez = dz + (R0 + 1.4) * Math.cos(PI / 8) * Math.cos(th);
      Cy([ex, BASE_TOP - 4, ez], [6, 8, 6], MARBLE, 'stone'); Co([ex, BASE_TOP + 1, ez], [6.4, 2.2, 6.4], DOME_TILE, 'roof');
      for (let j = 0; j < 4; j++) { const a = th - .9 + j * .6; B([ex + 3 * Math.sin(a), BASE_TOP - 4, ez + 3 * Math.cos(a)], [.35, 7.4, .35], GREEN, 'stone', [0, a, 0]); }
    }
    // the three tribunes (south toward us, east, north), each a half-octagon of chapels under its own ribbed half-dome
    for (const tt of [0, HALF, PI]) {
      const ap0 = (R0 + 1.4) * Math.cos(PI / 8), tx = dx + ap0 * Math.sin(tt), tz = dz + ap0 * Math.cos(tt), r0 = tt - HALF;
      octRing(tx, tz, 13, 0, 13, r0, [0, 1, 2, 3], MARBLE);                                           // the skirt of chapels
      octRing(tx, tz, 13.3, 12.6, 13.4, r0, [0, 1, 2, 3], MARBLE_SH, 1.5);
      for (let k = 0; k < 4; k++) {                                                                    // their lean-to roofs
        const th = r0 + (k + .5) * PI / 4, a = 13 * Math.cos(PI / 8) - 2.4;
        B([tx + a * Math.sin(th), 14.6, tz + a * Math.cos(th)], [5.6, .4, 2 * 13 * Math.sin(PI / 8) + .5], DOME_TILE, 'roof', [0, th - HALF, -.34]);
        Pn([tx + (13 * Math.cos(PI / 8) + .02) * Math.sin(th), 6.5, tz + (13 * Math.cos(PI / 8) + .02) * Math.cos(th)], [1.4, 5.5, 1], GLASS, 'glass', [0, th, 0]); S.windows++;
        const tc = r0 + k * PI / 4;
        B([tx + 13 * Math.sin(tc), 6.5, tz + 13 * Math.cos(tc)], [.9, 13, .9], GREEN, 'stone', [0, tc, 0]);
      }
      octRing(tx, tz, 8.6, 13, 21.5, r0, [0, 1, 2, 3], MARBLE);
      for (let k = 0; k < 4; k++) { const th = r0 + (k + .5) * PI / 4, a = 8.6 * Math.cos(PI / 8) + .05; Cy([tx + a * Math.sin(th), 17.5, tz + a * Math.cos(th)], [1.8, .2, 1.8], GLASS, 'glass', [0, th + HALF, HALF]); }
      vault(tx, 21.5, tz, 8.6, .52, 0, r0, [0, 1, 2, 3], DOME_TILE, MARBLE, .6);
      Cy([tx, 26, tz], [1.6, 1.6, 1.6], MARBLE, 'stone'); Co([tx, 27.4, tz], [1.4, 1.6, 1.4], MARBLE_SH, 'stone');   // the little lantern
    }
    // the nave and its aisles, running west to the facade: bays of white marble framed in green
    const ap0 = (R0 + 1.4) * Math.cos(PI / 8), nx1 = dx - ap0, nx0 = dx - ap0 - 34, ncx = (nx0 + nx1) / 2, nl = nx1 - nx0;
    B([ncx, 13, dz], [nl, 26, 16], MARBLE, 'stone');                                                // the nave
    G([ncx, 28.2, dz], [16.6, 4.4, nl], DOME_TILE, 'roof', [0, HALF, 0]);
    for (const s of [-1, 1]) {
      B([ncx, 8.5, dz + s * 11], [nl, 17, 6], MARBLE, 'stone');                                      // the aisle
      B([ncx, 18, dz + s * 10.6], [nl, .4, 7.4], DOME_TILE, 'roof', [-s * .3, 0, 0]);                 // its lean-to
      B([ncx, 17, dz + s * 14.1], [nl + .4, .5, .5], MARBLE_SH, 'stone');                              // the cornice on its little arches
      for (let i = 0; i <= 4; i++) {                                                                 // the bays
        const bx = nx0 + i * nl / 4;
        B([bx, 8.5, dz + s * 14.05], [1, 17, .3], GREEN, 'stone'); B([bx, 22, dz + s * 8.05], [.8, 8, .3], GREEN, 'stone');
        if (i === 4) continue;
        const mx = bx + nl / 8, F = frame(s > 0 ? '+z' : '-z', dz + s * 14);
        B(F.p(mx, 4, .12), F.sz(nl / 4 - 2.4, .3, .2), GREEN, 'stone'); B(F.p(mx, 12.2, .12), F.sz(nl / 4 - 2.4, .3, .2), GREEN, 'stone');
        Pn(F.p(mx, 8.2, .06), [1.4, 5.6, 1], GLASS, 'glass', F.rot); S.windows++;                      // the lancet, its point a lozenge
        Pn(F.p(mx, 11.2, .06), [1, 1, 1], GLASS, 'glass', [F.rot[0], F.rot[1], PI / 4]);
        Pn(F.p(mx - 3, 8, .06), [1.6, 4, 1], PINK, 'flat', F.rot); Pn(F.p(mx + 3, 8, .06), [1.6, 4, 1], PINK, 'flat', F.rot);   // inlaid pink panels
        const C = frame(s > 0 ? '+z' : '-z', dz + s * 8);                                              // the clerestory oculus
        Cy(C.p(mx, 22.4, .05), [3.2, .2, 3.2], GREEN, 'stone', C.disc); Cy(C.p(mx, 22.4, .16), [2, .2, 2], GLASS, 'glass', C.disc);
      }
    }
    // the facade, west, edge-on to the lens: its slab, the gable, the pinnacles over the roof
    B([nx0 - .9, 17, dz], [1.8, 34, 30], MARBLE, 'stone');
    G([nx0 - .9, 38, dz], [16, 8, 1.8], MARBLE, 'stone', [0, HALF, 0]);
    for (const zz of [-15, -8, 8, 15]) { const ph = Math.abs(zz) < 10 ? 44 : 30; B([nx0 - .9, ph / 2, dz + zz], [2.2, ph, 1.4], MARBLE_SH, 'stone'); Co([nx0 - .9, ph + 1.6, dz + zz], [1.6, 3.2, 1.6], MARBLE, 'stone'); }
    Cy([nx0 - 1.85, 30, dz], [5.4, .3, 5.4], PINK, 'stone', [0, 0, HALF]); Cy([nx0 - 2, 30, dz], [3.8, .3, 3.8], GLASS, 'glass', [0, 0, HALF]);   // the rose window
    // Giotto's campanile: 10.8 m square, stages banded green, white and pink, by the facade on the south side
    const cx = nx0 + 6.4, cz = dz + 14 + 6 + 5.4, w = 10.8, Hc = 58;
    B([cx, Hc / 2, cz], [w, Hc, w], MARBLE, 'stone');
    const stages = [0, 9, 16, 26, 36, 54];
    stages.slice(1).forEach(y => { B([cx, y, cz], [w + .5, .7, w + .5], GREEN, 'stone'); B([cx, y + .55, cz], [w + .4, .35, w + .4], PINK, 'stone'); });
    for (const [s, ax] of [[1, 'z'], [-1, 'z'], [1, 'x'], [-1, 'x']] as const) {
      const F = frame(ax === 'z' ? (s > 0 ? '+z' : '-z') : (s > 0 ? '+x' : '-x'), (ax === 'z' ? cz : cx) + s * w / 2), uc = ax === 'z' ? cx : cz;
      for (let i = -2; i <= 2; i++) { Pn(F.p(uc + i * 1.9, 4.6, .03), [1.2, 1.2, 1], '#5e7aa0', 'flat', [F.rot[0], F.rot[1], PI / 4]); Pn(F.p(uc + i * 1.9, 2.2, .03), [1.3, 1.3, 1], PINK, 'flat', F.rot); }   // Pisano's hexagons and lozenges
      for (const u of [-2.4, 0, 2.4]) Pn(F.p(uc + u, 12.4, .03), [1.2, 3.6, 1], mix(GLASS, GREEN, .3), 'glass', F.rot);   // the niches
      for (const y of [19, 29]) for (const u of [-2.2, 2.2]) {                                         // the two stages of bifore
        Pn(F.p(uc + u, y + 1.6, .03), [1.9, 4.4, 1], GLASS, 'glass', F.rot); B(F.p(uc + u, y + 1.6, .1), F.sz(.18, 4.4, .2), MARBLE, 'stone');
        G(F.p(uc + u, y + 4.6, .15), [2.6, 1.2, .3], PINK, 'stone', F.rot); S.windows++;
      }
      Pn(F.p(uc, 44, .03), [4.4, 13, 1], GLASS, 'glass', F.rot); S.windows++;                         // the great three-light window
      for (const u of [-.75, .75]) B(F.p(uc + u, 44, .12), F.sz(.2, 13, .2), MARBLE, 'stone');
      G(F.p(uc, 51.6, .2), [5.4, 2.4, .4], PINK, 'stone', F.rot);
      if(s===1){
        // Giotto's pale shaft is punctuated by the darker inset panels.
        // The upper trifora has three smaller arches in a larger one.
        for(const [y,span,offset] of [[37.5,2.35,0],[18.4,1.14,2.2],[28.4,1.14,2.2]]){
          const head=y+(offset?4.42:12.89);
          for(const du of (offset?[-offset,offset]:[0])){
            const u=uc+du;
            Cy(F.p(u,head,.072),[2*span,.07,2*span],GLASS,'glass',F.disc);
            lunette(F,u,head,span+.05,.42,GREEN,.29);
            lunette(F,u,head,span+.35,.43,MARBLE_SH,.28);
            for(const side of [-1,1]){
              B(F.p(u+side*(span+.08),(head+y)*.5,.31),F.sz(.25,head-y,.31),GREEN,'stone');
              B(F.p(u+side*(span+.08),head,.34),F.sz(.64,.31,.57),MARBLE,'stone');
            }
            if(!offset)for(const v of [-1.5,0,1.5])lunette(F,u+v,head-.81,.75,.34,MARBLE,.22);
          }
        }
        for(const side of [-1,1]){
          const u=uc+3.93*side;
          for(const [y,h] of [[21.2,7.7],[31.2,7.7],[45.2,15.9]]){
            B(F.p(u,y,.099),F.sz(.94,h,.21),GREEN,'stone');
            B(F.p(u,y,.199),F.sz(.62,h-.38,.11),PINK,'stone');
          }
          for(let i=0;i<6;i++)B(F.p(uc+4.94*side,10+i*8.6,.54),F.sz(1.2,.52,.42),GREEN,'stone');
        }
        for(let j=-6;j<=6;j++)B(F.p(uc+j*.89,56.15,.18),F.sz(.49,1.4,.38),GREEN,'stone');
      }
      for (const u of [-w / 2 + .5, w / 2 - .5]) B(F.p(uc + u, Hc / 2, .25), F.sz(1, Hc, .5), MARBLE_SH, 'stone');   // the corner buttresses
      for (let u = -w / 2 + .6; u < w / 2; u += 1.2) B(F.p(uc + u, Hc + .4, .4), F.sz(.5, .8, .8), MARBLE_SH, 'stone');   // corbels
    }
    B([cx, Hc + 1.2, cz], [w + 1.8, .9, w + 1.8], MARBLE, 'stone');                                   // the projecting cornice
    for (const s of [-1, 1]) { B([cx, Hc + 2.4, cz + s * (w / 2 + .7)], [w + 1.8, 1.6, .3], MARBLE, 'stone'); B([cx + s * (w / 2 + .7), Hc + 2.4, cz], [.3, 1.6, w + 1.8], MARBLE, 'stone'); }
    // the paved piazza round it all
    B([-31, .03, -108], [100, .06, 80], mix(PAVING, '#b8a89a', .4), 'flat');
  }

  // ================= San Lorenzo's dome, behind and left =================
  { const x = -60, z = -168;
    B([x - 14, 9, z], [26, 18, 14], mix(PFORTE, HAZE, .3), 'brick');                                   // the rough brick front, unfinished
    G([x - 14, 20.5, z], [14.6, 5, 26], haze(TILES[2], z), 'roof', [0, HALF, 0]);
    octRing(x, z, 9, 0, 22, ROT, ALL, mix(MARBLE_SH, HAZE, .3));
    vault(x, 22, z, 8.6, .7, 1.6, ROT, ALL, haze(DOME_TILE, z), mix(MARBLE, HAZE, .3), .6);
    Cy([x, 34.5, z], [2.6, 3, 2.6], mix(MARBLE, HAZE, .3), 'stone'); Co([x, 37.4, z], [2, 2.8, 2], mix(MARBLE_SH, HAZE, .3), 'stone');
    B([x + 10, 16, z + 4], [3, 32, 3], mix(PFORTE, HAZE, .3), 'stone'); Co([x + 10, 33.5, z + 4], [2.6, 3, 2.6], haze(TILES[0], z), 'roof');   // the slim campanile
  }

  // ================= the Uffizi, Piazza della Signoria and Palazzo Vecchio =================
  {
    const U = '#d8c29a', UF = mix(U, PLUM, .25);
    // the river wing: three arches (the serliana) toward the Arno, two floors over them
    B([60, 11, -50], [30, 22, 8], U, 'plaster'); hip(44, 76, -55, -45, 22, 2.4, TILES[0]);
    const front=frame('+z',-46);
    for(const xx of [55,60,65]){
      lunette(front,xx,7.5,1.98,.41,SERENA,.42);
      for(const s of [-1,1]){
        Cy(front.p(xx+s*2.11,3.85,.52),[.52,7.5,.52],MARBLE_SH);
        B(front.p(xx+s*2.11,7.35,.52),[.78,.54,.8],COPING,'stone');
      }
    }
    for(const y of [10.2,13.4,18.6,21.3])B([60,y,-45.72],[30.42,.34,.64],SERENA,'stone');
    for (const xx of [55, 60, 65]) { Pn([xx, 4, -45.98], [3.6, 7, 1], GLASS, 'glass'); Cy([xx, 7.5, -45.96], [3.6, .1, 3.6], GLASS, 'glass', [HALF, 0, 0]); }
    for (let xx = 47; xx < 75; xx += 3.4) { if (xx > 52 && xx < 68) continue; win(frame('+z', -46), xx, 9, 1.1, 2, 1, .05, random(xx * 13)); }
    for (let xx = 47; xx < 75; xx += 3.4) win(frame('+z', -46), xx, 15.5, 1.1, 1.7, 1, .05, random(xx * 17));
    // the two long wings, the loggia along their courtyard faces
    for (const [x0, x1, inner] of [[44, 53, '+x'], [67, 76, '-x']] as const) {
      B([(x0 + x1) / 2, 11, -76], [x1 - x0, 22, 44], UF, 'plaster'); hip(x0 - .8, x1 + .8, -98.8, -53.2, 22, 2.4, haze(TILES[1], -76));
      const F = frame(inner, inner === '+x' ? x1 : x0);
      for (let z = -56; z > -97; z -= 3.6) { B(F.p(z, 3.5, .4), F.sz(.8, 7, .8), MARBLE_SH, 'stone'); Pn(F.p(z - 1.8, 3.4, .02), [2.6, 6, 1], mix(GLASS, PLUM, .3), 'glass', F.rot); win(F, z - 1.8, 10, 1, 1.9, 2, .04, random(z * 7)); }
    }
    B([60, .04, -80], [14, .08, 50], mix(PAVING, '#c9b49e', .3), 'flat');
    B([86, .04, -95], [40, .08, 30], mix(PAVING, '#c9b49e', .3), 'flat');                              // the piazza
    // Palazzo Vecchio: the rusticated pietraforte block, the bifore, the gallery on corbels with Guelph merlons
    const px0 = 70, px1 = 92, pz0 = -124, pz1 = -102, ph = 30;
    B([(px0 + px1) / 2, ph / 2, (pz0 + pz1) / 2], [px1 - px0, ph, pz1 - pz0], PFORTE, 'stone');
    for (const [d, at, a0, a1] of [['+z', pz1, px0, px1], ['-x', px0, pz0, pz1]] as const) {
      const F = frame(d, at);
      for (let y = 1.2; y < ph - 6; y += 1.6) B(F.p((a0 + a1) / 2, y, .05), F.sz(a1 - a0, .12, .1), PFORTE_D, 'stone');   // the rustication's courses
      for (const y of [11, 18.5]) for (let u = a0 + 2.6; u < a1 - 1; u += (a1 - a0 - 4) / 4) {
        Pn(F.p(u, y, .12), [1.6, 3.4, 1], y > 15 && u > a0 + 6 && u < a0 + 9 ? LIT[0] : GLASS, y > 15 && u > a0 + 6 && u < a0 + 9 ? 'light' : 'glass', F.rot); Cy(F.p(u, y + 1.7, .1), [1.6, .1, 1.6], GLASS, 'glass', F.disc); S.windows++;
      }
      for (let u = a0 + .6; u < a1; u += 1.8) B(F.p(u, ph - 4.6, .5), F.sz(.7, 1.6, 1), PFORTE_D, 'stone');   // the corbels
    }
    B([(px0 + px1) / 2, ph - 2.2, (pz0 + pz1) / 2], [px1 - px0 + 2, 4.4, pz1 - pz0 + 2], mix(PFORTE, '#d8b080', .25), 'stone');   // the gallery
    for (let u = px0 - .6; u < px1 + 1; u += 1.6) for (const z of [pz0 - 1, pz1 + 1]) B([u, ph + .6, z], [.8, 1.2, .5], PFORTE, 'stone');
    for (let u = pz0 - .2; u < pz1 + 1; u += 1.6) for (const x of [px0 - 1, px1 + 1]) B([x, ph + .6, u], [.5, 1.2, .8], PFORTE, 'stone');
    hip(px0 + 1, px1 - 1, pz0 + 1, pz1 - 1, ph, 2.6, TILES[3]);
    // Arnolfo's tower, off-centre on the front, corbelled out over the gallery
    const tx = px0 + 14, tz = pz1 - 2.6, tw = 6.2, t0 = ph, t1 = 52;
    B([tx, (t0 + t1) / 2, tz], [tw, t1 - t0, tw], PFORTE, 'stone');
    Cy([tx, 41, tz + tw / 2 + .05], [2.6, .1, 2.6], mix(MARBLE, '#3b5aa8', .2), 'flat', [HALF, 0, 0]);   // the clock
    B([tx, t1 + 1.6, tz], [tw + 1.6, 3.2, tw + 1.6], mix(PFORTE, '#d8b080', .25), 'stone');             // its own gallery
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {                                                 // swallowtail merlons
      const o = -tw / 2 - .4 + i * (tw + .8) / 3;
      for (const e of [-.22, .22]) { B([tx + o + e, t1 + 3.9, tz + s * (tw / 2 + .7)], [.3, 1.2, .4], PFORTE, 'stone'); B([tx + s * (tw / 2 + .7), t1 + 3.9, tz + o + e], [.4, 1.2, .3], PFORTE, 'stone'); }
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B([tx + sx * 2, t1 + 7, tz + sz * 2], [.7, 6, .7], PFORTE, 'stone');   // the open belfry
    B([tx, t1 + 6, tz], [1.2, 1.6, 1.2], '#6f5a48', 'metal');
    hip(tx - 2.8, tx + 2.8, tz - 2.8, tz + 2.8, t1 + 10, 1.6, TILES[0]);
    Cy([tx, t1 + 12.4, tz], [1.4, 1.6, 1.4], PFORTE, 'stone'); Co([tx, t1 + 13.8, tz], [1.8, 1.4, 1.8], TILES[0], 'roof');
    B([tx, t1 + 16, tz], [.14, 3.4, .14], IRON, 'metal'); B([tx + .6, t1 + 17, tz], [1.1, .7, .05], '#b34a3a', 'flat');   // the pole and the lily flag
  }
  // the Bargello's tower and the Badia's needle, between the cathedral and the palace
  { const x = 40, z = -136;
    B([x, 8, z], [12, 16, 12], haze(PFORTE, z), 'stone'); hip(x - 6.6, x + 6.6, z - 6.6, z + 6.6, 16, 1.6, haze(TILES[2], z));
    B([x - 3, 19, z + 3], [4.6, 38, 4.6], haze(PFORTE, z), 'stone'); B([x - 3, 38.6, z + 3], [5.8, 1.6, 5.8], haze(PFORTE_D, z), 'stone');
    for (const s of [-1, 1]) for (const t of [-1, 1]) B([x - 3 + s * 2.4, 39.9, z + 3 + t * 2.4], [.8, 1, .8], haze(PFORTE, z), 'stone');
    const bx = x + 6, bz = z - 6;
    B([bx, 14, bz], [3.6, 28, 3.6], haze(PFORTE_D, z), 'stone');
    for (const [y, r] of [[30, 1.9], [33.6, 1.7], [36.8, 1.5]]) { Cy([bx, y, bz], [r * 2, 3.2, r * 2], haze(PFORTE, z), 'stone'); Cy([bx, y + 1.62, bz], [r * 2 + .3, .25, r * 2 + .3], haze(MARBLE_SH, z), 'stone'); }
    Co([bx, 44, bz], [2.8, 11, 2.8], haze('#8a6a5a', z), 'roof');
  }

  // ================= Fiesole's hills, last =================
  { const r = random(404);
    for (let i = 0; i < 9; i++) {
      const x = -230 + i * 58 + r() * 20, z = -215 - r() * 40, w = 70 + r() * 50, h = 22 + r() * 26;
      G([x, h / 2 - 2, z], [40 + r() * 20, h, w], mix(HAZE, '#6e7a66', .3 + r() * .15), 'flat', [0, HALF + (r() - .5) * .3, 0]);
      for (let j = 0; j < 4; j++) { const cxp = x + (r() - .5) * w * .5, ch = 6 + r() * 4; Co([cxp, h * .55 + ch / 2, z + 6], [1.6, ch, 1.6], mix(HAZE, '#3e5a48', .4), 'flat'); }
      if (r() < .6) { const vx = x + (r() - .5) * w * .3; B([vx, h * .6 + 2, z + 4], [6, 4, 4], mix(HAZE, '#f0dcc0', .4), 'plaster'); }
    }
  }

  // ================= instanced hips, one draw per ridge length =================
  HIPR.forEach((rr, k) => {
    const list = hips[k]; if (!list.length) return;
    const im = new THREE.InstancedMesh(hipGeometry(rr), kit.material('roof', '#ffffff'), list.length);
    const dummy = new THREE.Object3D(), col = new THREE.Color();
    list.forEach((p, i) => { dummy.position.fromArray(p.at); dummy.scale.fromArray(p.size); dummy.rotation.set(0, p.rot, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, col.set(p.color)); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere(); im.name = `hip-roof-${list.length}`; im.raycast = () => {};
    kit.add(im);
  });

  const stops = lampsN.filter(x => x > -38 && x < 17 && Math.abs(x + 4) > 6).map(x => ({ x, half: .6 }));
  return {
    name: 'Florence',
    fall: [95, 14],
    walk: { y: .4, z: WALK_Z, left: -40, right: BRIDGE.x - BRIDGE.half - 4, stops },
    focus: [DUOMO.x, 70, DUOMO.z],
  };
}
