#!/usr/bin/env node
// Binary asset contract checks, independent of the browser and Blender install.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const bytes = readFileSync(resolve(root, 'public/models/goliath-performance.glb'));
assert.equal(bytes.readUInt32LE(0), 0x46546c67, 'glTF magic');
assert.equal(bytes.readUInt32LE(4), 2, 'glTF 2');
assert.equal(bytes.readUInt32LE(8), bytes.length, 'complete GLB');
const jsonLength = bytes.readUInt32LE(12);
const asset = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binStart = 20 + jsonLength + 8;
const widths = {5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const sizes = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const readers = {5120:'readInt8',5121:'readUInt8',5122:'readInt16LE',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'};
function values(index) {
  const a=asset.accessors[index],v=asset.bufferViews[a.bufferView],n=sizes[a.type],width=widths[a.componentType];
  const stride=v.byteStride??n*width,base=binStart+(v.byteOffset??0)+(a.byteOffset??0),out=[];
  for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)out.push(bytes[readers[a.componentType]](base+i*stride+k*width));
  return out;
}
const toon = readFileSync(resolve(root, 'src/components/fall/goliathToon.ts'),'utf8');
const clipDeclaration = toon.match(/GOLIATH_CLIPS[^=]*=\s*\[([^\]]+)\]/)[1];
const expected = [...clipDeclaration.matchAll(/'([^']+)'/g)].map(x=>x[1]);
const clips = new Map(asset.animations.map(a=>[a.name,a]));

test('performance asset stays within the mobile payload budget, without raster images',()=>{
  assert.ok(bytes.length < 5*1024*1024, `model grew to ${(bytes.length/1e6).toFixed(2)} MB`);
  assert.equal((asset.images??[]).length,0,'all surface work is geometry/vertex pigment, no image texture dependency');
  assert.ok(asset.extensionsRequired.includes('KHR_mesh_quantization'));
});

test('every clip requested by the renderer exists',()=>{
  for(const name of expected)assert.ok(clips.has(name),`missing ${name}`);
  for(const name of ['root','head','neck','chest','hand_R','hand_L'])assert.ok(asset.nodes.some(n=>n.name===name),`missing bone ${name}`);
});

test('animation sampling preserves the three-drawing stepped contract',()=>{
  for(const [name,clip] of clips){
    assert.ok(clip.channels.length>=186,`${name}: lost required bone tracks`);
    for(const sampler of clip.samplers){
      const times=values(sampler.input);
      assert.ok(times[0]===0,`${name} does not start at zero`);
      assert.ok(Math.abs(times.at(-1)-.375)<1e-6,`${name}: wrong loop duration`);
      assert.equal(sampler.interpolation,'STEP',`${name}: animation was silently resampled`);
      assert.ok(times.every((t,i)=>Number.isFinite(t)&&(i===0||t>times[i-1])),`${name}: invalid key times`);
    }
    for(const channel of clip.channels){
      if(channel.target.path!=='rotation')continue;
      const qs=values(clip.samplers[channel.sampler].output);
      for(let i=0;i<qs.length;i+=4)assert.ok(Math.abs(Math.hypot(...qs.slice(i,i+4))-1)<.001,`${name}: non-unit bone quaternion`);
    }
  }
});

test('skinned primitives preserve AO/lining flags and valid joint indices',()=>{
  for(const node of asset.nodes){
    if(node.skin===undefined||node.mesh===undefined)continue;
    const skin=asset.skins[node.skin];assert.ok(skin.joints.length>=62,'original rig joints were removed');
    for(const primitive of asset.meshes[node.mesh].primitives){
      const a=primitive.attributes;
      assert.ok(a.POSITION!==undefined&&a.NORMAL!==undefined,`${node.name}: missing geometry`);
      assert.ok(a.COLOR_0!==undefined,`${node.name}: lost AO/tint/lining`);
      assert.ok(a.JOINTS_0!==undefined&&a.WEIGHTS_0!==undefined,`${node.name}: lost skin`);
      for(const joint of values(a.JOINTS_0))assert.ok(joint>=0&&joint<skin.joints.length,`${node.name}: invalid joint ${joint}`);
      if(a.COLOR_1!==undefined)assert.equal(asset.accessors[a.COLOR_1].count,asset.accessors[a.POSITION].count,'paint masks must travel with the vertices');
    }
  }
});

test('rigged ink is a distinct material and drawable mesh',()=>{
  assert.ok(asset.materials.some(m=>m.name==='ink'));
  assert.ok(asset.meshes.some(m=>m.name==='InkLines'));
});

console.log(`Asset: ${(bytes.length/1e6).toFixed(2)} MB, ${clips.size} clips, ${asset.skins.length} skins.`);
