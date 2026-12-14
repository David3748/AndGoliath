import * as THREE from 'three';
import { makeCityKit } from './spatial/kit';
import type { Surface, XYZ } from './spatial/types';
import * as precipice from './spatial/paint/precipice';

/** The spire, its stranded bell house and the fractured shelf share one
 * coordinate frame. X=0, Y=0 is the flat rock under the actor's boots. */
export function buildSummit(group:THREE.Group){
  const kit=makeCityKit(precipice), pi=Math.PI;
  const snow='#f3e6d4',shadow='#514465',slate='#504765',seam='#302a4b',ice='#b5d9e3',iron='#47364a',brass='#db9748';
  let seed=1741;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const box=(at:XYZ,size:XYZ,color:string,surface:Surface='stone',rotate?:XYZ)=>kit.box({at,size,color,surface,rotate});
  const cyl=(at:XYZ,size:XYZ,color=iron,surface:Surface='metal')=>kit.cylinder({at,size,color,surface});
  const add=(g:THREE.BufferGeometry,c:string,s:Surface)=>kit.add(new THREE.Mesh(g,kit.material(s,c)));
  // A continuous bedding plane between adjacent contours. Shared positions
  // along each course keep the snow line tight, even in the underside shot.
  function courses(rings:XYZ[][],tones:[string,Surface][],cap=true){
    const n=rings[0].length;
    const positions:number[][]=tones.map(()=>[]);
    for(let j=1;j<rings.length;j++){
      const upper=rings[j-1],lower=rings[j],arr=positions[j-1];
      for(let k=0;k<n;k++){
        const i=(k+1)%n;
        arr.push(...upper[k],...lower[k],...lower[i],...upper[k],...lower[i],...upper[i]);
      }
    }
    if(cap){
      const ring=rings[0],center:XYZ=[0,0,0];
      for(const p of ring)for(let i=0;i<3;i++)center[i]+=p[i]/n;
      for(let j=0;j<n;j++)positions[0].push(...center,...ring[j],...ring[(j+1)%n]);
    }
    positions.forEach((p,j)=>{
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();
      add(g,tones[j][0],tones[j][1]);
    });
  }
  function peak(x:number,y:number,z:number,r:number,h:number,skew:number,front=false,crown=.031){
    const n=front?48:25,rows=front?16:8,phase=rand()*pi;
    const rings:XYZ[][]=[],tones:[string,Surface][]=[];
    const chips=Array.from({length:n},()=>rand()-.5);
    for(let j=0;j<=rows;j++){
      const t=j/rows,ring:XYZ[]=[];
      for(let k=0;k<n;k++){
        const a=k*2*pi/n,vein=phase+a*6+t*.85;
        const face=.83+.12*Math.sin(vein)+.095*Math.cos(a*3+phase)+chips[k]*.21;
        const width=(crown+t**.83*(1-crown))*r*face*(1+.045*Math.sin(j*2+a*4));
        const serration=crown>.2?0:(.5*Math.sin(a+phase)+chips[k]*.19+.071*Math.sin(3*a))*(front?.44:.9);
        const height=y-h*t+(j?(Math.sin(vein*1.37)*.52+chips[k]*.84+.48*Math.cos(3*a+2*j))*h/rows*.51:serration);
        ring.push([x+Math.sin(a)*width+skew*t,height,z+Math.cos(a)*width*.79]);
      }
      rings.push(ring);
      if(j)tones.push(j<=(front?3:2)?[j===1?snow:ice,'plaster']:[j%5===0?shadow:slate,'stone']);
    }
    courses(rings,tones);
  }
  // Pale receding serrations; a saddle behind the protagonist leaves open
  // sky around his silhouette. The receding wall is also seen during roll.
  for(let i=0;i<31;i++){
    const x=-117+i*7.7,z=-58-rand()*38;
    peak(x,-6+16*rand()+7*Math.sin(i*.51),z,12+rand()*16,43+rand()*11,rand()*15-8);
  }
  for(const [x,y,z,r,h,s] of [[-27,8,-24,17,43,-3],[-13,7,-14,9,28,-3],[24,6,-24,12,39,5],[38,10,-27,19,40,3],[-38,-4,3,20,43,1],[23,-5,1,12,33,6],[3,-7,-30,13,33,1]])peak(x,y,z,r,h,s,true);
  // A hanging glacier over the dark near fault, broken into vertical flutes.
  peak(-7.7,6.52,-3.91,9.4,32,-3.8,true);
  for(let j=0;j<9;j++)peak(-7.35+j*.49,4.81-j*.454+rand()*.94+.39*Math.sin(j*2.14),-3.8+rand()*2.51,2.6+rand()*1.2,18+rand()*7,-2.6+Math.sin(j)*1.8,true,.058);
  // Cantilevered strata. Top breadth is set by the two feet and narrows
  // towards the break; the fissures below run past the camera as he tips.
  const lip:XYZ[][]=[],bands:[string,Surface][]=[];
  const edge=[[0,1,0],[-.067,1.012,0],[-.119,.986,-.016],[-.169,1,-.022],[-.38,.966,-.08],[-.41,.896,-.1],[-.486,.98,-.152],[-.678,.916,-.29],[-.906,.93,-.6],[-.98,.846,-.72],[-1.09,.936,-.849],[-1.46,.94,-1.19],[-2.27,.936,-1.76],[-4.5,1.37,-3.91],[-13,2.17,-7.9],[-46,4,-17]];
  const rim=Array.from({length:78},()=>rand()-.5);
  for(const [j,[h,r,dx]] of Array.from(edge.entries())){
    const ring:XYZ[]=[];
    for(let i=0;i<rim.length;i++){
      const a=i*2*pi/rim.length,s=Math.sin(a),c=Math.cos(a),noise=.041*Math.sin(11*a)+.071*rim[i]+.02*Math.cos(a*19+j*.72);
      const x=-2.46+dx+Math.sign(s)*Math.abs(s)**.62*3.195*r*(1+noise);
      const z=Math.sign(c)*Math.abs(c)**.74*(1.41-.47*s+noise)*r;
      const y=h+(j?.006*j:.004)*Math.sin(a*5)+.022*rim[i]+Math.min(1,-h)*(.28*Math.sin(a*4)-.29*rim[i]);
      ring.push([x,y,z]);
    }
    lip.push(ring);
    if(j)bands.push(j<=2?[j===1?snow:ice,'plaster']:j===5||j===10?[seam,'flat']:[j%3?slate:'#725473','stone']);
  }
  courses(lip,bands);
  // Veins of softer stone retreat between blades of flint. Icicles pick
  // out a few of the undercuts but do not hang into the actor corridor.
  for(let i=0;i<21;i++){
    const a=.98-i*.104,k=Math.round(((a+2*pi)%(2*pi))*78/(2*pi))%78;
    const [x,y,z]=lip[2][k],l=.081+rand()**2*.55;
    kit.cone({at:[x,y-l*.5,z+.025],size:[.038+rand()*.049,l,.073],color:ice,surface:'plaster',rotate:[pi,0,.04]});
    const span=.35+rand()*.85;
    kit.box({at:[x-.56,-1.08-span*.43,z*.926],size:[.27+rand()*.42,span*1.49,.262],rotate:[-.074,0,-.19-rand()*.21],color:seam,surface:'stone',profile:'coach'});
  }
  for(let j=0;j<38;j++){
    const s=.026+rand()**2*.167;
    kit.box({at:[-1.08-rand()*3.24,s*.19,rand()*1.95-.91],size:[s*2,s,s*1.23],profile:'crown',rotate:[.28,rand()*pi,.11],surface:j%4?'stone':'plaster',color:j%4?shadow:snow});
  }
  // Stone refuge on the opposite needle. Stairs wind around the bluff to
  // the battered lower wall. The belfry is open to the sun on all sides.
  const bx=7.6,bz=-15.1;
  peak(bx,-1.71,bz,8,28,4,true,.35);
  const masonry='#b26a56',trim='#eeab71';
  for(let i=0;i<26;i++){
    const a=i*.069-.97,depth=3.09+.044*i;
    box([bx+depth*Math.sin(a),-1.78-i*.139,bz+depth*Math.cos(a)],[.45,.23,1.54],i%3?masonry:trim,'brick',[0,a,0]);
  }
  for(let j=0;j<3;j++){
    const w=5.13-j*.43;
    box([bx,-1.96+.35*j,bz],[w,.4,w*.73],j===2?snow:masonry,j===2?'plaster':'brick');
  }
  box([bx,-.17,bz],[3.49,2.02,2.43],masonry,'brick');
  kit.gable({at:[bx,1.31,bz],size:[3.14,1.14,3.96],rotate:[0,pi/2,0],surface:'roof',color:'#aa4740'});
  for(let i=-3;i<=3;i++){
    box([bx+i*.435,.036,bz+1.237],[.19,.67,.094],i%3?seam:'#ffca74',i%3?'flat':'light');
    box([bx+i*.435,.44,bz+1.249],[.29,.096,.18],trim,'brick');
    box([bx+i*.435,-.31,bz+1.253],[.32,.074,.217],snow,'plaster');
    box([bx+i*.435,.089,bz+1.296],[.235,.041,.044],iron,'metal');
    for(const s of [-1,1])box([bx+i*.435+s*.137,.03,bz+1.247],[.064,.69,.101],trim,'brick');
  }
  const sx=bx+.89,sz=bz-.061;
  box([sx,.565,sz],[1.385,3.34,1.385],trim,'brick');
  for(const y of [1.83,2.21,3.56])box([sx,y,sz],[1.65,.139,1.65],snow,'plaster');
  for(const x of [-.56,.56])for(const z of [-.56,.56])cyl([sx+x,2.87,sz+z],[.242,1.33,.242],trim,'brick');
  const bell=new THREE.LatheGeometry([[.048,2.62],[.374,2.555],[.388,2.62],[.256,2.731],[.202,3.05],[.16,3.12],[.068,3.16],[.046,3.6]].map(([x,y])=>new THREE.Vector2(x,y)),18);
  bell.translate(sx,0,sz);add(bell,brass,'metal');
  cyl([sx,2.59,sz],[.712,.046,.712],brass);
  kit.orb?.({at:[sx,2.509,sz],size:[.161,.209,.161],color:iron,surface:'metal'});
  for(const x of [-.56,.56])for(const z of [-.56,.56])for(const y of [2.36,3.378])cyl([sx+x,y,sz+z],[.331,.131,.331],trim,'brick');
  for(let i=0;i<17;i++)box([bx+i*.21-1.68,.751,bz+1.348],[.129,.146,.49],i%3?iron:trim,'brick');
  for(const s of [-1,1]){
    // Snow feathering along the pitch and carved fascia following the eave.
    box([bx,1.318,bz+s*.799],[4.033,.072,1.93],snow,'plaster',[s*.62,0,0]);
    box([bx,.771,bz+s*1.552],[4.09,.124,.114],trim,'brick');
  }
  const steeple=new THREE.CylinderGeometry(.098,1.38,2.775,4);steeple.rotateY(pi/4);steeple.translate(sx,4.995,sz);add(steeple,'#673757','roof');
  cyl([sx,6.589,sz],[.062,.79,.062],brass);
  kit.orb?.({at:[sx,6.39,sz],size:[.28,.28,.28],color:brass,surface:'metal'});
  for(let j=0;j<3;j++){
    const yaw=.12*j;box([sx+.29+j*.44,6.781-j*.049,sz+.078*Math.sin(j)],[.47,.251-j*.042,.038],j===1?trim:'#c93647','roof',[0,yaw,-.084]);
  }
  // Cloud banks are irregular meshes with a clear lane down the middle,
  // not camera-facing circles that rotate with the lens.
  for(let i=0;i<184;i++){
    const x=rand()*150-75,z=rand()*77-62;
    if(Math.abs(x)<10&&z>-14)continue;
    const w=6+rand()*13;
    if(Math.abs(x)<10+w*1.08&&z>-14-w*.81)continue;
    kit.box({profile:'crown',at:[x,-9-rand()*5,z],size:[w*1.79,w*.47,w],rotate:[0,rand()*.32,.018],color:'#d4bbcf',surface:'water'});
  }
  kit.panel({at:[0,-36,-12],size:[410,410,1],rotate:[-pi/2,0,0],color:'#908abe',surface:'water'});
  kit.finish();
  // The emblem is a cutout at order 1 with depth writes off. Draw the
  // horizon before that cutout, or every stroke over the open sky vanishes.
  const horizon=kit.root.getObjectByName('Painted horizon');
  if(horizon)horizon.renderOrder=0;
  group.add(kit.root);group.traverse(o=>{o.raycast=()=>{};});return kit;
}
