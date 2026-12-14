#!/usr/bin/env node
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),req=createRequire(import.meta.url);
const threeURL=pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')).href;
const THREE=await import(threeURL),dir=mkdtempSync(join(tmpdir(),'spatial-187e37-'));
for(const name of ['camera','projection','kit','newYork','avenue','relief','copenhagen','paint/nyhavn','collegePark3D','paint/mall','london','paint/thames','florence3D','paint/arno','../direction']){
 const source=readFileSync(join(root,'src/components/fall/spatial',name+'.ts'),'utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText.replace(/from 'three'/g,`from '${threeURL}'`);
 writeFileSync(join(dir,name.split('/').pop()+'.mjs'),js);
}
const {makeSpatialFraming,spatialLens}=await import(pathToFileURL(join(dir,'camera.mjs')));
const {projectLine,unprojectLine}=await import(pathToFileURL(join(dir,'projection.mjs')));
const {makeCityKit}=await import(pathToFileURL(join(dir,'kit.mjs')));
const {buildNewYork}=await import(pathToFileURL(join(dir,'newYork.mjs')));
const {extendAvenue}=await import(pathToFileURL(join(dir,'avenue.mjs')));
const {fifthRelief}=await import(pathToFileURL(join(dir,'relief.mjs')));
const {buildCopenhagen,copenhagenStats}=await import(pathToFileURL(join(dir,'copenhagen.mjs')));
const nyhavn=await import(pathToFileURL(join(dir,'nyhavn.mjs')));
const {buildCollegePark}=await import(pathToFileURL(join(dir,'collegePark3D.mjs')));
const mall=await import(pathToFileURL(join(dir,'mall.mjs')));
const {buildLondon,londonStats,NEAR_BANK}=await import(pathToFileURL(join(dir,'london.mjs')));
const thames=await import(pathToFileURL(join(dir,'thames.mjs')));
const {buildFlorence,florenceStats}=await import(pathToFileURL(join(dir,'florence3D.mjs')));
const arno=await import(pathToFileURL(join(dir,'arno.mjs')));
const {directFall}=await import(pathToFileURL(join(dir,'direction.mjs')));
rmSync(dir,{recursive:true,force:true});

test('Fifth relief is a single indexed draw, anchored to the measured roofs and out of the fall corridor',()=>{
 const opacity={value:.7};
 for(const compact of [false,true]){
  const mesh=fifthRelief(opacity,compact),g=mesh.geometry,p=g.getAttribute('position');
  assert.equal(mesh.material.uniforms.opacity,opacity);
  assert.equal(g.groups.length,0);
  assert.equal(g.getAttribute('color').count,p.count);
  assert.ok(g.index.count/3<18000);
  assert.ok(g.index.array instanceof Uint16Array);
  let bays=0,vaults=0,mast=0;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   assert.ok(Number.isFinite(x+y+z));
   assert.ok(Math.abs(x)>=14||z< -400);
   if(x< -19&&x> -45&&z> -59&&z< -56&&y<33)bays++;
   if(x>22&&x<24&&z> -32&&z<25&&y>50)vaults++;
   if(x< -65&&x> -67&&z< -280&&z> -283&&y>309)mast++;
  }
  assert.ok(bays>1000&&vaults>100&&mast>10);
  g.dispose();mesh.material.dispose();
 }
});
test('skyline print is registered to architecture, not the viewport',()=>{
 for(const name of ['atmosphere','landmark','facade']){
  const src=readFileSync(join(root,'src/components/fall/spatial/paint',name+'.ts'),'utf8');
  assert.doesNotMatch(src,/gl_FragCoord/);
 }
});

