// Quantize a Goliath GLB to the original's vertex precision (KHR_mesh_quantization), nothing else:
// no weld, no simplify, no dedup, no prune of named nodes/materials/animations, animation keys untouched.
//   POSITION int16 (14 bits), NORMAL int8, COLOR_0 uint8, WEIGHTS_0 uint8 (renormalized), JOINTS as-is
// Not part of the site build. Needs @gltf-transform/core, /extensions, /functions 4.5.x installed somewhere
// outside the project; point GLTF_TRANSFORM_DIR at the folder holding that node_modules:
//   GLTF_TRANSFORM_DIR=/path/to/gt node scripts/blender/quantize_goliath.mjs in.glb out.glb [--weights16]
// Use --weights16 for the performance rig: 8-bit weights displaced the open palm by 12 mm. With --weights16 only the
// meshes in WEIGHTS16 (open palms, cape, ink) keep 16-bit weights; the rest go back to 8 bits (renormalized to sum 255), since 8 bits
// move them by at most a few mm.
// Animation (--slim-anim, default on with --weights16; --no-slim-anim to skip):
//   - rotation outputs become normalized int16 (glTF allows SHORT normalized rotations; three's GLTFLoader
//     divides by 32767), an error under 0.005 deg per key;
//   - translation and scale channels whose value equals the node's rest TRS in every key of EVERY clip are dropped.
//     A property no clip animates stays at the node's rest value, which is exactly what those keys held, so
//     sampling and mixing are unchanged. Rotation channels are always kept (one per joint per clip).
//   - samplers whose time or output arrays are byte-identical share one accessor.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const [inp, out] = process.argv.slice(2);
const weightBits = process.argv.includes('--weights16') ? 16 : 8;
const req = createRequire(path.join(process.env.GLTF_TRANSFORM_DIR ?? process.cwd(), 'package.json'));
const load = (m) => import(pathToFileURL(req.resolve(m)).href);
const { NodeIO, PropertyType } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { quantize, prune } = await load('@gltf-transform/functions');

const slimAnim = weightBits === 16 ? !process.argv.includes('--no-slim-anim') : process.argv.includes('--slim-anim');
const WEIGHTS16 = new Set(['HandOpen_R', 'HandOpen_L', 'Cape', 'InkLines']);   // palms, the subdivided cape's blended weights, its ink
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
const root = doc.getRoot();
const names = (list) => list.map((p) => p.getName()).sort().join(',');
const before = { nodes: names(root.listNodes()), materials: names(root.listMaterials()), animations: names(root.listAnimations()), meshes: names(root.listMeshes()) };

