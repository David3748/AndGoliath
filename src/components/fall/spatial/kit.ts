import * as THREE from 'three';
import type { CityKit, Part, Surface } from './types';

const VS = /* glsl */`
#include <common>
#include <color_pars_vertex>
varying vec3 vN, vAnchor, vLocal, vFace, vScale;
varying float vDepth;
#ifdef MOVING
  attribute vec3 travel;
  uniform float uProgress;
#endif
void main(){
  #include <color_vertex>
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vec4 anchor=vec4(transformed,1.0);
  vScale=vec3(1.0);
  #ifdef USE_INSTANCING
    anchor=instanceMatrix*anchor;
    vScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  #endif
  #ifdef MOVING
    anchor.xyz+=travel*uProgress;
  #endif
  vec4 mvPosition=modelViewMatrix*anchor;
  gl_Position=projectionMatrix*mvPosition;
  vAnchor=anchor.xyz;
  vLocal=position; vFace=normal;
  vN=inverseTransformDirection(transformedNormal,viewMatrix);
  vDepth=-mvPosition.z;
}`;
const FS = /* glsl */`
#include <common>
#include <color_pars_fragment>
uniform vec3 uBase,uKey,uKeyColor,uShade,uFog,uRim;
uniform float uOpacity;
uniform float uSurface,uBoxInk,uFogNear,uFogFar;
varying vec3 vN,vAnchor,vLocal,vFace,vScale;
varying float vDepth;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(vec3(i,1.)),hash(vec3(i+vec2(1.,0.),1.)),f.x),mix(hash(vec3(i+vec2(0.,1.),1.)),hash(vec3(i+vec2(1.,1.),1.)),f.x),f.y);}
// Ben-Day dots on the plane they sit on (45 degrees, anchored in metres); gone before they alias.
float benday(vec3 p,vec3 N,float scale,float radius){
  vec3 a=abs(N);vec2 q=(a.y>.7?p.xz:a.x>a.z?p.zy:p.xy)*scale;
  q=mat2(.7071,-.7071,.7071,.7071)*q;
  float d=length(fract(q)-.5),fw=max(.015,fwidth(d));
  return (1.-smoothstep(radius-fw,radius+fw,d))*(1.-smoothstep(.28,.55,fw));
}
void main(){
  vec3 base=uBase;
  #if defined(USE_COLOR_ALPHA)
    base*=vColor.rgb;
  #elif defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)
    base*=vColor;
  #endif
  vec3 N=normalize(vN);
  float l=dot(N,uKey), aa=max(.014,fwidth(l));
  vec3 kt=uKeyColor/max(dot(uKeyColor,vec3(.299,.587,.114)),.001);
  vec3 low=mix(base*.23,uShade*.19,.35);
  vec3 mid=base*.57;
  vec3 high=base*mix(vec3(1.0),kt,.2)*.98;
  vec3 col=mix(low,mid,smoothstep(-.18-aa,-.18+aa,l));
  col=mix(col,high,smoothstep(.42-aa,.42+aa,l));
  // Looking uptown (-Z), the sun is low in the west (-X, screen left). The east
  // street wall takes a narrow copper key above the shadow of the west wall; the
  // west wall and the faces toward the lens sit in open plum-blue shade.
  float y=vAnchor.y;
  float shadowLine=44.-.30*vAnchor.x+.12*vAnchor.z+floor(vAnchor.z/28.)*2.;
  float sun=smoothstep(shadowLine-.28,shadowLine+.28,y);
  float gold=sun*max(0.,dot(N,normalize(vec3(-.62,.27,-.74))));
  vec3 dusk=mix(vec3(.073,.092,.235),vec3(.25,.272,.48),smoothstep(0.,112.,y));
  col=base*dusk+col*vec3(.115,.075,.133)+vec3(.005,.004,.015);
  col+=base*gold*vec3(1.65,.60,.21);
  col+=vec3(.041,.007,.012)*max(0.,N.z)*smoothstep(35.,100.,y);
  // A separate skylight makes real roofs/returns legible against the street-lit walls.
  col+=uRim*base*.10*max(0.0,N.y);
  float detail=1.0-smoothstep(60.0,210.0,vDepth);
  // Pigment is anchored to the building, never swimming over a finished frame.
  float tooth=hash(floor(vAnchor*18.0))-.5;
  float footprint=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
  float paperDetail=1.0-smoothstep(.02,.08,footprint);
  col*=1.0+tooth*.07*detail*paperDetail;
  // Printed shading follows the unlit architectural plane and fades before its
  // frequency becomes subpixel. It is not a pattern laid over the finished image.
  if(uSurface<2.5){
    float phase=dot(vAnchor,vec3(2.2,1.2,.9));float fw=max(.001,fwidth(phase));
    float hatch=1.0-smoothstep(.025-fw*.5,.025+fw*.5,abs(fract(phase)-.5));
    col*=1.0-hatch*.20*(1.0-smoothstep(-.18,.12,l))*(1.0-smoothstep(.14,.32,fw));
  }
  if(uSurface<.5 && abs(N.y)<.1){
    // Broken brick bond, anchored in metres; dissolve mortar at grazing angles.
    vec2 brick=vec2(dot(vAnchor.xz,abs(N.zx)),y)*vec2(2.15,5.);
    vec2 fw=fwidth(brick);brick.x+=mod(floor(brick.y),2.)*.5;
    vec2 line=abs(fract(brick)-.5);
    col*=1.+(hash(vec3(floor(brick),1.))-.5)*.19*(1.-smoothstep(.15,.49,fw.y));
    col+=vec3(.024,.009,.013)*smoothstep(.422,.49,max(line.x,line.y))*(1.-smoothstep(.14,.43,max(fw.x,fw.y)));
  }
  if(uSurface>7.5){
    // Mullions, shades and darker floor-level clutter cut the lit rooms.
    vec2 uv=vLocal.xy+.5;
    float room=step(.82,vScale.y)*step(.86,vScale.x)*uBoxInk;
    float bar=1.-smoothstep(.018,.018+max(.001,fwidth(uv.x)),abs(uv.x-.5));
    float blind=smoothstep(.65,.68,uv.y);
    float desk=step(uv.y,.13+.13*hash(vec3(floor(vAnchor.xz*2.),1.)));
    col=base*mix(.72,1.29,clamp(uv.y,0.,1.))*mix(1.,1.-max(bar*.84,max(blind*.36,desk*.51)),room);
    if(N.y>.97 && y<.1){
      // A head- or tail-lamp reflected in wet asphalt: a brushed tapering streak, hot at the lamp, bare at its far end.
      float t=base.g<base.r*.5?1.-uv.y:uv.y;
      float grain=hash(vec3(floor(vAnchor.x*9.),floor(vAnchor.z*.9),4.));
      // two parallel bristle strokes, each broken into dashes that thin out away from the lamp
      float strand=abs(fract(uv.x*2.+.25)-.5)*2.;
      float w=mix(.9,.1,t)*(.65+.35*grain);
      float dash=hash(vec3(floor(uv.x*2.+.25),floor(uv.y*9.),6.));
      if(strand>w || dash<t*.55) discard;
      col=base*mix(1.2,.3,t)*(1.-.25*grain);
    }
  }
  else if(uSurface>6.5){
    col=base*.46;
    float lumB=dot(base,vec3(.299,.587,.114));
    if(N.y>.97 && y<.4){
      float broken=hash(vec3(floor(vAnchor.x*.96),floor(vAnchor.z*6.4),1.));
      float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
      float near=1.-smoothstep(.05,.45,fp);
      if(lumB>.5){
        // Road paint: chalky, laid by a wide brush, worn by tyres. The edge breaks along the direction of travel (z)
        // and the wheel tracks lift flakes out of it, so the asphalt shows through.
        vec2 pd=(vec2(.5)-abs(vLocal.xy))*vScale.xy;
        float e=min(pd.x,pd.y);
        float fibre=hash(vec3(floor(vAnchor.x*24.),floor(vAnchor.z*3.),2.));
        float track=smoothstep(.45,.95,vnoise(vec2(vAnchor.x*.9,vAnchor.z*.16)));
        float bite=(.05+.05*fibre+.06*track)*near;
        if(e<min(bite,.3*min(vScale.x,vScale.y))) discard;
        if(hash(vec3(floor(vAnchor.x*34.),floor(vAnchor.z*2.4),3.))<track*.36*near) discard;
        col=base*(.8+.2*fibre)*vec3(1.,.96,.94);
        col=mix(col,col*vec3(.9,.8,1.),smoothstep(.2,.9,vnoise(vAnchor.xz*vec2(2.,.5))));
      } else {
        // Wet asphalt. The sky's coral sits in broad puddles with a halftone rim; long brushed strokes
        // run down the lanes where lamps, signals and tail-lights reflect.
        vec2 q=vAnchor.xz;
        float pud=vnoise(q*vec2(.16,.07)+3.)*.65+vnoise(q*vec2(.5,.21))*.35;
        float sheet=smoothstep(.56,.6,pud);
        vec2 hq=q*3.2;
        float dd=length(fract(hq+vec2(.5*mod(floor(hq.y),2.),0.))-.5);
        float rimDots=(1.-smoothstep(.2,.2+max(.04,fwidth(dd)),dd))*smoothstep(.5,.56,pud)*(1.-sheet)*near;
        col=mix(col,vec3(.4,.14,.2)+uRim*.05,sheet*.5);
        col+=vec3(.22,.06,.07)*rimDots;
        // vertical strokes, one lane-wide cell each, broken in z
        float cx=floor(q.x*1.35),hx=hash(vec3(cx,7.,1.));
        float zc=floor(q.y*.085+hx*31.),hz=hash(vec3(cx,zc,5.));
        float within=fract(q.y*.085+hx*31.);
        float across=abs(fract(q.x*1.35)-.5)*2.;
        float stroke=step(.74,hz)*(1.-smoothstep(.2,.95,across))*smoothstep(.0,.15,within)*(1.-smoothstep(.55,1.,within));
        vec3 sc=hz>.93?vec3(.62,.08,.1):hz>.84?uRim*.7:vec3(.72,.3,.085);
        col+=sc*stroke*(.3+.3*broken);
        col+=vec3(.54,.097,.03)*exp(-.32*abs(vAnchor.x+1.8))*smoothstep(20.,125.,-vAnchor.z)*(.18+.5*broken);
        col+=vec3(.11,.033,.011)*exp(-abs(abs(vAnchor.x)-13.))*(.1+broken);
      }
    }
  } // flat street/lettering
  else if(uSurface>5.5){ // water: long sparse brushed reflections, no image/simulation
    float stroke=step(.79,hash(vec3(floor(vAnchor.x*.32),floor(vAnchor.z*3.0),0.0)));
    col=mix(base*.62,mix(base,uRim,.28),stroke*.35);
  }
  else if(uSurface>4.5){ // enamel and iron: flat cel colour, a hot rim from the sunset down the avenue, a cool one from the sky
    col*=.8;
    vec3 V=normalize(cameraPosition-vAnchor);
    float fres=pow(1.-clamp(dot(N,V),0.,1.),2.2);
    float lumM=dot(base,vec3(.299,.587,.114));
    float toGlow=smoothstep(-.15,.55,dot(N,normalize(vec3(-.3,.32,-.9))));
    // taxi yellow stays yellow in the canyon's shade: the cab is the one saturated note in the street
    float cab=step(.6,base.r)*step(.28,base.g)*step(base.b,.2);
    col=mix(col,base*vec3(1.1,.82,.5),cab*.9);
    float rimHot=smoothstep(.35,.42,fres*toGlow);
    col+=vec3(.78,.3,.08)*(.4+.9*lumM)*rimHot*.8;
    col+=uRim*.35*smoothstep(.45,.52,fres*(1.-toGlow))*.5;
    // Ben-Day dots in the shaded plane, bigger the deeper the shade
    float shade=1.-smoothstep(-.18-aa,-.18+aa,l);
    float r=mix(.14,.34,clamp((-.18-l)*1.6,0.,1.));
    col=mix(col,col*vec3(.45,.4,.62),benday(vAnchor,N,5.5,r)*shade*.9);
    // a cut-glass cel glint on the lit enamel, once, where the bodywork turns
    float gl=dot(reflect(-V,N),normalize(vec3(-.5,.45,-.74)));
    col+=vec3(.95,.62,.4)*smoothstep(.94,.955,gl)*(1.-shade);
  } // iron
  else if(uSurface>3.5){ // roof seams follow the actual surface
    float seam=1.0-smoothstep(.02,.06,abs(fract(vAnchor.x*.45+vAnchor.z*.08)-.5));
    col*=1.0-seam*.16*detail;
  }
  else if(uSurface>2.5){ // glass carries a designed diagonal reflection, not a random glow
    float u=dot(vAnchor.xz,abs(N.zx));
    float pane=hash(vec3(floor(u/3.),floor(y/10.8),1.));
    float glint=1.-smoothstep(.0,1.7,abs(y-u*.32-96.));
    col+=vec3(.26,.075,.029)*glint;
    float band=y+u*.42+pane*2.;
    float r=smoothstep(27.,30.,band)*(1.-smoothstep(42.,43.,band));
    col+=mix(vec3(.005,.014,.058),vec3(.035,.101,.197),pane)*(.14+.22*r);
    col+=vec3(.32,.052,.026)*r*sun*(.2+.8*pane);
    col+=vec3(.016,.021,.06)*smoothstep(5.,95.,y)*pane;
    if(y<4.6){ // a car's or a shopfront's low glass: dark plum with a hard diagonal sky streak
      float dg=fract((u*.85-y*1.6)*.55);
      col=base*.8+vec3(.06,.03,.07)+vec3(.55,.24,.16)*(1.-smoothstep(.05,.09,abs(dg-.5)))*.55+vec3(.25,.13,.15)*(1.-smoothstep(.2,.24,abs(dg-.5)))*.3;
    }
    // Reflected roofline and sky catch in continuous vertical strips.
    float reflected=77.+floor(14.*sin(floor(u*.12)*2.7))+u*.24;
    col+=vec3(.068,.049,.117)*smoothstep(reflected,reflected+.65,y)*(.55+.45*pane);
  }
  if(uSurface>.5 && uSurface<1.5 && N.y>.97 && y>.1 && y<.2){
    // Pavement: poured slabs with hand-inked seams, and warm shop-light spilled out of the ground floors.
    vec2 p=vAnchor.xz;
    float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
    float near=1.-smoothstep(.06,.5,fp);
    vec2 sl=p/1.52;vec2 ln=abs(fract(sl)-.5);
    float seam=smoothstep(.47,.495,max(ln.x,ln.y))*near*(.45+.55*hash(vec3(floor(sl*2.),3.)));
    col*=(.92+.16*hash(vec3(floor(sl),9.)))*(1.-.38*seam);
    float wall=vAnchor.x<0.?vAnchor.x+20.:20.5-vAnchor.x;
    float bay=floor(p.y/6.5),across=abs(fract(p.y/6.5)-.5)*2.;
    float lit=step(.26,hash(vec3(bay,sign(vAnchor.x),11.)));
    float spill=lit*exp(-max(wall,0.)*.36)*(1.-smoothstep(.55,1.,across+wall*.05))*step(0.,wall)*step(wall,9.);
    col+=vec3(.5,.2,.055)*smoothstep(.2,.24,spill)*.65+vec3(.4,.2,.07)*smoothstep(.46,.5,spill)*.7;
    if(y>.162) col+=vec3(.3,.11,.05)*near; // the kerb's lit edge
  }
  // Fine pen at real box edges. Window frames, cornices and returns are geometry.
  vec3 d=(vec3(.5)-abs(vLocal))*vScale;
  vec3 a=abs(vFace);float edge=a.x>.5?min(d.y,d.z):a.y>.5?min(d.x,d.z):min(d.x,d.y);
  float penWidth=mix(1.5,.4,smoothstep(20.0,180.0,vDepth));
  float enamel=step(4.5,uSurface)*step(uSurface,5.5);
  penWidth*=1.0+.9*enamel*(1.0-smoothstep(40.0,120.0,vDepth));
  float pen=(1.0-smoothstep(0.0,max(.003,fwidth(edge))*penWidth,edge))*uBoxInk;
  col=mix(col,vec3(.018,.026,.045),pen*mix(.7,.92,enamel));
  float fog=smoothstep(12.,220.,vDepth);
  float canyon=exp(-abs(vAnchor.x)*.046);
  vec3 mist=mix(uFog,vec3(.47,.085,.099),canyon*.62);
  col=mix(col,mist,fog*(uSurface>7.5?.46:.68));
  col+=vec3(.39,.091,.044)*smoothstep(151.,390.,vDepth)*(.44+.56*canyon);
  gl_FragColor=vec4(col,uOpacity);
  #include <colorspace_fragment>
}`;
const SURFACE: Record<Surface,number> = {brick:0,stone:1,plaster:2,glass:3,roof:4,metal:5,water:6,flat:7,light:8};
type Shape = 'box'|'panel'|'cylinder'|'cone'|'gable'|'orb'|NonNullable<Part['profile']>;

