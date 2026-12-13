#!/usr/bin/env node
// NYC 3-D Building Model (CityGML, LOD2) -> the New York set's city GLB.
//   node scripts/city/fifth_glb.mjs crop.json public/models/nyc-fifth.glb [--raw]
// crop.json comes from scripts/city/crop_citygml.py (DA12 tile, EPSG:2263 feet).
//
// Set coordinates: +X east, -Z uptown, metres, 31st Street's centreline on the walk line (z = -45).
// Heights and widths are real x 0.7 (the hand-built Empire State's scale). Along Fifth, each real
// cross street lands on the set's dressed cross street, so blocks stretch or compress along Z only
// (31st-32nd 1.48 x real, the Empire State's block 0.75, past 35th compressed into the far plane).
// Each side of Fifth moves out rigidly so its building line lands on the set's (x -20.5 / +20).
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const req=createRequire(import.meta.url);
const THREE=await import(pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')).href);
const {MeshoptEncoder}=req('meshoptimizer');
const [,,SRC,DST]=process.argv;const RAW=process.argv.includes('--raw');
// --ring: only what stands outside the hand-built blocks (|x| < 110 from 30th to 35th), for ?nyset=hybrid.
const RING=process.argv.includes('--ring');
const B=JSON.parse(readFileSync(SRC,'utf8'));

// ---- the real grid, measured from the data (see docs/art-direction/spatial-new-york.md) ----
const A=61*Math.PI/180,UP=[Math.cos(A),Math.sin(A)],EAST=[Math.sin(A),-Math.cos(A)];
const FT=.3048,S=.7,K=S*FT;           // feet -> set metres, across and up
const V5=761828;                       // Fifth Avenue's centreline (v, feet)
const HALF=50;                         // Fifth is 100 ft between building lines
const SHIFT_W=-(20.5-HALF*K),SHIFT_E=20-HALF*K;
// cross-street centrelines (u, feet) -> set z. 30th..35th are the dressed streets of newYork.ts.
const KNOTS=[[662804,120],[663064,95],[663320,68],[663576,39],[663832,-45],[664090,-164],[664350,-254],[664626,-314],[664904,-399],
  [665162,-421],[665422,-438],[665672,-452],[665936,-463],[666190,-472],[666700,-482]];
function zOf(u){
  if(u<=KNOTS[0][0])return KNOTS[0][1]-(u-KNOTS[0][0])*K;
  for(let i=1;i<KNOTS.length;i++)if(u<=KNOTS[i][0]){const [u0,z0]=KNOTS[i-1],[u1,z1]=KNOTS[i];return z0+(z1-z0)*(u-u0)/(u1-u0);}
  return 1e9;
}
const ESB='1015862';
// Camera box over the whole chapter (set coords): faces back-facing from every corner are dropped.
const CAM=[];for(const x of [-40,40])for(const y of [1,150])for(const z of [-60,25])CAM.push([x,y,z]);

const PAL={
  brick:['#6c3f45','#55323b','#86645a','#977f70','#7a4a44','#5e3a40'],
  lime:['#9b909f','#a7978c','#8f8596','#b0a49a'],
  deco:['#8b879a','#aca6b6','#a39486','#bcab98'],
  glass:['#2b3c5a','#3a3240','#33435f','#2e3550'],
};
const hash=(n)=>{let h=Math.imul(n|0,2654435761)^0x5bd1e995;h=Math.imul(h^(h>>>15),2246822519);h^=h>>>13;return (h>>>0)/4294967296;};
const hex=(c)=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];

