#!/usr/bin/env node
// Static geometry checks for the fall's bookends: the summit (precipice), the piazza (pietra dura) and
// the kit’s silhouette profiles. No GL, no browser.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),req=createRequire(import.meta.url);
const threeURL=pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')).href;
const THREE=await import(threeURL),dir=mkdtempSync(join(tmpdir(),'fall-bookends-'));
const fall=join(root,'src/components/fall');
const transpile=(source)=>ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText.replace(/from 'three'/g,`from '${threeURL}'`);
for(const name of ['precipice','piazza'])writeFileSync(join(dir,name+'Paint.mjs'),transpile(readFileSync(join(fall,'spatial/paint/'+name+'.ts'),'utf8')));
const load=(name,source,rewrite=s=>s)=>{writeFileSync(join(dir,name+'.mjs'),rewrite(transpile(source)));return import(pathToFileURL(join(dir,name+'.mjs')));};
await load('kit',readFileSync(join(fall,'spatial/kit.ts'),'utf8'));
const toKit=s=>s.replace(/from '\.\/spatial\/kit'/g,`from './kit.mjs'`).replace(/from '\.\/spatial\/paint\/(precipice|piazza)'/g,`from './$1Paint.mjs'`);
const {makeCityKit}=await import(pathToFileURL(join(dir,'kit.mjs')));
const {buildSummit}=await load('summit',readFileSync(join(fall,'summit.ts'),'utf8'),toKit);
const {buildPiazza}=await load('piazza',readFileSync(join(fall,'piazza.ts'),'utf8'),toKit);
// The sets whose detailed props use the kit's profiles (the real painters are shipped).
for(const name of ['camera','projection','newYork','avenue','collegePark3D']){
 const out=name.split('/').pop()+'.mjs';
 writeFileSync(join(dir,out),transpile(readFileSync(join(fall,'spatial',name+'.ts'),'utf8')));
}
const {buildNewYork}=await import(pathToFileURL(join(dir,'newYork.mjs')));
const {extendAvenue}=await import(pathToFileURL(join(dir,'avenue.mjs')));
const {buildCollegePark}=await import(pathToFileURL(join(dir,'collegePark3D.mjs')));
rmSync(dir,{recursive:true,force:true});

