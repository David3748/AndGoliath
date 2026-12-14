#!/usr/bin/env node
// Streaming behaviour of the spatial world (src/components/fall/spatial/world.ts), headless: the real
// world.ts is transpiled and run against stand-ins for the city modules, the kit and the page's scene
// table, so no browser, GL context or build is needed.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve,basename} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),req=createRequire(import.meta.url);
const threeURL=pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')).href;
const THREE=await import(threeURL),dir=mkdtempSync(join(tmpdir(),'city-stream-'));
const worldSource=readFileSync(join(root,'src/components/fall/spatial/world.ts'),'utf8');

// ---- page globals the module touches ----
const stub=globalThis.__cityStub={kits:0,builds:[],throwFor:new Set(),draws:[],realCity:'pending'};
const fakeContext=()=>({clearRect:(...a)=>stub.draws.push(['clear',...a]),drawImage:(...a)=>stub.draws.push(['draw',a[1],a[2]]),setTransform(){}});
globalThis.document={createElement:()=>({width:300,height:150,getContext:fakeContext})};
globalThis.window={innerWidth:1440};

// ---- stand-ins, written beside the transpiled world ----
const write=(name,source)=>writeFileSync(join(dir,name+'.mjs'),source);
const mod=(builder)=>`export const ${builder}=(kit)=>{globalThis.__cityStub.builds.push('${builder}');if(globalThis.__cityStub.throwFor.has('${builder}'))throw new Error('boom ${builder}');return {name:'${builder}',fall:[0,60],walk:{y:0,z:-50,left:-40,right:40,stops:[]}};};`;
write('kit',`import * as THREE from '${threeURL}';
export const makeCityKit=()=>{globalThis.__cityStub.kits++;
 const root=new THREE.Group(),shared={},opacity={value:1},progress={value:0};let parts=0;
 return {root,opacity,progress,shared,finish(){root.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial()));},
  light(){},add(o){root.add(o);},dispose(){root.clear();},stats:()=>({parts,draws:root.children.length}),material(){},box(){parts++;}};};`);
