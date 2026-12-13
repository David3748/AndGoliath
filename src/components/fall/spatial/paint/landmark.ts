/** Painted pass for the Empire State Building (style 3 in the real city). Owner: the landmark painter.
 * Same inputs as paintFacade (see facade.ts); the crown floodlight above y ~178 is applied before this. */
export const LANDMARK_GLSL = /* glsl */`
vec3 paintLandmark(vec3 col,vec3 alb,vec3 N,vec3 vA,vec4 vF,bool wall,float seed,float l,float depth,float lit){
  return col;
}`;