// The set now looks uptown (-Z is north, +X east): 295 Fifth stands east of the lens, on the
// lens's side of 31st, and Fifth's one-way downtown traffic comes toward the camera (+Z).
test('Fifth looks uptown with the Textile Building east of the camera and traffic coming toward it',()=>{
 const kit=makeCityKit(),spec=buildNewYork(kit);extendAvenue(kit);kit.finish();
 assert.ok(spec.focus[0]>0 && spec.focus[2]>spec.walk.z);
 assert.ok(spec.fall[0]>spec.focus[1] && spec.fall[1]<10);
 let cabs=0;
 for(const obj of kit.root.children){
   if(!obj.isInstancedMesh)continue;
   assert.ok(obj.instanceMatrix.array.every(Number.isFinite));
   const move=obj.geometry.getAttribute('travel');
   if(!move)continue;
   for(let i=0;i<move.count;i++)if(move.getZ(i)>10)cabs++;
 }
 assert.ok(cabs>50);
 assert.ok(kit.stats().draws<30);
 kit.dispose();
});

test('the Empire State stands ahead-left, tallest in the set, whole in the entry frames',()=>{
 const parts=[],rec=k=>p=>parts.push({k,...p});
 const fake={root:null,box:rec('box'),panel:rec('panel'),cylinder:rec('cylinder'),cone:rec('cone'),gable:rec('gable'),orb:rec('orb'),material:()=>null,add:()=>{}};
 const spec=buildNewYork(fake);extendAvenue(fake);
 const top=p=>p.at[1]+p.size[1]/2;
 const tip=parts.reduce((a,p)=>top(p)>top(a)?p:a);
 assert.ok(tip.at[0]<-30 && tip.at[2]<-250,'west of Fifth, three blocks uptown');
 assert.ok(top(tip)>300 && parts.filter(p=>top(p)>160&&Math.hypot(p.at[0]-tip.at[0],p.at[2]-tip.at[2])>40).length===0,'nothing else rises past 160 m');
 // Nothing solid in the actor's corridor above the street furniture.
 for(const p of parts)if(p.k==='box'&&!p.travel){const [x,y,z]=p.at,[w,h,d]=p.size;if(Math.abs(p.rotate?.[1]??0)>.01&&Math.abs(Math.abs(p.rotate[1])-Math.PI)>.01)continue;
  assert.ok(!(y+h/2>10&&x+w/2>-18&&x-w/2<18&&z+d/2>-40&&z-d/2<45),'corridor '+JSON.stringify(p));}
 const frame=makeSpatialFraming();
 for(const [W,H] of [[1440,960],[390,844]]){
  const portrait=W/H<=1.05,fp=.52,shot=directFall(fp,portrait),u=(fp-.5128)/(.641-.5128);
  const at=frame(new THREE.Vector3(0,597.75,0),shot,W/H,0,spatialLens('New York',fp,u,portrait));
  const cam=new THREE.PerspectiveCamera(shot.fov,W/H,.2,480);cam.position.copy(at.position);cam.quaternion.copy(at.quaternion);
  cam.position.y-=600-(spec.fall[0]+(spec.fall[1]-spec.fall[0])*u);cam.position.z-=35*u;cam.updateMatrixWorld();
  for(const h of [top(tip)-1,250,120]){
   const p=new THREE.Vector3(tip.at[0],h,tip.at[2]).project(cam);
   assert.ok(Math.abs(p.x)<.96&&Math.abs(p.y)<.96&&p.z<1,`${W}x${H} at ${h} m: ${p.x.toFixed(2)},${p.y.toFixed(2)}`);
   if(portrait)assert.ok(p.x<-.05,'left of the actor on a phone');
  }
 }
});

test('a spatial camera retains the authored screen quadrant under elevation, orbit and roll',()=>{
 const frame=makeSpatialFraming(),focus=new THREE.Vector3(0,600,0);
 for(const aspect of [390/844,1.5,16/9])for(const roll of [0,.4,Math.PI])for(const elevation of [0,.3,.54]){
  const shot={distance:28,fov:60,x:-.12,y:.08},lens={elevation,azimuth:.25};
  const at=frame(focus,shot,aspect,roll,lens),camera=new THREE.PerspectiveCamera(shot.fov,aspect,.2,480);
  camera.position.copy(at.position);camera.quaternion.copy(at.quaternion);camera.updateMatrixWorld();
  const p=focus.clone().project(camera);
  assert.ok(Math.abs(p.x-2*shot.x)<1e-9);assert.ok(Math.abs(p.y+2*shot.y)<1e-9);
 }
});

