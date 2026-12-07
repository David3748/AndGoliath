import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Goliath, sculpted in code: parametric surfaces (no capsules), hard-banded toon shading with
// purple shadows and split cyan/magenta rims, and inverted-hull ink outlines.
// Root sits between his heels so he can tip backwards around them. He faces +Z, ~3.4 units tall
// (the crest and spear rise above that). Limbs hang down -Y; rotation.x < 0 swings a limb forward.

/* ------------------------------------------------------------------ shared toon (scene) */

let gradientMap: THREE.DataTexture | null = null;
function toonGradient() {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array([40, 40, 40, 255, 120, 120, 120, 255, 255, 255, 255, 255]);
  gradientMap = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

export function toon(color: string, emissive = '#000000', emissiveIntensity = 0) {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), emissive, emissiveIntensity });
}

const outlineMat = new THREE.ShaderMaterial({
  uniforms: { thickness: { value: 0.035 }, color: { value: new THREE.Color('#05060c') } },
  vertexShader: `
    uniform float thickness;
    void main() {
      vec3 n = normalize(normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec3 vn = normalize(normalMatrix * n);
      // thicker toward the camera-facing silhouette, scaled by distance so lines stay brush-sized
      float d = -mv.z;
      mv.xyz += vn * thickness * clamp(d * 0.12, 0.6, 2.2);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }`,
  side: THREE.BackSide,
});

const outlineCache = new Map<number, THREE.ShaderMaterial>();
function outlineFor(thickness: number) {
  const k = Math.round(thickness * 1000);
  let m = outlineCache.get(k);
  if (!m) {
    m = outlineMat.clone();
    m.uniforms.thickness.value = thickness;
    outlineCache.set(k, m);
  }
  return m;
}

export function inked(geo: THREE.BufferGeometry, mat: THREE.Material, thickness = 0.035) {
  const m = new THREE.Mesh(geo, mat);
  const o = new THREE.Mesh(geo, outlineFor(thickness));
  o.raycast = () => {};
  m.add(o);
  return m;
}

/* ------------------------------------------------------------------ hero material */

// Hard 3-band toon with a fixed key light (world space), purple/magenta shadow tint,
// a hard metal glint, split cyan / magenta rim, screen-space hatching in the deepest band,
// and an optional procedural scale-mail pattern (object space).
const HERO_VS = `
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;
  varying vec3 vL;
  uniform vec3 uLight;
  void main() {
    vObj = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = -mv.xyz;
    vN = normalize(normalMatrix * normal);
    vL = normalize((viewMatrix * vec4(uLight, 0.0)).xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const HERO_FS = `
  uniform vec3 uBase;
  uniform vec3 uShade;
  uniform vec3 uDeep;
  uniform vec3 uRimA;
  uniform vec3 uRimB;
  uniform float uSpec;
  uniform float uRim;
  uniform float uScales;
  uniform float uFlash;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;
  varying vec3 vL;
  void main() {
    vec3 N = normalize(vN);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vV);
    vec3 L = normalize(vL);
    float d = dot(N, L);
    vec3 base = uBase;
    // scale mail: offset rows of downward-pointing scales, inked edges
    if (uScales > 0.5) {
      vec2 sp = vec2(atan(vObj.x, vObj.z) * 4.2, vObj.y * 9.0);
      float row = floor(sp.y);
      sp.x += mod(row, 2.0) * 0.5;
      vec2 q = fract(sp) - vec2(0.5, 1.0);
      float r = length(vec2(q.x, q.y * 0.78));
      float edge = smoothstep(0.5, 0.56, r) * (1.0 - smoothstep(0.62, 0.68, r));
      float sheen = smoothstep(0.42, 0.2, r);
      base = mix(base, base * 1.18, sheen * 0.6);
      d -= edge * 0.6;
      base = mix(base, uDeep * 0.6, edge * 0.85);
    }
    vec3 col;
    if (d > 0.42) col = base;
    else if (d > -0.08) col = mix(base, uShade, 0.62);
    else col = uDeep;
    // hatching in the deepest band
    if (d <= -0.08) {
      float h = mod(gl_FragCoord.x + gl_FragCoord.y, 7.0);
      col = mix(col, uDeep * 0.55, step(5.6, h) * 0.8);
    }
    // hard glint (bronze)
    float s = dot(N, normalize(L + V));
    col = mix(col, vec3(1.0, 0.96, 0.82), step(0.955, s) * uSpec);
    // split rims: cyan from the left, magenta from the right / below
    float f = 1.0 - max(dot(N, V), 0.0);
    float rim = step(0.66, f) * step(d, 0.55);
    vec3 rc = N.x < 0.0 ? uRimA : uRimB;
    if (N.y < -0.35) rc = uRimB;
    col = mix(col, rc, rim * uRim);
    col += uFlash * vec3(1.0, 0.95, 0.9);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const heroMats: THREE.ShaderMaterial[] = [];
function hero(base: string, shade: string, deep: string, o: { spec?: number; rim?: number; scales?: boolean; side?: THREE.Side } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color(base) },
      uShade: { value: new THREE.Color(shade) },
      uDeep: { value: new THREE.Color(deep) },
      uRimA: { value: new THREE.Color('#38e8ff') },
      uRimB: { value: new THREE.Color('#ff3d9a') },
      uLight: { value: new THREE.Vector3(0.45, 0.75, 0.55).normalize() },
      uSpec: { value: o.spec ?? 0 },
      uRim: { value: o.rim ?? 0.9 },
      uScales: { value: o.scales ? 1 : 0 },
      uFlash: { value: 0 },
    },
    vertexShader: HERO_VS,
    fragmentShader: HERO_FS,
    side: o.side ?? THREE.FrontSide,
  });
  heroMats.push(m);
  return m;
}

