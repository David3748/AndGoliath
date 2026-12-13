import * as THREE from 'three';

const ease=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export interface SpatialLens { elevation:number; azimuth:number; composeY?:number; dutch?:number }

/** Camera travel is distinct from the actor's bank. The close acting lenses remain
 * frontal; the wide shots actually look into a city and travel past its corners. */
export function spatialLens(city:string, fp:number, local:number,portrait=false):SpatialLens {
  if(city==='New York'){
    const dive=ease(.513,.546,fp)*(1-ease(.55,.589,fp));
    const corner=ease(portrait?.566:.603,portrait?.622:.637,fp)*(1-ease(.631,.641,fp));
    return {elevation:(portrait?.14:.28)*dive+.15*corner,
      azimuth:(portrait?.105:.09)*dive+(portrait?.355:.26)*corner,
      dutch:-.064*ease(.54,.60,fp)*(1-ease(.617,.638,fp))};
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