test('the acting close-up keeps its original frontal lens',()=>{
 const reach=spatialLens('New York',.60,.68);
 assert.equal(Math.abs(reach.elevation),0);assert.equal(Math.abs(reach.azimuth),0);
 assert.ok(Math.abs(reach.dutch)<.08,'a slight Dutch angle, not a roll through the acting');
 // Uptown: the entry is level (a touch under him) so the Empire State's crown stays in frame;
 // the dive down the canyon is shallower than the downtown one for the same reason.
 assert.ok(spatialLens('New York',.52,.05).elevation<=0 && spatialLens('New York',.52,.05,true).elevation<-.1);
 assert.ok(spatialLens('New York',.55,.3).elevation>.1);
 assert.ok(spatialLens('New York',.622,.86,true).azimuth>.30);
 // A backdrop with no 3D set (Washington is a painted plate only) keeps the frontal lens.
 for(const name of ['Washington']){
   assert.deepEqual(spatialLens(name,.52,.2),{elevation:0,azimuth:0});
 }
});

function checkPaintedSet(build,paint,name){
 const kit=makeCityKit(paint),spec=build(kit);kit.finish();
 assert.equal(spec.name,name);
 let triangles=0;
 for(const mesh of kit.root.children){
   const g=mesh.geometry;
   triangles+=(g.index?.count??g.attributes.position.count)/3*(mesh.count??1);
   if(!g.boundingSphere)g.computeBoundingSphere();
   assert.ok(Number.isFinite(g.boundingSphere.radius));
 }
 const stats=kit.stats();
 assert.equal(stats.draws,kit.root.children.length);
 assert.ok(stats.draws<45,name+' draws: '+stats.draws);
 assert.ok(triangles<175000,name+' triangles: '+triangles);
 assert.ok(kit.root.children.some(m=>m.material.fragmentShader.includes('paintSky(normalize(ray))')));
 assert.ok(kit.root.children.some(m=>m.material.fragmentShader.includes('paintCity(base,N)')));
 console.log(name,stats,triangles);
 kit.dispose();return spec;
}

test('Nyhavn: twelve gables, both quays and the spiral steeple share the inverted camera',()=>{
 const spec=checkPaintedSet(buildCopenhagen,nyhavn,'Copenhagen');
 assert.equal(copenhagenStats.heroFacades,12);assert.equal(copenhagenStats.boats,16);
 assert.ok(spec.fall[0]>93&&spec.fall[1]<12);
 for(const portrait of [false,true]){
   const lens=spatialLens('Copenhagen',.054,.27,portrait);
   assert.ok(lens.elevation>0&&(portrait?lens.azimuth<0:lens.azimuth>0));
   assert.ok(spatialLens('Copenhagen',.18,.9,portrait).elevation<.42);
 }
});

test('College Park is a batched painted set with a walkable approach',()=>{
 const spec=checkPaintedSet(buildCollegePark,mall,'College Park');
 assert.ok(spec.walk.z+38<0&&spec.walk.left<spec.walk.right);
 assert.ok(spec.fall[0]>spec.fall[1]);
});

test('London is a batched painted set with the walk on the embankment, ahead of the lens',()=>{
 const spec=checkPaintedSet(buildLondon,thames,'London');
 assert.ok(spec.fall[0]>spec.fall[1]&&spec.fall[1]>8);
 // the set travels 24 m toward the lens over the chapter: the walk must stay ahead of the camera (z < 0)
 assert.ok(spec.walk.left<spec.walk.right&&spec.walk.z+24<0,'the walk stays ahead of the lens after the travel');
 // and on land: landward (+z) of the near river wall along its whole length
 const wall=NEAR_BANK.filter(([x])=>x>=spec.walk.left&&x<=spec.walk.right);
 assert.ok(wall.length&&wall.every(([,z])=>spec.walk.z>z+2),'the walk is on the promenade, not over the Thames');
 assert.ok(londonStats.parts>2000&&londonStats.lit>0&&londonStats.lamps>0);
});