// Station lofts, in a unit bounding box. The short axis is across the car;
// controlling the ends independently gives the glass a windshield and a boot.
function loft(stations:number[][],rx:number,rz:number) {
  const p:number[]=[],idx:number[]=[], n=16;
  for(const [y,w,rear,nose] of stations){
    for(let j=0;j<n;j++){
      const a=(j>>2)*Math.PI/2+(j%4)*Math.PI/6;
      const sx=j>=8?-1:1,sz=j>=4&&j<12?-1:1;
      p.push(w*((1-rx)*sx+rx*Math.sin(a)),y,
        (sz>0?nose:rear)+rz*(Math.cos(a)-sz));
    }
  }
  const top=(stations.length-1)*n;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let a=0;a<top;a+=n)idx.push(a+i,a+j,a+i+n,a+j,a+j+n,a+i+n);
    if(i>0&&j!==0)idx.push(0,j,i,top,top+i,top+j);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
function leafMass(){
  // Unequal scallops and asymmetric shoulders instead of rows of spheres.
  const g=new THREE.IcosahedronGeometry(.5,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=.98+.125*Math.sin(x*21+y*13)*Math.cos(z*17-y*8)+.13*Math.sin(z*8-x*9);
    p.setXYZ(i,x*r+y*.16,y*r+.05*Math.cos(13*z),z*r);
  }
  // Retain the leaf clump's smooth normal field over the irregular outline.
  return g;
}
function profileShape(key:NonNullable<Part['profile']>){
  switch(key){
    case 'crown':return leafMass();
    case 'coach':return loft([[-.5,.416,-.45,.44],[-.31,.49,-.491,.49],[.04,.5,-.5,.5],[.35,.486,-.49,.475],[.5,.408,-.451,.324]],.39,.069);
    case 'canopy':return loft([[-.5,.5,-.5,.5],[-.32,.495,-.46,.445],[.32,.424,-.3,.244],[.5,.36,-.25,.182]],.36,.079);
    case 'fillet':return loft([[-.5,.395,-.445,.445],[-.36,.5,-.5,.5],[.36,.5,-.5,.5],[.5,.395,-.445,.445]],.31,.085);
  }
}

