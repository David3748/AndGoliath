// London at night, as a built set: the Thames bending through the frame in real world geometry. The
// near reach runs across the picture (along X) under the camera's own embankment, then turns away
// down the middle of the frame and bends right again at the far end, so the centre of the picture is
// always a view downriver that ends on St Paul's dome. Westminster sits on the far bank at left: the
// Palace's river front, the Central and Victoria Towers, and the Elizabeth Tower at the foot of
// Westminster Bridge, whose iron arches run from the near embankment straight to it. County Hall and
// the South Bank hold the right (where Goliath stands in the wide), kept low on purpose.
//
// World metres, Y = 0 the embankment and the streets; the river surface is 4.8 m below, inside real
// granite walls. X across the frame, -Z away from the lens. The actor falls above the origin and the
// camera hangs behind him at z ≈ +18…28, looking toward -Z and a little down.
//
// Façades are relief, not texture: a dark window field set back behind protruding piers and string
// courses, so walls show parallax and their returns turn as the camera descends. Repeated parts go
// through the kit's instanced primitives; the few bespoke meshes are the land and water, the two
// arched bridge bodies, the lead roofs and spires, St Paul's drum and dome, and the four clock dials.
//
// Nothing stands in the corridor x ∈ [-18, 18], z ∈ [-30, 35] above the paving.
// See docs/art-direction/spatial-london.md for the plan, landmark coordinates and counts.
import * as THREE from 'three';
import type { CityKit, CitySpec, Surface, XYZ } from './types';

const PI = Math.PI, HALF = PI / 2;
const WATER_Y = -4.8, WALL_FOOT = -7.2;

// ---- palette: blue-grey stone, lead and slate, oxidised copper; warm light kept for a few windows, the lamps and the clock ----
const C = {
  stone: '#8d909e', stoneD: '#6e7283', stoneL: '#a6a9b5', portland: '#9a9ca6',
  palace: '#a29a89', palaceD: '#7c7769', palaceDeep: '#4b4b55',
  granite: '#5e6271', graniteD: '#464a58', tide: '#283234',
  brick: '#6a4c4e', brickD: '#523d42',
  slate: '#3a4155', lead: '#4f586b', leadL: '#7d8596', copper: '#5d8a82',
  iron: '#1f232e', ironG: '#35594f', ironGL: '#4f776b', gold: '#d6ae5b', goldD: '#a7853f',
  void: '#18202f', voidL: '#222b3d',
  water: '#1b2a3e', ground: '#363b4a', pave: '#4c5160', asphalt: '#262a36', paint: '#9da2ae', lawn: '#26332f', kerb: '#6a6e7c',
  tree: '#253433', treeD: '#1d2a2b', trunk: '#2a2a33',
  hull: '#1b2133', cabin: '#c9c6cc', bus: '#7a2d33',
};
const LIT = ['#ffcf8f', '#f4b877', '#ffdca8', '#ffcf8f'];
const LIT_COOL = '#b7c9dc';
const LAMP = '#ffd79a';
const REFLECT = '#9d7c58';

/** Filled by buildLondon, for the inspector and the art-direction counts. */
export const londonStats = { parts: 0, bespoke: 0, triangles: 0, lit: 0, lamps: 0 };

type Axis = 'x' | 'z';
/** A building face: the plane `axis = at`, its outward normal pointing `dir` along that axis. */
interface Face { axis: Axis; at: number; dir: 1 | -1 }
const face = (axis: Axis, at: number, dir: 1 | -1): Face => ({ axis, at, dir });
type P2 = [number, number]; // (x, z)

// ---- the river, as two bank lines, west (upstream, -X) to east ----
/** The near (south) bank: the camera's embankment, turning away as the right bank of the middle reach. */
export const NEAR_BANK: P2[] = [[-140, -57.5], [24, -57.5], [32, -59.5], [38, -64], [41, -72], [42, -90], [43, -110], [46, -126], [54, -134], [70, -137.5], [140, -139]];
/** The far (north) bank: the Palace terrace, Westminster's corner, the Victoria Embankment, the City. */
export const FAR_BANK: P2[] = [[-140, -108.5], [-30, -108.5], [-20, -111], [-15, -118], [-13, -130], [-8, -145], [4, -154], [22, -159], [50, -161.5], [140, -163]];

function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

