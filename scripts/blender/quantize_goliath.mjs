// Quantize a Goliath GLB to the original's vertex precision (KHR_mesh_quantization), nothing else:
// no weld, no simplify, no dedup, no prune of named nodes/materials/animations, animation keys untouched.
//   POSITION int16 (14 bits), NORMAL int8, COLOR_0 uint8, WEIGHTS_0 uint8 (renormalized), JOINTS as-is
// Not part of the site build. Needs @gltf-transform/core, /extensions, /functions 4.5.x installed somewhere
// outside the project; point GLTF_TRANSFORM_DIR at the folder holding that node_modules:
//   GLTF_TRANSFORM_DIR=/path/to/gt node scripts/blender/quantize_goliath.mjs in.glb out.glb [--weights16]
// Use --weights16 for the performance rig: 8-bit weights displaced the open palm by 12 mm.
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
const after = { nodes: names(root.listNodes()), materials: names(root.listMaterials()), animations: names(root.listAnimations()), meshes: names(root.listMeshes()) };
for (const k of Object.keys(before)) if (before[k] !== after[k]) throw new Error(`quantize changed ${k}`);
await io.write(out, doc);
console.log(`quantized ${inp} (${fs.statSync(inp).size} B) -> ${out} (${fs.statSync(out).size} B); nodes/materials/animations/meshes unchanged`);
