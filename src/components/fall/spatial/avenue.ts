import * as THREE from 'three';
import type {CityKit} from './types';

/** Manhattanhenge. The horizon and the flecks of cloud are attached to directions
 * in the world. A turn of the lens can hide the sun behind a real cornice. */
export function eveningSky(opacity: {value:number}) {
  const mat=new THREE.ShaderMaterial({
    uniforms:{opacity},depthWrite:false,
    vertexShader:`varying vec3 ray;
    void main(){
      ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
    fragmentShader:`varying vec3 ray;uniform float opacity;
    float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
    float cloud(vec2 u){vec2 q=floor(u),f=fract(u);f=f*f*(3.-2.*f);return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);}
    void main(){
      vec3 r=normalize(ray);vec2 p=vec2(atan(r.x,-r.z),asin(r.y));
      float h=p.y; float d=length(p-vec2(-.024,.119));
      vec3 night=vec3(.012,.035,.112), plum=vec3(.215,.072,.22), coral=vec3(.96,.205,.102);
      vec3 c=mix(coral,plum,smoothstep(.02,.35,h));
      c=mix(c,night,smoothstep(.24,.78,h));
      c+=vec3(.81,.246,.038)*exp(-6.*d);
      vec2 u=p*vec2(5.,54.);u.y+=sin(p.x*9.)*.47;
      float v=cloud(u)*.62+cloud(u*2.24)*.28+cloud(u*5.57)*.1;
      float strokes=smoothstep(.54,.61,v)*(1.-smoothstep(.55,.82,h));
      c=mix(c,mix(vec3(.88,.227,.14),vec3(.045,.027,.133),smoothstep(.12,.54,h)),strokes*.68);
      c+=vec3(1.,.356,.06)*strokes*(1.-smoothstep(.565,.618,v))*.22;
      c+=vec3(.98,.65,.206)*exp(-32.*d);
      c=mix(c,vec3(1.,.93,.57),1.-smoothstep(.048,.05,d));
      gl_FragColor=vec4(c,opacity);
    }`,
  });
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  sky.name='Last light on the avenue';sky.frustumCulled=false;sky.renderOrder=10;
  return sky;
}

/** Perspective continues past the two fully dressed blocks. Compress the next
 * half mile into overlapping silhouettes; no visible end to the road. */
export function extendAvenue(kit:CityKit){
  const block=(x:number,h:number,z:number,w:number,y:number,d:number,color:string)=>kit.box({at:[x,h+y/2,z],size:[w,y,d],color,surface:'stone'});
  block(0,-1.4,-113,820,1,570,'#272440');
  // Side streets seen between the nearby rooftops must continue past the framing.
  for(const side of [-1,1])for(let i=0;i<11;i++)for(let j=0;j<5;j++){
    const x=side*(129+36*j),z=-249+i*32;
    const h=22+((i*67+j*43)%71);
    block(x,0,z,32,h,29,'#352548');
    block(x,h,z,23,6,22,'#472a48');
    for(let l=0;l<7;l++)kit.panel({at:[x-11+(l*13+i*3)%22,6+(l*7+i*9)%(h-6),z+14.6],size:[2.8,1.6,0],color:'#ffbb89',surface:'light'});
  }
  for(let i=-9;i<=9;i++){
    block(i*12,0,-370,12,26+(i*i*31)%64,18,'#443055');
  }
  let seed=904;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let row=0;row<5;row++) for(const side of [-1,1]){
    const z=-205-row*35;
    let edge=18-row*2;
    for(let lot=0;lot<8;lot++){
      const w=12+rand()*18,x=side*(edge+w/2),depth=20+rand()*11;
      if(side===1 && row===0 && lot<2) {edge+=w+2;continue;} // 262
      if(side===-1 && row>=2 && lot<3) {edge+=w+2;continue;} // Madison Square
      const h=lot===0?32+rand()*39:45+rand()*99;
      const color=['#402644','#473557','#373259','#613749'][Math.floor(rand()*4)];
      block(x,0,z,w,h,depth,color);
      block(x,h,z,w*.74,6,depth*.76,color);
      block(x-w*.14,h+6,z,w*.27,4,depth*.37,color);
      if(rand()<.42)block(x-w*.14,h+10,z,.44,14,.44,'#241c3b');
      for(let i=0;i<9;i++){
        const y=5+Math.floor(rand()*(h-6)/4)*4;
        kit.panel({at:[x+(rand()-.5)*w*.66,y,z+depth/2+.16],size:[1+rand()*4,1.3,0],color:'#ffc779',surface:'light'});
      }
      edge+=w+1+rand()*3;
    }
  }
  // The park opens east of Fifth. Overlapping crowns hide the seam between blocks.
  for(let i=0;i<88;i++) {
    const x=-19-rand()*45,z=-253-rand()*46,h=5+rand()*9;
    block(x,0,z,.7,h,.7,'#251930');
    kit.orb?.({at:[x,h,z],size:[8+rand()*7,8,10],color:i%2?'#243850':'#405045',surface:'plaster'});
  }
  // Flatiron: the Broadway diagonal peels away from the narrow northern prow.
  const wedge=new THREE.Shape();
  wedge.moveTo(-9,-304);wedge.lineTo(-9,-358);wedge.lineTo(-33,-358);wedge.lineTo(-13,-304);wedge.closePath();
  const slab=new THREE.ExtrudeGeometry(wedge,{depth:56,bevelEnabled:false});
  slab.rotateX(Math.PI/2);slab.translate(0,56,0);
  kit.add(new THREE.Mesh(slab,kit.material('stone','#d39d76')));
  kit.cylinder({at:[-11,28,-304],size:[4.1,56,4.1],color:'#d1af91',surface:'stone'});
  for(let level=1;level<=19;level++){
    const y=level*2.8;
    kit.cylinder({at:[-11,y,-304],size:[4.22,1.7,4.22],color:level%6===0?'#ffbe78':'#523752',surface:level%6===0?'light':'glass'});
    for(let j=0;j<10;j++)kit.panel({at:[-13.2-j*2,y,-305-j*5.4],size:[3,1.83,0],rotate:[0,-1.215,0],color:'#4f3353',surface:'glass'});
  }
  for(const y of [9,45,55,56])kit.cylinder({at:[-11,y,-304],size:[5.2,.68,5.2],color:'#e9ae80',surface:'stone'});
  // Distant tail lights: break up the long reflection under the sun.
  for(let i=0;i<32;i++){
    const x=Math.round(rand()*4-2)*3.5,z=-184-rand()*149;
    block(x,.03,z,1.9,1.4,4,'#241935');
    for(const dx of [-.66,.66])kit.panel({at:[x+dx,.89,z+2.1],size:[.55,.38,0],color:'#ff503a',surface:'light'});
  }
}