function gableGeometry(){
  // Ridge along Z; true triangular end faces and pitched roof planes.
  const points=[[-.5,-.5,-.5],[.5,-.5,-.5],[0,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[0,.5,.5]];
  const tris=[0,2,1,3,4,5,0,3,5,0,5,2,2,5,4,2,4,1,0,1,4,0,4,3];
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(tris.flatMap(i=>points[i]),3));geo.computeVertexNormals();return geo;
}

export interface KitRuntime extends CityKit {
  opacity: {value:number};
  progress: {value:number};
  /** Light, fog and opacity uniforms shared by every material of this set (the real city's too). */
  shared: Record<string,THREE.IUniform>;
  finish(): void;
  light(look:{key:THREE.Vector3;keyColor:THREE.Color;shade:THREE.Color;rimColor:THREE.Color},fog:THREE.Color):void;
  dispose():void;
  stats():{parts:number;draws:number};
}

export interface CityPaint {surface:string; sky:string}

// Each painter ships in the set's own lazy chunk. Share only the geometry
// attributes and noise/print helpers: Fifth's light is deliberately local.
function citySurface(paint:CityPaint){
  return FS.slice(0,FS.indexOf('void main()'))+paint.surface+'\n'+
    FS.slice(FS.indexOf('void main()'),FS.indexOf('  float l=dot(N,uKey)'))+`
    gl_FragColor=vec4(paintCity(base,N),uOpacity);
    #include <colorspace_fragment>
  }`;
}

