import * as THREE from 'three';
import { FACADE_GLSL } from './paint/facade';
import { LANDMARK_GLSL } from './paint/landmark';
import { ATMOSPHERE_GLSL } from './paint/atmosphere';

// The real Midtown massing under the set's look. Geometry: the NYC 3-D Building Model (City of New
// York, NYC Open Data; see docs/art-direction/spatial-new-york.md), cropped to what the lens sees and
// remapped onto the set by scripts/city/fifth_glb.mjs. Every roof, setback and tower is real; the
// windows, piers, spandrels, cornice caps, shopfronts and ink are drawn here from each façade's own
// width and height, so a building reads detailed without a heavy mesh. One draw call.
//
// Vertex data (quantized, see the converter): position in 1/32 m; normal; colour = sRGB base, alpha =
// style * 64 + seed (style 0 masonry, 1 Deco piers, 2 curtain wall, 3 the Empire State); _face = (u along
// the wall from its left edge, the wall's width, its bottom and top), decimetres; u < 0 marks a roof.
export const REAL_CITY_URL = '/models/nyc-fifth.glb';
/** The same model without what stands inside the hand-built blocks (|x| < 112, 30th to 35th). */
export const REAL_CITY_RING_URL = '/models/nyc-fifth-ring.glb';
export const REAL_CITY_UNIT = 1 / 32;

const VS = /* glsl */`
attribute vec4 color;
attribute vec4 _face;
uniform float uUnit;
varying vec3 vN, vA;
varying vec4 vC, vF;
varying float vDepth;
void main(){
  vA=position*uUnit;
  vN=normal;
  vC=color; vF=_face*.1;
  vec4 mv=modelViewMatrix*vec4(position,1.0);
  vDepth=-mv.z;
  gl_Position=projectionMatrix*mv;
}`;