// London: the caption (local .2-.8) is a box at the top-left on desktop and a full-width band at the top of a phone.
// The Elizabeth Tower's south dial stands just right of the box, between the words and the actor, with the
// moon up to his right; on a phone it holds under the band, left of the actor.
test('London keeps the Elizabeth Tower dial clear of the caption and the moon to the right',()=>{
 const S0=5/7.8,S1=6/7.8,TRAVEL=24,dial=[-44,57.8,-111.3],moon=new THREE.Vector3(.16,.25,-1).normalize();
 const kit=makeCityKit(thames),spec=buildLondon(kit);kit.dispose();
 const frame=makeSpatialFraming();
 for(const [W,H] of [[1440,900],[850,530],[390,844]]){
  const portrait=W/H<=1.05;
  for(let fp=S0+.2*(S1-S0);fp<=S0+.8*(S1-S0)+1e-9;fp+=.1*(S1-S0)){
   const u=(fp-S0)/(S1-S0),shot=directFall(fp,portrait);
   const at=frame(new THREE.Vector3(0,0,0),shot,W/H,0,spatialLens('London',fp,u,portrait));
   const h=spec.fall[0]+(spec.fall[1]-spec.fall[0])*u;
   const cam=new THREE.PerspectiveCamera(shot.fov,W/H,.2,480);cam.quaternion.copy(at.quaternion);
   cam.position.copy(at.position).add(new THREE.Vector3(0,h-2.25,-TRAVEL*u)); // focus is 2.25 m under the origin (LEAP_AIM)
  cam.updateMatrixWorld();
   const p=new THREE.Vector3(...dial).project(cam),x=50+50*p.x,y=50-50*p.y,tag=`${W}x${H} fp ${fp.toFixed(3)}: ${x.toFixed(0)}%,${y.toFixed(0)}%`;
   assert.ok(p.z<1&&y>8&&y<92,'dial in frame '+tag);
   // on a 390-wide phone this caption is a three-line band from 13% to 25% of the height (measured in the page)
   if(portrait)assert.ok(x>12&&x<40&&y>29,'phone: under the band, left of the actor '+tag);
   else{
    assert.ok(x>44&&x<56,'desktop: just right of the caption box '+tag);
    const m=moon.clone().multiplyScalar(400).add(cam.position).project(cam);
    assert.ok(m.x>.4&&m.x<.95&&m.y>.4,'desktop: the moon up and to the right');
   }
  }
 }
});

test('perspective walking lines invert exactly, not approximately affine',()=>{
 const p=[1100,42000,.31,90,-35,72000];
 for(let x=-45;x<=45;x+=.23){const [screen]=projectLine(p,x);assert.ok(Math.abs(unprojectLine(p,screen)-x)<1e-10);}
});

test('walking coefficients agree with the real 3D camera projection',()=>{
 const camera=new THREE.PerspectiveCamera(64,1.5,.2,480);camera.position.set(7,105,28);camera.lookAt(0,80,0);camera.updateMatrixWorld();
 const vp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),m=vp.elements;
 const y=.3,z=-45,W=1440,H=960,X=m[4]*y+m[8]*z+m[12],Y=m[5]*y+m[9]*z+m[13],D=m[7]*y+m[11]*z+m[15];
 const line=[W*.5*(m[0]+m[3]),W*.5*(X+D),m[3],D,H*.5*(m[3]-m[1]),H*.5*(D-Y)];
 for(let x=-40;x<40;x+=2.5){const p=new THREE.Vector3(x,y,z).project(camera),screen=projectLine(line,x);assert.ok(Math.abs(screen[0]-(p.x*.5+.5)*W)<1e-8);assert.ok(Math.abs(screen[1]-(.5-p.y*.5)*H)<1e-8);}
});

