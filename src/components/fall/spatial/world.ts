import * as THREE from 'three';
import { makeCityKit, type KitRuntime } from './kit';
import type { CitySpec } from './types';
import { fifthRelief } from './relief';
import { dressCorner } from './textile';
import { eveningSky, extendAvenue } from './avenue';
import { buildNewYork } from './newYork';
import { REAL_CITY_RING_URL, REAL_CITY_URL, fetchRealCity, realCityMesh } from './realCity';
import { SCENES } from '../story';
import { SCENE_START, sceneAt, spatialEdges } from '../fallScenes';
import { colorScript } from '../colorScript';
import type { Ground, WaveCapture } from '../waveDavid';

type Paint={surface:string;sky:string};
interface CityModule{build:(kit:KitRuntime)=>CitySpec;paint?:Paint}
/** A 3D city: how far the camera tracks through it over its chapter (world units at
 * local 1), and its module. Every city but New York is imported on approach; until it
 * arrives its chapter stays on the painted plate. Register a city here to give it a 3D set. */
interface Entry{travel:number;load:()=>CityModule|Promise<CityModule>}
const CITIES:Record<string,Entry>={
  Copenhagen:{travel:0,load:()=>Promise.all([import('./copenhagen'),import('./paint/nyhavn')])
    .then(([city,paint])=>({build:city.buildCopenhagen,paint:{surface:paint.surface,sky:paint.sky}}))},
  'College Park':{travel:38,load:()=>Promise.all([import('./collegePark3D'),import('./paint/mall')])
    .then(([city,paint])=>({build:city.buildCollegePark,paint}))},
  'New York':{travel:35,load:()=>({build:buildNewYork})},
  London:{travel:24,load:()=>Promise.all([import('./london'),import('./paint/thames')])
    .then(([city,paint])=>({build:city.buildLondon,paint:{surface:paint.surface,sky:paint.sky}}))},
  Florence:{travel:0,load:()=>Promise.all([import('./florence3D'),import('./paint/arno')])
    .then(([city,paint])=>({build:city.buildFlorence,paint:{surface:paint.surface,sky:paint.sky}}))},
};
const registered=(name:string|undefined):name is string=>!!name&&Object.prototype.hasOwnProperty.call(CITIES,name);
const loaded=new Map<string,CityModule>(),pending=new Set<string>();
/** Cities whose set is built (not merely imported): only these are drawn in 3D, so the build's
 * one-off cost lands while the plate is still showing, never on the frame that hands over. */
const built=new Set<string>(),failed=new Set<string>();
let readyVersion=0;
/** Bumps whenever a city's set becomes (or stops being) drawable, so the page redraws plate and world at once. */
export const spatialVersion=()=>readyVersion;
function load(name:string){
  if(loaded.has(name)||pending.has(name)||!registered(name))return;
  const r=CITIES[name].load();
  if(!(r instanceof Promise)){loaded.set(name,r);return;}
  // A failed import leaves the name pending: the chapter keeps its plate rather than retrying every frame.
  pending.add(name);
  r.then(m=>{loaded.set(name,m);pending.delete(name);readyVersion++;},e=>console.warn(`3D ${name} unavailable; keeping its plate`,e));
}
load('New York');
/** Whether chapter si is drawn in 3D once the page is in the fall (registered, loaded and built). */
export function spatialReady(si:number){const name=SCENES[si]?.city;return registered(name)&&built.has(name);}
/** Start importing every 3D city whose chapter is under way or a little ahead of fp. */
const LEAD=.06;
function approach(fp:number){
  for(let k=0;k<SCENES.length;k++){const c=SCENES[k].city;if(registered(c)&&fp>SCENE_START[k]-LEAD&&fp<SCENE_START[k+1])load(c);}
}
/** Chapters are static scenery: freeze their local matrices so the per-frame world update only composes the root. */
function freeze(root:THREE.Object3D){root.traverse(o=>{if(o!==root){o.updateMatrix();o.matrixAutoUpdate=false;}});}

type Built={kit:KitRuntime;spec:CitySpec;fog:THREE.Color;gpu:boolean};
type Look={key:THREE.Vector3;keyColor:THREE.Color;shade:THREE.Color;rimColor:THREE.Color};
export function spatialChapter(fp:number){
  const si=sceneAt(fp),name=SCENES[si].city;
  const local=(fp-SCENE_START[si])/(SCENE_START[si+1]-SCENE_START[si]);
  return {si,name,local,available:spatialReady(si)};
}

/** City and actor share the same projection and depth buffer. Translating a city upward
 * past a following camera is exactly the relative motion of descending through it. */
