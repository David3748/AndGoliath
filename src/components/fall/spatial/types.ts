import * as THREE from 'three';

export type XYZ = [number, number, number];
export type Surface = 'brick' | 'stone' | 'plaster' | 'glass' | 'roof' | 'metal' | 'water' | 'flat' | 'light';
export interface Part {
  at: XYZ;
  size: XYZ;
  profile?: 'fillet'|'coach'|'canopy'|'crown'; // selected silhouettes, shared across their batch
  color: string;
  surface?: Surface;
  travel?: XYZ; // displacement across this shot, metres
  rotate?: XYZ; // Euler radians, XYZ order
}
/** All primitives are instanced at finish(), so architectural detail does not mean one draw call per window. */
export interface CityKit {
  root: THREE.Group;
  box(part: Part): void;
  panel(part: Part): void; // a unit XY plane, front +Z; size[2] ignored
  cylinder(part: Part): void; // unit radius .5, height 1, 12 sides
  cone(part: Part): void; // unit radius .5, height 1, 12 sides
  gable(part: Part): void; // roof triangular prism, ridge along Z, bounding box [-.5,.5]^3
  orb?(part: Part): void; // a faceted ellipsoid, radius .5; instanced foliage/sculpture
  material(surface: Surface, color: string): THREE.Material;
  add(object: THREE.Object3D): void;
}
export interface CitySpec {
  name: string;
  /** Camera-relative falling height above the real Y=0 street, first -> last chapter frame. */
  fall: [number, number];
  /** The little David walks this world-space line once it comes into the frame. */
  walk: { y: number; z: number; left: number; right: number; stops?: { x: number; half: number }[] };
  /** Focus landmark, used only for inspector/debugging. */
  focus?: XYZ;
}