/* ------------------------------------------------------------------ sculpting */

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
// how much angle a faces direction tgt (0 = +Z front, PI/2 = +X)
const facing = (a: number, tgt: number, p = 2) => Math.max(0, Math.cos(a - tgt)) ** p;
// rounded end caps: 0 at the poles, 1 inside
const cap = (v: number, e = 0.14) => Math.sqrt(Math.sin(Math.min(1, Math.min(v, 1 - v) / e) * Math.PI / 2));

type SFn = (v: number, a: number, o: THREE.Vector3) => void;
// A closed surface from pole (v=0) to pole (v=1), angle a around. No seam, so normals (and the
// ink hull pushed along them) stay unbroken.
function sculpt(rings: number, segs: number, f: SFn) {
  const pos: number[] = [];
  const o = new THREE.Vector3();
  f(0, 0, o); pos.push(o.x, o.y, o.z);
  for (let i = 1; i < rings; i++) {
    for (let j = 0; j < segs; j++) { f(i / rings, (j / segs) * TAU, o); pos.push(o.x, o.y, o.z); }
  }
  f(1, 0, o); pos.push(o.x, o.y, o.z);
  const idx: number[] = [];
  const last = 1 + (rings - 1) * segs;
  for (let j = 0; j < segs; j++) idx.push(0, 1 + j, 1 + ((j + 1) % segs));
  for (let i = 0; i < rings - 2; i++) {
    for (let j = 0; j < segs; j++) {
      const a = 1 + i * segs + j, b = 1 + i * segs + ((j + 1) % segs);
      const c = a + segs, d = b + segs;
      idx.push(a, c, b, b, c, d);
    }
  }
  const lb = 1 + (rings - 2) * segs;
  for (let j = 0; j < segs; j++) idx.push(lb + j, last, lb + ((j + 1) % segs));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A limb hanging from y=top down to y=-len-bot, with radius r(v, a); a=0 faces +Z.
function limbGeo(len: number, r: (v: number, a: number) => number, o: { top?: number; bot?: number; rings?: number; segs?: number; sx?: number; sz?: number; e?: number; cx?: (v: number) => number; cz?: (v: number) => number } = {}) {
  const top = o.top ?? 0.1, bot = o.bot ?? 0.1;
  return sculpt(o.rings ?? 18, o.segs ?? 14, (v, a, p) => {
    const rr = r(v, a) * cap(v, o.e ?? 0.12);
    p.set(Math.sin(a) * rr * (o.sx ?? 1) + (o.cx ? o.cx(v) : 0), lerp(top, -len - bot, v), Math.cos(a) * rr * (o.sz ?? 1) + (o.cz ? o.cz(v) : 0));
  });
}

// ellipsoid-ish blob with per-point radius modulation
function blob(rx: number, ry: number, rz: number, mod?: (v: number, a: number) => number, rings = 12, segs = 14) {
  return sculpt(rings, segs, (v, a, p) => {
    const ph = v * Math.PI;
    const m = mod ? mod(v, a) : 1;
    p.set(Math.sin(ph) * Math.sin(a) * rx * m, Math.cos(ph) * ry * m, Math.sin(ph) * Math.cos(a) * rz * m);
  });
}

// piecewise smooth interpolation over keyed rows [y, ...vals]
function keyed(keys: number[][], y: number, k: number) {
  if (y >= keys[0][0]) return keys[0][k];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (y <= a[0] && y >= b[0]) {
      const t = (a[0] - y) / (a[0] - b[0]);
      return lerp(a[k], b[k], t * t * (3 - 2 * t));
    }
  }
  return keys[keys.length - 1][k];
}

// superellipse cross-section point (boxier forms read as more graphic)
function sxy(a: number, n: number) {
  const s = Math.sin(a), c = Math.cos(a);
  return [Math.sign(s) * Math.abs(s) ** (2 / n), Math.sign(c) * Math.abs(c) ** (2 / n)];
}

function placed(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
  return g.applyMatrix4(m);
}
const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs, false)!;

function joint(parent: THREE.Object3D, x: number, y: number, z: number) {
  const j = new THREE.Group();
  j.position.set(x, y, z);
  parent.add(j);
  return j;
}

/* ------------------------------------------------------------------ rig */

export interface GoliathRig {
  root: THREE.Group;
  body: THREE.Group;     // whole-figure group (tilts within root)
  hips: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group; elbowL: THREE.Group;
  armR: THREE.Group; elbowR: THREE.Group;
  legL: THREE.Group; kneeL: THREE.Group;
  legR: THREE.Group; kneeR: THREE.Group;
  spear: THREE.Group;
  helmet: THREE.Group;
  cape: THREE.Mesh;
  capeBase: Float32Array;
  eyes: THREE.Mesh[];
}

interface Hand { wrist: THREE.Group; fingers: THREE.Group[][]; thumb: THREE.Group[] }
interface Extra { handL: Hand; handR: Hand; flaps: { g: THREE.Group; a: number }[]; pole: THREE.Group; brow: THREE.Mesh[] }
const extras = new WeakMap<GoliathRig, Extra>();