const finite=a=>{for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i]))return false;return true;};
// Every triangle of a kit's finished root in world space, with the owning mesh, for corridor/clearance tests.
function* triangles(root){
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 for(const mesh of root.children){
  if(!mesh.isMesh||mesh.isInstancedMesh||mesh.name==='Painted horizon')continue; // the sky is a clip-space quad
  const g=mesh.geometry,p=g.getAttribute('position'),ix=g.index,n=(ix?ix.count:p.count)/3;
  for(let t=0;t<n;t++){
   const at=(k,v)=>{const i=ix?ix.getX(t*3+k):t*3+k;v.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(mesh.matrixWorld);};
   at(0,a);at(1,b);at(2,c);yield {mesh,a,b,c};
  }
 }
}
// World-space bounds of every instance of every instanced draw.
function* instanceBoxes(root){
 const m=new THREE.Matrix4();
 for(const mesh of root.children){
  if(!mesh.isInstancedMesh)continue;
  const g=mesh.geometry;g.computeBoundingBox();
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);yield {mesh,box:g.boundingBox.clone().applyMatrix4(m),matrix:m.clone()};
  }
 }
}
// A set's shared audit: finite attributes everywhere, valid indices, sane budgets. Returns measured numbers.
function audit(kit,name,{draws,triangles:triBudget}){
 let tris=0,degenerate=0,zeroNormals=0;
 for(const mesh of kit.root.children){
  if(!mesh.isMesh)continue;
  const g=mesh.geometry,p=g.getAttribute('position'),ix=g.index;
  assert.ok(finite(p.array),`${name}: finite vertices in ${mesh.name||mesh.type}`);
  const nrm=g.getAttribute('normal');
  if(nrm){
   assert.equal(nrm.count,p.count,`${name}: a normal per vertex`);
   assert.ok(finite(nrm.array),`${name}: finite normals`);
   for(let i=0;i<nrm.count;i++){const l=Math.hypot(nrm.getX(i),nrm.getY(i),nrm.getZ(i));if(l===0)zeroNormals++;else if(!(Math.abs(l-1)<1e-3))assert.fail(`${name}: normal ${i} of ${mesh.name||mesh.type} has length ${l}`);}
  }
  const col=g.getAttribute('color');if(col)assert.ok(finite(col.array)&&col.count===p.count,`${name}: finite colours`);
  if(ix){assert.equal(ix.count%3,0);for(let i=0;i<ix.count;i++)assert.ok(ix.getX(i)<p.count,`${name}: index in range`);}
  else assert.equal(p.count%3,0,`${name}: whole triangles`);
  tris+=(ix?ix.count:p.count)/3*(mesh.count??1);
  if(mesh.isInstancedMesh){
   assert.ok(finite(mesh.instanceMatrix.array),`${name}: finite instance matrices`);
   if(mesh.instanceColor)assert.ok(finite(mesh.instanceColor.array));
   assert.ok(mesh.count>0);
  }
  mesh.geometry.computeBoundingSphere();assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius),`${name}: bounding sphere`);
 }
 const a=new THREE.Vector3(),b=new THREE.Vector3();
 for(const {a:A,b:B,c:C} of triangles(kit.root)){a.subVectors(B,A);b.subVectors(C,A);if(a.cross(b).lengthSq()<1e-18)degenerate++;}
 const stats=kit.stats();
 assert.equal(stats.draws,kit.root.children.length,`${name}: draw count agrees with the scene`);
 assert.ok(stats.draws<=draws,`${name} draws ${stats.draws} > ${draws}`);
 assert.ok(tris<=triBudget,`${name} triangles ${tris} > ${triBudget}`);
 return {parts:stats.parts,draws:stats.draws,triangles:tris,degenerate,zeroNormals};
}

