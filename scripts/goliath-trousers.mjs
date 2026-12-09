// Not part of the site build: needs @gltf-transform/core, /extensions and /functions (v4) installed alongside.
// Re-run on assets/models/goliath_v2.glb to rebuild public/models/goliath.glb.
// node pants.mjs in.glb out.glb : trousers cut from the Body's leg surface, skinned to the same bones
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, quantize } from '@gltf-transform/functions';
const [inp, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
await doc.transform(dequantize());
const root = doc.getRoot();
const bodyNode = root.listNodes().find((n) => n.getName() === 'Body');
const skin = bodyNode.getSkin();
const jointNames = skin.listJoints().map((j) => j.getName());
const prim = bodyNode.getMesh().listPrimitives()[0];
const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), C = prim.getAttribute('COLOR_0');
const J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'), I = prim.getIndices();
const n = P.getCount();
const leg = new Float32Array(n), foot = new Float32Array(n);
const j = [0, 0, 0, 0], w = [0, 0, 0, 0];
for (let i = 0; i < n; i++) {
  J.getElement(i, j); W.getElement(i, w);
  for (let k = 0; k < 4; k++) {
    const nm = jointNames[j[k]] || '';
    if (/^(thigh|shin)_/.test(nm)) leg[i] += w[k];
    if (/^(foot|toe)_/.test(nm)) foot[i] += w[k];
  }
}
// bind-pose height of the ankle: lowest vertex mostly on a shin
const p = [0, 0, 0];
const tris = I.getArray();
const pick = [];
for (let t = 0; t < tris.length; t += 3) {
  const a = tris[t], b = tris[t + 1], c = tris[t + 2];
  if (leg[a] > 0.5 && leg[b] > 0.5 && leg[c] > 0.5 && foot[a] < 0.35 && foot[b] < 0.35 && foot[c] < 0.35) pick.push(a, b, c);
}
const used = [...new Set(pick)];
const remap = new Map(used.map((v, i) => [v, i]));
const m = used.length;
const pos = new Float32Array(m * 3), nor = new Float32Array(m * 3), col = new Float32Array(m * 4), jo = new Uint16Array(m * 4), we = new Float32Array(m * 4);
const nn = [0, 0, 0], cc = [0, 0, 0, 0];
let ymin = 1e9, ymax = -1e9;
used.forEach((v) => { P.getElement(v, p); ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); });
used.forEach((v, i) => {
  P.getElement(v, p); N.getElement(v, nn); C.getElement(v, cc); J.getElement(v, j); W.getElement(v, w);
  const l = Math.hypot(nn[0], nn[1], nn[2]) || 1;
  // full thickness inside, thinning to a hem at the cut (ankle and groin), soft horizontal folds lower down
  const edge = Math.min(1, Math.max(0, (leg[v] - 0.5) / 0.3)) * Math.min(1, Math.max(0, (0.35 - foot[v]) / 0.3));
  const h = (p[1] - ymin) / Math.max(1e-6, ymax - ymin);
  const fold = 0.007 * Math.max(0, Math.sin(p[1] * 34 + p[0] * 6)) * (1 - h);
  const off = 0.004 + (0.006 + fold * 0.5) * edge;
  for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p[k] + (nn[k] / l) * off; nor[i * 3 + k] = nn[k] / l; }
  col.set([cc[0], 1, 0, 1], i * 4); jo.set(j, i * 4); we.set(w, i * 4);
});
const idx = new Uint32Array(pick.map((v) => remap.get(v)));
const buf = root.listBuffers()[0];
const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
const mat = doc.createMaterial('trousers').setBaseColorFactor([0.075, 0.045, 0.13, 1]).setRoughnessFactor(1).setMetallicFactor(0);
const tp = doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', idx))
  .setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nor)).setAttribute('COLOR_0', acc('VEC4', col))
  .setAttribute('JOINTS_0', acc('VEC4', jo)).setAttribute('WEIGHTS_0', acc('VEC4', we));
const mesh = doc.createMesh('Trousers').addPrimitive(tp);
const node = doc.createNode('Trousers').setMesh(mesh).setSkin(skin);
bodyNode.getParentNode() ? bodyNode.getParentNode().addChild(node) : root.listScenes()[0].addChild(node);
console.log('trousers verts', m, 'tris', idx.length / 3, 'y', ymin.toFixed(2), ymax.toFixed(2), 'body verts', n);
await doc.transform(quantize({ quantizationVolume: 'scene', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeWeight: 8 }));
await io.write(out, doc);