export function buildLondon(kit: CityKit): CitySpec {
  const S = londonStats;
  S.parts = S.bespoke = S.triangles = S.lit = S.lamps = 0;
  const rnd = random(1834);

  // ---------- primitives ----------
  const box = (at: XYZ, size: XYZ, color: string, surface: Surface = 'stone', rotate?: XYZ) => { S.parts++; kit.box({ at, size, color, surface, rotate }); };
  const pn = (at: XYZ, size: XYZ, color: string, surface: Surface = 'flat', rotate?: XYZ) => { S.parts++; kit.panel({ at, size, color, surface, rotate }); };
  const cy = (at: XYZ, size: XYZ, color: string, surface: Surface = 'stone', rotate?: XYZ) => { S.parts++; kit.cylinder({ at, size, color, surface, rotate }); };
  const co = (at: XYZ, size: XYZ, color: string, surface: Surface = 'stone', rotate?: XYZ) => { S.parts++; kit.cone({ at, size, color, surface, rotate }); };
  const gb = (at: XYZ, size: XYZ, color: string, surface: Surface = 'roof', rotate?: XYZ) => { S.parts++; kit.gable({ at, size, color, surface, rotate }); };
  const B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: string, surface: Surface = 'stone') =>
    box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)], color, surface);
  /** A flat panel lying on the ground (or the water), facing up. */
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, color: string, surface: Surface = 'flat') =>
    pn([(x0 + x1) / 2, y, (z0 + z1) / 2], [Math.abs(x1 - x0), Math.abs(z1 - z0), 0], color, surface, [-HALF, 0, 0]);
  /** A box laid along a segment in plan, its width centred `off` metres to the segment's left. */
  function seg(a: P2, b: P2, y0: number, y1: number, w: number, off: number, color: string, surface: Surface = 'stone', trim = 0) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    box([(a[0] + b[0]) / 2 + nx * off, (y0 + y1) / 2, (a[1] + b[1]) / 2 + nz * off], [Math.max(.05, L - trim), y1 - y0, w], color, surface, [0, Math.atan2(-dz, dx), 0]);
  }
  /** A box from point p to point q (yaw, then pitch): ribs, gangways, braces. */
  function beam(p: XYZ, q: XYZ, w: number, h: number, color: string, surface: Surface = 'metal') {
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz);
    box([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [L, h, w], color, surface, [0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))]);
  }
  /** A point `s` metres along a bank line, and that bank's land-side normal. */
  function along(line: P2[], s: number, land: 1 | -1) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (s <= L || i === line.length - 2) { const t = Math.min(1, s / L); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: -land * (b[1] - a[1]) / L, nz: land * (b[0] - a[0]) / L }; }
      s -= L;
    }
    return { x: 0, z: 0, nx: 0, nz: 0 };
  }
  /** The far bank's z at x, downstream of the bend (x > 4). */
  const farZ = (x: number) => { for (let i = 0; i < FAR_BANK.length - 1; i++) { const a = FAR_BANK[i], b = FAR_BANK[i + 1]; if (x >= a[0] && x <= b[0] && b[0] > a[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return FAR_BANK[FAR_BANK.length - 1][1]; };
  const mesh = (geo: THREE.BufferGeometry, surface: Surface, color: string) => {
    const m = new THREE.Mesh(geo, kit.material(surface, color));
    m.raycast = () => {};
    const idx = geo.getIndex(); S.triangles += (idx ? idx.count : geo.getAttribute('position').count) / 3; S.bespoke++;
    kit.add(m); return m;
  };
  /** Concatenate transformed geometries into one flat-shaded, position-only mesh geometry. */
  function merged(list: THREE.BufferGeometry[]) {
    const arr: number[] = [];
    for (const g0 of list) {
      const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) arr.push(p.getX(i), p.getY(i), p.getZ(i));
      if (g !== g0) g.dispose(); g0.dispose();
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); out.computeVertexNormals();
    return out;
  }
  /** A square (or n-sided) pyramid / frustum, faces aligned to the axes: lead roofs and spires. */
  const pyr = (x: number, y0: number, y1: number, z: number, half0: number, half1 = 0, sides = 4) => {
    const k = 1 / Math.cos(PI / sides);
    const g = new THREE.CylinderGeometry(half1 * k, half0 * k, y1 - y0, sides, 1);
    g.rotateY(PI / sides); g.translate(x, (y0 + y1) / 2, z); return g;
  };
  const leadRoofs: THREE.BufferGeometry[] = [], darkRoofs: THREE.BufferGeometry[] = [];

  // ---------- façade frame: u along the wall, y up, n outward ----------
  const out = (f: Face, n: number) => f.at + f.dir * n;
  const at3 = (f: Face, u: number, y: number, n: number): XYZ => (f.axis === 'x' ? [out(f, n), y, u] : [u, y, out(f, n)]);
  function fbox(f: Face, u0: number, u1: number, y0: number, y1: number, n0: number, n1: number, color: string, surface: Surface = 'stone') {
    const a = out(f, n0), b = out(f, n1);
    if (f.axis === 'x') B(Math.min(a, b), Math.max(a, b), y0, y1, u0, u1, color, surface);
    else B(u0, u1, y0, y1, Math.min(a, b), Math.max(a, b), color, surface);
  }
  const yaw = (f: Face) => (f.axis === 'x' ? f.dir * HALF : f.dir > 0 ? 0 : PI);
  function fpanel(f: Face, u0: number, u1: number, y0: number, y1: number, n: number, color: string, surface: Surface = 'flat', spin = 0) {
    pn(at3(f, (u0 + u1) / 2, (y0 + y1) / 2, n), [Math.abs(u1 - u0), Math.abs(y1 - y0), 0], color, surface, [0, yaw(f), spin]);
  }
  const lit = (r: number) => { S.lit++; return r < .12 ? LIT_COOL : LIT[Math.floor(r * 97) % LIT.length]; };

  interface Grid { bay: number; floor: number; pier: number; pierN: number; pierC: string; band: number; bandN: number; bandC?: string; field?: string; lit?: number; base?: number }
  /** Piers and string courses over a set-back window field: N + M boxes, real parallax at grazing angles. */
  function masonry(f: Face, u0: number, u1: number, y0: number, y1: number, g: Grid) {
    const nb = Math.max(1, Math.round((u1 - u0) / g.bay)), bw = (u1 - u0) / nb;
    const ys = y0 + (g.base ?? 0), nf = Math.max(1, Math.round((y1 - ys) / g.floor)), fh = (y1 - ys) / nf;
    fpanel(f, u0, u1, ys, y1, .02, g.field ?? C.void, 'glass');
    if (g.base) fbox(f, u0, u1, y0, ys, 0, g.pierN * .8, g.pierC, 'stone');
    for (let i = 0; i <= nb; i++) { const u = Math.min(u1 - g.pier / 2, Math.max(u0 + g.pier / 2, u0 + i * bw)); fbox(f, u - g.pier / 2, u + g.pier / 2, ys, y1, 0, g.pierN, g.pierC); }
    for (let j = 0; j <= nf; j++) { const y = ys + j * fh, a = Math.max(ys, y - g.band / 2), b = Math.min(y1, y + g.band / 2); if (b - a > .05) fbox(f, u0, u1, a, b, 0, g.bandN, g.bandC ?? g.pierC); }
    const p = g.lit ?? .03;
    for (let j = 0; j < nf; j++) {
      const hot = rnd() < .12;
      for (let i = 0; i < nb; i++) if (rnd() < (hot ? p * 4 : p * .6)) {
        const ua = u0 + i * bw + g.pier / 2 + .12, ub = u0 + (i + 1) * bw - g.pier / 2 - .12, ya = ys + j * fh + g.band / 2 + .1, yb = ys + (j + 1) * fh - g.band / 2 - .1;
        if (ub > ua && yb > ya) fpanel(f, ua, ub, ya, yb, .05, lit(rnd()), 'light');
      }
    }
  }
  /** A projecting cornice: a frieze, the bed mould and the crowning slab. */
  function cornice(f: Face, u0: number, u1: number, y: number, d: number, color: string, ext = 0) {
    fbox(f, u0, u1, y - 1.2, y - .7, 0, d * .45, color);
    fbox(f, u0 - ext, u1 + ext, y - .7, y, 0, d, color);
  }
  /** Balustrade or parapet along a wall top. */
  const parapet = (f: Face, u0: number, u1: number, y: number, h: number, color: string) => fbox(f, u0, u1, y, y + h, -.1, .3, color);

  /** Slate mansard: a steep lower box set in, a low ridge above, dormers on the faces the lens sees, chimneys. */
  function mansard(x0: number, x1: number, z0: number, z1: number, y: number, h: number, color: string, dormers: Face[] = [], chimneys = 2) {
    const alongX = x1 - x0 >= z1 - z0, w = alongX ? z1 - z0 : x1 - x0, L = alongX ? x1 - x0 : z1 - z0;
    B(x0 + .6, x1 - .6, y, y + h * .62, z0 + .6, z1 - .6, color, 'roof');
    gb([(x0 + x1) / 2, y + h * .62 + h * .19, (z0 + z1) / 2], [w - 1.6, h * .38, L - 1.6], color, 'roof', alongX ? [0, HALF, 0] : undefined);
    for (const f of dormers) {
      const u0 = f.axis === 'x' ? z0 : x0, u1 = f.axis === 'x' ? z1 : x1, n = Math.max(2.2, Math.round((u1 - u0) / 4.2));
      for (let i = 0; i < n; i++) {
        const u = u0 + (i + .5) * (u1 - u0) / n;
        fbox(f, u - .6, u + .6, y + .4, y + 2.1, -.9, .05, C.stoneD);
        const on = rnd() < .1;
        fpanel(f, u - .4, u + .4, y + .6, y + 1.8, .07, on ? lit(rnd()) : C.void, on ? 'light' : 'glass');
        gb(at3(f, u, y + 2.45, -.4), [1.4, .7, 1.1], color, 'roof', f.axis === 'x' ? [0, HALF, 0] : undefined);
      }
    }
    for (let i = 0; i < chimneys; i++) {
      const cx = x0 + 1.5 + rnd() * (x1 - x0 - 3), cz = z0 + 1.5 + rnd() * (z1 - z0 - 3), ch = h + 1.2 + rnd() * 1.6;
      B(cx - .9, cx + .9, y + h * .5, y + ch, cz - .45, cz + .45, C.brickD, 'brick');
      B(cx - 1, cx + 1, y + ch, y + ch + .22, cz - .55, cz + .55, C.stoneD);
      for (let k = 0; k < 3; k++) cy([cx - .55 + k * .55, y + ch + .5, cz], [.24, .55, .24], '#5f5251', 'brick');
    }
  }
  /** A masonry block: the core, relief on the faces the lens sees, a cornice and a roof. */
  function building(x0: number, x1: number, z0: number, z1: number, h: number, o: { faces: Face[]; g: Grid; roof?: 'mansard' | 'flat' | 'gable'; roofH?: number; roofC?: string; color?: string; cornice?: number }) {
    const color = o.color ?? o.g.pierC;
    B(x0, x1, 0, h, z0, z1, color);
    for (const f of o.faces) {
      const u0 = f.axis === 'x' ? z0 : x0, u1 = f.axis === 'x' ? z1 : x1;
      masonry(f, u0, u1, 0, h - 1.3, o.g);
      cornice(f, u0, u1, h, o.cornice ?? .7, o.g.pierC, .2);
    }
    const rh = o.roofH ?? 5, rc = o.roofC ?? C.slate;
    if (o.roof === 'flat' || !o.roof) {
      for (const f of o.faces) parapet(f, f.axis === 'x' ? z0 : x0, f.axis === 'x' ? z1 : x1, h, .9, o.g.pierC);
      if (o.roof === 'flat') { B(x0 + .5, x1 - .5, h, h + .15, z0 + .5, z1 - .5, C.leadL, 'roof'); return; }
    }
    if (o.roof === 'gable') { const alongX = x1 - x0 >= z1 - z0; gb([(x0 + x1) / 2, h + rh / 2, (z0 + z1) / 2], alongX ? [z1 - z0, rh, x1 - x0] : [x1 - x0, rh, z1 - z0], rc, 'roof', alongX ? [0, HALF, 0] : undefined); return; }
    mansard(x0, x1, z0, z1, h, rh, rc, o.faces, 2);
  }
  /** A far block: core, one window field and a few lit windows, a cornice and a roof shape. No micro detail. */
  function farBlock(x0: number, x1: number, z0: number, z1: number, h: number, color: string, faces: Face[], roof: 'mansard' | 'flat' | 'gable') {
    B(x0, x1, 0, h, z0, z1, color);
    for (const f of faces) {
      const u0 = f.axis === 'x' ? z0 : x0, u1 = f.axis === 'x' ? z1 : x1;
      fpanel(f, u0 + .8, u1 - .8, 2.5, h - 2, .03, C.voidL, 'glass');
      const n = Math.floor((u1 - u0) * (h - 4) / 70);
      for (let i = 0; i < n; i++) if (rnd() < .22) { const u = u0 + 1.5 + rnd() * (u1 - u0 - 3), y = 3 + Math.floor(rnd() * (h - 6) / 3.4) * 3.4; fpanel(f, u - .5, u + .5, y, y + 1.7, .06, lit(rnd()), 'light'); }
      fbox(f, u0 - .3, u1 + .3, h - .7, h, 0, .55, C.stoneD);
    }
    if (roof === 'flat') B(x0 + .4, x1 - .4, h, h + 1, z0 + .4, z1 - .4, C.slate, 'roof');
    else if (roof === 'gable') { const alongX = x1 - x0 >= z1 - z0; gb([(x0 + x1) / 2, h + 2.5, (z0 + z1) / 2], alongX ? [z1 - z0, 5, x1 - x0] : [x1 - x0, 5, z1 - z0], C.slate, 'roof', alongX ? [0, HALF, 0] : undefined); }
    else { B(x0 + .5, x1 - .5, h, h + 3, z0 + .5, z1 - .5, C.slate, 'roof'); B(x0 + 2, x1 - 2, h + 3, h + 3.6, z0 + 2, z1 - 2, C.lead, 'roof'); }
  }

  // ---------- the lamps ----------
  /** Victoria Embankment "dolphin" standard on the parapet: pedestal, column, two dolphins, globe. */
  function dolphinLamp(x: number, z: number, y = .55) {
    S.lamps++;
    B(x - .42, x + .42, y, y + .8, z - .42, z + .42, C.granite);
    cy([x, y + 2.9, z], [.24, 4.2, .24], C.iron, 'metal');
    cy([x, y + 1.25, z], [.5, .7, .5], C.iron, 'metal');
    cy([x - .2, y + 1.9, z], [.18, 1.2, .18], C.ironG, 'metal', [0, 0, .5]);
    cy([x + .2, y + 1.9, z], [.18, 1.2, .18], C.ironG, 'metal', [0, 0, -.5]);
    kit.orb?.({at:[x,y+5.25,z],size:[.68,.79,.68],surface:'light',color:LAMP});
    for(const d of [-1,1]){
      kit.orb?.({at:[x+d*.271,y+1.41,z],size:[.281,.42,.345],color:C.ironG,surface:'metal'});
      cy([x,y+4.86+d*.19,z],[.392,.092,.392],C.goldD,'metal');
    }
    co([x, y + 5.8, z], [.48, .45, .48], C.iron, 'metal');
  }
  /** A plain far-bank standard: column and globe, a point of light at distance. */
  function farLamp(x: number, z: number, y = 0) {
    S.lamps++;
    cy([x, y + 2.4, z], [.22, 4.8, .22], C.iron, 'metal');
    cy([x, y + 5, z], [.6, .55, .6], LAMP, 'light');
  }
  /** A long warm reflection lying on the water, stretched toward the lens. */
  const streak = (x: number, z0: number, len: number, w = .32, color = REFLECT) => pn([x, WATER_Y + .03, z0 + len / 2], [w, len, 0], color, 'light', [-HALF, 0, 0]);

  // =====================================================================================
  // LAND AND WATER
  // =====================================================================================
  const ring = (pts: P2[]) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; };
  const lay = (shape: THREE.Shape, y: number) => { const g = new THREE.ShapeGeometry(shape); g.rotateX(-HALF); g.translate(0, y, 0); return g; };
  mesh(lay(ring([...NEAR_BANK, ...[...FAR_BANK].reverse()]), WATER_Y), 'water', C.water);
  mesh(merged([lay(ring([...NEAR_BANK, [140, 70], [-140, 70]]), 0), lay(ring([...FAR_BANK, [140, -195], [-140, -195]]), 0)]), 'flat', C.ground);

  /** Granite river wall, its coping, and the green tide band, along a bank. `land` = +1 if land is on the segment's left. */
  function riverWall(line: P2[], land: 1 | -1) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1];
      seg(a, b, WALL_FOOT, 0, 1.4, land * .7, C.granite, 'stone');
      seg(a, b, WATER_Y, WATER_Y + 1.3, .12, -land * .03, C.tide, 'flat');
      seg(a, b, -2.6, -2.25, .3, -land * .1, C.graniteD, 'stone');
      seg(a, b, -.05, .2, 1.8, land * .75, C.stoneD, 'stone');
    }
  }
  riverWall(NEAR_BANK, 1);
  riverWall(FAR_BANK, -1);

  // =====================================================================================
  // THE NEAR EMBANKMENT: the walk, its iron parapet, dolphin lamps and benches
  // =====================================================================================
  const BRIDGE_X0 = -36, BRIDGE_X1 = -22, BRIDGE_Z0 = -57.5, BRIDGE_Z1 = -108.5;
  // Plinth and cast-iron railing following the bank, posts every 1.8 m.
  for (let i = 0; i < NEAR_BANK.length - 1; i++) {
    const a = NEAR_BANK[i], b = NEAR_BANK[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    // split the run where the bridge lands
    const pieces: [P2, P2][] = [];
    if (a[1] === -57.5 && b[1] === -57.5 && a[0] < BRIDGE_X0 && b[0] > BRIDGE_X1) pieces.push([a, [BRIDGE_X0 - .8, -57.5]], [[BRIDGE_X1 + .8, -57.5], b]);
    else pieces.push([a, b]);
    for (const [p, q] of pieces) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      seg(p, q, .2, .45, .62, .45, C.granite);
      seg(p, q, 1.06, 1.16, .09, .45, C.iron, 'metal');
      seg(p, q, .78, .84, .06, .45, C.iron, 'metal');
      const n = Math.max(1, Math.round(l / 1.8));
      for (let k = 0; k <= n; k++) { const t = k / n, x = p[0] + (q[0] - p[0]) * t + nx * .45, z = p[1] + (q[1] - p[1]) * t + nz * .45; box([x, .89, z], [.08, .54, .08], C.iron, 'metal'); }
    }
  }
  for (const x of [-122, -108, -94, -80, -66, -52, -10, 10, 24]) dolphinLamp(x, -57.05);
  // then on round the bend, every 15 m along the wall
  for (let s = 164 + 14; s < 164 + 88; s += 15) { const p = along(NEAR_BANK, s, 1); dolphinLamp(p.x + p.nx * .45, p.z + p.nz * .45); }
  // Benches facing the river between lamps (cast-iron ends, timber slats), clear of the walk line at z = -55.
  for (const x of [-115, -101, -87, -73, -59, -3, 17]) {
    B(x - 1.1, x + 1.1, .42, .5, -56.6, -56.15, '#4a3e3c', 'plaster');
    box([x, .78, -56.05], [2.2, .42, .08], '#4a3e3c', 'plaster', [.18, 0, 0]);
    for (const e of [-1.05, 1.05]) B(x + e - .06, x + e + .06, 0, .95, -56.65, -55.98, C.ironG, 'metal');
  }
  // Paving: the promenade, the embankment road with its centre line, the bridge approach.
  flat(-140, 32, -57.4, -44, .02, C.pave);
  flat(-140, 140, -44, -30, .025, C.asphalt);
  B(-140, 140, 0, .16, -44.3, -44, C.kerb); B(-140, BRIDGE_X0 - 1, 0, .16, -30.3, -30, C.kerb); B(BRIDGE_X1 + 1, 140, 0, .16, -30.3, -30, C.kerb);
  for (let x = -136; x < 136; x += 6) if (x < BRIDGE_X0 - 2 || x > BRIDGE_X1 + 2) flat(x, x + 3, -37.1, -36.9, .04, C.paint);
  flat(BRIDGE_X0, BRIDGE_X1, -30, 66, .03, C.asphalt);
  for (let z = -27; z < 62; z += 6) flat(-29.1, -28.9, z, z + 3, .045, C.paint);
  // Zebra crossing over the embankment road, in line with the walk's end.
  for (let k = 0; k < 7; k++) flat(-48 + k * 1.1, -47.5 + k * 1.1, -43.6, -30.6, .045, C.paint);
  // The bridge approach's lamps (west kerb only: the east kerb is the corridor's edge).
  for (let z = -24; z < 60; z += 16) farLamp(BRIDGE_X0 - 1.6, z);
  // Plane trees only beyond the walk's ends, so nothing stands between the lens and the walker.
  const tree = (x: number, z: number, s = 1) => {
    cy([x, 2.6 * s, z], [.5 * s, 5.2 * s, .5 * s], C.trunk, 'plaster');
    for(let j=0;j<7;j++){
      const a=j*2.4+x, h=s*(6+.35*j);
      const u=x+s*Math.cos(a)*(1.9-.19*j),v=z+s*Math.sin(a)*(1.9-.19*j);
      if(j<4)beam([x,3.4*s,z],[u,h,v],.25,.25,C.trunk,'plaster');
      kit.box({at:[u,h,v],size:[3.74*s,(3.8+Math.sin(a))*s,3.6*s],profile:'crown',rotate:[a,.73,a*.21],color:j%2?C.treeD:C.tree,surface:'plaster'});
      if(z>-90)for(let k=0;k<3;k++){
        const t=k*2.09+a;
        kit.box({at:[u+1.58*s*Math.sin(t),h+.98*s*Math.cos(t),v+s*Math.cos(t)],size:[1.77*s,1.49*s,1.69*s],profile:'crown',rotate:[t,.42,a],color:k===1?'#496159':'#27414b',surface:'plaster'});
      }
    }
  };
  for (const x of [-136, -127, -118, -64, -56]) tree(x, -47.5, .95);

  // =====================================================================================
  // WESTMINSTER BRIDGE: five iron arches on granite piers, lamps, a bus and a cab
  // =====================================================================================
  /** An arched bridge body as one extrusion: elevation (s, y) with arch holes, extruded across its width. */
  function archBody(length: number, spans: number, pier: number, abut: number, spring: number, crown: number, top: number) {
    const shape = new THREE.Shape([new THREE.Vector2(0, WALL_FOOT), new THREE.Vector2(length, WALL_FOOT), new THREE.Vector2(length, top), new THREE.Vector2(0, top)]);
    const span = (length - 2 * abut - (spans - 1) * pier) / spans, rings: { a: number; b: number }[] = [];
    for (let i = 0; i < spans; i++) {
      const a = abut + i * (span + pier), b = a + span, h = new THREE.Path();
      h.moveTo(a, WALL_FOOT + .4); h.lineTo(b, WALL_FOOT + .4); h.lineTo(b, spring);
      h.absellipse((a + b) / 2, spring, span / 2, crown - spring, 0, PI, false, 0);
      h.lineTo(a, WALL_FOOT + .4); shape.holes.push(h); rings.push({ a, b });
    }
    return { shape, rings, span };
  }
  function archRings(rings: { a: number; b: number }[], spring: number, crown: number, t: number) {
    return rings.map(({ a, b }) => {
      const s = new THREE.Shape(), r = (b - a) / 2, c = (a + b) / 2, h = crown - spring;
      s.absellipse(c, spring, r + t, h + t, 0, PI, false, 0); s.lineTo(a, spring);
      s.absellipse(c, spring, r, h, PI, 0, true, 0); s.lineTo(b + t, spring);
      return s;
    });
  }
  {
    const L = BRIDGE_Z0 - BRIDGE_Z1, W = BRIDGE_X1 - BRIDGE_X0, spring = -4.3, crown = -1.45, top = -.55;
    const body = archBody(L, 5, 3, 2.2, spring, crown, top);
    // shape X = s along the bridge (z = Z0 - s), shape Y = y, extrusion depth across it (x = X0 + d)
    const toWorld = new THREE.Matrix4().set(0, 0, 1, BRIDGE_X0, 0, 1, 0, 0, -1, 0, 0, BRIDGE_Z0, 0, 0, 0, 1);
    const g = new THREE.ExtrudeGeometry(body.shape, { depth: W, bevelEnabled: false, curveSegments: 14 }); g.applyMatrix4(toWorld);
    mesh(g, 'metal', C.ironG);
    // gilded-green arch ribs standing proud of both faces
    const ribs = archRings(body.rings, spring, crown, .55);
    const east = new THREE.ExtrudeGeometry(ribs, { depth: .3, bevelEnabled: false, curveSegments: 14 }); east.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, BRIDGE_X1, 0, 1, 0, 0, -1, 0, 0, BRIDGE_Z0, 0, 0, 0, 1));
    const west = new THREE.ExtrudeGeometry(ribs, { depth: .3, bevelEnabled: false, curveSegments: 14 }); west.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, BRIDGE_X0 - .3, 0, 1, 0, 0, -1, 0, 0, BRIDGE_Z0, 0, 0, 0, 1));
    mesh(merged([east, west]), 'metal', C.ironGL);
    // granite piers with cutwaters both sides, a refuge over each
    const piers = body.rings.slice(0, -1).map((r) => r.b + 1.5);
    for (const s of piers) {
      const z = BRIDGE_Z0 - s;
      B(BRIDGE_X0 - .2, BRIDGE_X1 + .2, WALL_FOOT, spring + .6, z - 1.5, z + 1.5, C.granite);
      for (const x of [BRIDGE_X0, BRIDGE_X1]) {
        box([x, (WALL_FOOT + spring + 1.4) / 2, z], [2.12, spring + 1.4 - WALL_FOOT, 2.12], C.granite, 'stone', [0, PI / 4, 0]);
        co([x, spring + 2.1, z], [2.9, 1.4, 2.9], C.graniteD, 'stone');
      }
    }
    // abutments into the river walls
    B(BRIDGE_X0 - .6, BRIDGE_X1 + .6, WALL_FOOT, top, BRIDGE_Z0 - 2.2, BRIDGE_Z0, C.granite);
    B(BRIDGE_X0 - .6, BRIDGE_X1 + .6, WALL_FOOT, top, BRIDGE_Z1, BRIDGE_Z1 + 2.2, C.granite);
    // deck, fascia, kerbs, footways
    B(BRIDGE_X0, BRIDGE_X1, top, .02, BRIDGE_Z1, BRIDGE_Z0, C.asphalt, 'flat');
    for (const [x0, x1] of [[BRIDGE_X0 - .35, BRIDGE_X0 + .05], [BRIDGE_X1 - .05, BRIDGE_X1 + .35]]) B(x0, x1, -1.25, .3, BRIDGE_Z1, BRIDGE_Z0, C.ironGL, 'metal');
    flat(BRIDGE_X0 + .2, BRIDGE_X0 + 3, BRIDGE_Z1, BRIDGE_Z0, .06, C.pave); flat(BRIDGE_X1 - 3, BRIDGE_X1 - .2, BRIDGE_Z1, BRIDGE_Z0, .06, C.pave);
    for (let z = BRIDGE_Z0 - 3; z > BRIDGE_Z1 + 2; z -= 6) flat(-29.1, -28.9, z - 3, z, .07, C.paint);
    // Gothic cast-iron parapet: plinth, balusters every .55 m, a coping rail
    for (const x of [BRIDGE_X0 + .1, BRIDGE_X1 - .1]) {
      B(x - .18, x + .18, .02, .32, BRIDGE_Z1, BRIDGE_Z0, C.ironG, 'metal');
      B(x - .16, x + .16, 1.12, 1.24, BRIDGE_Z1, BRIDGE_Z0, C.ironGL, 'metal');
      for (let z = BRIDGE_Z0 - .3; z > BRIDGE_Z1; z -= .55) box([x, .72, z], [.12, .8, .12], C.ironG, 'metal');
    }
    // three-lantern standards over each pier and at the ends
    for (const s of [1.2, ...piers, L - 1.2]) for (const x of [BRIDGE_X0 + .1, BRIDGE_X1 - .1]) {
      const z = BRIDGE_Z0 - s; S.lamps++;
      B(x - .35, x + .35, .3, 1.3, z - .35, z + .35, C.ironG, 'metal');
      cy([x, 3.2, z], [.22, 3.8, .22], C.ironG, 'metal');
      B(x - .08, x + .08, 4.75, 4.9, z - .95, z + .95, C.ironG, 'metal');
      for (const dz of [-.85, 0, .85]) { const yy = dz ? 4.45 : 5.4; box([x, yy, z + dz], [.34, .48, .34], LAMP, 'light'); co([x, yy + .4, z + dz], [.44, .32, .44], C.ironG, 'metal'); }
      if (x > BRIDGE_X0 + 1 && z < -64) streak(x + 1.2, z + 1, 7, .4);
    }
    // a red bus heading for Westminster (its back to the lens), a cab coming the other way
    const bx = -32.5, bz = -82;
    kit.box({at:[bx,2.475,bz],size:[2.5,4.25,11.2],color:C.bus,surface:'metal',profile:'fillet'});
    B(bx - 1.2, bx + 1.2, 4.6, 4.72, bz - 5.5, bz + 5.5, '#5b2228', 'metal');
    for (const y of [1.6, 3.55]) { fpanel(face('x', bx + 1.25, 1), bz - 5, bz + 4.6, y - .55, y + .55, .02, y > 3 ? '#f2c486' : '#c99f73', 'light'); fpanel(face('z', bz + 5.6, 1), bx - 1, bx + 1, y - .5, y + .5, .02, '#8a6a52', 'light'); }
    fpanel(face('z', bz + 5.6, 1), bx - 1.1, bx - .8, .7, 1.1, .03, '#d4534d', 'light'); fpanel(face('z', bz + 5.6, 1), bx + .8, bx + 1.1, .7, 1.1, .03, '#d4534d', 'light');
    for (const dz of [-3.6, 3.6]) for (const dx of [-1.15, 1.15]) cy([bx + dx, .5, bz + dz], [.95, .3, .95], C.iron, 'metal', [0, 0, HALF]);
    // Recessed windows, a rear route box,
    // blackout strip between the decks and a pair of roof ventilators.
    for(const y of [1.6,3.55]){
      for(let k=0;k<8;k++){
        const z=bz-4.95+k*1.36;
        B(bx+1.26,bx+1.32,y-.58,y+.58,z-.065,z+.065,C.iron,'metal');
        if((k+Math.round(y*2))%3===1)
          B(bx+1.273,bx+1.307,y-.54,y+.05,z+.09,z+.48,C.void,'glass');
      }
      for(const dx of [-.92,0,.92])box([bx+dx,y,bz+5.65],[.1,1.07,.08],C.bus,'metal');
    }
    for(const dz of [-3,2])box([bx,4.79,bz+dz],[1.5,.23,1.25],C.lead,'metal');
    B(bx+1.25,bx+1.3,2.46,2.6,bz-5.5,bz+5.46,C.iron,'metal');
    B(bx-.58,bx+.58,2.21,2.79,bz+5.6,bz+5.67,C.iron,'metal');
    B(bx-.29,bx+.29,2.4,2.6,bz+5.67,bz+5.69,LAMP,'light');
    const cxx = -25.2, cz = -96;
    B(cxx - .9, cxx + .9, .3, 1.3, cz - 2.3, cz + 2.3, '#1c1d26', 'metal');
    B(cxx - .8, cxx + .8, 1.3, 1.95, cz - 1.2, cz + 1.0, '#1c1d26', 'metal');
    fpanel(face('x', cxx + .8, 1), cz - 1.1, cz + .9, 1.4, 1.85, .02, '#2a3246', 'glass');
    box([cxx, 2.05, cz - .1], [.5, .2, .2], '#f2b54a', 'light');
    box([cxx,1.56,cz+1.14],[1.52,.73,.075],C.voidL,'glass',[-.36,0,0]);
    for(const s of [-1,1]){
      for(const d of [-1.47,1.46])cy([cxx+s*.83,.42,cz+d],[.72,.28,.72],C.iron,'metal',[0,0,HALF]);
      cy([cxx+s*.62,.88,cz+2.32],[.32,.1,.32],LAMP,'light',[HALF,0,0]);
    }
    for(let j=-3;j<=3;j++)box([cxx+j*.097,.84,cz+2.31],[.045,.62,.064],C.leadL,'metal');
  }

  // =====================================================================================
    const arch=(f:Face,u:number,y:number,r:number,h:number,n:number,w:number,col:string)=>{
      for(const side of [-1,1]){
        const knot=(i:number)=>at3(f,u+side*r*(1-(i/4)**1.9),y+h*i/4,n);
        for(let i=0;i<4;i++)beam(knot(i),knot(i+1),w,w,col,'stone');
      }
    };
  // THE ELIZABETH TOWER, at the bridge's foot on the far bank
  // =====================================================================================
  const TX = -44, TZ = -118, TH = 6;
  {
    const faces = [face('z', TZ + TH, 1), face('x', TX + TH, 1), face('z', TZ - TH, -1), face('x', TX - TH, -1)];
    const uc = (f: Face) => (f.axis === 'x' ? TZ : TX);
    B(TX - TH - .6, TX + TH + .6, 0, 3.2, TZ - TH - .6, TZ + TH + .6, C.palaceD);
    B(TX - TH, TX + TH, 3.2, 51.5, TZ - TH, TZ + TH, C.palace);
    // corner buttresses run the full shaft
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(TX + sx * TH - .8, TX + sx * TH + .8, 3.2, 52, TZ + sz * TH - .8, TZ + sz * TH + .8, C.palace);
    for (const f of faces) {
      const c = uc(f);
      fpanel(f, c - 5.2, c + 5.2, 4, 51, .02, C.palaceDeep, 'stone');
      for (const u of [-4.2, -1.4, 1.4, 4.2]) fbox(f, c + u - .32, c + u + .32, 4, 51, 0, .32, C.palace);
      for (let y = 7.5; y < 51; y += 6.2) fbox(f, c - 5.2, c + 5.2, y - .28, y + .28, 0, .4, C.palace);
      // lancets: narrow dark slits in alternate panels
      for (let y = 10; y < 49; y += 12.4) for (const u of [-2.8, 0, 2.8]) fpanel(f, c + u - .35, c + u + .35, y, y + 3.6, .05, C.void, 'glass');
    }
    // Dress the two faces that the orbit passes. Recessed lancets sit
    // behind a pointed pair of ogees, with carved stops at the spring line.
    for(const f of faces.slice(0,2)){
      const c=uc(f);
      for(const u of [-2.8,0,2.8]){
        for(let y=10;y<49;y+=12.4){
          for(const s of [-1,1]){
            fbox(f,c+u+.52*s-.09,c+u+.52*s+.09,y-.18,y+3.14,.06,.28,C.palace);
            fbox(f,c+u+.78*s-.11,c+u+.78*s+.11,y-.46,y+3.44,.03,.16,C.palaceD);
          }
          arch(f,c+u,y+3.14,.54,.87,.26,.2,C.palace);
          fbox(f,c+u-.79,c+u+.79,y-.39,y-.07,.03,.41,C.goldD,'metal');
        }
      }
      for(const u of [-5.93,5.93]){
        for(let y=5;y<50;y+=3.1)fbox(f,c+u-.77,c+u+.77,y,y+.19,.77,.97,C.palaceD);
      }
      for(let i=0;i<17;i++){
        const u=c+(i-8)*.69;
        fbox(f,u-.19,u+.19,50.47,51.52,.3,.84,C.palace);
        fbox(f,u-.16,u+.16,51.3,51.63,.74,.97,C.gold,'metal');
      }
    }
    // the clock stage: square surrounds and dials on all four faces, gilded
    B(TX - 6.6, TX + 6.6, 51.5, 64, TZ - 6.6, TZ + 6.6, C.palace);
    const DIAL_Y = 57.8, DIAL_R = 3.55;
    for (const f0 of faces) {
      const f = face(f0.axis, f0.dir > 0 ? (f0.axis === 'x' ? TX + 6.6 : TZ + 6.6) : (f0.axis === 'x' ? TX - 6.6 : TZ - 6.6), f0.dir), c = uc(f);
      fpanel(f, c - 4.7, c + 4.7, DIAL_Y - 4.7, DIAL_Y + 4.7, .03, C.goldD, 'metal');
      for (const s of [-1, 1]) { fbox(f, c - 4.9, c + 4.9, DIAL_Y + s * 4.6 - .3, DIAL_Y + s * 4.6 + .3, 0, .3, C.gold, 'metal'); fbox(f, c + s * 4.6 - .3, c + s * 4.6 + .3, DIAL_Y - 4.9, DIAL_Y + 4.9, 0, .3, C.gold, 'metal'); }
      fbox(f, c - 5.6, c + 5.6, 62.6, 63.3, 0, .35, C.gold, 'metal');
      fbox(f, c - 5.6, c + 5.6, 52.2, 52.7, 0, .35, C.gold, 'metal');
      for (const u of [-6.1, 6.1]) fbox(f, c + u - .3, c + u + .3, 51.5, 64, 0, .3, C.palace);
      // Double gilt bezel, openwork trefoils and glazed enamel spandrels.
      if(f.dir>0){
        for(let j=0;j<48;j++){
          const a=j*PI/24,b=a+PI/24;
          const p=(r:number,t:number,n:number)=>at3(f,c+r*Math.sin(t),DIAL_Y+r*Math.cos(t),n);
          for(const r of [3.63,4.04])beam(p(r,a,.21),p(r,b,.21),.163,.156,C.gold,'metal');
          if(j%2===0)beam(p(3.65,a,.18),p(4,a,.18),.125,.15,C.ironG);
          if(j%12===6){
            for(const k of [-1,0,1]){
              const v=p(k===0?5.23:4.89,a+k*.119,.18);
              kit.orb?.({at:v,size:[.61,.61,.61],color:C.ironG,surface:'metal'});
            }
          }
        }
        for(const s of [-1,1])for(const u of [5.32,5.79]){
          fbox(f,c+s*u-.1,c+s*u+.1,53,62.6,.08,.41,C.ironG,'metal');
          for(const y of [53.2,57.8,62.3])fbox(f,c+s*u-.17,c+s*u+.17,y-.18,y+.18,.19,.48,C.gold,'metal');
        }
      }
      // the gablet over each dial
      gb(at3(f, c, 65.6, -.3), [9.6, 3.2, 1.4], C.palace, 'stone', f.axis === 'x' ? [0, HALF, 0] : undefined);
      gb(at3(f, c, 65.75, -.15), [8.6, 2.6, 1.2], C.gold, 'metal', f.axis === 'x' ? [0, HALF, 0] : undefined);
    }
    // the dials themselves: cream opal glass and cast-iron tracery, drawn once into a canvas at build time
    const dialAt = (f: Face): [number, number, number, number] => (f.axis === 'x' ? [out(f, 6.6 + .12), DIAL_Y, TZ, yaw(f)] : [TX, DIAL_Y, out(f, 6.6 + .12), yaw(f)]);
    const dialFaces = faces.map((f) => face(f.axis, f.axis === 'x' ? TX : TZ, f.dir));
    if (typeof document !== 'undefined') {
      const geos = dialFaces.map((f) => { const [x, y, z, ry] = dialAt(f); const g = new THREE.CircleGeometry(DIAL_R, 48); g.rotateY(ry); g.translate(x, y, z); return g; });
      const geo = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [];
      for (const g of geos) { const p = g.toNonIndexed(); const P = p.getAttribute('position'), U = p.getAttribute('uv'); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); uv.push(U.getX(i), U.getY(i)); } p.dispose(); g.dispose(); }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(geo, dialMaterial(kit)); m.raycast = () => {}; m.name = 'Elizabeth Tower dials'; S.bespoke++; S.triangles += pos.length / 9; kit.add(m);
    } else {
      for (const f of dialFaces) { const [x, y, z] = dialAt(f); cy([x, y, z], [DIAL_R * 2, .08, DIAL_R * 2], '#f1dca6', 'light', f.axis === 'x' ? [0, 0, HALF] : [HALF, 0, 0]); }
    }
    // the belfry: an open arcade, pinnacles at the corners
    B(TX - 5.6, TX + 5.6, 64, 72, TZ - 5.6, TZ + 5.6, C.palace);
    for (const f0 of faces) {
      const f = face(f0.axis, f0.dir > 0 ? (f0.axis === 'x' ? TX + 5.6 : TZ + 5.6) : (f0.axis === 'x' ? TX - 5.6 : TZ - 5.6), f0.dir), c = uc(f);
      for (const u of [-3, 0, 3]) { fpanel(f, c + u - 1.05, c + u + 1.05, 65.2, 70.4, .04, C.void, 'glass'); gb(at3(f, c + u, 71, .12), [2.3, 1.2, .3], C.palace, 'stone', f.axis === 'x' ? [0, HALF, 0] : undefined); }
      if(f.dir>0)for(const u of [-3,0,3]){
        arch(f,c+u,69.23,1.12,1.62,.37,.23,C.gold);
        for(let i=0;i<8;i++)fbox(f,c+u-.96,c+u+.96,65.4+i*.48,65.55+i*.48,.07,.28,C.leadL,'metal');
      }
      for (const u of [-4.5, -1.5, 1.5, 4.5]) fbox(f, c + u - .3, c + u + .3, 64, 72, 0, .35, C.palace);
      fbox(f, c - 5.8, c + 5.8, 71.6, 72.3, 0, .5, C.gold, 'metal');
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = TX + sx * 6.2, z = TZ + sz * 6.2;
      B(x - .7, x + .7, 64, 73.5, z - .7, z + .7, C.palace);
      co([x, 75.2, z], [1.5, 3.4, 1.5], C.lead, 'roof');
      cy([x, 77.2, z], [.16, .9, .16], C.gold, 'metal');
    }
    // the cast-iron roof with its lucarnes, the Ayrton light, and the spire
    darkRoofs.push(pyr(TX, 72, 81, TZ, 5.9, 2.5));
    for (const f of faces) {
      const c = uc(f), n = 4.6 - 6;
      fbox(f, c - .8, c + .8, 74.6, 76.8, n - 1.2, n + .45, C.lead, 'roof');
      fpanel(f, c - .5, c + .5, 74.9, 76.3, n + .47, C.void, 'glass');
      gb(at3(f, c, 77.35, n - .3), [1.9, 1.1, 1.6], C.gold, 'metal', f.axis === 'x' ? [0, HALF, 0] : undefined);
    }
    B(TX - 2.6, TX + 2.6, 80.6, 81.1, TZ - 2.6, TZ + 2.6, C.gold, 'metal');
    B(TX - 2.25, TX + 2.25, 81.1, 83.6, TZ - 2.25, TZ + 2.25, C.iron, 'metal');
    for (const f of faces) { const ff = face(f.axis, f.axis === 'x' ? TX + f.dir * 2.25 : TZ + f.dir * 2.25, f.dir), c = uc(f); for (const u of [-1.1, 0, 1.1]) fpanel(ff, c + u - .42, c + u + .42, 81.5, 83.2, .04, '#ffd58a', 'light'); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy([TX + sx * 2.3, 84.3, TZ + sz * 2.3], [.22, 1.6, .22], C.gold, 'metal');
    darkRoofs.push(pyr(TX, 83.6, 90.2, TZ, 2.2, 0));
    cy([TX, 91, TZ], [.22, 1.6, .22], C.gold, 'metal');
    box([TX, 91.6, TZ], [.8, .14, .14], C.gold, 'metal');
    for(const sx of [-1,1])for(const sz of [-1,1]){
      beam([TX+sx*5.95,72,TZ+sz*5.95],[TX+sx*2.51,81,TZ+sz*2.51],.19,.21,C.gold);
      beam([TX+sx*2.27,83.62,TZ+sz*2.27],[TX,90.32,TZ],.14,.14,C.gold);
    }
    // its gold on the water
    for (const [dx, len] of [[-2.2, 13], [0, 18], [2.4, 10], [.9, 7]] as const) streak(TX + dx, FAR_BANK[0][1] + 1, len, .38, '#b9924f');
  }

  // =====================================================================================
  // THE PALACE OF WESTMINSTER: the river front, its pavilions, the Central and Victoria Towers
  // =====================================================================================
  {
    const FZ = -112, X0 = -126, X1 = -51.5, H = 19.5;
    B(X0, X1, 0, H, -146, FZ, C.palace);
    // the terrace and its low wall, on to the bridge's foot
    flat(X0, X1 + 1, FZ, FAR_BANK[0][1], .03, C.pave);
    B(X0, BRIDGE_X0 - .8, .2, .95, FAR_BANK[0][1] - .6, FAR_BANK[0][1] - .05, C.palaceD);
    const front = face('z', FZ, 1);
    // Perpendicular Gothic front: buttresses rising into pinnacles, mullions, transoms, a crenellated parapet
    fpanel(front, X0, X1, 1.2, H - .6, .02, C.palaceDeep, 'stone');
    const bays = Math.round((X1 - X0) / 3.4), bw = (X1 - X0) / bays;
    for (let i = 0; i <= bays; i++) {
      const u = X0 + i * bw;
      fbox(front, u - .45, u + .45, 0, H + 1.6, 0, .6, C.palace);
      co(at3(front, u, H + 2.9, .3), [.75, 2.6, .75], C.palace, 'stone');
      if (i < bays) {
        for(const y of [6.6,10.8,15]){
          const mid=u+bw/2;
          for(const d of [-.56,.56]){
            arch(front,mid+d,y+2.76,.55,.81,.34,.14,C.palace);
            fbox(front,mid+d-.08,mid+d+.08,y+.27,y+2.85,.13,.21,C.palaceD);
          }
          fbox(front,u+.39,u+bw-.39,y+1.96,y+2.11,.18,.34,C.palace);
        }
        fbox(front,u-.58,u+.58,H-.52,H-.11,0,.79,C.goldD,'metal');
        fbox(front, u + bw / 2 - .09, u + bw / 2 + .09, 2.4, H - 1, 0, .16, C.palace);
        for (let y = 2.4; y < H - 1; y += 4.2) { const on = rnd() < .06; fpanel(front, u + .5, u + bw - .5, y + .3, y + 3.5, .05, on ? lit(rnd()) : C.void, on ? 'light' : 'glass'); }
      }
    }
    for (let y = 2.4; y < H; y += 4.2) fbox(front, X0, X1, y - .14, y + .14, 0, .22, C.palace);
    fbox(front, X0, X1, H - .2, H + .4, 0, .4, C.palace);
    for (let u = X0 + .5; u < X1 - .4; u += 1.15) fbox(front, u, u + .55, H + .4, H + 1.1, .05, .35, C.palace);
    // pavilions: projecting, taller, under steep lead pyramids with gilded vanes
    for (const px of [-55.5, -88, -120]) {
      const pf = face('z', FZ + 1.8, 1), w = 4.2, ph = H + 6.5;
      B(px - w, px + w, 0, ph, FZ - 2, FZ + 1.8, C.palace);
      fpanel(pf, px - w + .6, px + w - .6, 1.2, ph - 1, .02, C.palaceDeep, 'stone');
      for (const u of [-w, -w / 3, w / 3, w]) fbox(pf, px + u - .4, px + u + .4, 0, ph + 1.2, 0, .5, C.palace);
      for (let y = 2.4; y < ph - 1; y += 4.2) { fbox(pf, px - w, px + w, y - .14, y + .14, 0, .25, C.palace); for (const u of [-2.8, 0, 2.8]) fpanel(pf, px + u - .9, px + u + .9, y + .3, y + 3.4, .05, C.void, 'glass'); }
      for (const sx of [-1, 1]) { co([px + sx * w, ph + 2.9, FZ + 1.6], [.9, 3.2, .9], C.palace); }
      fbox(pf, px - w, px + w, ph - .3, ph + .5, 0, .45, C.palace);
      darkRoofs.push(pyr(px, ph + .5, ph + 7.5, FZ - .1, w - .2, .25));
      cy([px, ph + 8.5, FZ - .1], [.14, 2, .14], C.gold, 'metal');
    }
    // the long lead roof with its iron cresting, and the inner block behind
    gb([(X0 + X1) / 2, H + 3.2, -129], [32, 6.4, X1 - X0 - 1], C.lead, 'roof', [0, HALF, 0]);
    B(X0 + .5, X1 - .5, H + 6.3, H + 6.7, -129.15, -128.85, C.iron, 'metal');
    for (let x = X0 + 4; x < X1 - 2; x += 9) B(x - .6, x + .6, H + 2, H + 5.4, -126, -124.8, C.brickD, 'brick');
    // the east end returns at the tower: a short +X face
    const east = face('x', X1, 1);
    masonry(east, -146, FZ, 0, H, { bay: 3.4, floor: 4.2, pier: .8, pierN: .5, pierC: C.palace, band: .28, bandN: .2, field: C.palaceDeep, lit: .02 });
    // the Central Tower: an octagonal lantern and spire over the lobby
    const CX = -86, CZ = -134;
    cy([CX, H + 10, CZ], [11, 20, 11], C.palace);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI + PI / 8; B(CX + Math.sin(a) * 5.4 - .4, CX + Math.sin(a) * 5.4 + .4, H, H + 22, CZ + Math.cos(a) * 5.4 - .4, CZ + Math.cos(a) * 5.4 + .4, C.palace); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; pn([CX + Math.sin(a) * 5.55, H + 13, CZ + Math.cos(a) * 5.55], [1.9, 9, 0], C.void, 'glass', [0, a, 0]); }
    leadRoofs.push(pyr(CX, H + 20, H + 40, CZ, 5.3, .3, 8));
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI + PI / 8; co([CX + Math.sin(a) * 5.4, H + 24, CZ + Math.cos(a) * 5.4], [.8, 4, .8], C.palace); }
    cy([CX, H + 41.2, CZ], [.16, 2.4, .16], C.gold, 'metal');
    // the Victoria Tower: the square, heavier end
    const VX = -114, VZ = -134, VH = 60, VW = 8;
    B(VX - VW, VX + VW, 0, VH, VZ - VW, VZ + VW, C.palace);
    for (const f of [face('z', VZ + VW, 1), face('x', VX + VW, 1)]) {
      const c = f.axis === 'x' ? VZ : VX;
      fpanel(f, c - VW + 1.4, c + VW - 1.4, 20, VH - 3, .02, C.palaceDeep, 'stone');
      for (const u of [-4.5, -1.5, 1.5, 4.5]) fbox(f, c + u - .32, c + u + .32, 20, VH - 3, 0, .35, C.palace);
      for (let y = 20; y < VH; y += 8) fbox(f, c - VW, c + VW, y - .3, y + .3, 0, .4, C.palace);
      fpanel(f, c - 3.5, c + 3.5, 2, 14, .03, C.void, 'glass');
      gb(at3(f, c, 15.2, .2), [8, 3, .5], C.palace, 'stone', f.axis === 'x' ? [0, HALF, 0] : undefined);
      fbox(f, c - VW, c + VW, VH - 1, VH, 0, .5, C.palace);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = VX + sx * (VW - .2), z = VZ + sz * (VW - .2);
      B(x - 1.2, x + 1.2, 0, VH + 4, z - 1.2, z + 1.2, C.palace);
      cy([x, VH + 4.6, z], [2.6, 1.2, 2.6], C.palace);
      darkRoofs.push(pyr(x, VH + 5.2, VH + 9.5, z, 1.2, .1, 8));
    }
    for (let u = VX - VW + 1.6; u < VX + VW - 1.4; u += 1.3) B(u, u + .65, VH, VH + 1, VZ + VW - .5, VZ + VW, C.palace);
    cy([VX, VH + 7, VZ], [.2, 14, .2], C.iron, 'metal');
    box([VX + 1.8, VH + 12.4, VZ], [3.4, 2.1, .06], '#59414a', 'plaster');
  }

  // =====================================================================================
  // THE FAR BANK DOWNSTREAM: the Embankment lamps, Westminster Pier, Norman Shaw, Whitehall Court
  // =====================================================================================
  for (let i = 1; i < FAR_BANK.length - 1; i++) {
    const b = FAR_BANK[i + 1], a: P2 = i === 1 ? [BRIDGE_X1 + 1, -108.5 - (BRIDGE_X1 + 1 + 30) * .25] : FAR_BANK[i];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
    seg(a, b, .2, 1.05, .55, -.5, C.stoneD);
    for (let t = 6; t < L - 3; t += 13) {
      const x = a[0] + (b[0] - a[0]) * t / L + nx * .5, z = a[1] + (b[1] - a[1]) * t / L + nz * .5;
      farLamp(x, z, 1.05);
      streak(x - nx * 1.2, z - nz * 1.2, 6 + rnd() * 5, .42);
    }
  }
  // Westminster Pier: a pontoon, its gangway and a lit kiosk, and a river cruiser moored alongside
  B(-14, 2, WATER_Y - .4, WATER_Y + .7, -107.5, -103.5, C.graniteD, 'metal');
  beam([-18.6, .2, -112.4], [-12, WATER_Y + .75, -106.6], 1.8, .3, C.iron);
  B(-4, 0, WATER_Y + .7, WATER_Y + 3.2, -107, -104.6, '#3f4a5c', 'metal');
  fpanel(face('z', -104.6, 1), -3.6, -.4, WATER_Y + 1.3, WATER_Y + 2.7, .02, '#f1c993', 'light');
  function boat(x0: number, x1: number, z: number, w: number, cabin: string, lit: boolean) {
    const y = WATER_Y;
    // Three waterlines with a flared prow and narrow transom.
    const stations=[[x0-1.8,.014],[x0-.97,.35],[x0+.2,.77],[x0+2,1],[x1-1,1],[x1,.76]];
    const strips:number[]=[];
    for(const s of [-1,1]){
      const pt=(j:number,k:number):XYZ=>[stations[j][0]+(j<3?(2-k)*.29:0),y+[-.63,.79,1.12][k],z+s*w*.5*stations[j][1]*[.7,.96,1][k]];
      for(let j=1;j<stations.length;j++){
        for(let k=1;k<=2;k++){
          const a=pt(j-1,k-1),b=pt(j,k-1),c=pt(j,k),d=pt(j-1,k);
          for(const p of (s>0?[a,b,c,c,d,a]:[a,d,c,c,b,a]))strips.push(...p);
        }
        beam(pt(j-1,2),pt(j,2),.12,.19,C.stoneL);
        beam(pt(j-1,1),pt(j,1),.09,.11,C.bus);
      }
      for(let x=x0+1;x<x1-1;x+=1.76){
        box([x,y+1.68,z+s*w*.5],[.07,.92,.07],C.leadL,'metal');
        if(x>x0+2.5)box([x,y+2.3,z+s*(w/2-.32)],[.1,1.17,.12],C.iron,'metal');
      }
      beam([x0+1,y+2.14,z+s*w*.5],[x1-1,y+2.14,z+s*w*.5],.08,.075,C.leadL);
    }
    const skin=new THREE.BufferGeometry();
    skin.setAttribute('position',new THREE.Float32BufferAttribute(strips,3));
    skin.computeVertexNormals();mesh(skin,'metal',C.hull);
    B(x1-.17,x1,y-.5,y+1.1,z-w*.38,z+w*.38,C.hull,'metal');
    cy([x0+3.8,y+4.51,z],[.14,2.3,.14],C.iron,'metal');
    box([x0+3.8,y+5.52,z],[.24,.27,.24],LAMP,'light');
    for(const d of [-1,1])box([x0+5.8,y+3.6,z+d*.69],[1.25,.32,.75],C.iron,'metal');
    B(x0 + .5, x1 - .2, y + 1.05, y + 1.25, z - w / 2 - .05, z + w / 2 + .05, '#c7c4c9', 'metal');
    B(x0 + 2.5, x1 - 2.2, y + 1.25, y + 3.2, z - w / 2 + .4, z + w / 2 - .4, cabin, 'plaster');
    B(x0 + 2.3, x1 - 2, y + 3.2, y + 3.4, z - w / 2 + .3, z + w / 2 - .3, '#dad7dc', 'metal');
    const side = face('z', z + w / 2 - .4, 1);
    if (lit) { fpanel(side, x0 + 3, x1 - 2.7, y + 1.75, y + 2.85, .03, '#f1c08a', 'light'); for (let k = 0; k < 4; k++) streak(x0 + 3.5 + k * (x1 - x0 - 6) / 3, z + w / 2 + .2, 3.5 + (k % 2) * 2.5, .28, '#8a6e52'); }
    else fpanel(side, x0 + 3, x1 - 2.7, y + 1.75, y + 2.85, .03, C.void, 'glass');
    B(x1 - 4.5, x1 - 2.4, y + 3.4, y + 4.6, z - .9, z + .9, cabin, 'plaster');
    box([x1 - .4, y + 2.1, z], [.25, .25, .25], '#e87a5d', 'light');
  }
  boat(-13, 6, -101.4, 4.2, '#bdbac2', true);
  // a working boat heading upstream down the middle of the near reach, its cabin lit
  boat(2, 16, -80, 3.6, '#4e5568', true);
  B(-16, -2, WATER_Y - .3, WATER_Y + .8, -65, -60.2, '#2b2b33', 'metal'); // a moored lighter under the near wall, dark
  // The Norman Shaw building: banded brick and Portland stone with corner turrets, facing the river
  {
    const x0 = -44, x1 = -25, z0 = -148, z1 = -129, h = 22;
    B(x0, x1, 0, h, z0, z1, C.brick, 'brick');
    for (const f of [face('x', x1, 1), face('z', z1, 1)]) {
      const u0 = f.axis === 'x' ? z0 : x0, u1 = f.axis === 'x' ? z1 : x1;
      fpanel(f, u0 + 2, u1 - 2, 6, h - 1.5, .02, C.void, 'glass');
      for (let u = u0 + 2; u <= u1 - 1.9; u += 3.0) fbox(f, u - .5, u + .5, 6, h - 1.5, 0, .3, C.brick, 'brick');
      for (let y = 6; y < h; y += 3.2) fbox(f, u0, u1, y - .35, y + .35, 0, .35, C.stoneL);
      fbox(f, u0, u1, 0, 6, 0, .4, C.granite);
      for (let k = 0; k < 4; k++) if (rnd() < .6) { const u = u0 + 3 + rnd() * (u1 - u0 - 6), y = 7 + Math.floor(rnd() * 4) * 3.2; fpanel(f, u - .6, u + .6, y + .5, y + 2.5, .05, lit(rnd()), 'light'); }
      gb(at3(f, (u0 + u1) / 2, h + 3.2, -.6), [6, 6.4, 1.6], C.brick, 'brick', f.axis === 'x' ? [0, HALF, 0] : undefined);
    }
    mansard(x0, x1, z0, z1, h, 7, C.slate, [], 3);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { cy([x, h / 2 + 2, z], [3.4, h + 4, 3.4], C.brick, 'brick'); for (let y = 6; y < h + 3; y += 3.2) cy([x, y, z], [3.6, .6, 3.6], C.stoneL); co([x, h + 7.2, z], [3.8, 6.4, 3.8], C.slate, 'roof'); }
  }
  // Whitehall Court: the château roofline behind the Embankment gardens, kept below the clock
  {
    const x0 = -70, x1 = -24, z0 = -176, z1 = -154, h = 26;
    B(x0, x1, 0, h, z0, z1, C.portland);
    masonry(face('z', z1, 1), x0, x1, 0, h - 1.4, { bay: 3.4, floor: 3.4, pier: .9, pierN: .35, pierC: C.portland, band: .45, bandN: .25, base: 4, lit: .035 });
    masonry(face('x', x1, 1), z0, z1, 0, h - 1.4, { bay: 3.4, floor: 3.4, pier: .9, pierN: .35, pierC: C.portland, band: .45, bandN: .25, base: 4, lit: .035 });
    cornice(face('z', z1, 1), x0, x1, h, .7, C.portland, .2); cornice(face('x', x1, 1), z0, z1, h, .7, C.portland, .2);
    mansard(x0, x1, z0, z1, h, 6, C.slate, [face('z', z1 - .6, 1), face('x', x1 - .6, 1)], 4);
    for (const [x, z, r, hh] of [[-26, -156, 2.8, 12], [-46, -156, 2.4, 10], [-26, -174, 2.4, 9], [-62, -156, 2.2, 8]]) { cy([x, h + hh / 2 - 2, z], [r * 2, hh, r * 2], C.portland); co([x, h + hh + 3, z], [r * 2.3, 10, r * 2.3], C.slate, 'roof'); cy([x, h + hh + 8.6, z], [.12, 1.4, .12], C.gold, 'metal'); }
  }
  // the Embankment gardens' trees between them and the water
  for (const [x, z] of [[-22, -136], [-20, -146], [-14, -156], [-2, -160], [-18, -125]] as P2[]) tree(x, z, .9);

  // =====================================================================================
  // THE FAR BRIDGE (a Waterloo of pale stone) across the middle reach, framing the view downriver
  // =====================================================================================
  {
    const XA = -19, XB = 55, Z0 = -131, W = 13, top = -.2;
    const body = archBody(XB - XA, 5, 3.2, 3.5, -3.9, -1.8, top);
    const g = new THREE.ExtrudeGeometry(body.shape, { depth: W, bevelEnabled: false, curveSegments: 10 });
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(XA, 0, Z0)); // shape X = x, extrusion +Z
    mesh(g, 'stone', '#8a8d99');
    B(XA, XB, top, .05, Z0, Z0 + W, C.asphalt, 'flat');
    for (const z of [Z0 + .3, Z0 + W - .3]) B(XA, XB, .05, 1.1, z - .3, z + .3, '#9497a3');
    B(XA, XB, -1.6, -.9, Z0 + W - .05, Z0 + W + .25, '#9497a3'); // the projecting string course on the lens side
    for (let x = XA + 8; x < XB - 4; x += 8.5) { farLamp(x, Z0 + W - .3, 1.1); streak(x, Z0 + W + .4, 9, .45); farLamp(x + 4, Z0 + .3, 1.1); }
    B(6, 9, 1.2, 4, Z0 + 3, Z0 + 5.6, C.bus, 'metal'); // a bus crossing, far off
  }

  // =====================================================================================
  // ST PAUL'S on Ludgate Hill, closing the view downriver
  // =====================================================================================
  const DX = 24, DZ = -174.5, HILL = 4, SC = 1.15;
  {
    B(-12, 58, 0, HILL, -182, -165, C.stoneD);
    const body = (x0: number, x1: number) => {
      B(x0, x1, HILL, HILL + 19, DZ - 6, DZ + 6, C.stoneL);
      const f = face('z', DZ + 6, 1);
      masonry(f, x0, x1, HILL, HILL + 18, { bay: 3.2, floor: 8.4, pier: .8, pierN: .35, pierC: C.stoneL, band: .5, bandN: .3, field: C.voidL, lit: 0 });
      cornice(f, x0, x1, HILL + 19, .6, C.stoneL, .2);
      parapet(f, x0, x1, HILL + 19, 1, C.stoneL);
      gb([(x0 + x1) / 2, HILL + 21.5, DZ], [11, 4.5, x1 - x0], C.lead, 'roof', [0, HALF, 0]);
    };
    body(DX - 30, DX - 10); body(DX + 10, DX + 30);
    B(DX - 10, DX + 10, HILL, HILL + 19, DZ - 9, DZ + 9, C.stoneL);
    // the south transept portico: six columns and a pediment
    for (let k = 0; k < 6; k++) cy([DX - 5 + k * 2, HILL + 6, DZ + 10.6], [1, 12, 1], C.stoneL);
    B(DX - 6.2, DX + 6.2, HILL + 12, HILL + 13.6, DZ + 9, DZ + 11.6, C.stoneL);
    gb([DX, HILL + 15.2, DZ + 10.3], [12.6, 3.2, 2.6], C.stoneL, 'stone');
    // west towers
    for (const z of [DZ - 4.2, DZ + 4.2]) {
      const x = DX - 31;
      B(x - 2.8, x + 2.8, HILL, HILL + 24, z - 2.8, z + 2.8, C.stoneL);
      cy([x, HILL + 28, z], [4.4, 8, 4.4], C.stoneL);
      for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; cy([x + Math.sin(a) * 2.5, HILL + 28, z + Math.cos(a) * 2.5], [.5, 8, .5], C.stoneL); }
      co([x, HILL + 34, z], [4.2, 4, 4.2], C.lead, 'roof');
      cy([x, HILL + 36.6, z], [1.2, 1.6, 1.2], C.stoneL);
      co([x, HILL + 38.6, z], [1.3, 2.6, 1.3], C.gold, 'metal');
    }
    // drum, peristyle, stone gallery and attic, as a lathe; the lead dome as another; the lantern
    const v = (r: number, y: number) => new THREE.Vector2(r * SC, HILL + y * SC);
    const drum = new THREE.LatheGeometry([v(0, 19), v(10.8, 19), v(10.8, 20.2), v(8.5, 20.2), v(8.5, 30.4), v(10.5, 30.4), v(10.5, 31.6), v(10.1, 31.6), v(10.1, 32.6), v(8.3, 32.6), v(8.3, 37.2), v(8.7, 37.2), v(8.7, 37.9), v(7.9, 37.9), v(0, 37.9)], 36);
    drum.translate(DX, 0, DZ); mesh(drum, 'stone', C.stoneL);
    const domePts: THREE.Vector2[] = [];
    for (let k = 0; k <= 14; k++) { const a = k / 14 * HALF * .93; domePts.push(v(8.1 * Math.cos(a), 37.8 + 11.6 * Math.sin(a))); }
    domePts.push(v(0, 37.8 + 11.6 * Math.sin(HALF * .93)));
    const dome = new THREE.LatheGeometry(domePts, 36); dome.translate(DX, 0, DZ); mesh(dome, 'roof', C.leadL);
    const lantern = new THREE.LatheGeometry([v(0, 49), v(2.3, 49), v(2.3, 49.8), v(1.8, 49.8), v(1.8, 54), v(2.1, 54), v(2.1, 54.6), v(1.2, 54.6), v(.35, 57.2), v(0, 57.4)], 16);
    lantern.translate(DX, 0, DZ); mesh(lantern, 'stone', C.stoneL);
    for (let k = 0; k < 28; k++) { const a = k / 28 * 2 * PI; cy([DX + Math.sin(a) * 9.6 * SC, HILL + 25.3 * SC, DZ + Math.cos(a) * 9.6 * SC], [.85, 10.2 * SC, .85], C.stoneL); }
    // ribs following the dome's curve, in two straight runs each
    const domeR = (y: number) => 8.1 * Math.sqrt(Math.max(0, 1 - ((y - 37.8) / 11.6) ** 2)) + .1;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * 2 * PI, pt = (y: number): XYZ => [DX + Math.sin(a) * domeR(y) * SC, HILL + y * SC, DZ + Math.cos(a) * domeR(y) * SC];
      beam(pt(38), pt(44), .34, .22, C.leadL, 'roof'); beam(pt(44), pt(48.6), .3, .2, C.leadL, 'roof');
    }
    cy([DX, HILL + 58 * SC, DZ], [1, 1, 1], C.gold, 'metal');
    box([DX, HILL + 59.4 * SC, DZ], [.22, 1.8, .22], C.gold, 'metal');
    box([DX, HILL + 59.7 * SC, DZ], [1.1, .22, .22], C.gold, 'metal');
  }

  // =====================================================================================
  // THE SOUTH BANK: County Hall's crescent on the right, the gardens, the near blocks
  // =====================================================================================
  {
    const x0 = 50, x1 = 100, h = 24, pc = C.portland;
    const g: Grid = { bay: 3.2, floor: 3.6, pier: .85, pierN: .32, pierC: pc, band: .4, bandN: .22, base: 5, lit: .03 };
    // north wing, south wing, the recessed crescent between
    for (const [z0, z1, fx] of [[-127, -112, x0], [-90, -71, x0], [-112, -90, x0 + 8]] as const) {
      B(fx, x1, 0, h, z0, z1, pc);
      const f = face('x', fx, -1);
      masonry(f, z0, z1, 0, h - 1.4, g); cornice(f, z0, z1, h, .75, pc, .2); parapet(f, z0, z1, h, 1, pc);
      mansard(fx, x1, z0, z1, h, 7, C.slate, [face('x', fx + .6, -1)], 2);
    }
    masonry(face('z', -71, 1), x0, x1, 0, h - 1.4, g); cornice(face('z', -71, 1), x0, x1, h, .75, pc, .2);
    // the colonnade across the crescent
    for (let k = 0; k < 9; k++) cy([x0 + 5, 13, -110.5 + k * 2.6], [1.1, 14, 1.1], pc);
    B(x0 + 4, x0 + 8, 20, 21.8, -112, -90, pc);
    B(x0 + 4, x0 + 8, 0, 6, -112, -90, pc);
    cy([x0 + 25, h + 8.5, -101], [4.4, 3, 4.4], pc); co([x0 + 25, h + 13, -101], [5, 6, 5], C.copper, 'roof'); cy([x0 + 25, h + 16.6, -101], [.14, 1.4, .14], C.gold, 'metal');
    // the promenade (Queen's Walk) between it and the river, with its lamps already on the wall
    flat(46, 50, -125, -62, .025, C.pave);
    // Jubilee Gardens
    flat(44, 140, -70, -44.3, .02, C.lawn);
    for (let x = 52; x < 128; x += 9) { tree(x, -50, 1); if (x > 60) tree(x + 4, -66, .9); }
    // beyond: plain South Bank masonry, simpler with distance
    farBlock(100, 126, -132, -108, 30, C.stoneD, [face('z', -108, 1)], 'flat');
    farBlock(100, 126, -104, -76, 22, C.brickD, [face('z', -76, 1)], 'mansard');
  }
  // The near blocks either side of the camera's street. They pass the lens late in the fall, so their
  // inner faces and their roofs carry the detail.
  {
    const L = face('x', -40, 1), R = face('x', 22, -1);
    const stoneGrid: Grid = { bay: 3, floor: 3.5, pier: .8, pierN: .34, pierC: C.stone, band: .4, bandN: .24, base: 4.5, lit: .04 };
    const brickGrid: Grid = { bay: 2.8, floor: 3.3, pier: .9, pierN: .3, pierC: C.brick, band: .32, bandN: .2, bandC: C.stoneL, base: 4, lit: .04 };
    building(-70, -40, -26, 2, 24, { faces: [L], g: stoneGrid, roof: 'mansard', roofH: 6 });
    building(-66, -40, 4, 30, 20, { faces: [L], g: brickGrid, roof: 'mansard', roofH: 5 });
    building(-72, -40, 32, 62, 27, { faces: [L], g: stoneGrid, roof: 'mansard', roofH: 6 });
    building(22, 52, -26, 6, 22, { faces: [R], g: brickGrid, roof: 'mansard', roofH: 6 });
    building(22, 48, 8, 34, 26, { faces: [R], g: stoneGrid, roof: 'mansard', roofH: 6 });
    building(22, 54, 36, 62, 20, { faces: [R], g: brickGrid, roof: 'gable', roofH: 5, roofC: C.slate });
    // the hinterland behind them: roofs only, which is all the lens sees of it
    for (const [x0, x1, z0, z1, h, c] of [[-126, -74, -26, 10, 18, C.brickD], [-126, -76, 14, 62, 22, C.stoneD], [56, 126, -26, 20, 19, C.stoneD], [58, 126, 24, 62, 23, C.brickD]] as const)
      farBlock(x0, x1, z0, z1, h, c, [], 'mansard');
    flat(-40, -36, -30, 66, .03, C.pave); flat(-22, 22, -30, 66, .02, C.pave); // forecourt in the corridor: paving only
    for (let z = -26; z < 64; z += 4) flat(-18, 18, z - .05, z + .05, .03, '#40444f');
  }

  // =====================================================================================
  // THE CITY: distant masonry on the far bank, two Wren spires, simpler with distance
  // =====================================================================================
  {
    // Somerset House: long, low, Portland, a small dome
    farBlock(-27, -13, -180, -165, 15, C.portland, [face('z', -165, 1)], 'flat');
    cy([-20, 17.5, -172], [5, 4, 5], C.portland); co([-20, 21.5, -172], [5.6, 4, 5.6], C.lead, 'roof');
    const spire = (x: number, z: number, h: number) => {
      B(x - 2.2, x + 2.2, 0, h, z - 2.2, z + 2.2, C.stoneL);
      let y = h, r = 2;
      for (let k = 0; k < 4; k++) { cy([x, y + 1.6, z], [r * 2, 3.2, r * 2], C.stoneL); y += 3.2; r *= .72; }
      co([x, y + 4, z], [r * 2.4, 8, r * 2.4], C.stoneL); cy([x, y + 8.4, z], [.12, 1, .12], C.gold, 'metal');
    };
    spire(-36, -181, 26); spire(58.5, -174, 22);
    // behind the Palace
    for (let x = -126; x < -72; x += 18) farBlock(x, x + 15, -182, -152, 14 + rnd() * 10, rnd() < .5 ? C.stoneD : C.brickD, [face('z', -152, 1)], rnd() < .5 ? 'mansard' : 'gable');
    // along the far reach, either side of St Paul's
    let x = 62;
    while (x < 126) { const w = 9 + rnd() * 9, h = 16 + rnd() * 16; farBlock(x, x + w, -184, -167, h, rnd() < .55 ? C.stoneD : C.brickD, [face('z', -167, 1), face('x', x, -1)], (['mansard', 'flat', 'gable'] as const)[Math.floor(rnd() * 3)]); x += w + 1.5; }
    // the far reach's own lamps
    for (let x = 30; x < 126; x += 12) { farLamp(x, farZ(x) - 1.2, 0); streak(x, farZ(x) + .8, 5, .4); }
  }

  // ---------- the bespoke roofs ----------
  mesh(merged(darkRoofs), 'metal', '#2a3142');
  mesh(merged(leadRoofs), 'roof', C.lead);

  return {
    name: 'London',
    fall: [105, 16],
    // the Albert Embankment's promenade, 2.5 m in from the iron parapet: paving the whole way, lamps at x = -10 and 24
    walk: { y: .3, z: -55, left: -50, right: 36, stops: [{ x: -10, half: 1 }, { x: 24, half: 1 }] },
    focus: [TX, 57.8, TZ + 6.7],
  };
}