export function buildGoliath(): GoliathRig {
  // palette: warm lit tones, purple/magenta shadows
  const skin = hero('#c9825a', '#8a3f5e', '#3d1640', { rim: 0.9 });
  const bronze = hero('#f0b445', '#b0525c', '#4a1838', { spec: 1, rim: 0.85 });
  const mail = hero('#d9a043', '#9c4560', '#3a1232', { spec: 0.7, rim: 0.85, scales: true });
  const leather = hero('#6b3a3a', '#43204a', '#1c0b22', { rim: 0.7 });
  const red = hero('#e8264f', '#a3135a', '#4a0630', { rim: 0.6 });
  const capeMat = hero('#d81f48', '#9a1258', '#43052e', { rim: 0.5, side: THREE.DoubleSide });
  const hair = hero('#2a1420', '#1d0c1e', '#0c040e', { rim: 0.8, spec: 0.5 });
  const wood = hero('#6e3d22', '#47203a', '#1e0b1c', { rim: 0.7 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  /* ---- hips, belt, pteruges */
  const hips = joint(body, 0, 1.62, 0);
  const pelvis = inked(blob(0.5, 0.3, 0.38, (v, a) => 1 + facing(a, Math.PI / 2, 2) * 0.05 + facing(a, -Math.PI / 2, 2) * 0.05), leather, 0.02);
  pelvis.position.y = -0.05;
  hips.add(pelvis);
  const beltGeo = sculpt(8, 22, (v, a, p) => {
    const [sx, sz] = sxy(a, 2.4);
    const rr = v < 0.15 || v > 0.85 ? 0.35 : 1;
    const ridge = 1 + bump(v, 0.5, 0.12) * 0.04;
    p.set(sx * 0.6 * rr * ridge, lerp(0.16, -0.1, clamp01((v - 0.15) / 0.7)), sz * 0.47 * rr * ridge);
  });
  const buckleGeo = placed(blob(0.14, 0.12, 0.05), 0, 0.03, 0.47);
  hips.add(inked(merge([beltGeo, buckleGeo]), bronze, 0.025));
  const flaps: { g: THREE.Group; a: number }[] = [];
  const strip = (w: number, l: number) => sculpt(8, 8, (v, a, p) => {
    const c = v < 0.1 ? Math.sin((v / 0.1) * Math.PI / 2) : Math.sqrt(Math.max(0, Math.sin(Math.min(1, (1 - v) / 0.22) * Math.PI / 2)));
    p.set(Math.sin(a) * w * c, -v * l, Math.cos(a) * 0.035 * c);
  });
  const SECT = 10;
  for (let i = 0; i < SECT; i++) {
    const a = (i / SECT) * TAU;
    const side = Math.abs(Math.sin(a));
    const sg = joint(hips, Math.sin(a) * 0.58, -0.04, Math.cos(a) * 0.46);
    sg.rotation.y = a;
    const len = 0.62 - side * 0.08;
    const s1 = placed(strip(0.1, len), -0.1, 0, 0.01);
    const s2 = placed(strip(0.1, len), 0.1, 0, 0.01);
    const s3 = placed(strip(0.1, len * 0.86), 0, 0, 0.05);
    sg.add(inked(merge([s1, s2]), leather, 0.018));
    const stud = inked(merge([placed(blob(0.05, 0.035, 0.03), -0.1, -len + 0.08, 0.04), placed(blob(0.05, 0.035, 0.03), 0.1, -len + 0.08, 0.04)]), bronze, 0.012);
    sg.add(stud);
    sg.add(inked(s3, red, 0.016));
    flaps.push({ g: sg, a });
  }

  /* ---- torso: V-taper, skin traps under a scale-mail cuirass */
  const torso = joint(hips, 0, 0.08, 0);
  // [y, halfWidth, front depth, back depth]
  const TK = [
    [1.46, 0.22, 0.2, 0.22],
    [1.36, 0.5, 0.3, 0.34],
    [1.22, 0.9, 0.42, 0.44],
    [1.02, 0.98, 0.56, 0.5],
    [0.78, 0.82, 0.54, 0.46],
    [0.5, 0.62, 0.46, 0.4],
    [0.22, 0.52, 0.42, 0.36],
    [0.0, 0.5, 0.4, 0.36],
    [-0.12, 0.44, 0.34, 0.3],
  ];
  const torsoPt = (y: number, a: number, p: THREE.Vector3, grow = 1) => {
    const [sx, sz] = sxy(a, 2.6);
    let w = keyed(TK, y, 1), df = keyed(TK, y, 2), db = keyed(TK, y, 3);
    // pecs, lats, sternum groove, spine groove
    const pec = bump(y, 0.95, 0.16) * (bump(Math.sin(a), 0.42, 0.28) + bump(Math.sin(a), -0.42, 0.28));
    df += pec * 0.08 - facing(a, 0, 60) * 0.05 * bump(y, 0.8, 0.35);
    db -= facing(a, Math.PI, 60) * 0.04;
    w += bump(y, 0.9, 0.2) * 0.03;
    p.set(sx * w * grow, y, sz * (sz > 0 ? df : db) * grow);
  };
  const torsoSkin = sculpt(22, 24, (v, a, p) => {
    const y = lerp(1.52, -0.16, v);
    torsoPt(y, a, p);
    const c = cap(v, 0.06);
    p.x *= c; p.z *= c;
  });
  torso.add(inked(torsoSkin, skin, 0.035));
  // cuirass: sits just outside the skin, its top cap tucked inside the chest
  const cuirass = sculpt(22, 28, (v, a, p) => {
    const topY = 1.2 - facing(a, 0, 3) * 0.22 + facing(a, Math.PI / 2, 4) * 0.02 + facing(a, -Math.PI / 2, 4) * 0.02;
    if (v < 0.12) {
      torsoPt(topY, a, p, 1.05);
      const k = v / 0.12;
      p.x *= k * 0.9; p.z *= k * 0.9; p.y = topY - 0.02;
      return;
    }
    const vv = (v - 0.12) / 0.88;
    const y = lerp(topY, -0.08, vv);
    torsoPt(y, a, p, 1.06);
    const c = Math.sqrt(Math.sin(Math.min(1, (1 - v) / 0.08) * Math.PI / 2));
    p.x *= c; p.z *= c;
  });
  torso.add(inked(cuirass, mail, 0.03));
  // bronze collar along the neckline + plate down the sternum
  const collar = sculpt(6, 28, (v, a, p) => {
    const topY = 1.2 - facing(a, 0, 3) * 0.22 + 0.02;
    torsoPt(topY, a, p, 1.08 + Math.sin(v * Math.PI) * 0.03);
    p.y += (0.5 - v) * 0.1;
  });
  torso.add(inked(collar, bronze, 0.02));

  // cape roll across the back of the shoulders
  const roll = inked(limbGeo(1.5, (v) => 0.13 + bump(v, 0.5, 0.3) * 0.04, { rings: 12, segs: 10, top: 0.05, bot: 0.05 }), red, 0.025);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(-0.8, 1.27, -0.34);
  torso.add(roll);

  /* ---- neck + head */
  const neck = joint(torso, 0, 1.36, 0.04);
  const neckG = limbGeo(0.34, (v, a) => 0.2 + facing(a, 0.7, 4) * 0.035 + facing(a, -0.7, 4) * 0.035 + facing(a, Math.PI, 2) * 0.04 * (1 - v), { rings: 8, segs: 14, top: 0.05, bot: 0.06, e: 0.2 });
  neckG.rotateX(Math.PI);
  neck.add(inked(neckG, skin, 0.025));

  const head = joint(neck, 0, 0.26, 0);
  // [y, halfW, front, back]
  const HK = [
    [0.52, 0.12, 0.1, 0.12],
    [0.44, 0.21, 0.2, 0.22],
    [0.32, 0.22, 0.25, 0.24],
    [0.2, 0.21, 0.25, 0.22],
    [0.08, 0.22, 0.24, 0.16],
    [-0.02, 0.17, 0.2, 0.1],
    [-0.06, 0.1, 0.12, 0.06],
  ];
  const headG = sculpt(16, 18, (v, a, p) => {
    const y = lerp(0.56, -0.08, v);
    const [sx, sz] = sxy(a, 2.3);
    const w = keyed(HK, y, 1);
    let f = keyed(HK, y, 2);
    const b = keyed(HK, y, 3);
    // heavy brow shelf, deep-set eyes, broken nose, cheekbones
    f += bump(y, 0.33, 0.035) * 0.05 * facing(a, 0, 2);
    f -= bump(y, 0.27, 0.04) * 0.035 * (bump(Math.sin(a), 0.42, 0.22) + bump(Math.sin(a), -0.42, 0.22));
    f += bump(y, 0.2, 0.07) * 0.09 * facing(a, 0, 40);
    const cheek = bump(y, 0.18, 0.06) * 0.03 * (facing(a, 0.9, 4) + facing(a, -0.9, 4));
    const c = cap(v, 0.1);
    p.set(sx * (w + cheek) * c, y, sz * (sz > 0 ? f : b) * c);
  });
  head.add(inked(headG, skin, 0.025));

  // beard: chin mass + two long braided forks + mustache + angry brows
  const beardParts: THREE.BufferGeometry[] = [];
  beardParts.push(sculpt(10, 16, (v, a, p) => {
    const ph = v * Math.PI;
    const front = Math.cos(a) > 0 ? 1 : 0.5;
    p.set(Math.sin(ph) * Math.sin(a) * 0.23, 0.1 + Math.cos(ph) * 0.13 - v * 0.05, 0.1 + Math.sin(ph) * Math.cos(a) * 0.17 * front);
  }));
  [-1, 1].forEach((sd) => {
    beardParts.push(sculpt(16, 8, (v, a, p) => {
      const r = 0.095 * (1 - v) ** 0.75 * (1 + 0.18 * Math.abs(Math.sin(v * 26))) * (v < 0.06 ? Math.sin((v / 0.06) * Math.PI / 2) : 1);
      const cx = sd * (0.06 + v * 0.1), cy = 0.02 - v * 0.6, cz = 0.2 + v * 0.12 - v * v * 0.1;
      p.set(cx + Math.sin(a) * r, cy, cz + Math.cos(a) * r * 0.85);
    }));
    beardParts.push(sculpt(8, 6, (v, a, p) => {
      const r = 0.035 * (1 - v * 0.8) * Math.sin(Math.min(1, v / 0.15 + 0.05) * Math.PI / 2);
      p.set(sd * (0.02 + v * 0.13) + Math.sin(a) * r, 0.13 - v * v * 0.14, 0.27 - v * 0.05 + Math.cos(a) * r);
    }));
  });
  head.add(inked(merge(beardParts), hair, 0.02));
  const brow: THREE.Mesh[] = [];
  [-1, 1].forEach((sd) => {
    const bg = blob(0.08, 0.022, 0.03);
    const b = inked(bg, hair, 0.012);
    b.position.set(sd * 0.095, 0.335, 0.255);
    b.rotation.set(0.2, -sd * 0.25, sd * 0.32);
    head.add(b);
    brow.push(b);
  });
  // glowing eye slits under the brow
  const eyes: THREE.Mesh[] = [];
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fff3a8' });
  [-1, 1].forEach((sd) => {
    const e = new THREE.Mesh(blob(0.05, 0.014, 0.01), eyeMat);
    e.position.set(sd * 0.09, 0.285, 0.245);
    e.rotation.set(0, sd * 0.3, sd * 0.22);
    head.add(e);
    eyes.push(e);
  });

  /* ---- helmet (own group so it can fly off) */
  const helmet = new THREE.Group();
  helmet.position.y = 0.3;
  head.add(helmet);
  const domeG = sculpt(14, 22, (v, a, p) => {
    // lower edge: at the brow in front, sweeping down into a neck guard behind
    const lo = 0.04 - facing(a, Math.PI, 1.5) * 0.2 - facing(a, Math.PI / 2, 6) * 0.04 - facing(a, -Math.PI / 2, 6) * 0.04;
    if (v > 0.86) {
      const k = (1 - v) / 0.14;
      const ph = 0.86 * Math.PI * 0.5;
      const rr = Math.sin(ph) * k * 0.9;
      p.set(Math.sin(a) * rr * 0.27, lo - 0.01, Math.cos(a) * rr * 0.3);
      return;
    }
    const vv = v / 0.86;
    const ph = vv * Math.PI * 0.5;
    const flare = 1 + bump(vv, 1, 0.15) * 0.08;
    const top = 0.3 - facing(a, 0, 2) * 0.02;
    const y = lerp(top, lo, vv * vv) ;
    const rr = Math.sin(Math.min(Math.PI / 2, ph * 1.08)) * flare;
    p.set(Math.sin(a) * rr * 0.27, y + Math.cos(ph) * 0.02, Math.cos(a) * rr * 0.3);
  });
  const nasal = sculpt(8, 6, (v, a, p) => {
    const r = Math.sin(Math.min(1, Math.min(v, 1 - v) / 0.2) * Math.PI / 2);
    p.set(Math.sin(a) * 0.028 * r * (1 - v * 0.3), 0.1 - v * 0.22, 0.29 + v * 0.04 + Math.cos(a) * 0.014 * r);
  });
  const cheeks = [-1, 1].map((sd) => sculpt(8, 8, (v, a, p) => {
    const r = Math.sin(Math.min(1, Math.min(v, 1 - v) / 0.22) * Math.PI / 2);
    const w = 0.11 * (1 - v * 0.35);
    p.set(sd * (0.255 - v * 0.04) + Math.sin(a) * 0.02 * r, 0.02 - v * 0.27, 0.06 + v * 0.06 + Math.cos(a) * w * r);
  }));
  helmet.add(inked(merge([domeG, nasal, ...cheeks]), bronze, 0.026));
  // crest: horsehair fan sweeping front-to-back over the dome
  const crestG = sculpt(18, 10, (v, a, p) => {
    const ph = lerp(0.75, -2.3, v);
    const k = cap(v, 0.08);
    const hgt = (0.1 + Math.sin(clamp01(v * 1.15) * Math.PI) * 0.24 + v * 0.06) * k;
    const w = 0.045 * k + 0.012;
    const r = 0.27 + hgt * (1 - Math.cos(a)) * 0.5;
    const x = Math.sin(a) * w;
    p.set(x, 0.05 + Math.cos(ph) * r * 1.02, Math.sin(ph) * r * 1.08);
  });
  helmet.add(inked(crestG, red, 0.022));
  const crestBase = sculpt(14, 8, (v, a, p) => {
    const ph = lerp(0.6, -1.7, v);
    const k = cap(v, 0.1);
    const r = 0.29 + 0.025 * (1 - Math.cos(a)) * 0.5 * k;
    p.set(Math.sin(a) * 0.03 * k, 0.05 + Math.cos(ph) * r, Math.sin(ph) * r * 1.08);
  });
  helmet.add(inked(crestBase, bronze, 0.014));

  /* ---- arms */
  const fingerGeo = (l: number, r: number) => limbGeo(l, (v) => r * (1 - v * 0.18), { rings: 6, segs: 8, top: r * 0.5, bot: r * 0.7, e: 0.3 });
  const mkHand = (parent: THREE.Object3D, sd: number): Hand => {
    const wrist = joint(parent, 0, -0.74, 0);
    // palm: thick slab, palm facing the body midline (-sd x), thumb forward
    const palm = sculpt(10, 14, (v, a, p) => {
      const [sx, sz] = sxy(a, 3);
      const c = cap(v, 0.18);
      const w = lerp(0.075, 0.07, v), d = lerp(0.1, 0.13, v);
      p.set(sx * w * c, lerp(0.03, -0.24, v), sz * d * c);
    });
    wrist.add(inked(palm, skin, 0.02));
    const fingers: THREE.Group[][] = [];
    for (let i = 0; i < 4; i++) {
      const z = lerp(0.085, -0.085, i / 3);
      const k1 = joint(wrist, -sd * 0.01, -0.23, z);
      const l1 = i === 3 ? 0.1 : 0.13;
      k1.add(inked(fingerGeo(l1, 0.04), skin, 0.016));
      const k2 = joint(k1, 0, -l1, 0);
      k2.add(inked(fingerGeo(l1 * 0.85, 0.036), skin, 0.016));
      fingers.push([k1, k2]);
    }
    const t1 = joint(wrist, -sd * 0.03, -0.06, 0.1);
    t1.rotation.set(0.6, 0, 0);
    t1.add(inked(fingerGeo(0.11, 0.045), skin, 0.016));
    const t2 = joint(t1, 0, -0.11, 0);
    t2.add(inked(fingerGeo(0.08, 0.038), skin, 0.016));
    return { wrist, fingers, thumb: [t1, t2] };
  };
  const mkArm = (sd: number) => {
    const sh = joint(torso, sd * 0.94, 1.1, 0);
    const out = sd * Math.PI / 2;
    const upper = limbGeo(0.78, (v, a) =>
      lerp(0.25, 0.16, v) +
      bump(v, 0.12, 0.16) * 0.06 * facing(a, out, 1) +
      bump(v, 0.5, 0.2) * 0.075 * facing(a, 0, 2) +
      bump(v, 0.38, 0.22) * 0.08 * facing(a, Math.PI, 2) +
      bump(v, 0.9, 0.1) * 0.02, { top: 0.16, bot: 0.1 });
    sh.add(inked(upper, skin, 0.032));
    // pauldron: three overlapping bronze lames
    const lames: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 3; i++) {
      const rr = 0.33 - i * 0.015;
      lames.push(sculpt(8, 18, (v, a, p) => {
        const ph = v * Math.PI;
        const s = Math.sin(ph);
        const y = Math.cos(ph) * 0.12 * (v < 0.5 ? 1 : 0.35);
        p.set(Math.sin(a) * s * rr, y, Math.cos(a) * s * rr * 0.92);
      }).rotateZ(-sd * (0.35 + i * 0.22)).translate(sd * (0.06 + i * 0.07), 0.12 - i * 0.13, 0));
    }
    sh.add(inked(merge(lames), bronze, 0.026));
    const el = joint(sh, 0, -0.78, 0);
    const fore = limbGeo(0.74, (v, a) =>
      lerp(0.2, 0.11, v ** 0.8) +
      bump(v, 0.22, 0.2) * 0.09 * facing(a, out * 0.6, 1.5) +
      bump(v, 0.3, 0.22) * 0.04 * facing(a, Math.PI, 2), { top: 0.12, bot: 0.05, sx: 1.08, sz: 0.94 });
    el.add(inked(fore, skin, 0.03));
    const bracer = limbGeo(0.32, (v, a) => lerp(0.165, 0.14, v) + facing(a, out, 8) * 0.012, { top: 0, bot: 0, rings: 8, segs: 14, e: 0.12 });
    bracer.translate(0, -0.42, 0);
    const bands = [0.46, 0.7].map((y) => limbGeo(0.04, () => lerp(0.18, 0.155, (y - 0.46) / 0.24), { top: 0, bot: 0, rings: 4, segs: 14, e: 0.4 }).translate(0, -y, 0));
    el.add(inked(merge([bracer, ...bands]), bronze, 0.022));
    const hand = mkHand(el, sd);
    return { sh, el, hand };
  };
  const L = mkArm(1);
  const R = mkArm(-1);

  /* ---- spear: the weaver's-beam shaft, a leaf blade, a butt spike */
  const spear = new THREE.Group();
  spear.position.set(0, -0.86, 0.03);
  R.el.add(spear);
  const pole = new THREE.Group();
  pole.position.z = -1.95;
  spear.add(pole);
  const SL = 5.2;
  const shaftG = limbGeo(SL, (v) => 0.075 - v * 0.015 + bump(v, 0.37, 0.04) * 0.012, { rings: 14, segs: 8, top: 0, bot: 0, e: 0.01 });
  shaftG.rotateX(-Math.PI / 2); // -Y → +Z
  pole.add(inked(shaftG, wood, 0.02));
  const blade = sculpt(14, 10, (v, a, p) => {
    const w = Math.sin(Math.min(1, v * 1.25) * Math.PI) ** 0.8 * 0.17 * (1 - v * 0.5) + (v < 0.25 ? 0.045 : 0);
    const k = cap(v, 0.06);
    p.set(Math.sin(a) * w * k, Math.cos(a) * (0.035 * k + Math.max(0, 0.03 - v * 0.1)), SL - 0.02 + v * 0.95);
  });
  const socket = limbGeo(0.24, (v) => 0.085 - v * 0.01, { rings: 6, segs: 10, top: 0, bot: 0, e: 0.2 }).rotateX(-Math.PI / 2).translate(0, 0, SL - 0.2);
  const spike = limbGeo(0.32, (v) => 0.075 * (1 - v) ** 0.7, { rings: 6, segs: 8, top: 0.05, bot: 0, e: 0.12 }).rotateX(Math.PI / 2).translate(0, 0, 0.04);
  const ringsG = [1.6, 2.35].map((z) => limbGeo(0.05, () => 0.085, { rings: 4, segs: 10, top: 0, bot: 0, e: 0.4 }).rotateX(-Math.PI / 2).translate(0, 0, z));
  pole.add(inked(merge([blade, socket, spike, ...ringsG]), bronze, 0.02));
  // leather thong loop of the weaver's beam
  const thong = sculpt(16, 6, (v, a, p) => {
    const ang = v * TAU * 0.98 + 0.05;
    const R0 = 0.16;
    const cx = Math.sin(ang) * R0, cz = 2.2 - (1 - Math.cos(ang)) * 0.22;
    const r = 0.022 * cap(v, 0.04);
    p.set(cx + Math.sin(a) * r, -0.06 - Math.sin(ang * 0.5) * 0.12 + Math.cos(a) * r, cz);
  });
  pole.add(inked(thong, leather, 0.012));

  /* ---- legs */
  const mkLeg = (sd: number) => {
    const hp = joint(hips, sd * 0.3, -0.1, 0);
    const inn = -sd * Math.PI / 2;
    const thigh = limbGeo(0.82, (v, a) =>
      lerp(0.3, 0.19, v) +
      bump(v, 0.42, 0.25) * 0.07 * facing(a, 0, 2) +
      bump(v, 0.78, 0.12) * 0.05 * facing(a, inn * 0.6, 3) +
      bump(v, 0.4, 0.3) * 0.04 * facing(a, -inn, 2) +
      bump(v, 0.35, 0.3) * 0.04 * facing(a, Math.PI, 2), { top: 0.1, bot: 0.12 });
    hp.add(inked(thigh, skin, 0.032));
    const kn = joint(hp, 0, -0.82, 0);
    const shin = limbGeo(0.62, (v, a) =>
      lerp(0.17, 0.1, v) + bump(v, 0.28, 0.2) * 0.1 * facing(a, Math.PI, 1.5), { top: 0.08, bot: 0.04 });
    kn.add(inked(shin, skin, 0.03));
    // greave: bronze shell molded to the calf, shin crest, knee boss
    const greave = limbGeo(0.5, (v, a) =>
      lerp(0.2, 0.125, v) + bump(v, 0.3, 0.22) * 0.1 * facing(a, Math.PI, 1.5) + facing(a, 0, 30) * 0.025, { top: -0.06, bot: -0.02, rings: 12, segs: 16, e: 0.1 });
    const boss = placed(blob(0.13, 0.12, 0.08), 0, -0.02, 0.15);
    kn.add(inked(merge([greave, boss]), bronze, 0.026));
    // foot: heavy wedge with toes, on a leather sandal sole
    const foot = sculpt(14, 14, (v, a, p) => {
      const z = lerp(-0.14, 0.36, v);
      const [sx, sy] = sxy(a, 2.6);
      const c = cap(v, 0.14);
      const h = lerp(0.13, 0.055, v ** 0.9);
      const w = lerp(0.1, 0.12, Math.min(1, v * 1.6));
      const yc = h * 0.5 - 0.02;
      p.set(sx * w * c, -0.66 + yc + sy * h * 0.55 * c, z);
    });
    const toes = [0, 1, 2, 3].map((i) => placed(blob(0.03 - i * 0.003, 0.03, 0.04), lerp(-0.07, 0.075, i / 3) * sd * -1, -0.685, 0.355 - Math.abs(i - 0.5) * 0.015));
    kn.add(inked(merge([foot, ...toes]), skin, 0.022));
    const sole = sculpt(8, 14, (v, a, p) => {
      const z = lerp(-0.17, 0.42, v);
      const c = cap(v, 0.18);
      p.set(Math.sin(a) * 0.13 * c, -0.71 + Math.cos(a) * 0.022, z + 0 * c);
    });
    const straps = [0.0, 0.17].map((z) => sculpt(4, 14, (v, a, p) => {
      const [sx, sy] = sxy(a, 2.4);
      p.set(sx * 0.125, -0.64 + sy * 0.06 - (z ? 0.02 : 0), z + (v - 0.5) * 0.06);
    }));
    const ankle = limbGeo(0.05, (v) => 0.115 + v * 0.005, { top: 0, bot: 0, rings: 4, segs: 14, e: 0.4 }).translate(0, -0.56, -0.01);
    kn.add(inked(merge([sole, ...straps, ankle]), leather, 0.02));
    return { hp, kn };
  };
  const LL = mkLeg(1);
  const RL = mkLeg(-1);

  /* ---- cape: long, ragged hem, hangs from the shoulder roll */
  const CW = 2.0, CH = 2.75;
  const capeGeo = new THREE.PlaneGeometry(CW, CH, 10, 16);
  capeGeo.translate(0, -CH / 2, 0);
  {
    const pa = capeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i);
      const v = -y / CH;
      // narrower at the shoulders, tattered points along the hem
      const jag = v > 0.99 ? (Math.round((x / CW + 0.5) * 10) % 2 ? 0.28 : 0) + Math.sin(x * 9) * 0.05 : 0;
      pa.setXYZ(i, x * lerp(0.72, 1, Math.min(1, v * 2.2)), y + jag, 0);
    }
  }
  const cape = new THREE.Mesh(capeGeo, capeMat);
  const capeO = new THREE.Mesh(capeGeo, (() => { const m = outlineMat.clone(); m.uniforms.thickness.value = 0.03; m.side = THREE.BackSide; return m; })());
  cape.add(capeO);
  cape.position.set(0, 1.26, -0.44);
  torso.add(cape);
  const capeBase = new Float32Array((capeGeo.attributes.position.array as Float32Array));

  root.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; });

  const rig: GoliathRig = {
    root, body, hips, torso, neck, head,
    armL: L.sh, elbowL: L.el, armR: R.sh, elbowR: R.el,
    legL: LL.hp, kneeL: LL.kn, legR: RL.hp, kneeR: RL.kn,
    spear, helmet, cape, capeBase, eyes,
  };
  extras.set(rig, { handL: L.hand, handR: R.hand, flaps, pole, brow });
  return rig;
}