test('a thousand repeated windows cost one instance batch, not a thousand draws',()=>{
 const kit=makeCityKit();for(let i=0;i<1000;i++)kit.panel({at:[i%25,(i/25|0)*3,0],size:[1,1.8,1],color:i%9?'#17283a':'#d2a56e',surface:'glass'});
 for(let i=0;i<20;i++)kit.box({at:[i*10,15,-10],size:[8,30,10],color:'#52556a',surface:'brick'});
 kit.finish();assert.deepEqual(kit.stats(),{parts:1020,draws:2});
 assert.equal(kit.root.children[0].isInstancedMesh,true);assert.equal(kit.root.children[0].count,1000);
 assert.throws(()=>kit.box({at:[0,0,0],size:[1,1,1],color:'#fff'}),/finished/);kit.dispose();assert.equal(kit.root.children.length,0);
});

// The default New York stands the real Midtown massing (public/models/nyc-fifth.glb, NYC 3-D Building
// Model) on the street-only set; ?nyset=built keeps the hand-built set covered by the tests above.
test('the real Midtown GLB: in budget, the Empire State tallest and ahead-left, the corridor clear',async()=>{
 const {statSync}=await import('node:fs');
 const glb=join(root,'public/models/nyc-fifth.glb'),bytes=readFileSync(glb);
 assert.ok(statSync(glb).size+statSync(join(root,'public/models/nyc-fifth-ring.glb')).size<3*1024*1024,'city GLBs under 3 MB together');
 const {GLTFLoader}=await import(threeURL.replace('build/three.module.js','examples/jsm/loaders/GLTFLoader.js'));
 const {MeshoptDecoder}=await import(threeURL.replace('build/three.module.js','examples/jsm/libs/meshopt_decoder.module.js'));
 const gltf=await new Promise((res,rej)=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'',res,rej));
 const meshes=[];gltf.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
 assert.equal(meshes.length,1,'one draw call');
 const g=meshes[0].geometry,pos=g.attributes.position,idx=g.index,U=meshes[0].scale.x;
 assert.ok(Math.abs(U-1/32)<1e-9);
 for(const name of ['normal','color','_face'])assert.ok(g.attributes[name],name);
 assert.ok(idx.count/3<=200000,'triangles');
 let tip=[0,-1,0];
 for(let i=0;i<pos.count;i++){const y=pos.getY(i)*U;if(y>tip[1])tip=[pos.getX(i)*U,y,pos.getZ(i)*U];}
 assert.ok(tip[0]<-30&&tip[2]<-250&&tip[2]>-330&&tip[1]>300&&tip[1]<320,'the Empire State: '+tip.map(v=>v.toFixed(1)));
 for(let t=0;t<idx.count;t+=3){
  let x0=1e9,x1=-1e9,y1=-1e9,z0=1e9,z1=-1e9;
  for(let k=0;k<3;k++){const i=idx.getX(t+k),x=pos.getX(i)*U,y=pos.getY(i)*U,z=pos.getZ(i)*U;x0=Math.min(x0,x);x1=Math.max(x1,x);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  assert.ok(!(y1>10&&x1>-18&&x0<18&&z1>-40&&z0<45),'corridor');
  assert.ok(z0>-490,'inside the far plane');
 }
});

test('the street-only New York keeps the street life and drops the hand-built buildings',()=>{
 const parts=[],rec=k=>p=>parts.push({k,...p});
 const fake={root:null,box:rec('box'),panel:rec('panel'),cylinder:rec('cylinder'),cone:rec('cone'),gable:rec('gable'),orb:rec('orb'),material:()=>null,add:()=>{}};
 const spec=buildNewYork(fake,{buildings:false});extendAvenue(fake,{silhouettes:false});
 assert.equal(spec.walk.z,-45);
 const count=(hex)=>parts.filter(p=>p.color===hex).length;
 assert.ok(count('#ffdf12')>50 && count('#fff7d6')>=30,'Sunburst Yellow roadsters with paired pop-ups');
 assert.ok(count('#f4e2b8')>10 && count('#c9c6d3')>=3 && count('#bdb7c7')>=1,'taxi roof lights, buses and truck retained');
 assert.ok(parts.filter(p=>p.travel&&p.travel[2]>10).length>50,'downtown traffic toward the lens');
 assert.ok(parts.filter(p=>p.k!=='panel'&&!p.rotate).every(p=>p.at[1]+p.size[1]/2<12),'nothing taller than the signal masts and lamps');
 const kit=makeCityKit();buildNewYork(kit,{buildings:false});extendAvenue(kit,{silhouettes:false});kit.finish();
 assert.ok(kit.stats().draws+1<30,'set draws plus the city');kit.dispose();
});

