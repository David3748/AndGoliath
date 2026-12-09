import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toon, outlineFor } from './goliathProcedural';

// David's d20: the stone that hits Goliath and falls with him. A true icosahedron, its faces
// printed in code (no images) in the fall's ink: lavender paper, Ben-Day dots toward the edges,
// an ink keyline round each face, and Bangers numerals with misregistered cyan/magenta plates.
// Opposite faces sum to 21, as on a real die. The 1 is printed in magenta: Goliath crit-fails,
// so at the landing it turns face up toward the camera (see faceUp).

const COLS = 5, ROWS = 4, CELL = 256;
// each face's triangle within its cell (cell units; y down): apex, bottom-left, bottom-right
const TRI: [number, number][] = [[0.5, 0.05], [0.03, 0.9], [0.97, 0.9]];

export function makeD20(radius = 0.1, ink = 0.025) {
  const geo = new THREE.IcosahedronGeometry(radius, 0);   // non-indexed: 20 faces x 3 vertices, flat normals
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const normals: THREE.Vector3[] = [], ups: THREE.Vector3[] = [];
  for (let f = 0; f < 20; f++) {
    a.fromBufferAttribute(pos, f * 3); b.fromBufferAttribute(pos, f * 3 + 1); c.fromBufferAttribute(pos, f * 3 + 2);
    normals.push(a.clone().add(b).add(c).normalize());
    ups.push(a.clone().sub(b.clone().add(c).multiplyScalar(0.5)).normalize());   // the numeral's up: toward the apex vertex
  }
  // numbers: pair each face with its opposite, n and 21 - n
  const num = new Array<number>(20).fill(0);
  let next = 1;
  for (let f = 0; f < 20; f++) {
    if (num[f]) continue;
    let opp = -1, best = 2;
    for (let o = 0; o < 20; o++) if (o !== f && !num[o]) { const d = normals[f].dot(normals[o]); if (d < best) { best = d; opp = o; } }
    num[f] = next; num[opp] = 21 - next; next++;
  }
  // uvs: face f prints in cell f
  const uv = new Float32Array(60 * 2);
  for (let f = 0; f < 20; f++) {
    const cx = f % COLS, cy = Math.floor(f / COLS);
    TRI.forEach(([x, y], i) => { uv[(f * 3 + i) * 2] = (cx + x) / COLS; uv[(f * 3 + i) * 2 + 1] = 1 - (cy + y) / ROWS; });
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

  const cv = document.createElement('canvas'); cv.width = COLS * CELL; cv.height = ROWS * CELL;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = () => {
    const x = cv.getContext('2d')!;
    x.fillStyle = '#e8e2ff'; x.fillRect(0, 0, cv.width, cv.height);
    for (let f = 0; f < 20; f++) {
      const ox = (f % COLS) * CELL, oy = Math.floor(f / COLS) * CELL;
      const P = TRI.map(([u, v]) => [ox + u * CELL, oy + v * CELL]);
      const cxp = (P[0][0] + P[1][0] + P[2][0]) / 3, cyp = (P[0][1] + P[1][1] + P[2][1]) / 3;
      x.save();
      x.beginPath(); x.moveTo(P[0][0], P[0][1]); x.lineTo(P[1][0], P[1][1]); x.lineTo(P[2][0], P[2][1]); x.closePath(); x.clip();
      // Ben-Day dots, growing toward the face's edges
      for (let yy = oy; yy < oy + CELL; yy += 14) for (let xx = ox + ((yy / 14) % 2) * 7; xx < ox + CELL; xx += 14) {
        const r = Math.hypot(xx - cxp, yy - cyp) / (CELL * 0.42);
        if (r > 0.55) { x.fillStyle = 'rgba(98,114,164,.5)'; x.beginPath(); x.arc(xx, yy, Math.min(5, (r - 0.55) * 11), 0, 7); x.fill(); }
      }
      x.restore();
      // ink keyline
      x.strokeStyle = '#05060c'; x.lineWidth = 9; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(P[0][0], P[0][1]); x.lineTo(P[1][0], P[1][1]); x.lineTo(P[2][0], P[2][1]); x.closePath(); x.stroke();
      // the numeral
      const n = num[f], s = String(n), nat = n === 1;
      x.font = `400 ${nat ? 132 : s.length > 1 ? 104 : 118}px Bangers, Impact, sans-serif`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const ty = cyp + 8;
      x.globalAlpha = 0.8; x.fillStyle = '#00E5FF'; x.fillText(s, cxp - 5, ty + 1);
      x.fillStyle = '#FF2E88'; x.fillText(s, cxp + 5, ty - 1); x.globalAlpha = 1;
      x.lineWidth = 7; x.strokeStyle = '#05060c'; x.strokeText(s, cxp, ty);
      x.fillStyle = nat ? '#FF2E88' : '#05060c'; x.fillText(s, cxp, ty);
      if (n === 6 || n === 9) { x.fillStyle = '#05060c'; x.fillRect(cxp - 18, ty + 46, 36, 7); }   // 6. and 9. told apart
    }
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load('400 100px Bangers').then(draw).catch(() => {});

  const mat = toon('#ffffff');
  mat.map = tex;
  const mesh = new THREE.Mesh(geo, mat);
  // the ink hull needs shared vertices (smooth normals) or it splits at the edges
  const hullGeo = new THREE.BufferGeometry(); hullGeo.setAttribute('position', pos.clone());
  const hull = mergeVertices(hullGeo); hull.computeVertexNormals();
  const o = new THREE.Mesh(hull, outlineFor(ink)); o.raycast = () => {};
  mesh.add(o);

  const f1 = num.indexOf(1);
  const n1 = normals[f1], u1 = ups[f1];
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), u = new THREE.Vector3(), w = new THREE.Vector3();
  /** the rotation that turns the 1 to face `dir` (world, unit), its numeral upright along `up` */
  const faceUp = (dir: THREE.Vector3, up: THREE.Vector3, out: THREE.Quaternion) => {
    q1.setFromUnitVectors(n1, dir);
    u.copy(u1).applyQuaternion(q1);
    w.copy(up).addScaledVector(dir, -up.dot(dir)).normalize();
    const ang = Math.atan2(u.clone().cross(w).dot(dir), u.dot(w));
    q2.setFromAxisAngle(dir, ang);
    return out.copy(q2).multiply(q1);
  };
  return { mesh, faceUp, numbers: num };
}
