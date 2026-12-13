import * as THREE from 'three';
import type {CityKit} from './types';

/** Evening over Midtown. Looking uptown the sun is low in the west, screen left; the
 * horizon and the flecks of cloud are attached to directions in the world, so a turn
 * of the lens toward the west brings the sun in and a cornice can hide it. */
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
      float h=p.y; float d=length(p-vec2(-.66,.075));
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

/** Perspective continues past the dressed blocks up to 35th. Compress the rest of
 * Midtown into overlapping silhouettes inside the lens's far plane (480 m), Fifth
 * itself running on into the haze: no visible end to the road and nothing as tall
 * as the Empire State. Laid out directly in screen space: -Z is uptown, +X east. */
export function extendAvenue(kit:CityKit,opts:{silhouettes?:boolean}={}){
  const block=(x:number,h:number,z:number,w:number,y:number,d:number,color:string)=>kit.box({at:[x,h+y/2,z],size:[w,y,d],color,surface:'stone'});
  block(0,-1.4,-175,820,1,640,'#272440');
  const fake=opts.silhouettes!==false; // with the real Midtown massing loaded, only the ground and traffic
  // Side streets seen between the nearby rooftops must continue past the framing.
  if(fake)for(const side of [-1,1])for(let i=0;i<15;i++)for(let j=0;j<5;j++){
    const x=side*(129+36*j),z=-446+i*32;
    const h=22+((i*67+j*43)%71);
    block(x,0,z,32,h,29,'#352548');
    block(x,h,z,23,6,22,'#472a48');
    for(let l=0;l<7;l++)kit.panel({at:[x-11+(l*13+i*3)%22,6+(l*7+i*9)%(h-6),z+14.6],size:[2.8,1.6,0],color:'#ffbb89',surface:'light'});
  }
  let seed=904;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Midtown past 35th: three ranks of towers, setbacks and masts, either side of Fifth.
  if(fake)for(let row=0;row<3;row++) for(const side of [-1,1]){
    const z=-418-row*17;
    let edge=19+row*2;
    for(let lot=0;lot<8;lot++){
      const w=12+rand()*18,x=side*(edge+w/2),depth=14+rand()*4;
      const h=lot===0?34+rand()*30:42+rand()*(row===2?120:88);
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
  // Far up Fifth the street walls close ranks (the avenue's slight rise toward the park,
  // compressed): a low hazy rank across the roadway hides where the ground meets the far plane.
  if(fake)for(let i=-6;i<=6;i++){
    const h=30+((i*i*29+i*7+100)%37);
    block(i*11,0,-447,11.4,h,10,'#3b2a4c');
    for(let l=0;l<3;l++)kit.panel({at:[i*11-4+l*3.6,5+((l*11+i*5+40)%Math.floor(h-8)),-441.9],size:[1.8,1.2,0],color:'#ffc779',surface:'light'});
  }
  // Distant headlights coming down Fifth toward the lens break up the long avenue.
  for(let i=0;i<24;i++){
    const x=Math.round(rand()*4-2)*3.5,z=-405-rand()*36;
    block(x,.03,z,1.9,1.4,4,'#241935');
    for(const dx of [-.66,.66])kit.panel({at:[x+dx,.89,z+2.1],size:[.55,.38,0],color:'#fff0cc',surface:'light'});
  }
}
