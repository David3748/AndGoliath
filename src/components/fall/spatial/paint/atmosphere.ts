/** Atmosphere over the real city: haze by depth, the canyon's warm glow, the far sunset wash.
 * Owner: the sky and atmosphere painter (with avenue.ts's eveningSky). */
export const ATMOSPHERE_GLSL = /* glsl */`
vec3 paintAtmosphere(vec3 col,vec3 vA,float depth,float lit,float style){
  float fog=smoothstep(12.,220.,depth);
  float canyon=exp(-abs(vA.x)*.046);
  vec3 mist=mix(uFog,vec3(.47,.085,.099),canyon*.62);
  // The Empire State keeps more of its value through the haze: it is the landmark of the shot.
  col=mix(col,mist,fog*mix(.68,.46,clamp(lit,0.,1.))*(style>2.5?.62:1.));
  col+=vec3(.39,.091,.044)*smoothstep(151.,390.,depth)*(.44+.56*canyon);
  return col;
}`;
