import * as THREE from 'three';
import { makeCityKit } from './spatial/kit';
import type { XYZ,Surface } from './spatial/types';
import * as piazza from './spatial/paint/piazza';

/** A Florentine cloister seen first across its roofs and finally from
 * directly overhead. Ground zero lies in the centre of a pietra dura rose.
 * All the tesserae are cut faces in one draw. No atlas or view-space rays. */
export function buildPiazza(){
  const kit=makeCityKit(piazza),pi=Math.PI;
  const mesh=(g:THREE.BufferGeometry,col:string,surf:Surface)=>kit.add(new THREE.Mesh(g,kit.material(surf,col)));
  const box=(at:XYZ,size:XYZ,color:string,surface:Surface='stone',rotate?:XYZ)=>kit.box({at,size,color,surface,rotate});
  const cy=(at:XYZ,size:XYZ,color:string,surface:Surface='stone')=>kit.cylinder({at,size,color,surface});
  const iron='#543440';
  const night='#252339',lapis='#424160',plum='#553f57',jade='#28575c',green='#467168',dust='#a37973';
  const gold='#e7ab62',honey='#b77451',red='#aa503e',ivory='#e8d1a6',cream='#fff1c6',umber='#674150';
  const floor=new Map<string,number[]>();
  type XY=[number,number];
  const polar=(r:number,a:number):XY=>[r*Math.sin(a),-r*Math.cos(a)];
  function tri(a:XY,b:XY,c:XY,color:string,y=0){
    let dest=floor.get(color);if(!dest){dest=[];floor.set(color,dest);}
    const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(cross)<1e-10)return; // tapered scroll roots
    if(cross>0)[b,c]=[c,b];
    dest.push(a[0],y,a[1],b[0],y,b[1],c[0],y,c[1]);
  }
  function quad(a:XY,b:XY,c:XY,d:XY,color:string,y=0){tri(a,b,c,color,y);tri(c,d,a,color,y);}
  // Alternate fine brass borders with much larger fields of verde antico.
  const bands:[number,string[]][]=[
    [2.61,[lapis,night,plum,night]],[2.68,[gold]],[2.76,[night]],[2.81,[ivory]],
    [3.14,[jade,green]],[3.18,[gold]],[3.27,[night]],[5.15,[jade,night]],
    [5.25,[honey]],[5.32,[cream]],[5.42,[night]],[5.92,[red,umber]],
    [5.98,[gold]],[6.18,[night]],[8.37,[plum,lapis]],[8.49,[dust]],
    [8.58,[night]],[8.91,[jade,green]],[9,[honey]],[9.1,[ivory]],[12,[plum,umber]],
    [13,[dust]],[16,[plum]],[22,[umber,plum]],[60,[lapis]]
  ];
  const steps=240;
  for(let i=0;i<steps;i++){
    const a=i*2*pi/steps,b=(i+1)*2*pi/steps;
    let r0=0;
    for(const [r1,colors] of bands){
      const c=colors[Math.floor(i/(r1>3.2?10:5))%colors.length];
      if(r0===0)tri([0,0],polar(r1,a),polar(r1,b),c);
      else quad(polar(r0,a),polar(r0,b),polar(r1,b),polar(r1,a),c);
      r0=r1;
    }
  }
  for(let i=0;i<24;i++){
    const a=i*pi/12,t=pi/24;
    const tip=polar(i%2?4.42:5.12,a),tail=polar(3.265,a),heel=polar(3.56,a);
    for(const s of [-1,1]){
      const shoulder=polar(3.43,a+s*t*.86);
      tri(shoulder,tail,heel,honey,.004);
      tri(shoulder,heel,tip,s<0?(i%2?honey:ivory):(i%2?red:gold),.004);
      tri(polar(5.134,a+t),polar(4.22,a+t),polar(4.88,a+t+s*.042),s<0?green:jade,.004);
    }
    const diamond=(u:number,d:number,w:number,c:string)=>quad(polar(u-d,a),polar(u,a+w),polar(u+d,a),polar(u,a-w),c,.005);
    diamond(2.964,.134,.062,i%2?gold:cream);
    diamond(5.67,.242,.106,ivory);
    if(i%2===1)diamond(4.744,.162,.04,red);
    tri(polar(6.2,a),polar(8.37,a+.091),polar(8.37,a-.091),i%2?umber:dust,.003);
    for(let j=0;j<5;j++){
      const b=a+j*pi/60;
      quad(polar(8.59,b),polar(8.59,b+.023),polar(8.9,b+.047),polar(8.9,b+.025),ivory,.004);
    }
    // Scrolling leaves cut from a thin strip widening at the curl.
    if(i%2===0)for(const s of [-1,1]){
      const vine=(t:number,w:number):XY=>{
        const r=6.36+1.27*t+.36*Math.sin(t*pi*1.6)+.27*Math.sin(t*3*pi);
        return polar(r,a+s*(.052+.12*t+.041*Math.cos(2*pi*t)+w*.018*Math.sin(t*pi)));
      };
      for(let j=0;j<18;j++)quad(vine(j/18,1),vine(j/18,-1),vine((j+1)/18,-1),vine((j+1)/18,1),gold,.009);
    }
  }
  // Four Florentine lilies in the cardinal directions, with a tied stem.
  const lily=new THREE.Shape();lily.moveTo(0,1.19);
  lily.bezierCurveTo(.51,.49,.1,.21,.11,-.26);
  lily.bezierCurveTo(.54,1.01,1.27,.17,.77,-.25);
  lily.bezierCurveTo(.78,.091,.44,.084,.31,-.28);
  lily.lineTo(.47,-.32);lily.lineTo(.47,-.48);lily.lineTo(.2,-.48);lily.quadraticCurveTo(.23,-.7,.5,-.71);
  lily.quadraticCurveTo(.24,-.86,.107,-.655);lily.lineTo(0,-1.04);lily.closePath();
  const half=lily.extractPoints(12).shape;
  for(let k=0;k<4;k++)for(const s of [-1,1]){
    const at=(p:THREE.Vector2):XY=>polar(7.23+p.y*.875,k*pi/2+s*p.x*.113);
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(half,[]))tri(at(half[a]),at(half[b]),at(half[c]),s<0?cream:gold,.013);
  }
  for(const [color,p] of Array.from(floor)){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();mesh(g,color,'flat');
  }
  // Portico piers set back from the last strip of inlay. Vaults are real
  // extrusions with sky between, not black windows painted on a solid wall.
  const arch=new THREE.Shape();arch.moveTo(-1.5,2.18);arch.lineTo(-1.5,3.97);arch.lineTo(1.5,3.97);arch.lineTo(1.5,2.18);
  arch.lineTo(1.22,2.18);arch.absarc(0,2.18,1.22,0,pi,false);arch.closePath();
  for(let side=0;side<3;side++){
    const a=(side-1)*pi/2,c=Math.cos(a),s=Math.sin(a);
    const at=(u:number,y:number,r:number):XYZ=>[u*c-r*s,y,-r*c-u*s];
    const block=(u:number,y:number,r:number,w:number,h:number,d:number,col:string,surf:Surface='stone')=>box(at(u,y,r),[w,h,d],col,surf,[0,a,0]);
    const front=side===1?11.61:13.2;
    for(let i=0;i<4;i++)block(0,.042+i*.095,front-.98+.26*i,24,.084+i*.19,.29,ivory);
    block(0,.18,front+2.19,24,.36,4.52,umber);
    for(let i=-4;i<=4;i++){
      const u=i*3;
      cy(at(u,1.29,front),[.439,1.89,.439],ivory);
      for(const [y,w] of [[.482,.63],[.61,.53],[1.931,.51],[2.072,.643]])cy(at(u,y,front),[w,.12,w],dust);
      block(u,2.17,front,.731,.164,.736,cream);
      if(i===4)break;
      const g=new THREE.ExtrudeGeometry(arch,{depth:.613,bevelEnabled:false,curveSegments:10});
      g.rotateY(a);g.translate(...at(u+1.5,0,front+.307));mesh(g,i%2?dust:ivory,'stone');
      block(u+1.5,3.965,front,3,.183,.829,honey);
      block(u+1.5,4.46,front+1.72,3,.226,4.53,red,'roof');
      for(let j=0;j<12;j++)kit.cylinder({at:at(u+j*.25,4.59,front+1.72),size:[.135,4.514,.135],rotate:[pi/2,0,-a],color:j%3?red:honey,surface:'roof'});
      cy(at(u+1.5,2.31,front+.627),[.119,1.16,.119],iron,'metal');
      kit.orb?.({at:at(u+1.5,1.691,front+.627),size:[.381,.478,.381],color:'#ffc67d',surface:'light'});
    }
    for(let j=0;j<5;j++){
      const u=(j-2)*5.1,h=6.3+1.56*Math.sin(j*3.78+side)+side*.34,r=front+4.12;
      block(u,h*.5,r+2.7,5.08,h,5.4,[dust,ivory,honey,red,cream][(j+side)%5],'brick');
      block(u,h-.167,r+2.68,5.369,.331,5.92,umber);
      kit.gable({at:at(u,h+.81,r+2.64),size:[5.59,1.67,6.131],rotate:[0,a,0],color:j%2?honey:red,surface:'roof'});
      for(let k=0;k<3;k++){
        const w=u+(k-1)*1.286;
        block(w,h-1.38,r-.025,.681,1.43,.083,night,'glass');
        block(w,h-2.117,r-.121,.89,.12,.235,ivory);
        for(const sign of [-1,1])block(w+sign*.484,h-1.38,r-.092,.256,1.38,.119,j%2?green:umber,'plaster');
      }
      block(u+1.26,h+1.274,r+1.81,.46,1.363,.481,dust,'brick');
      block(u+1.26,h+1.973,r+1.81,.623,.132,.643,red,'roof');
    }
  }

  // Corner lamps and ringed bollards, leaving the south axis open to the
  // incoming camera. Avoid tall elements in the final overhead close-up.
  for(let i=0;i<16;i++){
    const a=i*pi/8+pi/16,[x,z]=polar(9.65,a);
    const high=i%4===1,h=high?2.81:.661;
    cy([x,h*.5,z],[.129,h,.129],iron,'metal');
    for(const [y,w] of [[.092,.359],[.224,.266],[h-.147,.197],[h,.286]])cy([x,y,z],[w,.121,w],honey,'metal');
    if(!high)continue;
    kit.orb?.({at:[x,h+.29,z],size:[.418,.572,.418],color:'#ffe39a',surface:'light'});
    kit.cone({at:[x,h+.67,z],size:[.575,.292,.575],color:iron,surface:'metal'});
  }
  kit.finish();kit.root.name='Piazza • pietra dura';kit.root.traverse(o=>{o.raycast=()=>{};});return kit;
}