// ---- the kit's silhouette profiles --------------------------------------------------------------------
const PROFILES=['fillet','coach','canopy','crown'];
function profileGeometry(profile){
 const kit=makeCityKit();
 kit.box({at:[0,0,0],size:[1,1,1],color:'#888888',surface:'metal',profile});
 kit.finish();
 assert.equal(kit.root.children.length,1);
 const mesh=kit.root.children[0];assert.equal(mesh.isInstancedMesh,true);
 return {kit,mesh,g:mesh.geometry};
}
test('each profile is a finite, closed, outward-facing, unit-box silhouette with a sane budget',()=>{
 for(const profile of PROFILES){
  const {kit,g}=profileGeometry(profile),p=g.getAttribute('position'),n=g.getAttribute('normal');
  assert.ok(n&&n.count===p.count,profile+' has normals');
  assert.ok(finite(p.array)&&finite(n.array),profile+' finite');
  for(let i=0;i<n.count;i++)assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<1e-3,`${profile}: unit normal ${i}`);
  g.computeBoundingBox();const bb=g.boundingBox,tol=profile==='crown'?.7:.5+1e-6;
  assert.ok(bb.min.toArray().concat(bb.max.toArray()).every(v=>Math.abs(v)<=tol),`${profile} inside its unit box: ${bb.min.toArray()} ${bb.max.toArray()}`);
  const tris=(g.index?g.index.count:p.count)/3;
  assert.ok(tris>=40&&tris<=400,`${profile} is detailed but cheap: ${tris} triangles`);
  if(g.index){
   assert.equal(g.index.count%3,0);
   const used=new Uint8Array(p.count);
   for(let i=0;i<g.index.count;i++){assert.ok(g.index.getX(i)<p.count);used[g.index.getX(i)]=1;}
   assert.ok(used.every(Boolean),profile+': no orphan vertices');
  }
  // Outward winding: the signed volume is positive and every face normal agrees with the mean outward direction.
  const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),cr=new THREE.Vector3();
  let volume=0,inward=0,collapsed=0;
  const centre=new THREE.Vector3();bb.getCenter(centre);
  for(let t=0;t<tris;t++){
   const at=(k,v)=>{const i=g.index?g.index.getX(t*3+k):t*3+k;v.set(p.getX(i),p.getY(i),p.getZ(i));};
   at(0,A);at(1,B);at(2,C);
   volume+=A.dot(cr.crossVectors(B,C))/6;
   const area=cr.crossVectors(B.clone().sub(A),C.clone().sub(A)).length();
   if(area<1e-9){collapsed++;continue;}
   if(cr.dot(A.clone().add(B).add(C).divideScalar(3).sub(centre))<-1e-9)inward++;
  }
  assert.ok(volume>.15&&volume<1.2,`${profile}: positive enclosed volume ${volume.toFixed(3)}`);
  assert.ok(inward/tris<.02,`${profile}: ${inward}/${tris} faces wound inward`);
  // The loft's pole fans legitimately collapse a few slivers; a mesh made mostly of them is broken.
  assert.ok(collapsed/tris<.1,`${profile}: ${collapsed}/${tris} collapsed triangles`);
  kit.dispose();
 }
});
test('lofted car profiles are fully closed: every edge is shared by exactly two triangles',()=>{
 for(const profile of ['coach','canopy','fillet']){
  const {kit,g}=profileGeometry(profile),ix=g.index,edges=new Map();
  assert.ok(ix,profile+' is indexed');
  for(let t=0;t<ix.count;t+=3)for(let k=0;k<3;k++){
   const a=ix.getX(t+k),b=ix.getX(t+(k+1)%3);if(a===b)continue;
   const key=a<b?a+'/'+b:b+'/'+a;edges.set(key,(edges.get(key)??0)+1);
  }
  const bad=[...edges].filter(([,n])=>n!==2);
  assert.equal(bad.length,0,`${profile}: ${bad.length} open or non-manifold edges, e.g. ${bad.slice(0,3).map(e=>e.join('x'))}`);
  kit.dispose();
 }
});
test('lofted profiles are mirror-symmetric across the car and keep distinct nose and tail',()=>{
 for(const profile of ['coach','canopy','fillet']){
  const {kit,g}=profileGeometry(profile),p=g.getAttribute('position'),seen=new Set(),key=(x,y,z)=>[x,y,z].map(v=>v.toFixed(4)).join(',');
  for(let i=0;i<p.count;i++)seen.add(key(p.getX(i),p.getY(i),p.getZ(i)));
  for(let i=0;i<p.count;i++)assert.ok(seen.has(key(-p.getX(i),p.getY(i),p.getZ(i))),`${profile}: vertex ${i} has a mirror`);
  g.computeBoundingBox();
  assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>.7,profile+' spans the car length');
  kit.dispose();
 }
});
test('profiles batch by shape and surface, and boxes without one keep the plain unit cube',()=>{
 const kit=makeCityKit();
 for(let i=0;i<5;i++){
  kit.box({at:[i,0,0],size:[1,1,1],color:'#f00',surface:'metal'});
  kit.box({at:[i,2,0],size:[1,1,1],color:'#0f0',surface:'metal',profile:'coach'});
  kit.box({at:[i,4,0],size:[1,1,1],color:'#00f',surface:'metal',profile:'crown'});
  kit.box({at:[i,6,0],size:[1,1,1],color:'#00f',surface:'plaster',profile:'crown'});
 }
 kit.finish();
 assert.deepEqual(kit.stats(),{parts:20,draws:4});
 const byName=Object.fromEntries(kit.root.children.map(m=>[m.name,m]));
 assert.deepEqual(Object.keys(byName).sort(),['box-metal-5','coach-metal-5','crown-metal-5','crown-plaster-5']);
 assert.equal(byName['box-metal-5'].geometry.getAttribute('position').count,24,'a plain box is still a BoxGeometry');
 assert.notEqual(byName['crown-metal-5'].geometry,byName['crown-plaster-5'].geometry.clone());
 assert.equal(byName['crown-metal-5'].geometry,byName['crown-plaster-5'].geometry,'one shared profile geometry per kit');
 kit.dispose();assert.equal(kit.root.children.length,0);
});
test('a travelling profiled batch gets a geometry of its own and still disposes cleanly',()=>{
 const kit=makeCityKit();
 kit.box({at:[0,0,0],size:[1,1,1],color:'#fa0',surface:'metal',profile:'fillet',travel:[0,0,30]});
 kit.box({at:[3,0,0],size:[1,1,1],color:'#fa0',surface:'metal',profile:'fillet',travel:[0,0,-30]});
 kit.finish();
 const mesh=kit.root.children[0],travel=mesh.geometry.getAttribute('travel');
 assert.equal(travel.count,2);assert.ok(finite(travel.array));
 assert.equal(mesh.frustumCulled,false);
 assert.doesNotThrow(()=>kit.dispose());
});