const P=[],N=[],C=[],F=[],I=[];let vtx=0,tris=0,kept=0,culled=0;const stats={buildings:0,esbTop:0};
const tmp=new THREE.Vector3();
B.forEach((b,bi)=>{
  let g=1e9,cu=0,cv=0,n=0,top=-1e9;
  for(const [t,p] of b.s)for(let i=0;i<p.length;i+=3){if(t==='G')g=Math.min(g,p[i+2]);top=Math.max(top,p[i+2]);}
  if(g===1e9)for(const [,p] of b.s)for(let i=0;i<p.length;i+=3)g=Math.min(g,p[i+2]);
  for(const [,p] of b.s)for(let i=0;i<p.length;i+=3){cu+=p[i]*UP[0]+p[i+1]*UP[1];cv+=p[i]*EAST[0]+p[i+1]*EAST[1];n++;}
  cu/=n;cv/=n;
  const zc=zOf(cu),side=cv>V5?1:-1,shift=side>0?SHIFT_E:SHIFT_W,xc=(cv-V5)*K+shift;
  const hReal=(top-g)*FT;
  if(zc>75||zc<-485||Math.abs(xc)>470)return;
  if(Math.abs(xc)>.95*(75-zc)+40)return; // outside every frame's wedge
  if(hReal<6)return;
  if(RING&&Math.abs(xc)<112&&zc>-406)return;
  const isESB=b.bin===ESB;
  const r=hash(bi*7+3);
  // style: 0 masonry (punched), 1 deco piers, 2 curtain wall, 3 the Empire State
  let style,col;
  if(isESB){style=3;col='#b2a8b4';}
  // Midtown along Fifth in the 30s is mostly prewar masonry and Deco; glass is the exception.
  else if(hReal>120&&r<.2){style=2;col=PAL.glass[Math.floor(hash(bi)*4)];}
  else if((hReal>120&&r<.8)||(hReal>55&&r<.45)){style=1;col=PAL.deco[Math.floor(hash(bi+1)*4)];}
  else {style=0;col=(hash(bi+5)<.62?PAL.brick:PAL.lime)[Math.floor(hash(bi+2)*6)%((hash(bi+5)<.62?PAL.brick:PAL.lime).length)];}
  const rgb=hex(col),seed=Math.floor(hash(bi+9)*63);
  const map=(p,i)=>{const u=p[i]*UP[0]+p[i+1]*UP[1],v=p[i]*EAST[0]+p[i+1]*EAST[1];return [(v-V5)*K+shift,(p[i+2]-g)*K,zOf(u)];};
  stats.buildings++;if(isESB)stats.esbTop=Math.max(stats.esbTop,(top-g)*K);
  for(const [t,p] of b.s){
    if(t==='G')continue;
    let pts=[];for(let i=0;i<p.length;i+=3)pts.push(map(p,i));
    if(pts.length>3){const a=pts[0],z=pts[pts.length-1];if(Math.hypot(a[0]-z[0],a[1]-z[1],a[2]-z[2])<1e-3)pts.pop();}
    if(pts.length<3)continue;
    // Newell normal
    let nx=0,ny=0,nz=0;for(let i=0;i<pts.length;i++){const a=pts[i],c=pts[(i+1)%pts.length];nx+=(a[1]-c[1])*(a[2]+c[2]);ny+=(a[2]-c[2])*(a[0]+c[0]);nz+=(a[0]-c[0])*(a[1]+c[1]);}
    const L=Math.hypot(nx,ny,nz);if(L<1e-6)continue;nx/=L;ny/=L;nz/=L;
    const p0=pts[0];
    if(CAM.every(c=>(c[0]-p0[0])*nx+(c[1]-p0[1])*ny+(c[2]-p0[2])*nz<0)){culled++;continue;}
    const wall=Math.abs(ny)<.35;
    // face frame for walls: u along the face (horizontal), y up
    let tx=-nz,tz=nx;const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
    let umin=1e9,umax=-1e9,ymin=1e9,ymax=-1e9;
    for(const q of pts){const u=q[0]*tx+q[2]*tz;umin=Math.min(umin,u);umax=Math.max(umax,u);ymin=Math.min(ymin,q[1]);ymax=Math.max(ymax,q[1]);}
    // triangulate in the plane
    const ax=Math.abs(nx)>=Math.abs(ny)&&Math.abs(nx)>=Math.abs(nz)?0:Math.abs(ny)>=Math.abs(nz)?1:2;
    const i0=(ax+1)%3,i1=(ax+2)%3;
    const contour=pts.map(q=>new THREE.Vector2(q[i0],q[i1]));
    let tri;try{tri=THREE.ShapeUtils.triangulateShape(contour,[]);}catch{continue;}
    if(!tri.length)continue;
    const base=vtx;
    for(const q of pts){
      P.push(q[0],q[1],q[2]);N.push(nx,ny,nz);C.push(rgb[0],rgb[1],rgb[2],style*64+seed);
      if(wall)F.push(q[0]*tx+q[2]*tz-umin,umax-umin,ymin,ymax);else F.push(-1,0,ymin,ymax);
      vtx++;
    }
    // keep CCW as seen from the normal side
    for(const [a,b2,c] of tri){
      const A3=pts[a],B3=pts[b2],C3=pts[c];
      const cx=(B3[1]-A3[1])*(C3[2]-A3[2])-(B3[2]-A3[2])*(C3[1]-A3[1]),cy=(B3[2]-A3[2])*(C3[0]-A3[0])-(B3[0]-A3[0])*(C3[2]-A3[2]),cz=(B3[0]-A3[0])*(C3[1]-A3[1])-(B3[1]-A3[1])*(C3[0]-A3[0]);
      if(cx*nx+cy*ny+cz*nz>=0)I.push(base+a,base+b2,base+c);else I.push(base+a,base+c,base+b2);
      tris++;
    }
    kept++;
  }
});
console.error(JSON.stringify({...stats,surfaces:kept,culled,vertices:vtx,triangles:tris}));

