import * as THREE from 'three';
import { inked } from './goliathProcedural';

// The summit he stands on: a faceted rock peak with a crag jutting out over the drop,
// snow on the upward faces, cracks, lesser peaks in the haze, a cloud sea below and the
// valley's city lights far under that. All geometry is built here; nothing is loaded.

function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number, z: number) {
  // cheap smooth value noise from the hash
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x: number, y: number, z: number) => vnoise(x, y, z) * 0.6 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.12;

const ROCK = ['#3c416e', '#343864', '#454a7a', '#2b2f52'].map((c) => new THREE.Color(c));
const CRACK = new THREE.Color('#1A1D2E');
const SNOW = new THREE.Color('#ece6ff'), SNOW_SHADE = new THREE.Color('#b8acec'), SCREE = new THREE.Color('#6c6ea1');

// faceted, flat-shaded, vertex-coloured rock
function rockify(g: THREE.BufferGeometry, snowLine: number, seed: number) {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.computeVertexNormals();
  const pos = ng.attributes.position as THREE.BufferAttribute, nor = ng.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const cx = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, cz = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const ny = nor.getY(f);
    const h = hash(cx * 3.1 + seed, cy * 1.7, cz * 2.3);
    if (ny > 0.5 && cy > snowLine - h * 3) c.copy(ny > 0.75 ? SNOW : SNOW_SHADE);
    else if (ny > 0.35 && h < 0.35) c.copy(SCREE);
    else if (h > 0.93) c.copy(CRACK);
    else {
      // strata: bands that follow the height, broken by noise, darker where a face turns down
      const band = Math.floor(cy * 1.4 + fbm(cx * .6, cy * .3, cz * .6) * 3 + h * .8);
      c.copy(ROCK[((band % 4) + 4) % 4]);
      if (ny < -0.15) c.multiplyScalar(0.82);
    }
    for (let k = 0; k < 3; k++) { col[(f + k) * 3] = c.r; col[(f + k) * 3 + 1] = c.g; col[(f + k) * 3 + 2] = c.b; }
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return ng;
}

let gradient: THREE.DataTexture | null = null;
function rockMat() {
  if (!gradient) {
    gradient = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
    gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: gradient });
}

