import * as THREE from 'three';
import { colorScript } from './colorScript';
import { defaultLook } from './goliathToon';
import { SCENES } from './story';
import { SCENE_START, sceneAt } from './fallScenes';

const fields = ['keyColor', 'shade', 'deep', 'rimColor', 'edgeA', 'edgeB'] as const;
const ease = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x-a)/(b-a))); return t*t*(3-2*t); };

/** One light rig per shot, blended across the edit. Objects are allocated only at mount. */
export function makeShotLighting() {
  const ledge = defaultLook();
  const looks = SCENES.map(s => {
    const p = colorScript(s.city, s.id);
    // Night: the only light is the moon, low at frame right, so he's modelled from there, not silhouetted.
    const key = s.id === 'night' ? new THREE.Vector3(.8, -.42, .1)
      : s.city === 'New York' ? new THREE.Vector3(-.85, -.35, .25)
      : s.city === 'Copenhagen' ? new THREE.Vector3(-.84, -.3, .3)
      : new THREE.Vector3(-.76, -.3, .42);
    return {
      key: key.normalize(), keyColor: new THREE.Color(p.key), shade: new THREE.Color(p.shade), deep: new THREE.Color(p.deep),
      rimColor: new THREE.Color(p.rim), edgeA: new THREE.Color(p.rim), edgeB: new THREE.Color(p.warm),
    };
  });
  const look = { key: new THREE.Vector3(), keyColor: new THREE.Color(), shade: new THREE.Color(), deep: new THREE.Color(), rimColor: new THREE.Color(), edgeA: new THREE.Color(), edgeB: new THREE.Color() };
  return (p: number, fp: number) => {
    const i = sceneAt(fp);
    let a = i, b = i, blend = 0;
    if (i > 0 && fp < SCENE_START[i] + .02) { a = i-1; blend = ease(SCENE_START[i]-.02, SCENE_START[i]+.02, fp); }
    else if (i < SCENES.length-1 && fp > SCENE_START[i+1]-.02) { b = i+1; blend = ease(SCENE_START[i+1]-.02, SCENE_START[i+1]+.02, fp); }
    const amount = ease(.055,.12,p) * (1-ease(.9,.956,p));
    for (const f of fields) look[f].copy(looks[a][f]).lerp(looks[b][f],blend).lerp(ledge[f],1-amount);
    look.key.copy(looks[a].key).lerp(looks[b].key,blend).normalize();
    return look;
  };
}