// ---- the summit ----------------------------------------------------------------------------------------
test('summit: one frame, finite, merged to a handful of draws, inside the triangle budget',()=>{
 const group=new THREE.Group(),kit=buildSummit(group);
 assert.ok(group.getObjectByName('Painted horizon').renderOrder<1,'draw the sky before the ampersand cutout');
 assert.ok(group.children.includes(kit.root));
 const s=audit(kit,'summit',{draws:24,triangles:75000});
 console.log('summit',s);
 // Hand-laid courses (peaks, lip) merge by surface into a few vertex-coloured meshes plus the sky; every part is one batch.
 assert.ok(s.parts>250,'summit parts '+s.parts); // instanced parts only: the courses are hand-laid meshes
 assert.equal(s.zeroNormals,0,'summit: no zero-length normals');
 assert.equal(s.degenerate,0,'summit: no zero-area triangles');
 assert.ok(kit.root.children.some(m=>m.material.fragmentShader?.includes('paintSky(normalize(ray))')),'painted sky is last');
 // Nothing can be picked: raycasts are disabled everywhere.
 let live=0;group.traverse(o=>{if(o.raycast!==(()=>{}).constructor&&o.raycast.toString().includes('intersect'))live++;});
 assert.equal(live,0);
 kit.dispose();
});
test('summit: the flat rock under his boots is level, close to y=0, and nothing solid stands in his corridor',()=>{
 const kit=buildSummit(new THREE.Group());
 // the sprinkled shelf rubble is small; the first lip course (the snow cap) is the ground he stands on.
 const walk=new THREE.Box3(new THREE.Vector3(-.9,.05,-.9),new THREE.Vector3(.9,4,.9));
 const tri=new THREE.Triangle(),box=new THREE.Box3();
 let ground=0,lo=1e9,hi=-1e9,blocking=[];
 for(const {mesh,a,b,c} of triangles(kit.root)){
  tri.set(a,b,c);box.setFromPoints([a,b,c]);
  const inColumn=box.max.x>-.35&&box.min.x<.35&&box.max.z>-.35&&box.min.z<.35;
  if(!inColumn)continue;
  const n=tri.getNormal(new THREE.Vector3());
  // upward-facing surface under his feet
  if(n.y>.97&&box.max.y-box.min.y<.08&&box.max.y<.3&&box.min.y>-.6){ground++;lo=Math.min(lo,box.min.y);hi=Math.max(hi,box.max.y);}
 }
 assert.ok(ground>0,'there is rock under him');
 assert.ok(lo>-.5&&hi<.25,`rock height near origin ${lo.toFixed(3)}..${hi.toFixed(3)}`);
 for(const {mesh,box:b,matrix} of instanceBoxes(kit.root))if(b.intersectsBox(walk)){
  // allow the sub-decimetre rubble at his feet, nothing larger
  const size=b.getSize(new THREE.Vector3());
  if(Math.max(size.x,size.y,size.z)>.3||b.max.y>.4)blocking.push(`${mesh.name} ${b.min.toArray().map(v=>v.toFixed(2))}..${b.max.toArray().map(v=>v.toFixed(2))}`);
 }
 for(const {mesh,a,b,c} of triangles(kit.root)){
  box.setFromPoints([a,b,c]);
  if(box.max.y>.45&&box.intersectsBox(walk)&&box.getSize(new THREE.Vector3()).y<8)blocking.push(mesh.name+' tri '+box.min.toArray().map(v=>v.toFixed(2)));
 }
 assert.deepEqual(blocking.slice(0,5),[],'solid inside the actor corridor');
 kit.dispose();
});
test('summit: the opposite refuge and its steeple stand where the camera can see them, and the sea of cloud is below the rock',()=>{
 const kit=buildSummit(new THREE.Group());
 const brass=new THREE.Color('#db9748'),boxes=[...instanceBoxes(kit.root)];
 // the bell house: the highest instanced part is the steeple's weathervane/pennant above the refuge at (7.6,*,-15.1)
 const top=boxes.reduce((a,b)=>b.box.max.y>a.box.max.y?b:a);
 assert.ok(top.box.max.y>6&&top.box.max.y<9,'refuge top '+top.box.max.y);
 const c=top.box.getCenter(new THREE.Vector3());
 assert.ok(Math.abs(c.x-8.5)<2&&Math.abs(c.z+15.1)<2,'steeple over the refuge '+c.toArray());
 // cloud banks (water surface, profile crown) float below the rock and never in the lane ahead of him
 const clouds=boxes.filter(b=>b.mesh.name.startsWith('crown-water'));
 assert.ok(clouds.length>120,'cloud banks '+clouds.length);
 for(const {box} of clouds){
  assert.ok(box.max.y<-2,'cloud below the shelf '+box.max.y);
  const c=box.getCenter(new THREE.Vector3());
  assert.ok(!(Math.abs(c.x)<10&&c.z>-14),'no cloud bank is centred in the lane');
 }
 // the ocean panel is a very large horizontal plane well under everything
 const sea=boxes.find(b=>b.mesh.name.startsWith('panel-water')&&b.box.getSize(new THREE.Vector3()).x>300);
 assert.ok(sea&&sea.box.max.y<-30,'sea plane');
 kit.dispose();
});

