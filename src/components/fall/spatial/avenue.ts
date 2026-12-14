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
    // Gouache palette: sRGB hex-ish bytes to the linear values the page's post pass expects.
    vec3 hx(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
    // Cloud field: two octaves of stretched value noise plus a horizontal brush-stroke term.
    float body(vec2 u,float brush){return cloud(u)*.64+cloud(u*2.31)*.28+brush;}
    void main(){
      vec3 r=normalize(ray);vec2 p=vec2(atan(r.x,-r.z),asin(r.y));
      float h=p.y; vec2 sunAt=vec2(-.66,.075);
      vec2 sd=vec2((p.x-sunAt.x)*cos(h),h-sunAt.y);float d=length(sd);
      float aa=max(fwidth(h),.0006);
      // ---- banded gradient: flat gouache bands with brush-ragged edges ----
      float g=h+(cloud(vec2(p.x*2.4,h*34.))-.5)*.016+sin(p.x*3.1)*.012;
      float w=.0045;
      vec3 c=hx(255.,201.,128.);
      c=mix(c,hx(249.,160.,104.),smoothstep(.04-w,.04+w,g));
      c=mix(c,hx(240.,128.,108.),smoothstep(.1-w,.1+w,g));
      c=mix(c,hx(214.,98.,120.),smoothstep(.19-w,.19+w,g));
      c=mix(c,hx(160.,84.,122.),smoothstep(.3-w,.3+w,g));
      c=mix(c,hx(112.,70.,122.),smoothstep(.41-w,.41+w,g));
      c=mix(c,hx(68.,54.,104.),smoothstep(.53-w,.53+w,g));
      c=mix(c,hx(34.,33.,70.),smoothstep(.68-w,.68+w,g));
      // ---- the sun's halo: three flat rings, then a halftone glow ----
      float ang=atan(sd.y,sd.x);
      float wob=(cloud(vec2(ang*2.2+3.,1.))-.5)*.004;
      float dd=d+wob;
      c=mix(c,hx(255.,190.,120.),(1.-smoothstep(.2-aa,.2+aa,dd))*.34);
      c=mix(c,hx(255.,206.,134.),(1.-smoothstep(.125-aa,.125+aa,dd))*.42);
      c=mix(c,hx(255.,226.,160.),(1.-smoothstep(.078-aa,.078+aa,dd))*.55);
      // Ben-Day dots in the glow (light on the coral) and in the zenith's dark (deep indigo).
      float cs=.0065;vec2 gq=mat2(.866,.5,-.5,.866)*vec2(p.x*cos(h*.5),h)/cs;
      vec2 gf=fract(gq)-.5;float gd=length(gf),gw=length(fwidth(gq))*.7;
      float glow=exp(-5.2*d);
      float dotR=.58*clamp((glow-.1)/.34,0.,1.)*(1.-smoothstep(.34,.4,glow));
      c=mix(c,hx(255.,224.,160.),(1.-smoothstep(dotR-gw,dotR+gw,gd))*step(.001,dotR)*.55);
      float zen=smoothstep(.3,.8,h);
      c=mix(c,hx(24.,22.,52.),(1.-smoothstep(.62*zen-gw,.62*zen+gw,gd))*step(.02,zen)*.62);
      // ---- clouds: flat plum bodies, lit from below in two toon steps (coral, then gold toward the sun) ----
      vec2 u=p*vec2(4.2,40.);u.y+=sin(p.x*7.)*.62+sin(p.x*17.+1.)*.16;
      float brush=(cloud(u*vec2(.9,15.))-.5)*.1;
      float lim=1.-smoothstep(.5,.9,h);
      float m=smoothstep(.57,.585,body(u,brush))*lim*smoothstep(.01,.035,h);
      float m1=smoothstep(.57,.585,body(u-vec2(0.,.55),brush))*lim*smoothstep(.01,.035,h);
      float m2=smoothstep(.57,.585,body(u-vec2(0.,1.3),brush))*lim*smoothstep(.01,.035,h);
      float sunNear=exp(-1.6*abs(p.x-sunAt.x));
      vec3 bodyC=mix(hx(138.,78.,112.),hx(48.,42.,84.),smoothstep(.1,.55,h));
      vec3 rim1=mix(hx(238.,134.,109.),hx(255.,196.,118.),sunNear);
      vec3 rim2=mix(hx(255.,160.,104.),hx(255.,226.,150.),sunNear);
      c=mix(c,bodyC,m*.9);
      c=mix(c,rim1,m*(1.-m2)*.9);
      c=mix(c,rim2,m*(1.-m1)*.95);
      // ---- the disc: pale core, gold shoulder, a hard painted rim ----
      float R=.05;
      c=mix(c,hx(255.,214.,120.),1.-smoothstep(R-aa,R+aa,dd));
      c=mix(c,hx(255.,244.,196.),1.-smoothstep(R*.62-aa,R*.62+aa,dd));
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
    // At four hundred metres the same open Miata reduces to three strokes.
    kit.box({at:[x,.47,z],size:[1.66,.57,3.97],color:'#ffdf12',surface:'metal'});
    kit.box({at:[x,.99,z+.25],size:[1.39,.69,.08],rotate:[-.81,0,0],color:'#547087',surface:'glass'});
    for(const dx of [-.54,.54])kit.panel({at:[x+dx,.82,z+1.74],size:[.29,.24,0],color:'#fff0cc',surface:'light'});
  }
}