// ---- quantize: positions int16 at 1/32 m (node scale), normals int8, colour+style u8, face int16 dm ----
const Q=32;
const pos=new Int16Array(vtx*4),nrm=new Int8Array(vtx*4),col=new Uint8Array(vtx*4),fac=new Int16Array(vtx*4);
let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
for(let i=0;i<vtx;i++){
  for(let k=0;k<3;k++){const q=Math.round(P[3*i+k]*Q);pos[4*i+k]=q;mn[k]=Math.min(mn[k],q);mx[k]=Math.max(mx[k],q);nrm[4*i+k]=Math.round(N[3*i+k]*127);}
  for(let k=0;k<4;k++){col[4*i+k]=C[4*i+k];fac[4*i+k]=Math.max(-32768,Math.min(32767,Math.round(F[4*i+k]*10)));}
}
const idx=new Uint32Array(I);
await MeshoptEncoder.ready;
const views=[
  {name:'POSITION',data:new Uint8Array(pos.buffer),stride:8,type:'VEC3',ct:5122,norm:false,min:mn,max:mx},
  {name:'NORMAL',data:new Uint8Array(nrm.buffer),stride:4,type:'VEC3',ct:5120,norm:true},
  {name:'COLOR_0',data:new Uint8Array(col.buffer),stride:4,type:'VEC4',ct:5121,norm:true},
  {name:'_FACE',data:new Uint8Array(fac.buffer),stride:8,type:'VEC4',ct:5122,norm:false},
];
const chunks=[];let off=0,rawOff=0;const bufferViews=[],accessors=[];const attributes={};
const pad4=(n)=>(n+3)&~3;
function push(bytes){const at=off;chunks.push(bytes);off+=bytes.length;const p=pad4(off)-off;if(p){chunks.push(new Uint8Array(p));off+=p;}return at;}
for(const v of views){
  const count=vtx;
  if(RAW){bufferViews.push({buffer:0,byteOffset:push(v.data),byteLength:v.data.length,byteStride:v.stride,target:34962});}
  else{const enc=MeshoptEncoder.encodeGltfBuffer(v.data,count,v.stride,'ATTRIBUTES');const at=push(enc);
    bufferViews.push({buffer:1,byteOffset:rawOff,byteLength:v.data.length,byteStride:v.stride,target:34962,
      extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:at,byteLength:enc.length,byteStride:v.stride,count,mode:'ATTRIBUTES'}}});rawOff+=pad4(v.data.length);}
  const acc={bufferView:bufferViews.length-1,componentType:v.ct,count,type:v.type};if(v.norm)acc.normalized=true;if(v.min){acc.min=v.min;acc.max=v.max;}
  accessors.push(acc);attributes[v.name]=accessors.length-1;
}
{
  const bytes=new Uint8Array(idx.buffer);
  if(RAW)bufferViews.push({buffer:0,byteOffset:push(bytes),byteLength:bytes.length,target:34963});
  else{const enc=MeshoptEncoder.encodeGltfBuffer(bytes,idx.length,4,'TRIANGLES');const at=push(enc);
    bufferViews.push({buffer:1,byteOffset:rawOff,byteLength:bytes.length,target:34963,extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:at,byteLength:enc.length,byteStride:4,count:idx.length,mode:'TRIANGLES'}}});rawOff+=bytes.length;}
  accessors.push({bufferView:bufferViews.length-1,componentType:5125,count:idx.length,type:'SCALAR'});
}
const bin=new Uint8Array(off);{let o=0;for(const c of chunks){bin.set(c,o);o+=c.length;}}
const gltf={asset:{version:'2.0',generator:'AndGoliath scripts/city/fifth_glb.mjs',
  copyright:'Building geometry: NYC 3-D Building Model, City of New York (NYC OTI / DoITT), NYC Open Data. Restyled and remapped for the set.'},
  extensionsUsed:['KHR_mesh_quantization',...(RAW?[]:['EXT_meshopt_compression'])],extensionsRequired:['KHR_mesh_quantization',...(RAW?[]:['EXT_meshopt_compression'])],
  scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Midtown',mesh:0,scale:[1/Q,1/Q,1/Q]}],
  meshes:[{name:'Midtown',primitives:[{attributes,indices:accessors.length-1,mode:4}]}],
  accessors,bufferViews,buffers:RAW?[{byteLength:bin.length}]:[{byteLength:bin.length},{byteLength:rawOff,extensions:{EXT_meshopt_compression:{fallback:true}}}]};
if(!RAW)gltf.extensionsUsed=[...new Set(gltf.extensionsUsed)];
let json=new TextEncoder().encode(JSON.stringify(gltf));const jl=pad4(json.length);const jp=new Uint8Array(jl).fill(0x20);jp.set(json);
const total=12+8+jl+8+bin.length;const out=Buffer.alloc(total);
out.writeUInt32LE(0x46546C67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(total,8);
out.writeUInt32LE(jl,12);out.writeUInt32LE(0x4E4F534A,16);Buffer.from(jp).copy(out,20);
out.writeUInt32LE(bin.length,20+jl);out.writeUInt32LE(0x004E4942,24+jl);Buffer.from(bin).copy(out,28+jl);
writeFileSync(DST,out);
console.error('wrote',DST,(total/1024/1024).toFixed(2),'MB');