/** The Elizabeth Tower's dial: cream opal glass in cast-iron tracery, gilt numerals band, black hands at 10:08.
 * Built only inside buildLondon (never at module load); shares the kit's live fog uniforms by reference. */
function dialMaterial(kit: CityKit) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d')!, c = 128;
  g.fillStyle = '#2a2420'; g.fillRect(0, 0, 256, 256);
  const glow = g.createRadialGradient(c, c, 8, c, c, 128); glow.addColorStop(0, '#fff1c8'); glow.addColorStop(.7, '#f6dfa4'); glow.addColorStop(1, '#e0bd78');
  g.fillStyle = glow; g.beginPath(); g.arc(c, c, 127, 0, 2 * Math.PI); g.fill();
  g.strokeStyle = 'rgba(52,40,30,.55)'; g.lineWidth = 1.6;
  for (const r of [26, 52, 76]) { g.beginPath(); g.arc(c, c, r, 0, 2 * Math.PI); g.stroke(); }
  for (let k = 0; k < 36; k++) { const a = k / 36 * 2 * Math.PI, r0 = k % 3 ? 52 : 26; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * 92, c - Math.cos(a) * 92); g.stroke(); }
  g.lineWidth = 4; g.strokeStyle = '#2a2420'; for (const r of [93, 124]) { g.beginPath(); g.arc(c, c, r, 0, 2 * Math.PI); g.stroke(); }
  g.fillStyle = '#211b18';
  for (let k = 0; k < 60; k++) { const a = k / 60 * 2 * Math.PI, big = k % 5 === 0; g.save(); g.translate(c, c); g.rotate(a); g.fillRect(big ? -2.5 : -1, -122, big ? 5 : 2, big ? 9 : 5); g.restore(); }
  g.font = 'bold 19px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  NUM.forEach((n, k) => { const a = k / 12 * 2 * Math.PI; g.save(); g.translate(c + Math.sin(a) * 104, c - Math.cos(a) * 104); g.rotate(a); g.fillText(n, 0, 0); g.restore(); });
  const hand = (a: number, len: number, w: number) => { g.save(); g.translate(c, c); g.rotate(a); g.beginPath(); g.moveTo(-w, 10); g.lineTo(-w * .6, -len); g.lineTo(0, -len - 8); g.lineTo(w * .6, -len); g.lineTo(w, 10); g.closePath(); g.fill(); g.restore(); };
  g.fillStyle = '#16120f'; hand((10 + 8 / 60) / 12 * 2 * Math.PI, 62, 5); hand(8 / 60 * 2 * Math.PI, 98, 3.5);
  g.beginPath(); g.arc(c, c, 7, 0, 2 * Math.PI); g.fill();
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const ref = kit.material('light', '#ffffff') as THREE.ShaderMaterial, u = ref.uniforms ?? {};
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOpacity:u.uOpacity,uMap: { value: tex }, uFog: u.uFog ?? { value: new THREE.Color('#172d44') }, uFogNear: u.uFogNear ?? { value: 85 }, uFogFar: u.uFogFar ?? { value: 235 } },
    vertexShader: /* glsl */`
varying vec2 vUv; varying float vDepth;
void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`
#include <common>
uniform sampler2D uMap; uniform float uOpacity; uniform vec3 uFog; uniform float uFogNear,uFogFar;
varying vec2 vUv; varying float vDepth;
void main(){
  vec3 col=texture2D(uMap,vUv).rgb*1.08; // backlit opal: emissive ink, like the kit's lights
  col=mix(col,uFog,smoothstep(uFogNear,uFogFar,vDepth)*.94);
  float air=1.0-smoothstep(185.0,290.0,vDepth); if(air<.005)discard;
  gl_FragColor=vec4(col,air*uOpacity);
  #include <colorspace_fragment>
}`,
  });
  mat.addEventListener('dispose', () => tex.dispose());
  return mat;
}
