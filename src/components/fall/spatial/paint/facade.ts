/** Painted pass for the real city's ordinary buildings (styles 0 masonry, 1 Deco, 2 curtain wall).
 * Owner: the facade painter. Called after the set's toon light and hatching, before lit windows.
 * In: col (lit colour so far, linear), alb (albedo after windows), N (world normal), vA (set metres),
 * vF (u along wall, wall width, bottom, top; vF.x < -.05 is a roof), wall, style, seed (0..63),
 * l (N·key), depth (view metres), lit (lit-window mask). Return the painted colour. */
export const FACADE_GLSL = /* glsl */`
vec3 paintFacade(vec3 col,vec3 alb,vec3 N,vec3 vA,vec4 vF,bool wall,float style,float seed,float l,float depth,float lit){
  return col;
}`;
