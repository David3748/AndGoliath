/** Atmosphere over the real city: painted haze by depth, the canyon's warm glow, the far sunset wash,
 * cool violet on the distance, and a misregistered halftone on the far masses only.
 * Owner: the sky and atmosphere painter (with avenue.ts's eveningSky). */
export const ATMOSPHERE_GLSL = /* glsl */`
// Register in set metres, not fragments. A printed dot belongs to its bay through
// the orbit, dolly and fall. Average coverage when the pitch goes subpixel.
float atmDots(vec2 fc,vec2 off,float cell,float rad){
  vec2 q=mat2(.7071,.7071,-.7071,.7071)*(fc+off)/cell;
  vec2 f=fract(q)-.5;float w=max(.002,length(fwidth(q))*.42);
  return mix(1.-smoothstep(rad-w,rad+w,length(f)),3.14159*rad*rad,smoothstep(.18,.46,w));
}
vec3 paintAtmosphere(vec3 col,vec3 vA,float depth,float lit,float style){
  float fog0=smoothstep(12.,220.,depth);
  // Haze is painted in steps: four tiers with soft edges, so distance reads as flat planes of value.
  float tier=fog0*4.;
  float fog=mix(fog0,(floor(tier)+smoothstep(.3,.7,fract(tier)))/4.,.65);
  float canyon=exp(-abs(vA.x)*.046);
  float low=exp(-max(vA.y,0.)/46.);
  // Warm haze fills the canyon of Fifth and pools near the street; cool violet takes the distance.
  vec3 mist=mix(uFog,vec3(.47,.085,.099),canyon*.62);
  mist+=vec3(.2,.075,.02)*canyon*low*fog0;
  float far=smoothstep(105.,330.,depth);
  mist=mix(mist,vec3(.155,.075,.27),far*(1.-.7*canyon)*.7);
  // The Empire State keeps more of its value through the haze: it is the landmark of the shot.
  col=mix(col,mist,fog*mix(.68,.46,clamp(lit,0.,1.))*(style>2.5?.62:1.));
  col+=vec3(.39,.091,.044)*smoothstep(151.,390.,depth)*(.44+.56*canyon);
  // Far masses only: shadow dots printed with each plate a pixel or two out of register
  // (cyan/magenta fringing inside the dots, more with distance). Lit planes stay clean.
  float fm=smoothstep(95.,250.,depth)*(style>2.5?.35:1.);
  if(fm>.01){
    float v=dot(col,vec3(.3,.55,.15));
    float rad=.5*clamp(.62-v*1.9,0.,1.)*fm;
    float sh=1.-clamp(lit*1.5,0.,1.);
    vec2 fc=(vF.x<-.05?vA.xz:vec2(vF.x,vA.y))*2.45;
    float mis=1.35;
    vec3 dk=vec3(atmDots(fc,vec2(mis,0.),5.,rad),atmDots(fc,vec2(-.5*mis,mis),5.,rad),atmDots(fc,vec2(-mis,-.6*mis),5.,rad));
    col*=1.-dk*vec3(.26,.2,.34)*sh;
    col+=dk*vec3(.0,.012,.03)*sh;
  }
  return col;
}`;