export function makeSpatialWorld(){
  const root=new THREE.Group();root.name='The real city';root.visible=false;
  const cache=new Map<string,Built>();let active:Built|null=null,si=0;
  const nyset=typeof location!=='undefined'?new URLSearchParams(location.search).get('nyset'):null;
  let builtOnly=nyset==='built';
  // ?nyset=hybrid: the hand-built blocks from 30th to 35th, the real Midtown only beyond them.
  const hybrid=nyset==='hybrid';
  // The real Midtown is fetched once, a little before the fall reaches New York.
  let cityGltf:Promise<{scene:THREE.Object3D}>|null=null;
  const fetchCity=()=>(cityGltf??=fetchRealCity(hybrid?REAL_CITY_RING_URL:REAL_CITY_URL));
  const nyStart=SCENE_START[Math.max(0,SCENES.findIndex(s=>s.city==='New York'))];
  let buildsThisFrame=0;
  function warm(fp:number){buildsThisFrame=0;approach(fp);preload(fp);if(!builtOnly&&!cityGltf&&fp>nyStart-.06&&fp<nyStart+.2)fetchCity().catch(()=>{});}
  const vp=new THREE.Matrix4(),ray=new THREE.Vector3(),at=new THREE.Vector3(),viewAt=new THREE.Vector3();
  const texture=new THREE.CanvasTexture(document.createElement('canvas'));texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;
  const spriteMaterial=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false,alphaTest:.1,toneMapped:false});
  let spriteGpu=false;
  const sprite=new THREE.Sprite(spriteMaterial);sprite.name='Little David in the city';sprite.renderOrder=3;sprite.visible=false;root.add(sprite);
  function prepare(name:string):Built|null{
    const had=cache.get(name);if(had)return had;
    const mod=loaded.get(name);if(!mod||failed.has(name))return null;
    const ny=name==='New York';
    buildsThisFrame++;
    // New York stands the real Midtown massing on the dressed street (prefetched by warm()); ?nyset=built
    // (or a failed fetch) keeps the hand-built set for comparison.
    const real=ny&&!builtOnly;
    let kit:KitRuntime|undefined,b:Built;
    try{
      kit=ny?makeCityKit():makeCityKit(mod.paint);
      const spec=real?buildNewYork(kit,{buildings:hybrid}):mod.build(kit);
      if(ny){
        extendAvenue(kit,{silhouettes:!real});
        dressCorner(kit,kit.opacity);
        kit.add(eveningSky(kit.opacity));
      }else if(!mod.paint)kit.add(eveningSky(kit.opacity)); // a painted city carries its own sky
      kit.finish();
      freeze(kit.root);
      b={kit,spec,fog:new THREE.Color(colorScript(name).sky[2]),gpu:false};
    }catch(e){
      // A set that throws mid-build must not take the frame loop with it: keep the plate and don't retry.
      console.warn(`3D ${name} failed to build; keeping its plate`,e);
      failed.add(name);kit?.dispose();return null;
    }
    const k=kit;
    k.root.name=`${name} / 3D`;root.add(k.root);k.root.visible=false;cache.set(name,b);
    built.add(name);readyVersion++;
    if(real)fetchCity().then(gltf=>realCityMesh(gltf,k.shared)).then(mesh=>{
      if(cache.get(name)===b){
        k.add(mesh);
        if(!hybrid)k.add(fifthRelief(k.opacity,window.innerWidth<=700));
        freeze(k.root);b.gpu=false; // new materials: compile() takes them before they are first seen
      }else{mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();}
    })
      .catch(()=>{
        builtOnly=true;if(cache.get(name)!==b)return;
        const wasActive=active===b;k.dispose();root.remove(k.root);cache.delete(name);built.delete(name);readyVersion++;if(wasActive)active=null;
        // Stand the hand-built set in at once rather than flashing the plate for a frame.
        if(wasActive)prepare(name);
      });
    return b;
  }
  // Build a loaded city's set before its chapter arrives, so the hand-off doesn't hitch.
  // At most one set a frame, so two cities arriving together don't stack their builds into one long frame.
  function preload(fp:number){
    for(let k=0;k<SCENES.length&&buildsThisFrame<1;k++){
      const c=SCENES[k].city;
      if(c&&loaded.has(c)&&!failed.has(c)&&!cache.has(c)&&fp>SCENE_START[k]-LEAD&&fp<SCENE_START[k+1])prepare(c);
    }
  }
  function update(fp:number,origin:THREE.Vector3,look:Look){
    buildsThisFrame=0;approach(fp);
    const chapter=spatialChapter(fp);si=chapter.si;
    const b=chapter.available?prepare(chapter.name!):null;
    if(!b){hide();return;}
    preload(fp);
    const u=Math.max(0,Math.min(1,chapter.local));
    // Constant world distance per chapter, independent of the display's frame rate.
    const height=THREE.MathUtils.lerp(b.spec.fall[0],b.spec.fall[1],u);
    // Dissolves only where there is something to dissolve to: the first chapter opens at full
    // strength, and two 3D cities hand over quickly through the air between them.
    const [eIn,eOut]=spatialEdges(si,spatialReady);
    const fadeIn=eIn>0?THREE.MathUtils.smoothstep(u,0,eIn):1,fadeOut=eOut>0?THREE.MathUtils.smoothstep(1-u,0,eOut):1;
    b.kit.opacity.value=Math.min(fadeIn,fadeOut);
    b.kit.progress.value=u;
    spriteMaterial.opacity=b.kit.opacity.value;
    cache.forEach(other=>{other.kit.root.visible=other===b;});
    root.visible=true;
    // New York tracks up Fifth from beside 295 toward 31st, facing uptown. Never cross the
    // walk line: David remains on the intersection, ahead of the lens.
    const travel=CITIES[chapter.name!].travel*u;
    b.kit.root.position.set(origin.x,origin.y-height,origin.z+travel);
    b.kit.light(look,b.fog);root.updateMatrixWorld(true);active=b;
  }
  function hide(){root.visible=false;active=null;sprite.visible=false;}
  function grounds(camera:THREE.PerspectiveCamera,width:number,height:number):Ground[]{
    if(!active||!root.visible||SCENES[si].city==='Copenhagen')return[];
    camera.updateMatrixWorld();root.updateMatrixWorld(true);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(active.kit.root.matrixWorld);
    const m=vp.elements,w=active.spec.walk;
    const X=m[4]*w.y+m[8]*w.z+m[12],Y=m[5]*w.y+m[9]*w.z+m[13],D=m[7]*w.y+m[11]*w.z+m[15];
    if(D<=.1)return[];
    // Exact perspective of a horizontal world-space walking line:
    // screen X=(a*x+b)/(c*x+d), screen Y=(e*x+f)/(c*x+d).
    const a=width*.5*(m[0]+m[3]),b=width*.5*(X+D),c=m[3],d=D,e=height*.5*(m[3]-m[1]),f=height*.5*(D-Y);
    const dx=(a*d-b*c)/(d*d),dy=(e*d-f*c)/(d*d);
    if(dx<=0)return[]; // never put the sprite on an inverted ground
    return[{si,city:active.spec.name,alpha:1,walkY:0,stops:w.stops??[],range:[w.left,w.right],night:SCENES[si].mood==='night',m:[dx,dy,0,0,b/d,f/d],projection:[a,b,c,d,e,f],pixelScale:Math.max(1,Math.min(3,dx*1.8/26))}];
  }
  function placeDavid(capture:WaveCapture|null,camera:THREE.PerspectiveCamera,width:number,height:number){
    sprite.visible=false;
    if(!capture||!active||capture.si!==si||!root.visible)return;
    camera.updateMatrixWorld();
    ray.set(capture.foot.x/width*2-1,1-capture.foot.y/height*2,.5).unproject(camera).sub(camera.position).normalize();
    const z=active.kit.root.position.z+active.spec.walk.z;
    if(Math.abs(ray.z)<.001)return;
    const distance=(z-camera.position.z)/ray.z;if(distance<=0)return;
    at.copy(camera.position).addScaledVector(ray,distance);sprite.position.copy(at);
    const depth=-viewAt.copy(at).applyMatrix4(camera.matrixWorldInverse).z;
    const perPixel=2*depth*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/height;
    const r=capture.rect;
    texture.image=capture.image;texture.needsUpdate=true;
    sprite.center.set((capture.foot.x-r.x)/r.width,1-(capture.foot.y-r.y)/r.height);
    sprite.scale.set(r.width*perPixel,r.height*perPixel,1);sprite.visible=true;
  }
  /** Compile a built set's shaders (and the billboard's) ahead of its first frame, one set per call: the real
   * city's fragment shader alone can stall a frame for hundreds of ms on Apple GPUs. Call it once a frame
   * outside the render pass, with the scene's own camera; it does nothing when everything is compiled. */
  function compile(renderer:THREE.WebGLRenderer,camera:THREE.Camera){
    let top:THREE.Object3D=root;while(top.parent)top=top.parent;
    const scene=top instanceof THREE.Scene?top:undefined;
    const run=(object:THREE.Object3D)=>{
      const job=renderer.compileAsync?renderer.compileAsync(object,camera,scene):Promise.resolve(renderer.compile(object,camera,scene));
      job.catch(()=>{});
    };
    if(!spriteGpu){spriteGpu=true;run(sprite);return;}
    const sets=Array.from(cache.values());
    for(let i=0;i<sets.length;i++)if(!sets[i].gpu){sets[i].gpu=true;run(sets[i].kit.root);return;}
  }
  return {root,update,hide,warm,grounds,prepare,placeDavid,compile,
    stats:()=>({active:active?.spec.name??null,...(active?.kit.stats()??{parts:0,draws:0})}),
    dispose(){cache.forEach((b,name)=>{b.kit.dispose();built.delete(name);});cache.clear();texture.dispose();spriteMaterial.dispose();root.clear();},
  };
}