function citySky(paint:CityPaint,uOpacity:THREE.IUniform){
  const mat=new THREE.ShaderMaterial({uniforms:{uOpacity},depthWrite:false,
    vertexShader:`varying vec3 ray;
    void main(){
      ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
    fragmentShader:`varying vec3 ray;uniform float uOpacity;
    ${paint.sky}
    void main(){gl_FragColor=vec4(paintSky(normalize(ray)),uOpacity);}`});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  mesh.frustumCulled=false;mesh.renderOrder=10;mesh.name='Painted horizon';
  return mesh;
}

/** Tiny production kit: author many architectural forms, submit a handful of instanced draws. */
export function makeCityKit(paint?:CityPaint):KitRuntime{
  const fragment=paint?'varying vec3 toEye;\n'+citySurface(paint):FS;
  const vertex=paint?'varying vec3 toEye;\n'+VS.replace('vDepth=-mvPosition.z;',`
    vDepth=-mvPosition.z;
    toEye=cameraPosition-(modelMatrix*anchor).xyz;`):VS;
  const root=new THREE.Group();root.name='SpatialCity';
  const shapes:Partial<Record<Shape,THREE.BufferGeometry>>={box:new THREE.BoxGeometry(1,1,1),panel:new THREE.PlaneGeometry(1,1),cylinder:new THREE.CylinderGeometry(.5,.5,1,12),cone:new THREE.ConeGeometry(.5,1,12),gable:gableGeometry(),orb:new THREE.IcosahedronGeometry(.5,1)};
  const batches=new Map<string,{shape:Shape;surface:Surface;parts:Part[]}>();
  const mats=new Map<string,THREE.ShaderMaterial>();
  const common={uProgress:{value:0},uOpacity:{value:1},uKey:{value:new THREE.Vector3(-.6,.7,.35).normalize()},uKeyColor:{value:new THREE.Color('#ffd9a4')},uShade:{value:new THREE.Color('#303c59')},uFog:{value:new THREE.Color('#46566a')},uRim:{value:new THREE.Color('#91b8ca')},uFogNear:{value:85},uFogFar:{value:235}};
  let parts=0,draws=0,finished=false;
  const material=(surface:Surface,color:string,edge=false)=>{
    const key=`${surface}/${color}/${edge}`;let mat=mats.get(key);
    if(!mat){mat=new THREE.ShaderMaterial({uniforms:{...common,uBase:{value:new THREE.Color(color)},uSurface:{value:SURFACE[surface]},uBoxInk:{value:edge?1:0}},vertexShader:vertex,fragmentShader:fragment,side:surface==='water'?THREE.DoubleSide:THREE.FrontSide});mat.name=key;mats.set(key,mat);}
    return mat;
  };
  const add=(shape:Shape,p:Part)=>{if(finished)throw new Error('City kit already finished');const surface=p.surface??'stone';const key=`${shape}/${surface}`;if(!batches.has(key))batches.set(key,{shape,surface,parts:[]});batches.get(key)!.parts.push(p);parts++;};
  return {root,opacity:common.uOpacity,progress:common.uProgress,shared:common,
    box:p=>add(p.profile??'box',p),panel:p=>add('panel',p),cylinder:p=>add('cylinder',p),cone:p=>add('cone',p),gable:p=>add('gable',p),orb:p=>add('orb',p),
    material:(s,c)=>material(s,c),add:o=>{root.add(o);draws++;},
    finish(){
      if(finished)return;finished=true;
      if(paint){
        // Ribs, sweeps, hulls, vaults and tracery: bake rigid transforms into
        // set metres before printing so one stroke spans a whole building.
        const groups=new Map<Surface,THREE.Mesh[]>();
        for(const o of root.children){
          if(!(o instanceof THREE.Mesh)||o instanceof THREE.InstancedMesh||!mats.has(o.material.name))continue;
          const surface=o.material.name.split('/')[0] as Surface;
          const group=groups.get(surface)??[];group.push(o);groups.set(surface,group);
        }
        for(const [surface,meshes] of Array.from(groups)){
          const mat=material(surface,'#fff');
          mat.vertexColors=true;
          const pos:number[]=[],norm:number[]=[],index:number[]=[],rgb:number[]=[];
          for(const m of meshes){
            m.updateMatrix();const g=m.geometry.clone().applyMatrix4(m.matrix);
            const offset=pos.length/3,p=g.getAttribute('position'),n=g.getAttribute('normal');
            const pigment=(m.material as THREE.ShaderMaterial).uniforms.uBase.value as THREE.Color;
            for(let i=0;i<p.count;i++){
              rgb.push(pigment.r,pigment.g,pigment.b);
              pos.push(p.getX(i),p.getY(i),p.getZ(i));
              norm.push(n.getX(i),n.getY(i),n.getZ(i));
            }
            for(let i=0;i<(g.index?.count??p.count);i++)index.push(offset+(g.index?.getX(i)??i));
            root.remove(m);g.dispose();m.geometry.dispose();draws--;
          }
          const merged=new THREE.BufferGeometry();
          merged.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
          merged.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
          merged.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
          merged.setIndex(index);root.add(new THREE.Mesh(merged,mat));draws++;
        }
        root.add(citySky(paint,common.uOpacity));draws++;
      }
      const dummy=new THREE.Object3D(),col=new THREE.Color();
      for(const {shape,surface,parts:list} of Array.from(batches.values())){
        const geometry=shapes[shape]??(shapes[shape]=profileShape(shape as NonNullable<Part['profile']>));
        const mesh=new THREE.InstancedMesh(geometry,material(surface,'#ffffff',shape==='box'||shape==='panel'),list.length);
        list.forEach((p,i)=>{dummy.position.fromArray(p.at);dummy.scale.set(p.size[0],p.size[1],shape==='panel'?1:p.size[2]);const r=p.rotate??[0,0,0];dummy.rotation.set(r[0],r[1],r[2]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,col.set(p.color));});
        if(list.some(p=>p.travel)){
          mesh.geometry=mesh.geometry.clone();
          mesh.geometry.setAttribute('travel',new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(p=>p.travel??[0,0,0])),3));
          mesh.material.defines.MOVING=1;
          mesh.frustumCulled=false;
        }
        mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        mesh.computeBoundingSphere();mesh.name=`${shape}-${surface}-${list.length}`;mesh.raycast=()=>{};root.add(mesh);draws++;
      }
      batches.clear();
    },
    light(look,fog){common.uKey.value.set(look.key.x,Math.max(.22,Math.abs(look.key.y)*.6),look.key.z).normalize();common.uKeyColor.value.copy(look.keyColor);common.uShade.value.copy(look.shade);common.uRim.value.copy(look.rimColor);common.uFog.value.copy(fog);},
    stats:()=>({parts,draws}),
    dispose(){const geos=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.InstancedMesh)o.dispose();if(o instanceof THREE.Mesh){geos.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));}});Object.values(shapes).forEach(g=>geos.add(g));mats.forEach(m=>materials.add(m));geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());root.clear();},
  };
}