const FS = /* glsl */`
uniform vec3 uKey,uKeyColor,uShade,uFog,uRim;
uniform float uOpacity;
varying vec3 vN, vA;
varying vec4 vC, vF;
varying float vDepth;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
// A soft-edged box in a unit cell: 1 inside [a, b] on both axes.
float cellBox(vec2 f,vec2 a,vec2 b,vec2 w){
  vec2 i=smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));return i.x*i.y;
}
${FACADE_GLSL}
${LANDMARK_GLSL}
${ATMOSPHERE_GLSL}
void main(){
  vec3 base=lin(vC.rgb);
  float code=floor(vC.a*255.+.5),style=floor(code/64.),seed=mod(code,64.);
  vec3 N=normalize(vN);
  float y=vA.y;
  bool wall=vF.x>-.05;
  vec3 alb=base;float lit=0.;vec3 litC=vec3(0.);float glassy=style>1.5&&style<2.5?1.:0.;
  float detail=1.0-smoothstep(60.0,210.0,vDepth);
  // The moulded west-corner facade has its own irregular sash bays. Leave
  // the survey mesh intact behind those recesses, but don't print a second
  // row of windows straight through the piers.
  bool carved=wall&&seed==13.&&style<.5&&vF.w>32.7&&vF.w<32.9&&vA.x<0.&&vA.z< -57.&&vA.z> -73.2;
  if(wall){
    float u=vF.x,W=max(vF.y,.1),y0=vF.z,y1=vF.w;
    // Bays and floors from the wall's real size (set metres: 0.7 x real).
    float bay=style<.5?1.9:style<1.5?1.5:style<2.5?1.05:1.25;
    float flo=style<2.5&&style>1.5?2.7:2.52;
    float nb=max(1.,floor(W/bay+.5)),bw=W/nb;
    float gy=4.2;
    vec2 g=vec2(u/bw,(y-gy)/flo);
    vec2 f=fract(g),cell=floor(g);
    vec2 fw=max(fwidth(g),vec2(.0005));
    float fade=1.-smoothstep(.22,.6,max(fw.x,fw.y));   // the grid dissolves to its average before it aliases
    vec2 aw=fw*.75;
    vec3 voidC=lin(vec3(.102,.11,.18));
    vec3 trim=alb;
    float win=0.,cover=0.;
    if(style<.5){ win=cellBox(f,vec2(.27,.2),vec2(.73,.78),aw); cover=.26; }
    else if(style<1.5){ // Deco: continuous piers, recessed dark spandrels
      win=cellBox(f,vec2(.2,.14),vec2(.8,.86),aw); cover=.5;
      float sp=cellBox(f,vec2(.2,-.2),vec2(.8,.14),aw)+cellBox(f,vec2(.2,.86),vec2(.8,1.2),aw);
      alb=mix(alb,lin(vec3(.227,.204,.314)),clamp(sp,0.,1.)*fade);
    }
    else if(style<2.5){ win=cellBox(f,vec2(.06,.24),vec2(.94,.98),aw); cover=.7; voidC=alb*.9;
      alb=mix(lin(vec3(.424,.471,.561)),lin(vec3(.275,.325,.435)),step(.5,f.y)); }
    else { win=cellBox(f,vec2(.24,.16),vec2(.76,.84),aw); cover=.4;
      alb=mix(alb,lin(vec3(.55,.56,.62)),cellBox(f,vec2(.24,-.2),vec2(.76,.16),aw)*fade); }
    float upper=step(gy,y)*step(y,y1-.9);
    // Lit rooms: ~3%, clustered on "hot" floors (a tenant working late), never on the cornice.
    float r=hash(vec3(seed,cell.x,cell.y)),hot=step(hash(vec3(seed,cell.y,7.))*(1.-.4*step(2.5,style)),.1);
    float p=mix(.022,.4,hot);
    float on=step(r,p)*upper*win;
    vec3 lc=r<p*.12?vec3(.725,.804,.878):mix(vec3(1.,.773,.549),vec3(.949,.643,.431),hash(vec3(cell,seed)));
    // Shades drawn halfway in some dark windows.
    float shade=step(p,r)*step(r,p+.07)*step(1.-.35-.4*hash(vec3(cell,seed+3.)),f.y);
    vec3 wc=mix(voidC,lin(vec3(.231,.2,.282)),shade);
    // Storefronts along the ground floor: big lit glass between narrow piers, a dark fascia above.
    float sfu=fract(u/max(4.,W/max(1.,floor(W/6.5+.5))));
    float shop=(1.-step(gy-.9,y))*step(.6,y)*smoothstep(.08,.1,sfu)*(1.-smoothstep(.9,.92,sfu))*step(y0,.5);
    float fascia=step(gy-.9,y)*step(y,gy)*step(y0,.5);
    alb=mix(alb,alb*.55,fascia);
    vec3 shopC=mix(vec3(.953,.698,.478),vec3(.965,.784,.58),hash(vec3(floor(u/6.),seed,2.)));
    // Cornice cap and the shadow under it, on every top edge (setbacks too).
    float cap=step(y1-.65,y)*step(3.,y1-y0),under=step(y1-1.05,y)*step(y,y1-.65)*step(3.,y1-y0);
    alb=mix(alb,alb*1.22+.015,cap)*mix(1.,.6,under);
    float wmix=win*upper*(1.-cap-under);
    alb=mix(alb,mix(alb,wc,cover),1.-fade)+(wc-alb)*wmix*fade;
    lit=on*fade+(1.-fade)*p*cover*upper*.6;
    litC=lc;
    if(shop>.5){lit=max(lit,.85*step(hash(vec3(floor(u/6.),seed,5.)),.8));litC=shopC;}
    if(carved){alb=lin(vec3(.44,.29,.315));lit=0.;}
    else if(style<1.5&&vDepth<145.){
      // One tenant across several bays, its shades in different positions.
      float unit=hash(vec3(floor(cell.x/3.),cell.y,seed+2.));
      float pane=clamp(wmix*fade,0.,1.);
      float sash=1.-smoothstep(.012,.015+aw.y,abs(f.y-.56));
      float curtain=smoothstep(.48+.34*r,.51+.34*r,f.y)*step(.46,unit);
      float split=1.-smoothstep(.018,.022+aw.x,abs(f.x-.5));
      alb=mix(alb,vec3(.074,.054,.115),curtain*pane*.64);
      alb=mix(alb,voidC,(sash+.7*split)*pane*.5);
      lit*=1.-clamp((.85*sash+.56*split+.47*curtain)*pane,0.,.9);
      // Narrower shop lights with recessed doorways and a high transom.
      if(shop>.5){
        float post=1.-smoothstep(.023,.04,abs(fract(sfu*4.)-.5));
        float rail=1.-smoothstep(.053,.1,abs(y-2.65));
        lit*=mix(.30,.89,smoothstep(.5,3.1,y))*(1.-.95*max(rail,post));
      }
    }
  } else {
    // Roofs: tar and gravel with seams, bulkhead-dark.
    alb=mix(base*.45,lin(vec3(.204,.188,.247)),.6);
    float seam=1.0-smoothstep(.02,.06,abs(fract(vA.x*.45+vA.z*.08)-.5));
    alb*=1.0-seam*.16*detail;
  }
  // ---- the set's light (kit.ts): toon bands, low western sun on the east wall, plum dusk below ----
  float l=dot(N,uKey), aa=max(.014,fwidth(l));
  vec3 kt=uKeyColor/max(dot(uKeyColor,vec3(.299,.587,.114)),.001);
  vec3 low=mix(alb*.23,uShade*.19,.35),mid=alb*.57,high=alb*mix(vec3(1.0),kt,.2)*.98;
  vec3 col=mix(low,mid,smoothstep(-.18-aa,-.18+aa,l));
  col=mix(col,high,smoothstep(.42-aa,.42+aa,l));
  float shadowLine=44.-.30*vA.x+.12*vA.z+floor(vA.z/28.)*2.;
  float sun=smoothstep(shadowLine-.28,shadowLine+.28,y);
  float gold=sun*max(0.,dot(N,normalize(vec3(-.62,.27,-.74))));
  vec3 dusk=mix(vec3(.073,.092,.235),vec3(.25,.272,.48),smoothstep(0.,112.,y));
  col=alb*dusk+col*vec3(.115,.075,.133)+vec3(.005,.004,.015);
  col+=alb*gold*vec3(1.65,.60,.21);
  col+=vec3(.041,.007,.012)*max(0.,N.z)*smoothstep(35.,100.,y);
  col+=uRim*alb*.10*max(0.0,N.y);
  // Glass picks up the sunset in a diagonal band, as the set's curtain walls do.
  if(glassy>.5&&wall){
    float uu=dot(vA.xz,abs(N.zx));
    float band=y+uu*.42-seed*1.7;
    col+=vec3(.32,.052,.026)*smoothstep(27.,30.,band)*(1.-smoothstep(42.,43.,band))*(.15+.35*sun);
    col+=vec3(.016,.021,.06)*smoothstep(5.,95.,y);
  }
  // Printed hatching in the shadow planes of masonry.
  if(style<1.5||style>2.5){
    float phase=dot(vA,vec3(2.2,1.2,.9));float pw=max(.001,fwidth(phase));
    float hatch=1.0-smoothstep(.025-pw*.5,.025+pw*.5,abs(fract(phase)-.5));
    col*=1.0-hatch*.2*(1.0-smoothstep(-.18,.12,l))*(1.0-smoothstep(.14,.32,pw));
  }
  // ---- painted passes (spatial/paint/*): each owns its own look; defaults return col unchanged ----
  if(style>2.5) col=paintLandmark(col,alb,N,vA,vF,wall,seed,l,vDepth,lit);
  else col=paintFacade(col,alb,N,vA,vF,wall,style,seed,l,vDepth,lit);
  // Lit rooms and shops glow regardless of the light, like the kit's 'light' surface.
  col=mix(col,litC*.98,clamp(lit,0.,1.));
  // The Empire State's crown floodlight now belongs to the landmark painter (paint/landmark.ts).
  // Ink at every real edge: wall sides, setbacks, roof lines.
  if(wall){
    float d=min(min(vF.x,vF.y-vF.x),min(y-vF.z,vF.w-y));
    float penWidth=mix(1.6,.5,smoothstep(20.0,260.0,vDepth));
    float pen=1.0-smoothstep(0.0,max(.003,fwidth(d))*penWidth,d);
    col=mix(col,vec3(.018,.026,.045),pen*.75);
  }
  col=paintAtmosphere(col,vA,vDepth,lit,style);
  gl_FragColor=vec4(col,uOpacity);
  #include <colorspace_fragment>
}`;

/** The material for the real city, on the set's shared light/fog/opacity uniforms. */
export function realCityMaterial(shared: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uUnit: { value: REAL_CITY_UNIT } },
    vertexShader: VS, fragmentShader: FS,
  });
}

/** Turns the loaded glTF into the set's mesh: geometry as stored, the node's 1/32 scale kept. */
export function realCityMesh(gltf: { scene: THREE.Object3D }, shared: Record<string, THREE.IUniform>) {
  let found: THREE.Mesh | null = null;
  gltf.scene.traverse(o => { if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh; });
  if (!found) throw new Error('nyc-fifth.glb has no mesh');
  const geometry = (found as THREE.Mesh).geometry;
  const mesh = new THREE.Mesh(geometry, realCityMaterial(shared));
  mesh.name = 'Midtown (NYC 3-D Building Model)';
  mesh.scale.setScalar(REAL_CITY_UNIT);
  mesh.raycast = () => {};
  geometry.computeBoundingSphere();
  return mesh;
}

/** Fetched and decoded only as the fall nears New York (world.ts), never for ?world=plates. */
export async function fetchRealCity(url = REAL_CITY_URL): Promise<{ scene: THREE.Object3D }> {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ]);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
}