// Broken marble tesserae carry a planar top and a chipped, bevelled edge.
export function brokenTile(i:number){
  const shape=new THREE.Shape(),n=5+i%5;
  for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n,r=.179+.049*Math.sin(15.2*i+j*5.7)+.023*Math.cos(7*j+i);
    const x=r*Math.sin(a)*(i%2?1.2:.78),y=r*Math.cos(a)*(i%2?.73:1.21);
    if(!j)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.059+.026*(i%4),bevelThickness:.023,bevelSize:.016,bevelSegments:1});
  g.center();return g;
}

// Vary the weight of the shock front around its circumference. An
// interrupted, trailing stroke echoes the first without a second draw.
export function pressureWave(){
  const p:number[]=[];
  for(let j=0;j<11;j++)for(let k=0;k<2;k++){
    const edge=(i:number,inner:number)=>{
      const t=i/23,a=Math.PI*2*(j+t*.991)/11;
      const w=(.012+.036*(1+Math.sin(j*2.28)))*Math.sin(Math.PI*t)**.58;
      const r=(k?.891:1)+.012*Math.sin(7*a)+.007*Math.cos(16*a)-w*inner*(k?.39:1);
      return [Math.sin(a)*r,0,Math.cos(a)*r];
    };
    for(let i=0;i<23;i++){
      if(k&&i>9+j%5)continue;
      p.push(...edge(i,0),...edge(i+1,0),...edge(i,1),...edge(i+1,0),...edge(i+1,1),...edge(i,1));
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g;
}
