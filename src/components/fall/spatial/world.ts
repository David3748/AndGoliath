import * as THREE from 'three';
import { makeCityKit, type KitRuntime } from './kit';
import type { CitySpec } from './types';
import { fifthRelief } from './relief';
import { dressCorner } from './textile';
import { eveningSky, extendAvenue } from './avenue';
import { buildNewYork } from './newYork';
import { REAL_CITY_RING_URL, REAL_CITY_URL, fetchRealCity, realCityMesh } from './realCity';
import { SCENES } from '../story';
import { SCENE_START, sceneAt } from '../fallScenes';
import { colorScript } from '../colorScript';
import type { Ground, WaveCapture } from '../waveDavid';

const factories={'New York':buildNewYork};
type CityName=keyof typeof factories;
interface Built {kit:KitRuntime;spec:CitySpec;fog:THREE.Color}
type Look={key:THREE.Vector3;keyColor:THREE.Color;shade:THREE.Color;rimColor:THREE.Color};
export function spatialChapter(fp:number){
  const si=sceneAt(fp),name=SCENES[si].city;
  const local=(fp-SCENE_START[si])/(SCENE_START[si+1]-SCENE_START[si]);
  return {si,name,local,available:!!name&&Object.prototype.hasOwnProperty.call(factories,name)};
}

/** City and actor share the same projection and depth buffer. Translating a city upward
 * past a following camera is exactly the relative motion of descending through it. */
export function makeSpatialWorld(){
  const root=new THREE.Group();root.name='The real city';root.visible=false;
  const cache=new Map<CityName,Built>();let active:Built|null=null,si=0;
  const nyset=typeof location!=='undefined'?new URLSearchParams(location.search).get('nyset'):null;
  let builtOnly=nyset==='built';
  // ?nyset=hybrid: the hand-built blocks from 30th to 35th, the real Midtown only beyond them.
  const hybrid=nyset==='hybrid';
  // The real Midtown is fetched once, a little before the fall reaches New York.
  let cityGltf:Promise<{scene:THREE.Object3D}>|null=null;
  const fetchCity=()=>(cityGltf??=fetchRealCity(hybrid?REAL_CITY_RING_URL:REAL_CITY_URL));
  const nyStart=SCENE_START[Math.max(0,SCENES.findIndex(s=>s.city==='New York'))];
  function warm(fp:number){if(!builtOnly&&!cityGltf&&fp>nyStart-.06&&fp<nyStart+.2)fetchCity().catch(()=>{});}
  const vp=new THREE.Matrix4(),ray=new THREE.Vector3(),at=new THREE.Vector3();
  const texture=new THREE.CanvasTexture(document.createElement('canvas'));texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;
  const spriteMaterial=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false,alphaTest:.1,toneMapped:false});
  const sprite=new THREE.Sprite(spriteMaterial);sprite.name='Little David in the city';sprite.renderOrder=3;sprite.visible=false;root.add(sprite);
  function prepare(name:CityName){
    let b=cache.get(name);if(b)return b;
    const kit=makeCityKit();
    // New York stands the real Midtown massing on the dressed street (prefetched by warm()); ?nyset=built
    // (or a failed fetch) keeps the hand-built set for comparison.
    const real=name==='New York'&&!builtOnly;
    const spec=real?buildNewYork(kit,{buildings:hybrid}):factories[name](kit);
    extendAvenue(kit,{silhouettes:!real});
    dressCorner(kit,kit.opacity);
    kit.add(eveningSky(kit.opacity));
    kit.finish();
    b={kit,spec,fog:new THREE.Color(colorScript(name).sky[2])};
    kit.root.name=`${name} / 3D`;root.add(kit.root);kit.root.visible=false;cache.set(name,b);
    if(real)fetchCity().then(gltf=>realCityMesh(gltf,kit.shared)).then(mesh=>{
      if(cache.get(name)===b){
        kit.add(mesh);
        if(!hybrid)kit.add(fifthRelief(kit.opacity,window.innerWidth<=700));
      }else{mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();}
    })
      .catch(()=>{builtOnly=true;if(cache.get(name)!==b)return;const wasActive=active===b;b.kit.dispose();root.remove(b.kit.root);cache.delete(name);if(wasActive)active=null;});
    return b;
  }
  function update(fp:number,origin:THREE.Vector3,look:Look){
    const chapter=spatialChapter(fp);si=chapter.si;
    if(!chapter.available){hide();return;}
    const b=prepare(chapter.name as CityName),u=Math.max(0,Math.min(1,chapter.local));
    // Constant world distance per chapter, independent of the display's frame rate.
    const height=THREE.MathUtils.lerp(b.spec.fall[0],b.spec.fall[1],u);
    b.kit.opacity.value=THREE.MathUtils.smoothstep(Math.min(u,1-u),0,.10);
    b.kit.progress.value=u;
    spriteMaterial.opacity=b.kit.opacity.value;
    cache.forEach(other=>{other.kit.root.visible=other===b;});root.visible=true;
    // Track up Fifth from beside 295 toward 31st, facing uptown. Never cross the
    // walk line: David remains on the intersection, ahead of the lens.
    const travel=35*u;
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
    const depth=-at.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const perPixel=2*depth*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/height;
    const r=capture.rect;
    texture.image=capture.image;texture.needsUpdate=true;
    sprite.center.set((capture.foot.x-r.x)/r.width,1-(capture.foot.y-r.y)/r.height);
    sprite.scale.set(r.width*perPixel,r.height*perPixel,1);sprite.visible=true;
  }
  return {root,update,hide,warm,grounds,prepare,placeDavid,
    stats:()=>({active:active?.spec.name??null,...(active?.kit.stats()??{parts:0,draws:0})}),
    dispose(){cache.forEach(b=>b.kit.dispose());cache.clear();texture.dispose();spriteMaterial.dispose();root.clear();},
  };
}
