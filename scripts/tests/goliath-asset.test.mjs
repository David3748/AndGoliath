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
  // normalized integers (int16 rotation keys, uint8/uint16 weights) read back as their [-1, 1] / [0, 1] values
  const norm=a.normalized?{5120:127,5121:255,5122:32767,5123:65535}[a.componentType]:1;
  for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)out.push(Math.max(-1,bytes[readers[a.componentType]](base+i*stride+k*width)/norm));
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

const rigJoints=['root','hips','spine','chest','neck','head','helmet','eyes','mouth',...['L','R'].flatMap(s=>['clavicle','upper_arm','forearm','hand','index1','index2','middle1','middle2','ring1','ring2','pinky1','pinky2','thumb1','thumb2','thigh','shin','foot','toe'].map(b=>`${b}_${s}`)),'spear',...['L','M','R'].flatMap(c=>[1,2,3,4].map(k=>`cape_${c}${k}`)),'kilt_F','kilt_B','kilt_L','kilt_R'];
test('animation sampling preserves the three-drawing stepped contract',()=>{
  for(const [name,clip] of clips){
    // Every joint of the original rig keeps a rotation track in every clip. Translation/scale tracks that hold the
    // node's rest value in every key of every clip are dropped by quantize_goliath.mjs: three.js leaves an
    // unanimated property at its node value, which is what those keys held, so the renderer can't tell.
    const rot=new Set(clip.channels.filter(c=>c.target.path==='rotation').map(c=>asset.nodes[c.target.node].name));
    for(const bone of rigJoints)assert.ok(rot.has(bone),`${name}: lost the rotation track of ${bone}`);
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

// HandOpen_L is HandOpen_R mirrored (goliath_performance.py mirror_hand). A copied mesh keeps the source's deform
// groups, so without clearing them every left-hand vertex exported as 50% right / 50% left, and the open left hand
// drew as a small detached hand between the wrists. Each open hand must bind only to its own side.
test('open hands bind only to their own side',()=>{
  for(const [mesh,own,other] of [['HandOpen_L','_L','_R'],['HandOpen_R','_R','_L']]){
    const node=asset.nodes.find(n=>n.name===mesh&&n.skin!==undefined);
    assert.ok(node,`missing skinned ${mesh}`);
    const joints=asset.skins[node.skin].joints.map(j=>asset.nodes[j].name);
    let verts=0,ownWeight=0;
    for(const primitive of asset.meshes[node.mesh].primitives){
      const sets=Object.keys(primitive.attributes).filter(k=>/^JOINTS_\d+$/.test(k));
      const count=asset.accessors[primitive.attributes.POSITION].count;verts+=count;
      for(const set of sets){
        const js=values(primitive.attributes[set]),ws=values(primitive.attributes[set.replace('JOINTS','WEIGHTS')]);
        for(let i=0;i<js.length;i++){
          if(ws[i]<=1/255)continue;
          const name=joints[js[i]];
          assert.ok(!name.endsWith(other),`${mesh}: vertex ${Math.floor(i/4)} weighs ${ws[i].toFixed(3)} on ${name}`);
          if(name.endsWith(own))ownWeight+=ws[i];
        }
      }
    }
    assert.ok(Math.abs(ownWeight-verts)<verts*.01,`${mesh}: own-side weight sums to ${ownWeight.toFixed(1)} over ${verts} vertices`);
  }
});

console.log(`Asset: ${(bytes.length/1e6).toFixed(2)} MB, ${clips.size} clips, ${asset.skins.length} skins.`);