write('relief',`import * as THREE from '${threeURL}';export const fifthRelief=()=>new THREE.Mesh();`);
write('textile',`export const dressCorner=()=>{};`);
write('avenue',`import * as THREE from '${threeURL}';export const eveningSky=()=>new THREE.Object3D();export const extendAvenue=()=>{};`);
write('newYork',mod('buildNewYork'));
write('copenhagen',mod('buildCopenhagen'));write('collegePark3D',mod('buildCollegePark'));
write('london',mod('buildLondon'));write('florence3D',mod('buildFlorence'));
for(const p of ['nyhavn','mall','thames','arno'])write(p,`export const surface='s',sky='k';`);
write('realCity',`import * as THREE from '${threeURL}';
export const REAL_CITY_URL='a',REAL_CITY_RING_URL='b';
export const fetchRealCity=()=>globalThis.__cityStub.realCity==='reject'?Promise.reject(new Error('offline')):new Promise(()=>{});
export const realCityMesh=()=>new THREE.Mesh();`);
write('story',`export const SCENES=[{city:'New York',mood:'dusk'},{city:'London',mood:'night'},{city:'Florence',mood:'dawn'},{city:'Copenhagen',mood:'day'}];`);
write('fallScenes',`import {SCENES} from './story.mjs';
export const SCENE_START=[0,.25,.5,.75,1];
export const sceneAt=fp=>{for(let i=0;i<SCENES.length;i++)if(fp<SCENE_START[i+1])return i;return SCENES.length-1;};
export const spatialEdges=(si,ready)=>[si>0&&ready(si-1)?.04:0,si<SCENES.length-1?.1:0];`);
write('colorScript',`export const colorScript=()=>({sky:['#000','#111','#222']});`);
const js=ts.transpileModule(worldSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
 .replace(/(from\s+|import\()'([^']+)'/g,(all,pre,spec)=>spec==='three'?`${pre}'${threeURL}'`:!spec.startsWith('.')?all:`${pre}'./${basename(spec)}.mjs'`);
write('world',js);
const world=await import(pathToFileURL(join(dir,'world.mjs')));
const settle=()=>new Promise(r=>setTimeout(r,5));
const look={key:new THREE.Vector3(0,1,0),keyColor:new THREE.Color(),shade:new THREE.Color(),rimColor:new THREE.Color()};
const reset=()=>{stub.kits=0;stub.builds.length=0;stub.throwFor.clear();stub.draws.length=0;stub.realCity='pending';};

test('a city is drawable only once its set is built, and the build bumps the page version',async()=>{
 reset();
 const w=world.makeSpatialWorld();
 assert.equal(world.spatialReady(0),false,'New York is imported but not built yet');
 const v=world.spatialVersion();
 w.warm(.1);                       // inside the New York chapter
 assert.equal(world.spatialReady(0),true);
 assert.ok(world.spatialVersion()>v,'plate and world are told to redraw');
 assert.equal(stub.kits,1);
 w.warm(.1);w.warm(.1);
 assert.equal(stub.kits,1,'a built set is not built again');
 w.dispose();
 assert.equal(world.spatialReady(0),false,'disposing forgets the set');
});

test('at most one set is built per frame when several cities have arrived together',async()=>{
 reset();
 const a=world.makeSpatialWorld();
 a.warm(.24);await settle();       // imports London, builds New York
 a.warm(.24);                      // builds London
 assert.deepEqual(stub.builds,['buildNewYork','buildLondon']);
 a.dispose();
 reset();
 const b=world.makeSpatialWorld();  // both modules are already imported: two builds are due
 b.warm(.24);
 assert.equal(stub.kits,1,'first frame builds one');
 b.warm(.24);
 assert.equal(stub.kits,2,'next frame builds the other');
 b.dispose();
});

test('a set that throws keeps its plate, is not retried every frame, and does not break the loop',async()=>{
 reset();
 stub.throwFor.add('buildLondon');
 const w=world.makeSpatialWorld();
 const warn=console.warn;let warned=0;console.warn=()=>{warned++;};
 try{
  w.warm(.3);await settle();w.warm(.3);w.warm(.3);w.warm(.3);
 }finally{console.warn=warn;}
 assert.equal(world.spatialReady(1),false);
 assert.equal(stub.builds.filter(n=>n==='buildLondon').length,1,'tried once');
 assert.equal(warned,1);
 w.dispose();
});

test('the active chapter is composed once and its static matrices are frozen',async()=>{
 reset();
 const w=world.makeSpatialWorld();w.warm(.1);
 const scene=new THREE.Scene();scene.add(w.root);
 w.update(.1,new THREE.Vector3(1,2,3),look);
 const kitRoot=w.root.children.find(o=>o.name==='New York / 3D');
 assert.ok(kitRoot&&kitRoot.visible);
 assert.ok(kitRoot.children.length>0&&kitRoot.children.every(o=>o.matrixAutoUpdate===false),'children frozen');
 assert.equal(kitRoot.matrixAutoUpdate,true,'the root still moves');
 w.dispose();
});

test('placing David is unchanged: his capture is the sprite\'s image, and no vector is allocated',async()=>{
 reset();
 const w=world.makeSpatialWorld();w.warm(.1);
 const camera=new THREE.PerspectiveCamera(50,1,.1,2000);camera.position.set(0,0,10);camera.lookAt(0,0,-100);camera.updateMatrixWorld(true);
 w.update(.1,new THREE.Vector3(0,0,0),look);
 const sprite=w.root.children.find(o=>o.isSprite);
 const image={width:600,height:400};
 w.placeDavid({image,rect:{x:300,y:300,width:300,height:200},foot:{x:400,y:500},si:0},camera,800,800);
 assert.equal(sprite.visible,true);
 assert.equal(sprite.material.map.image,image);
 const clone=THREE.Vector3.prototype.clone;let clones=0;
 THREE.Vector3.prototype.clone=function(){clones++;return clone.call(this);};
 try{w.placeDavid({image,rect:{x:300,y:300,width:300,height:200},foot:{x:410,y:500},si:0},camera,800,800);}finally{THREE.Vector3.prototype.clone=clone;}
 assert.equal(clones,0);
 w.placeDavid(null,camera,800,800);
 assert.equal(sprite.visible,false);
 w.dispose();
});

test('an import finishing bumps the page version, so an idle page redraws',async()=>{
 reset();
 const w=world.makeSpatialWorld();
 const v=world.spatialVersion();
 w.warm(.24);await settle();       // London starts importing at .19 and arrives
 assert.ok(world.spatialVersion()>v);
 w.dispose();
});

test('compile() warms the billboard, then each built set once, against the whole scene',async()=>{
 reset();
 const w=world.makeSpatialWorld();w.warm(.1);
 const scene=new THREE.Scene();scene.add(w.root);
 const calls=[];
 const renderer={compileAsync:(object,camera,target)=>{calls.push([object,target]);return Promise.resolve();}};
 const camera=new THREE.PerspectiveCamera();
 w.compile(renderer,camera);w.compile(renderer,camera);w.compile(renderer,camera);w.compile(renderer,camera);
 assert.equal(calls.length,2,'sprite once, New York once, nothing after');
 assert.ok(calls[0][0].isSprite);
 assert.equal(calls[1][0].name,'New York / 3D');
 assert.ok(calls.every(c=>c[1]===scene),'lights and render state come from the scene that will draw it');
 w.dispose();
});

test('the real Midtown failing to arrive rebuilds the hand-built set at once, without a plate frame',async()=>{
 reset();stub.realCity='reject';
 const w=world.makeSpatialWorld();
 w.warm(.1);                       // builds the real-massing set; its fetch will fail
 w.update(.1,new THREE.Vector3(),look);
 assert.equal(stub.kits,1);
 await settle();await settle();
 assert.equal(stub.kits,2,'rebuilt as the hand-built set');
 assert.equal(world.spatialReady(0),true,'never stopped being drawable');
 w.dispose();
});

test('per-frame paths avoid avoidable allocations',()=>{
 const body=worldSource;
 assert.doesNotMatch(body,/at\.clone\(\)/,'placeDavid reuses a scratch vector');
 assert.doesNotMatch(body,/SCENES\.forEach/,'chapter scans are loops, not closures');
});

test.after(()=>rmSync(dir,{recursive:true,force:true}));