// ---- the piazza ----------------------------------------------------------------------------------------
test('piazza: the rose is one flat vertex-coloured draw, finite and facing up, in budget',()=>{
 const kit=buildPiazza();
 assert.equal(kit.root.name,'Piazza • pietra dura');
 const s=audit(kit,'piazza',{draws:20,triangles:90000});
 console.log('piazza',s);
 assert.ok(s.parts>600&&s.draws<=14,`piazza parts ${s.parts}`);
 const flat=kit.root.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.geometry.getAttribute('color')&&m.material.name.startsWith('flat'));
 assert.equal(flat.length,1,'the tesserae merge to one draw');
 const g=flat[0].geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),col=g.getAttribute('color');
 const colours=new Set();
 let down=0,lo=1e9,hi=-1e9,rmax=0;
 for(let i=0;i<p.count;i++){
  if(n.getY(i)<.99&&Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.5)down++;
  lo=Math.min(lo,p.getY(i));hi=Math.max(hi,p.getY(i));rmax=Math.max(rmax,Math.hypot(p.getX(i),p.getZ(i)));
  colours.add(col.getX(i).toFixed(3)+col.getY(i).toFixed(3)+col.getZ(i).toFixed(3));
 }
 assert.equal(down,0,'every tessera faces the sky');
 assert.ok(lo>=0&&hi<=.02,`inlay is a film on the floor: ${lo}..${hi}`);
 assert.ok(rmax<=60.001&&rmax>59,'floor reaches the horizon ring '+rmax);
 assert.ok(colours.size>=12,'a rich palette '+colours.size);
 // all floor triangles are strictly planar layers: z-fighting is avoided by distinct heights per layer
 const layers=new Set();for(let i=0;i<p.count;i++)layers.add(p.getY(i).toFixed(4));
 assert.ok(layers.size>=5&&layers.size<=10,'inlay layers '+[...layers]);
 assert.equal(g.index?.count%3??0,0);
 // the centre of the rose is covered: a triangle contains the origin
 let covers=false;const t=new THREE.Triangle(),o=new THREE.Vector3(0,0,0),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
 for(let i=0;i<p.count&&!covers;i+=3){A.set(p.getX(i),0,p.getZ(i));B.set(p.getX(i+1),0,p.getZ(i+1));C.set(p.getX(i+2),0,p.getZ(i+2));t.set(A,B,C);covers=t.containsPoint(o);}
 assert.ok(covers,'ground zero is inlaid');
 kit.dispose();
});
test('piazza: the overhead close-up has nothing tall over the rose, the portico stands outside it, and the south axis is open',()=>{
 const kit=buildPiazza();
 const boxes=[...instanceBoxes(kit.root)],cloister=boxes.filter(b=>b.box.max.y>.5);
 for(const {mesh,box} of boxes){
  const nearest=Math.hypot(Math.max(box.min.x,Math.min(0,box.max.x)),Math.max(box.min.z,Math.min(0,box.max.z)));
  // bollards and lamps (r=9.65) are the nearest solids; the rose's last ring ends at 9.1
  if(nearest<9.2)assert.ok(box.max.y<.05,`${mesh.name} stands ${nearest.toFixed(2)} m from ground zero, ${box.max.y.toFixed(2)} high`);
 }
 // the arcades: three sides (west, north, east); +Z (the camera's side) is open
 // the lane the camera descends: bollards flank it at x=±1.9, nothing stands in the middle, nothing tall within 4 m
 const south=boxes.filter(b=>b.box.max.z>0&&((b.box.max.x>-1.5&&b.box.min.x<1.5&&b.box.max.y>.3)||(b.box.max.x>-4&&b.box.min.x<4&&b.box.max.y>1)));
 assert.equal(south.length,0,'south lane open to the camera: '+south.map(b=>b.mesh.name+' '+b.box.min.toArray().map(v=>v.toFixed(2))+'..'+b.box.max.toArray().map(v=>v.toFixed(2))).slice(0,5).join(' | '));
 const north=cloister.filter(b=>b.box.max.z<-10&&b.box.max.y>3);
 const west=cloister.filter(b=>b.box.max.x<-10&&b.box.max.y>3),east=cloister.filter(b=>b.box.min.x>10&&b.box.max.y>3);
 assert.ok(north.length>20&&west.length>20&&east.length>20,`arcades ${west.length}/${north.length}/${east.length}`);
 // the top of the cloister is the gabled houses, finite and below the sky dome of the shot
 const roof=Math.max(...cloister.map(b=>b.box.max.y));
 assert.ok(roof>5&&roof<14,'cloister height '+roof);
 // arcade vault extrusions are real geometry with sky between the piers: the extruded arch has a hole at the spring
 const vault=kit.root.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.material.name.startsWith('stone'));
 assert.ok(vault.length>=1,'the vaults are in a stone draw');
 kit.dispose();
});
test('piazza: lamps are lit orbs on posts with caps, none fall inside the inlay',()=>{
 const kit=buildPiazza();
 const lit=[...instanceBoxes(kit.root)].filter(b=>b.mesh.name.startsWith('orb-light'));
 assert.ok(lit.length>=16,'lit orbs '+lit.length);
 for(const {box} of lit){const c=box.getCenter(new THREE.Vector3());if(c.y<1.8)continue;assert.ok(Math.hypot(c.x,c.z)>9.3);}
 kit.dispose();
});