/* ------------------------------------------------------------------ posing */

export interface PoseInput {
  t: number;        // stepped time (on twos)
  hit: number;      // 0..1, head-snap after the stone
  fall: number;     // 0..1, standing → flailing fall
  land: number;     // 0..1, splayed on the ground
}

type V3 = [number, number, number];
interface Pose {
  torso: V3; neck: V3; head: V3;
  armL: V3; elbowL: number; wristL: V3; curlL: number;
  armR: V3; elbowR: number; wristR: V3; curlR: number;
  legL: V3; kneeL: number; legR: V3; kneeR: number;
  flap: number;
}
const mixV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function mixPose(a: Pose, b: Pose, t: number): Pose {
  const o = {} as Record<string, unknown>;
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const va = a[k], vb = b[k];
    o[k] = Array.isArray(va) ? mixV(va as V3, vb as V3, t) : lerp(va as number, vb as number, t);
  }
  return o as unknown as Pose;
}

function curlHand(h: Hand, curl: number, sd: number, spread: number, t: number) {
  h.fingers.forEach(([k1, k2], i) => {
    const c = curl * (1 + (i - 1.5) * 0.06) + Math.sin(t * 9 + i) * 0.04 * spread;
    // fingers curl toward the palm (the body midline side)
    k1.rotation.set((i - 1.5) * -0.12 * spread, 0, -sd * c * 1.5);
    k2.rotation.set(0, 0, -sd * c * 1.6);
  });
  h.thumb[0].rotation.set(0.6 + spread * 0.5 - curl * 0.2, 0, -sd * curl * 0.9);
  h.thumb[1].rotation.set(0, 0, -sd * curl * 1.0);
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3();
const UPRIGHT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); // local +Z → +Y