await doc.transform(
  quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeWeight: weightBits, quantizeTexcoord: 12, quantizeGeneric: 12, cleanup: false }),
  // only drop the float accessors quantize replaced; every node, material, skin and animation stays
  prune({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.BUFFER], keepLeaves: true, keepAttributes: true, keepIndices: true }),
);
// weights: 16 bits only where 8 bits visibly moved the surface (the open palms)
let w8 = 0;
if (weightBits === 16) {
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh || WEIGHTS16.has(node.getName())) continue;
    for (const prim of mesh.listPrimitives()) {
      const acc = prim.getAttribute('WEIGHTS_0'); if (!acc || !(acc.getArray() instanceof Uint16Array)) continue;
      const src = acc.getArray(), n = acc.getCount(), out = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) {
        const w = [0, 1, 2, 3].map((k) => src[i * 4 + k] / 65535), sum = w.reduce((a, b) => a + b, 0) || 1;
        const exact = w.map((x) => (x / sum) * 255), fl = exact.map(Math.floor);
        let rest = 255 - fl.reduce((a, b) => a + b, 0);
        const order = [0, 1, 2, 3].sort((a, b) => (exact[b] - fl[b]) - (exact[a] - fl[a]));
        for (const k of order) { if (rest <= 0) break; fl[k]++; rest--; }
        for (let k = 0; k < 4; k++) out[i * 4 + k] = fl[k];
      }
      const acc8 = doc.createAccessor().setType('VEC4').setArray(out).setNormalized(true).setBuffer(acc.getBuffer());
      prim.setAttribute('WEIGHTS_0', acc8); w8++;
    }
  }
}
// animation: drop translation/scale channels that sit at the node's rest in every clip; int16 rotations
let dropped = 0, rot16 = 0;
if (slimAnim) {
  const restOf = (node, path) => path === 'translation' ? node.getTranslation() : path === 'scale' ? node.getScale() : node.getRotation();
  const moving = new Set();   // node/path pairs that differ from rest in some key of some clip
  for (const anim of root.listAnimations()) for (const ch of anim.listChannels()) {
    const node = ch.getTargetNode(), path = ch.getTargetPath();
    if (path !== 'translation' && path !== 'scale') continue;
    const rest = restOf(node, path), v = ch.getSampler().getOutput().getArray();
    for (let i = 0; i < v.length; i++) if (Math.abs(v[i] - rest[i % 3]) > 1e-6) { moving.add(node.getName() + '/' + path); break; }
  }
  for (const anim of root.listAnimations()) for (const ch of anim.listChannels()) {
    const node = ch.getTargetNode(), path = ch.getTargetPath(), smp = ch.getSampler();
    if ((path === 'translation' || path === 'scale') && !moving.has(node.getName() + '/' + path)) { ch.dispose(); smp.dispose(); dropped++; continue; }
    if (path === 'rotation') {
      const out = smp.getOutput(), v = out.getArray();
      if (!(v instanceof Float32Array)) continue;
      const q = new Int16Array(v.length);
      for (let i = 0; i < v.length; i += 4) {
        let n = Math.hypot(v[i], v[i + 1], v[i + 2], v[i + 3]) || 1;
        for (let k = 0; k < 4; k++) q[i + k] = Math.round((v[i + k] / n) * 32767);
      }
      smp.setOutput(doc.createAccessor().setType('VEC4').setArray(q).setNormalized(true).setBuffer(out.getBuffer())); rot16++;
    }
  }
}
// samplers with byte-identical outputs (a finger held the same in many clips, a keyed rest) share one accessor,
// and every sampler shares one time accessor (all clips are STEP at 0/.125/.25/.375)
let shared = 0;
if (slimAnim) {
  const byKey = new Map();
  for (const anim of root.listAnimations()) for (const smp of anim.listSamplers()) {
    for (const [get, set] of [[() => smp.getInput(), (a) => smp.setInput(a)], [() => smp.getOutput(), (a) => smp.setOutput(a)]]) {
      const a = get(); if (!a) continue;
      const arr = a.getArray();
      const key = a.getType() + ':' + arr.constructor.name + ':' + a.getNormalized() + ':' + Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength).toString('base64');
      const hit = byKey.get(key);
      if (hit && hit !== a) { set(hit); shared++; } else if (!hit) byKey.set(key, a);
    }
  }
}
await doc.transform(prune({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.ANIMATION_SAMPLER, PropertyType.ANIMATION_CHANNEL], keepLeaves: true, keepAttributes: true, keepIndices: true }));
console.log(`weights to 8-bit on ${w8} primitives; animation channels dropped ${dropped}, rotation outputs to int16 ${rot16}, sampler accessors shared ${shared}`);
const after = { nodes: names(root.listNodes()), materials: names(root.listMaterials()), animations: names(root.listAnimations()), meshes: names(root.listMeshes()) };
for (const k of Object.keys(before)) if (before[k] !== after[k]) throw new Error(`quantize changed ${k}`);
await io.write(out, doc);
console.log(`quantized ${inp} (${fs.statSync(inp).size} B) -> ${out} (${fs.statSync(out).size} B); nodes/materials/animations/meshes unchanged`);