function peak(radiusTop: number, radiusBottom: number, height: number, seed: number, clampX?: number, detail = 1) {
  // a ridged spire: buttresses (ridges) running down from the summit, gullies between, broken by noise
  // near peaks get more, smaller facets (and a finer second noise) so no single plane reads as a slab
  const g = new THREE.CylinderGeometry(1, 1, height, Math.round(22 * detail), Math.round(18 * detail * 1.15), false);
  g.translate(0, -height / 2, 0);                      // top at y = 0
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const ridges = 4 + (seed % 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = Math.min(1, Math.max(0, -v.y / height));  // 0 at the top, 1 at the base
    const ang = Math.atan2(v.z, v.x);
    const n = fbm(Math.cos(ang) * 1.7 + seed, t * 4.5, Math.sin(ang) * 1.7);
    const ridge = Math.pow(Math.abs(Math.cos(ang * ridges * 0.5 + n * 2.2 + seed)), 0.6);
    const base = radiusTop + (radiusBottom - radiusTop) * Math.pow(t, 0.85);
    const fine = detail > 1 ? fbm(Math.cos(ang) * 6 + seed * 3, t * 16, Math.sin(ang) * 6) - 0.5 : 0;
    const r = base * (0.62 + ridge * 0.38 + (n - 0.5) * 0.45 + fine * 0.16);
    v.x = Math.cos(ang) * r; v.z = Math.sin(ang) * r;
    v.y += ((n - 0.5) * 0.06 + fine * 0.025) * height * Math.min(1, t * 5);
    if (clampX !== undefined && v.x > clampX + t * 6) v.x = clampX + t * 6 + (n - 0.5) * 1.2; // a steep face toward the drop
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return rockify(g, -height * 0.3, seed);
}

// the crag: a wedge of rock jutting out from the peak, flat-ish on top where he stands
function crag() {
  const g = new THREE.BoxGeometry(4.6, 1.6, 1.9, 9, 3, 4);
  g.translate(-1.5, -0.8, 0);                          // top at y = 0, tip at x = +0.8
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const tip = Math.max(0, (v.x + 1.6) / 2.4);          // 0 at the root, 1 at the tip
    const n = fbm(v.x * 1.3 + 9, v.y * 1.3, v.z * 1.3);
    if (v.y < -0.01) {                                   // underside tapers toward the tip
      v.y = v.y * (1 - tip * 0.55) - (1 - tip) * 1.8 * (v.y < -1.5 ? 1 : 0) + (n - 0.5) * 0.5;
      v.z *= 1 - tip * 0.35;
    } else {
      v.y += (Math.abs(v.x) < 0.9 && Math.abs(v.z) < 0.7 ? 0 : (n - 0.5) * 0.28);   // keep his footing flat
    }
    v.z += (n - 0.5) * 0.35 * (Math.abs(v.z) > 0.8 ? 1 : 0.3);
    if (v.x > 0.7) v.x = 0.7 + (n - 0.5) * 0.35;         // a broken end
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return rockify(g, -0.4, 3);
}

function cloudTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
  const x = cv.getContext('2d')!;
  const puffs = [[128, 92, 62], [78, 104, 44], [180, 102, 48], [104, 70, 42], [156, 68, 40], [40, 118, 26], [218, 118, 28]];
  const draw = (dy: number, k: number, col: string) => { x.fillStyle = col; x.beginPath(); puffs.forEach(([px, py, r]) => { x.moveTo(px + r * k, py + dy); x.arc(px, py + dy, r * k, 0, Math.PI * 2); }); x.fill(); };
  x.save(); x.beginPath(); x.rect(0, 0, 256, 128); x.clip();
  draw(0, 1, '#b3a8de'); draw(-6, 0.92, '#d2c8f0'); draw(-14, 0.72, '#f1ecfd');
  x.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function valleyTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const x = cv.getContext('2d')!;
  x.fillStyle = '#1e2140'; x.fillRect(0, 0, 512, 512);
  const cols = ['#FFB86C', '#F1FA8C', '#FF79C6', '#8BE9FD'];
  for (let i = 0; i < 1400; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.6) * 250;
    x.fillStyle = cols[i % 4]; x.globalAlpha = 0.35 + Math.random() * 0.6;
    x.fillRect(256 + Math.cos(a) * r, 256 + Math.sin(a) * r * 0.7, 1.6, 1.6);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildSummit(group: THREE.Group) {
  const mat = rockMat();
  // the main peak rises behind his right shoulder (screen-left); its face toward the drop is sheer
  const main = inked(peak(0.4, 19, 46, 1, 1.4, 2), mat, 0.045);
  main.position.set(-6.2, 6.5, -2.4); group.add(main);
  const spire = inked(peak(0.25, 6, 18, 11, undefined, 1.6), mat, 0.035);
  spire.position.set(-1.9, 2.2, -4.2); group.add(spire);
  // the shoulder the crag grows from
  const shoulder = inked(peak(2.2, 9, 26, 5, 0.6, 2), mat, 0.04);
  shoulder.position.set(-2.8, -0.2, 0.2); group.add(shoulder);
  const c = inked(crag(), mat, 0.035); group.add(c);
  // loose scree on the crag
  for (let i = 0; i < 7; i++) {
    const s = inked(rockify(new THREE.IcosahedronGeometry(0.1 + Math.random() * 0.12, 0), 99, i), mat, 0.02);
    s.position.set(-2.6 + Math.random() * 1.6, 0.04, (Math.random() - 0.5) * 1.3); s.rotation.set(Math.random() * 3, Math.random() * 3, 0); group.add(s);
  }
  // lesser peaks in the haze, below and around
  const ring: [number, number, number, number, number][] = [
    [-26, -9, -22, 0.7, 2], [18, -16, -34, 0.9, 3], [-44, -20, -10, 1.1, 4], [38, -24, -14, 0.8, 5], [-12, -26, -58, 1.3, 6], [52, -30, -48, 1.2, 7], [-60, -22, -46, 1.0, 8],
  ];
  for (const [x, y, z, sc, seed] of ring) {
    const m = new THREE.Mesh(peak(1.8, 16, 36, seed), mat);
    m.position.set(x, y, z); m.scale.setScalar(sc); group.add(m);
  }
  // the cloud sea below the summit: billboards he drops through
  const ct = cloudTexture();
  for (let i = 0; i < 70; i++) {
    const x = (Math.random() - 0.5) * 120, z = -70 + Math.random() * 95;
    if (Math.abs(x - 1) < 5 && z > 6) continue;           // leave the camera's way down open
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.92, depthWrite: false, fog: true }));
    const s = 7 + Math.random() * 12;
    sp.scale.set(s, s * 0.62, 1);
    sp.position.set(x, -6.5 - Math.random() * 4, z);
    group.add(sp);
  }
  // the valley far below, its city a faint scatter of lights
  const valley = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: valleyTexture(), fog: true }));
  valley.rotation.x = -Math.PI / 2; valley.position.set(0, -70, -60); group.add(valley);
  group.traverse((o) => { (o as THREE.Mesh).raycast = () => {}; });
}
