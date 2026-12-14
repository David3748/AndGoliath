/** Painted pass for the Empire State Building (style 3 in the real city). Owner: the landmark painter.
 * Same inputs as paintFacade (see facade.ts); the crown floodlight above y ~178 is applied before this.
 *
 * What it paints (everything procedural, ~one grid lookup and four cheap hashes per pixel):
 *  - limestone piers as broad vertical brush strokes (value and warmth drift along each stroke), in three
 *    flat painted planes: sun-struck (west) gold, the front face coral-plum, the east face plum shade;
 *  - aluminium spandrels as cool dark bands, windows kept as the real city's voids;
 *  - Ben-Day dots in the shadow planes and under every setback, 30 degree hatching in the deepest shade;
 *  - Kirby ink: a tapering, breaking line under each setback's cornice and thin vertical pier-group lines;
 *  - offset-print misregistration: a cyan plate peeks out at left silhouette edges, magenta at right;
 *  - the crown's floodlight repainted: fins of warm-to-white light against deep slots, a halftone ramp
 *    where the shaft turns into light, a halftone fall-off up the mast, glints, a red beacon at the tip.
 * The crown (y > 178) is painted entirely here; paintAtmosphere's haze is pre-compensated for it. */
export const LANDMARK_GLSL = /* glsl */`
float lmH(float n){return fract(sin(n*91.3458)*47453.5453);}
float lmN(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(lmH(i),lmH(i+1.),f);}
// Ben-Day dots on a 45 degree screen: 1 inside a dot of radius rad (cell units), anti-aliased.
float lmDots(float cellPx,float rad){
  vec2 p=(vF.x<-.05?vA.xz:vec2(vF.x,vA.y))*2.5/cellPx;
  vec2 q=vec2(p.x+p.y,p.y-p.x)*.70711;
  float d=length(fract(q)-.5),w=max(.002,length(fwidth(q))*.42);
  return mix(1.-smoothstep(rad-w,rad+w,d),min(1.,3.14159*rad*rad),smoothstep(.18,.5,w));
}
vec3 paintLandmark(vec3 col,vec3 alb,vec3 N,vec3 vA,vec4 vF,bool wall,float seed,float l,float depth,float lit){
  float y=vA.y;
  float litF=smoothstep(.15,.55,l);                    // sun-struck planes (west face)
  float shF=1.-smoothstep(-.22,.12,l);                 // shadow planes (east face, under setbacks)
  float xr=clamp((vA.x+66.)/18.,-1.,1.);
  float sunEdge=(1.-smoothstep(-1.,.5,xr))*step(-.2,N.z);   // the side of every front face nearest the sun
  float hgt=smoothstep(10.,200.,y);
  float la=clamp(litF*.9+sunEdge*.72*(1.-shF)+hgt*.3-shF*.25,0.,1.);   // how much sunset this spot holds
  vec3 outC=col;
  float gx=0.,gyy=0.,fade=0.;vec2 f=vec2(.5);vec2 aw=vec2(.01);
  float W=1.,u=0.;
  if(wall){
    u=vF.x;W=max(vF.y,.1);
    float y1=vF.w,y0=vF.z;
    float nb=max(1.,floor(W/1.25+.5)),bw=W/nb;
    gx=u/bw;gyy=(y-4.2)/2.52;
    f=vec2(fract(gx),fract(gyy));
    vec2 fw=max(fwidth(vec2(gx,gyy)),vec2(.0005));
    fade=1.-smoothstep(.22,.6,max(fw.x,fw.y));
    aw=fw*.75;
    // three flat planes of limestone, soft brush edges between them
    vec3 limeSh=vec3(.12,.10,.24),limeMid=vec3(.66,.34,.31),limeLit=vec3(1.,.58,.27);
    vec3 pier=mix(mix(limeSh,limeMid,smoothstep(.30,.38,la)),limeLit,smoothstep(.62,.70,la));
    // broad vertical strokes: value and warmth wander along each one, with gaps at the brush edges
    float sc=u/(bw*2.5),sid=floor(sc),sf=fract(sc);
    float sv=lmH(sid+seed*3.1),along=lmN(y*.05+sid*5.3);
    float stroke=((sv-.5)*.6+(along-.5)*.7)*smoothstep(0.,.12,sf)*(1.-smoothstep(.88,1.,sf));
    pier*=1.+stroke*mix(.5,1.,litF);
    pier+=vec3(.2,.06,-.04)*max(stroke,0.)*(.3+litF);
    vec3 spC=mix(vec3(.034,.04,.11),vec3(.13,.09,.12),la);
    // Two pressed-aluminium chevrons rise in each dark spandrel. Let them
    // merge back into the painter's single cool plane at the wide lens.
    float ridge=abs(abs(f.x-.5)*.41-min(f.y,1.-f.y));
    spC+=vec3(.18,.105,.082)*(1.-smoothstep(.01,.026+fw.y,ridge))*(1.-smoothstep(.08,.31,fw.y));
    vec3 winC=col*.85;
    float winM=cellBox(f,vec2(.24,.16),vec2(.76,.84),aw);
    float spM=clamp(cellBox(f,vec2(.24,-.2),vec2(.76,.16),aw)+cellBox(f,vec2(.24,.84),vec2(.76,1.2),aw),0.,1.);
    float piM=clamp(1.-winM-spM,0.,1.);
    vec3 grid=pier*piM+spC*spM+winC*winM;
    vec3 avg=pier*.58+spC*.17+winC*.25;
    outC=mix(col,mix(avg,grid,fade),.92);

    // Ben-Day dots in shadow planes and the drop shadow under each cornice
    float under=step(y1-1.05,y)*step(y,y1-.65)*step(3.,y1-y0);
    float sh=clamp(shF+under*.5,0.,1.);
    if(sh>.02){
      float dm=lmDots(6.,.1+.42*sh);
      outC=mix(outC,outC*vec3(.42,.46,.8),dm*sh*.8);
    }
    // 30 degree hatching in the deepest shade
    float deep=1.-smoothstep(-.6,-.25,l);
    if(deep>.01){
      float ph=(u*.866+y*.5)/1.1,pw=max(.001,fwidth(ph));
      float h=1.-smoothstep(.1-pw*.5,.1+pw*.5,abs(fract(ph)-.5));
      outC*=1.-h*.4*deep*(1.-smoothstep(.2,.5,pw));
    }
    // Kirby ink: tapering, breaking line under each setback's cornice, thin vertical pier-group lines
    float near=1.-smoothstep(90.,330.,depth);
    float tp=.5+.5*lmN(u*.7+seed);
    float cl=abs(y-(y1-1.))/max(fwidth(y),.002);
    float brk=step(.2,lmN(u*.35+seed*2.));
    float ink=(1.-smoothstep(0.,(.6+1.2*tp)*(.4+.6*near),cl))*brk*step(3.,y1-y0)*step(1.2,W);
    float vl=abs(f.x-.02)/max(fwidth(gx),.002);
    float grp=step(.62,lmH(floor(gx/3.)+seed))*step(4.2,y)*(1.-step(y1-1.2,y));
    ink=max(ink,(1.-smoothstep(0.,.9,vl))*grp*fade*.7);
    outC=mix(outC,vec3(.016,.022,.04),clamp(ink,0.,1.)*.85);
    // offset-print plates: cyan peeks out at left silhouette edges, magenta at right, more with distance
    float edgePx=min(u,W-u)/max(fwidth(u),.0001);
    bool leftEdge=(u<W*.5)==(dFdx(u)>0.);
    float ring=smoothstep(.7,1.6,edgePx)*(1.-smoothstep(2.6,4.2,edgePx));
    vec3 plate=leftEdge?vec3(.05,.55,.7):vec3(.85,.12,.42);
    outC=mix(outC,plate,ring*smoothstep(4.,9.,W)*(.2+.3*smoothstep(60.,300.,depth)));
  } else {
    // roofs and setback tops: a cool lavender plane catching the sky, warm on the sun side
    outC=mix(col,mix(vec3(.2,.18,.33),vec3(.7,.38,.3),sunEdge)*(.6+.5*la),.4);
  }

  // ---- the floodlit crown, painted whole here (72nd floor up: realCity.ts no longer floodlights it) ----
  if(y>168.){
    float warmT=smoothstep(185.,232.,y);
    // a hotter core where the 86th-floor deck sits and at the top of the drum
    float core=exp(-pow((y-224.)/15.,2.))+.8*exp(-pow((y-254.)/9.,2.));
    vec3 fin=mix(vec3(.95,.4,.1),vec3(1.,.78,.36),warmT);
    fin=mix(fin,vec3(1.,.97,.86),clamp(core,0.,1.)*.9);
    vec3 slot=mix(vec3(.16,.06,.13),vec3(.42,.2,.22),clamp(warmT*.5+core*.6,0.,1.));
    float finM=wall?mix(.86,cellBox(f,vec2(.2,-.2),vec2(.8,1.2),aw),fade):1.;
    vec3 D=mix(slot,fin,finM);
    D*=1.+.12*sunEdge-.35*shF;
    // glints: a few white flecks on the brightest fins
    float gl=step(.94,lmH(floor(gx)*7.+floor(gyy*.35)*3.+seed))*finM*smoothstep(190.,205.,y)*(1.-smoothstep(235.,250.,y));
    D=mix(D,vec3(1.,.95,.8),gl*.85);
    // halftone ramp where the shaft turns into light, halftone fall-off up the mast into the dusk
    float t=smoothstep(170.,204.,y);
    float dm=max(lmDots(5.,t*.72)*step(.001,t),smoothstep(198.,206.,y));
    float up=1.-smoothstep(246.,270.,y);
    D=mix(D,mix(vec3(.38,.2,.34),D,.4),(1.-lmDots(5.,up*.72+.001))*(1.-up)*.85);
    // the antenna: cold silver, and the red beacon at the tip
    D=mix(D,vec3(.9,.92,.98),smoothstep(262.,272.,y)*.6);
    D=mix(D,vec3(1.,.14,.08),smoothstep(301.,306.,y));
    vec3 target=mix(outC,D,dm);
    // the haze (paintAtmosphere) treats it as unlit: pre-compensate so the paint lands, but leave the ink edge alone
    float fog=smoothstep(12.,220.,depth),canyon=exp(-abs(vA.x)*.046);
    vec3 mist=mix(uFog,vec3(.47,.085,.099),canyon*.62);
    float k=fog*.68*.62;
    vec3 hazeAdd=vec3(.39,.091,.044)*smoothstep(151.,390.,depth)*(.44+.56*canyon);
    vec3 comp=clamp((target-mist*k-hazeAdd)/(1.-k),0.,3.);
    // a clear dark ink silhouette (~2 px) so the light never washes into the sunset band
    float eb=1.,inkW=.8;
    if(wall){
      float ey=min(y-vF.z,vF.w-y)/max(fwidth(y),.0001);
      eb=min(min(u,W-u)/max(fwidth(u),.0001),ey);
      inkW=mix(.18,.8,smoothstep(3.,8.,W/max(fwidth(u),.0001)));   // the crown's fluting is subpixel: only whole faces take the heavy line
    }
    vec3 inkC=vec3(.05,.035,.09);
    comp=mix(comp,inkC,(1.-smoothstep(1.2,3.2,eb))*inkW*smoothstep(176.,186.,y));
    outC=mix(outC,comp,smoothstep(168.,176.,y));
  }
  return outC;
}`;