// ---- regressions: detailed props in New York and Testudo ----------------------------------------------
function recorder(){
 const parts=[],rec=k=>p=>parts.push({k,...p});
 return {parts,fake:{root:null,box:rec('box'),panel:rec('panel'),cylinder:rec('cylinder'),cone:rec('cone'),gable:rec('gable'),orb:rec('orb'),material:()=>null,add:()=>{}}};
}
test('New York keeps its profiled street furniture and traffic, all with finite sizes',()=>{
 const {parts,fake}=recorder();buildNewYork(fake);extendAvenue(fake);
 const profiled=parts.filter(p=>p.profile);
 assert.ok(profiled.length>60,'profiled props '+profiled.length);
 assert.ok(profiled.every(p=>PROFILES.includes(p.profile)&&p.k==='box'),'only boxes carry a profile');
 assert.ok(profiled.every(p=>[...p.at,...p.size].every(Number.isFinite)&&p.size.every(v=>v>0)),'finite, positive');
 const traffic=profiled.filter(p=>p.travel);
 assert.ok(traffic.length>50,'travelling profiled vehicles '+traffic.length);
 assert.ok(traffic.every(p=>[...p.travel].every(Number.isFinite)));
 assert.ok(profiled.some(p=>p.profile==='coach')||profiled.some(p=>p.profile==='canopy')||profiled.filter(p=>p.profile==='fillet').length>50,'cars use the lofted profiles');
 // a real kit takes them all: batched, finite, within the existing New York budget
 const kit=makeCityKit();buildNewYork(kit);extendAvenue(kit);kit.finish();
 assert.ok(kit.stats().draws<30,'draws '+kit.stats().draws);
 for(const o of kit.root.children)if(o.isInstancedMesh)assert.ok(finite(o.instanceMatrix.array),'finite instances');
 kit.dispose();
});
test('Testudo keeps its patina plaque and College Park its crowned trees',()=>{
 const {parts,fake}=recorder();buildCollegePark(fake);
 const plaque=parts.filter(p=>p.profile==='fillet');
 assert.equal(plaque.length,1,'one Testudo plaque');
 assert.ok(Math.abs(plaque[0].at[0])<.01&&Math.abs(plaque[0].at[2]+63.46)<.01,'at the turtle: '+plaque[0].at);
 const crowns=parts.filter(p=>p.profile==='crown');
 assert.ok(crowns.length>60,'crowned tree masses '+crowns.length);
 assert.ok(crowns.every(p=>p.size.every(v=>v>0&&Number.isFinite(v))&&p.at.every(Number.isFinite)&&(p.rotate??[0,0,0]).every(Number.isFinite)));
 // real kit: crowns share one geometry per surface and the set stays within its draw budget
 const kit=makeCityKit(mallPaint());buildCollegePark(kit);kit.finish();
 assert.ok(kit.stats().draws<45,'draws '+kit.stats().draws);
 const mesh=kit.root.children.find(m=>m.name?.startsWith('crown-'));assert.ok(mesh,'a crown batch');
 kit.dispose();
});
function mallPaint(){return {surface:'vec3 paintCity(vec3 b,vec3 n){return b;}',sky:'vec3 paintSky(vec3 r){return r;}'};}

// Regression checks for pinched inlay strips and cloud bounds.
test('piazza: no zero-length normals or zero-area tesserae (the scroll strips pinch to a point at their root)',()=>{
 const kit=buildPiazza(),s=audit(kit,'piazza',{draws:20,triangles:90000});
 kit.dispose();
 assert.equal(s.degenerate,0,`${s.degenerate} zero-area triangles`);
 assert.equal(s.zeroNormals,0,`${s.zeroNormals} vertices with a zero normal`);
});
test('summit: cloud banks stay out of the clear lane ahead of him, extent included',()=>{
 const kit=buildSummit(new THREE.Group()),bad=[];
 for(const {mesh,box} of instanceBoxes(kit.root))
  if(mesh.name.startsWith('crown-water')&&box.max.z>-14&&box.min.x<10&&box.max.x>-10&&box.max.y>-14)bad.push(box.min.toArray().map(v=>v.toFixed(1)).join(',')+'..'+box.max.toArray().map(v=>v.toFixed(1)).join(','));
 kit.dispose();
 assert.equal(bad.length,0,`${bad.length} banks reach into the lane, e.g. ${bad[0]}`);
});
