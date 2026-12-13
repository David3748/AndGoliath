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
for(const name of ['camera','projection','kit','newYork','avenue','../direction']){
 const source=readFileSync(join(root,'src/components/fall/spatial',name+'.ts'),'utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText.replace(/from 'three'/g,`from '${threeURL}'`);
 writeFileSync(join(dir,name.replace('../','')+'.mjs'),js);
}
const {makeSpatialFraming,spatialLens}=await import(pathToFileURL(join(dir,'camera.mjs')));
const {projectLine,unprojectLine}=await import(pathToFileURL(join(dir,'projection.mjs')));
const {makeCityKit}=await import(pathToFileURL(join(dir,'kit.mjs')));
const {buildNewYork}=await import(pathToFileURL(join(dir,'newYork.mjs')));
const {extendAvenue}=await import(pathToFileURL(join(dir,'avenue.mjs')));
const {directFall}=await import(pathToFileURL(join(dir,'direction.mjs')));
rmSync(dir,{recursive:true,force:true});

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
 for(const name of ['London','College Park','Copenhagen','Florence']){
   assert.deepEqual(spatialLens(name,.52,.2),{elevation:0,azimuth:0});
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