test('Florence is a batched painted set: the Arno below the walk, the corridor over the river clear',()=>{
 const spec=checkPaintedSet(buildFlorence,arno,'Florence');
 assert.ok(spec.fall[0]>spec.fall[1]&&spec.fall[1]>8);
 assert.ok(spec.walk.left<spec.walk.right&&spec.walk.z<-40,'the walk is on the far lungarno');
 assert.ok(florenceStats.parts>3000&&florenceStats.hips>0);
});

// Florence: the caption (local .1-.5, fp .785-.846) is a box at the top centre on desktop, a full-width band at
// the top of a phone. While it shows he falls against the sky (above the horizon) with the Duomo rising in the
// lower left under the words and Arnolfo's tower to his right on desktop; after it the lens turns onto the
// Ponte Vecchio, lower right.
test('Florence frames the giant against the sky between the Duomo and Arnolfo, then the Ponte Vecchio',()=>{
 const S0=6/7.8,S1=7.2/7.8,lantern=[-22,79,-108],sails=[-22,58,-108],arnolfo=[84,62,-104.6],bridge=[30,5,-14];
 const kit=makeCityKit(arno),spec=buildFlorence(kit);kit.dispose();
 const frame=makeSpatialFraming();
 const view=(W,H,fp)=>{
  const portrait=W/H<=1.05,u=(fp-S0)/(S1-S0),shot=directFall(fp,portrait);
  const at=frame(new THREE.Vector3(0,0,0),shot,W/H,0,spatialLens('Florence',fp,u,portrait));
  const h=spec.fall[0]+(spec.fall[1]-spec.fall[0])*u;
  const cam=new THREE.PerspectiveCamera(shot.fov,W/H,.2,480);cam.quaternion.copy(at.quaternion);
  cam.position.copy(at.position).add(new THREE.Vector3(0,h-2.25,0));cam.updateMatrixWorld(); // focus is 2.25 m under the origin (LEAP_AIM)
  const pt=p=>{const q=new THREE.Vector3(...p).project(cam);return {x:50+50*q.x,y:50-50*q.y,z:q.z};};
  return {pt,giant:pt([0,h-2.25,0]),horizon:pt([cam.position.x,cam.position.y,cam.position.z-400]).y,portrait};
 };
 for(const [W,H] of [[1440,900],[900,562],[390,844]]){
  for(let fp=S0+.1*(S1-S0);fp<=S0+.5*(S1-S0)+1e-9;fp+=.05*(S1-S0)){
   const v=view(W,H,fp),l=v.pt(lantern),s=v.pt(sails),a=v.pt(arnolfo),tag=`${W}x${H} fp ${fp.toFixed(3)}: lantern ${l.x.toFixed(0)}%,${l.y.toFixed(0)}% arnolfo ${a.x.toFixed(0)}%,${a.y.toFixed(0)}%`;
   assert.ok(v.giant.y<v.horizon,'against the sky '+tag);
   assert.ok(l.z<1&&l.y>38&&l.y<92&&l.x>8&&l.x<44,'the lantern in the lower left, clear of the caption '+tag);
   if(fp>S0+.3*(S1-S0))assert.ok(s.y<96,'the sails in frame '+tag);
   if(!v.portrait)assert.ok(l.x<v.giant.x&&a.x>v.giant.x&&a.x<96&&a.y>40,'desktop: between dome and tower '+tag);
  }
 }
 for(const [W,H] of [[1440,900],[900,562]]){
  const b=view(W,H,S0+.9*(S1-S0)).pt(bridge);
  assert.ok(b.z<1&&b.x>55&&b.x<96&&b.y>50&&b.y<99,`desktop: the Ponte Vecchio lower right late in the chapter ${b.x.toFixed(0)}%,${b.y.toFixed(0)}%`);
 }
});