// Pose the rig. Called only on "twos" so limbs pop pose-to-pose like hand-drawn animation.
export function poseGoliath(g: GoliathRig, { t, hit, fall, land }: PoseInput) {
  const ex = extras.get(g);
  const breathe = Math.sin(t * 2.2) * 0.03;
  const f1 = Math.sin(t * 7.0), f2 = Math.sin(t * 5.3 + 1.3), f3 = Math.sin(t * 8.7 + 2.1);
  const beckon = Math.sin(t * 3.4) > 0.2 ? 1 : 0; // "come to me" — popped on/off

  const stand: Pose = {
    torso: [0.1 + breathe, -0.18, 0.03], neck: [0.12, 0.08, 0], head: [0.18, 0.1, -0.12],
    armL: [-1.05, 0.3, 0.42], elbowL: -1.05 - beckon * 0.12, wristL: [0.2, -1.4, 0.1], curlL: 0.25 + beckon * 0.75,
    armR: [-0.42, 0, -0.32], elbowR: -1.0, wristR: [0, 0.4, 0], curlR: 1.05,
    legL: [-0.18, 0, 0.2], kneeL: 0.12, legR: [0.1, 0, -0.2], kneeR: 0.06,
    flap: 0,
  };
  const hitP: Pose = {
    torso: [-0.5, 0.35, -0.14], neck: [-0.75, -0.25, 0.25], head: [-0.7, -0.3, 0.35],
    armL: [-1.5, 0.4, 1.55], elbowL: -0.25, wristL: [0.6, 0, 0.5], curlL: -0.15,
    armR: [-0.8, 0, -1.45], elbowR: -0.35, wristR: [0.4, 0, -0.4], curlR: 0.2,
    legL: [-0.45, 0, 0.28], kneeL: 0.45, legR: [0.18, 0, -0.3], kneeR: 0.2,
    flap: 0.3,
  };
  const fallP: Pose = {
    torso: [0.22 + f2 * 0.08, f1 * 0.08, Math.sin(t * 3.1) * 0.12], neck: [-0.15, f2 * 0.2, 0], head: [-0.3 + f3 * 0.15, Math.sin(t * 2.7) * 0.35, 0.2 * f1],
    armL: [-1.55 + f1 * 0.6, 0.3, 0.85 + f2 * 0.45], elbowL: -0.7 - f1 * 0.5, wristL: [0.4, 0, 0.5 + f3 * 0.3], curlL: -0.15 + Math.max(0, f3) * 0.4,
    armR: [-1.7 - f1 * 0.6, -0.3, -0.9 + f2 * 0.45], elbowR: -0.8 + f1 * 0.5, wristR: [0.4, 0, -0.5 - f3 * 0.3], curlR: -0.15 + Math.max(0, -f3) * 0.4,
    legL: [-1.35 + f2 * 0.4, 0, 0.32], kneeL: 1.45 + f1 * 0.35, legR: [-0.55 - f2 * 0.4, 0, -0.4], kneeR: 0.7 - f1 * 0.4,
    flap: 0.9 + f3 * 0.25,
  };
  const landP: Pose = {
    torso: [0.02, 0, 0.04], neck: [-0.35, 0, 0], head: [-0.2, 0.55, 0.2],
    armL: [-0.15, 0.2, 1.5], elbowL: -0.5, wristL: [0.3, 0, 0.6], curlL: 0.35,
    armR: [-0.25, -0.2, -1.35], elbowR: -0.85, wristR: [0.3, 0, -0.6], curlR: 0.45,
    legL: [-0.08, 0, 0.48], kneeL: 0.25, legR: [-0.12, 0, -0.36], kneeR: 0.08,
    flap: 0.35,
  };
  const P = mixPose(mixPose(stand, hitP, hit), mixPose(fallP, landP, land), fall);

  g.torso.rotation.set(...P.torso);
  g.neck.rotation.set(...P.neck);
  g.head.rotation.set(...P.head);
  g.armL.rotation.set(...P.armL);
  g.elbowL.rotation.set(P.elbowL, 0, 0);
  g.armR.rotation.set(...P.armR);
  g.elbowR.rotation.set(P.elbowR, 0, 0);
  g.legL.rotation.set(...P.legL);
  g.kneeL.rotation.x = P.kneeL;
  g.legR.rotation.set(...P.legR);
  g.kneeR.rotation.x = P.kneeR;

  if (ex) {
    ex.handL.wrist.rotation.set(...P.wristL);
    ex.handR.wrist.rotation.set(...P.wristR);
    const spread = clamp01(hit + fall);
    curlHand(ex.handL, P.curlL, 1, spread, t);
    curlHand(ex.handR, P.curlR, -1, spread, t);
    // leather pteruges flare and flutter in the wind of the fall
    ex.flaps.forEach(({ g: fg, a }, i) => {
      fg.rotation.set(-P.flap * (0.9 + 0.3 * Math.sin(t * 11 + i * 1.7)) * (1 - land * 0.6), a, 0);
    });
    ex.brow.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * lerp(0.32, -0.1, Math.max(hit, fall)); });
  }

  // Spear: kept world-upright and planted, then knocked away by the stone
  g.root.updateMatrixWorld(true);
  g.elbowR.getWorldQuaternion(_q);
  g.root.getWorldQuaternion(_q2);
  _q.premultiply(_q2.invert()).invert();         // root-space → elbow-space
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-hit * 0.5, 0, -hit * 0.6));
  g.spear.quaternion.copy(_q).multiply(tilt).multiply(UPRIGHT);
  g.spear.visible = fall < 0.02;
  if (ex) {
    g.spear.getWorldPosition(_v);
    g.root.worldToLocal(_v);
    ex.pole.position.z = -Math.max(0.6, _v.y) * (1 - hit) - 1.9 * hit;
  }

  // Cape: hangs and sways → streams out and fans wide behind him in the wind of the fall
  const pos = g.cape.geometry.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  const base = g.capeBase;
  for (let i = 0; i < arr.length; i += 3) {
    const bx = base[i], by = base[i + 1];
    const v = Math.min(1.1, -by / 2.75); // 0 at shoulders → 1 at hem
    const u = bx / 1.0;
    const wave = Math.sin(t * 6 + v * 7 + u * 2) * 0.12 * v;
    // standing: hangs down the back, flaring off his calves, a little wind
    const sx = bx * (1 + v * 0.2) + Math.sin(t * 2 + v * 3) * 0.06 * v;
    const sy = by;
    const sz = -v * v * 0.55 - v * 0.12 + wave * 0.6 - Math.abs(u) * 0.12;
    // hit: billows to one side
    const hx = sx + v * v * 0.5, hz = sz - v * 0.4;
    // falling: whips up past his head and fans out like wings, edges curling toward the camera
    const sp = 1 + v * 1.25;
    const fx = bx * sp + Math.sin(t * 8 + v * 5) * 0.2 * v;
    const fy = v * 2.9 * (0.9 + 0.1 * Math.sin(t * 9 + u)) - 0.1;
    const fz = -0.3 - v * 0.3 + Math.abs(u) * v * 0.55 + Math.sin(t * 11 + v * 9 + u * 3) * 0.4 * v;
    const k = Math.min(1, fall * 1.4) * (1 - land * 0.7);
    const hk = hit * (1 - fall);
    arr[i] = lerp(lerp(sx, hx, hk), fx, k);
    arr[i + 1] = lerp(sy, fy, k);
    arr[i + 2] = lerp(lerp(sz, hz, hk), fz, k) + land * -0.2;
  }
  pos.needsUpdate = true;
  g.cape.geometry.computeVertexNormals();

  g.eyes.forEach((e) => { e.scale.set(hit > 0.5 && fall < 0.5 ? 0.6 : 1, hit > 0.5 && fall < 0.5 ? 4 : 1, 1); });
}
