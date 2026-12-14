import * as THREE from 'three';

const ease=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export interface SpatialLens { elevation:number; azimuth:number; composeY?:number; dutch?:number }

/** Camera travel is distinct from the actor's bank. The close acting lenses remain
 * frontal; the wide shots actually look into a city and travel past its corners. */
export function spatialLens(city:string, fp:number, local:number,portrait=false):SpatialLens {
  if(city==='Copenhagen'){
    // Look into the inverted harbour, then let the quay catch the roll.
    // The portrait orbit tracks the gilt stair rather than the whole skyline.
    const turn=ease(.124,.176,fp);
    const berth=ease(.167,.196,fp);
    const chase=ease(.002,.129,fp);
    return {elevation:(portrait?.241-.50*chase:.452-.254*chase)*(1-turn)+.15*turn+.36*berth,
      azimuth:(portrait?-.207:.275+.105*chase)*(1-turn)+.095*berth,
      dutch:-.052*(1-turn)*ease(.001,.035,fp)};
  }
  if(city==='College Park'){
    const arrive=ease(.13,.92,local);
    return {elevation:(portrait?.375:.286)-.18*arrive,azimuth:portrait?.045-.125*arrive:.17-.091*arrive,
      dutch:-.044*(1-arrive)};
  }
  if(city==='New York'){
    // Looking uptown, the Empire State stands ahead-left. The caption is on screen for fp .538-.615
    // (top-left on desktop, a full-width band at the top of a phone), so the lens keeps the tower out
    // from under it: on desktop the wide shots orbit east, turning the lens toward it so it stands
    // between caption and actor; on a phone the lens stays a touch under him and looks up as he
    // drops, so the crown clears the band. The reach arrives level and frontal; the corner turn then
    // releases toward 31st Street.
    const hold=1-ease(.578,.596,fp);
    const caption=ease(.526,.55,fp)*hold;
    const dive=ease(.53,.556,fp)*(1-ease(.566,.589,fp));
    const corner=ease(portrait?.566:.603,portrait?.622:.637,fp)*(1-ease(.631,.641,fp));
    // (A phone's corner turn already starts before the reach, so its look-up can hold through it.)
    const up=1-ease(.598,.618,fp),look=ease(.526,.55,fp)*up;
    if(portrait) return {elevation:-.17*up-.12*look+.12*corner,azimuth:.12*up+.355*corner,
      dutch:-.064*ease(.54,.60,fp)*(1-ease(.617,.638,fp))};
    return {elevation:-.05*(1-ease(.528,.552,fp))+.15*dive+.1*corner,
      azimuth:.05*(1-caption)*hold+.25*caption+.26*corner,
      dutch:-.064*ease(.54,.60,fp)*(1-ease(.617,.638,fp))};
  }
  if(city==='London'){
    // The Elizabeth Tower stands far-bank left; the caption is on screen for local .2-.8 (top-left
    // on desktop, a full-width band at the top of a phone). Orbit east so the lens turns west onto
    // the tower: on desktop its south dial stands just right of the caption, between the words and
    // the actor, with St Paul's and the moon to his right; on a phone, where the band covers the
    // top of the frame, the orbit is tighter (the narrow lens swings far for a little yaw) and the
    // lens looks down on the dial early, lifting it clear of his outstretched arm, then levels off
    // so the clock holds under the band, left of him, as he drops past it.
    const settle=ease(.05,.95,local);
    if(portrait) return {elevation:.26-.32*settle,azimuth:.26+.06*settle,dutch:.035*(1-settle)};
    return {elevation:.2-.2*settle,azimuth:.33+.03*settle,dutch:.03*(1-settle)};
  }
  if(city==='Florence'){
    // Dawn over the Arno, looking north: the Duomo stands ahead-left, Arnolfo's tower right, the Ponte Vecchio
    // lower right. The caption is on screen for fp .785-.846, a box at the top centre on desktop and a band at
    // the top of a phone. While it shows, the lens sits a little under him and looks up, so he falls against
    // the sky while the dome rises into the lower left under the words; on desktop the orbit holds him between
    // the dome and the tower, on a phone it keeps the lantern clear of the band beside him. After the words
    // the lens swings east and looks down onto the river and the bridge.
    const rise=ease(.76,.80,fp),down=ease(.848,.905,fp);
    if(portrait) return {elevation:-.12*rise*(1-down)+.3*down,azimuth:.09*(1-down)-.75*down,dutch:.03*rise*(1-down)};
    return {elevation:-.12*rise*(1-down)+.3*down,azimuth:-.2*(1-down)-.45*down,dutch:-.025*rise*(1-down)};
  }
  return {elevation:0,azimuth:0};
}

export interface CameraShot {distance:number;fov:number;x:number;y:number}
/** Camera-space composition under arbitrary elevation, azimuth and roll.
 * target and position shift together; the actor stays in its authored screen quadrant. */
export function makeSpatialFraming(){
  const right=new THREE.Vector3(),up=new THREE.Vector3(),shift=new THREE.Vector3();
  const look=new THREE.Vector3(),position=new THREE.Vector3();
  const reference=new THREE.PerspectiveCamera();
  return (focus:THREE.Vector3,shot:CameraShot,aspect:number,roll:number,lens:SpatialLens)=>{
    position.copy(focus).add(shift.set(Math.sin(lens.azimuth)*shot.distance,lens.elevation*shot.distance-.65,Math.cos(lens.azimuth)*shot.distance));
    reference.position.copy(position);reference.up.set(0,1,0);reference.lookAt(focus);reference.rotateZ(roll+(lens.dutch??0));
    right.set(1,0,0).applyQuaternion(reference.quaternion);up.set(0,1,0).applyQuaternion(reference.quaternion);
    const half=position.distanceTo(focus)*Math.tan(THREE.MathUtils.degToRad(shot.fov/2));
    shift.copy(right).multiplyScalar(-shot.x*2*half*aspect).addScaledVector(up,(shot.y+(aspect>=1?(lens.composeY??0):0))*2*half);
    look.copy(focus).add(shift);position.add(shift);
    return {position,look,quaternion:reference.quaternion};
  };
}
