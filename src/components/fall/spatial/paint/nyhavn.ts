/** Copenhagen painted at blue hour (Nyhavn), in the New York style bible's terms: flat designed value planes, brush
 * strokes that follow the architecture, halftone only in shadow, tapered ink, a banded sky with wind-swept clouds.
 * Procedural only: no textures, no draw calls.
 *
 * `surface` is injected into the kit fragment shader after benday(); it uses the kit's own varyings, uniforms,
 * hash(), vnoise() and benday(), and defines `vec3 paintCity(vec3 base, vec3 N)`, returning the final linear colour
 * (shading, brush, ink, fog). `sky` is self-contained and defines `vec3 paintSky(vec3 r)` for a normalised world ray
 * (-Z forward, Y up); it reads the same whether the camera is upright or inverted. */

export const surface = /* glsl */`
// Brush: broken directional strokes in set metres. dir picks vertical (piers, plaster) or horizontal (courses, tiles).
float nyStroke(vec2 q,float freqU,float freqV){
  return vnoise(vec2(q.x*freqU,q.y*freqV))*.65+vnoise(vec2(q.x*freqU*2.7+7.,q.y*freqV*.8+3.))*.35;
}
vec3 nyBlue(float t){ // blue-hour shade: indigo at depth, steel-teal toward the sky
  return mix(vec3(.045,.06,.2),vec3(.16,.27,.46),t);
}
vec3 paintCity(vec3 base,vec3 N){
  float l=dot(N,uKey);
  float aa=max(.014,fwidth(l));
  float y=vAnchor.y;
  vec3 kt=uKeyColor/max(dot(uKeyColor,vec3(.299,.587,.114)),.001);
  float lum=dot(base,vec3(.299,.587,.114));
  float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
  float near=1.-smoothstep(.04,.45,fp);                 // brush and dots only while they resolve
  float mid_=1.-smoothstep(60.,210.,vDepth);

  // facing coordinates: u runs along the wall, v up it
  vec2 wq=vec2(dot(vAnchor.xz,abs(N.zx)),y);
  float horiz=step(.7,abs(N.y));

  // ---- value planes: lit, middle, shadow. Saturation is kept, never greyed
  float hueSat=dot(base,vec3(.333));
  vec3 sat=normalize(base+.001)*hueSat;
  vec3 lowc=mix(base*vec3(.3,.36,.62),uShade*.26,.4)+vec3(.01,.015,.04);
  vec3 midc=mix(base,sat,.35)*vec3(.62,.7,.88);
  vec3 highc=mix(base,sat,.2)*mix(vec3(1.),kt*vec3(1.08,.96,.84),.35)*1.02;
  vec3 col=mix(lowc,midc,smoothstep(-.2-aa,-.2+aa,l));
  col=mix(col,highc,smoothstep(.4-aa,.4+aa,l));
  float shade=1.-smoothstep(-.2-aa,-.2+aa,l);

  // the harbour's afterglow low on the west (screen left) catches the walls that face it
  float glow=max(0.,dot(N,normalize(vec3(-.55,.2,-.8))));
  col+=base*vec3(.55,.24,.1)*glow*smoothstep(-.1,.4,l)*.55;
  // cool sky light on roofs and ledges
  col+=uRim*base*.12*max(0.,N.y);

  // ---- per-material painting
  if(uSurface>7.5){
    // lit rooms: warm windows with a mullion cross, a blind, a lived-in floor line
    vec2 uv=vLocal.xy+.5;
    float room=step(.82,vScale.y)*step(.86,vScale.x)*uBoxInk;
    float bar=1.-smoothstep(.02,.02+max(.001,fwidth(uv.x)),abs(uv.x-.5));
    float blind=smoothstep(.62,.66,uv.y);
    col=base*mix(.78,1.3,clamp(uv.y,0.,1.));
    col*=mix(1.,1.-max(bar*.8,blind*.34),room);
    col+=vec3(.14,.07,.02)*room*(1.-uv.y);
  } else if(uSurface>6.5){
    // flat: lettering, bikes, signs. Stays graphic: lit plane + hand-printed misregister on the dark side
    col=base*mix(.58,1.0,smoothstep(-.3,.3,l));
    col=mix(col,col*vec3(.55,.6,.9),shade*.5);
  } else if(uSurface>5.5){
    // canal: deep teal body, bands of brightened aqua, vertical brushed reflections of the gables
    vec2 q=vAnchor.xz;
    float ripple=vnoise(vec2(q.x*.45,q.y*.9));
    float body=vnoise(vec2(q.x*.12,q.y*.05));
    vec3 deep=vec3(.015,.19,.23),bright=vec3(.05,.52,.5);
    vec3 w=mix(deep,bright,smoothstep(.35,.8,body)*.7+.1*ripple);
    // gable reflections: one column per ~2 m, hue picked from the Nyhavn palette, wobbling with a slow ripple
    float drift=q.x+.4*sin(q.y*2.3)+.6*vnoise(q*vec2(.35,5.3))+.29*sin(q.y*9.);
    float cx=floor(drift*.5);
    float h=hash(vec3(cx,2.,5.));
    vec3 refl=h<.2?vec3(.78,.42,.1):h<.4?vec3(.62,.12,.09):h<.6?vec3(.2,.34,.62):h<.8?vec3(.86,.68,.18):vec3(.82,.36,.14);
    float run=hash(vec3(cx,floor(q.y*.35+h*9.),7.));
    float across=abs(fract(drift*.5)-.5)*2.;
    float seg=step(.58,run)*(1.-smoothstep(.5,.95,across))*(.45+.55*ripple);
    w=mix(w,mix(w,refl,.62),seg*.7);
    // dashed horizontal highlight strokes, cream at the crests
    float dash=step(.88,hash(vec3(floor(q.x*.9),floor(q.y*2.2),4.)))*near;
    float riffle=vnoise(q*vec2(.71,6.3));
    float underHull=smoothstep(12.,16.,abs(q.x))*smoothstep(4.,7.,abs(q.y+16.));
    w*=.73+.31*riffle-.42*underHull;
    w+=vec3(.5,.72,.6)*dash*.75*smoothstep(.46,.66,riffle);
    w+=vec3(.29,.22,.135)*smoothstep(.72,.775,riffle)*near;
    col=w*mix(.8,1.,mid_);
    // Ben-Day dots on the darker bands of water, printed out of register by plate
    float dots=benday(vAnchor+vec3(.12,0.,.0),vec3(0.,1.,0.),2.6,.2+.12*(1.-smoothstep(.3,.7,body)));
    col*=1.-dots*(1.-smoothstep(.3,.65,body))*.34*near;
  } else if(uSurface>4.5){
    // metal / enamel / spire gold: flat cel, hot rim toward the glow, cool rim toward the sky, one cut glint
    vec3 V=normalize(toEye);
    float fres=pow(1.-clamp(dot(N,V),0.,1.),2.2);
    float toGlow=smoothstep(-.15,.55,dot(N,normalize(vec3(-.45,.3,-.8))));
    col*=.9;
    // Gold leaf on the stair picks up a continuous apricot edge on the skyline.
    float gilt=step(.56,base.r)*step(base.b,.13)*step(.25,base.g);
    col+=gilt*vec3(.52,.24,.046);
    col+=vec3(.95,.5,.14)*(.35+.9*lum)*smoothstep(.34,.42,fres*toGlow)*.8;
    col+=uRim*.4*smoothstep(.44,.52,fres*(1.-toGlow))*.5;
    float r=mix(.14,.34,clamp((-.2-l)*1.6,0.,1.));
    col=mix(col,col*vec3(.4,.46,.7),benday(vAnchor,N,5.5,r)*shade*.85);
    float gl=dot(reflect(-V,N),normalize(vec3(-.5,.4,-.75)));
    col+=vec3(1.,.72,.38)*smoothstep(.93,.955,gl)*(1.-shade)*(.5+lum);
  } else if(uSurface>3.5){
    // roof: tile or copper courses, horizontal strokes; copper greens where lit
    float course=fract(y*1.6+dot(vAnchor.xz,vec2(.3,.7))*.9);
    float seam=(1.-smoothstep(.0,.07,abs(course-.5)*2.-.86+.06))*near;
    float tileBreak=hash(vec3(floor(wq.x*1.8),floor(y*1.6+dot(vAnchor.xz,vec2(.3,.7))*.9),3.));
    col*=.9+.2*tileBreak*near*(1.-shade*.5);
    col*=1.-clamp(seam,0.,1.)*.28;
    col+=base*vec3(.5,.22,.1)*glow*.25*smoothstep(0.,.5,l);
    // Broad overlapping strokes of burnt red and cold reflected light.
    float dry=nyStroke(wq,.52,2.3);
    float cut=smoothstep(.32,.39,fract(y*.079+wq.x*.028+dry*.11));
    col*=.64+.42*cut+.31*dry;
    col+=vec3(.076,.042,.043)*smoothstep(.61,.68,dry)*near;
  } else if(uSurface>2.5){
    // glass: dark blue-violet panes, a painted diagonal of the sky, a few warm lit rooms
    float pane=hash(vec3(floor(wq.x/1.1),floor(y/1.5),1.));
    float sk=smoothstep(.3,.5,fract(wq.x*.35-y*.5)) * (1.-smoothstep(.5,.6,fract(wq.x*.35-y*.5)));
    col=mix(vec3(.04,.06,.18),vec3(.14,.22,.42),pane*.6)+vec3(.35,.2,.14)*sk*.3*(1.-shade*.3);
    float lit=step(.93,pane)*(1.-horiz);
    col=mix(col,vec3(1.,.72,.34)*1.1,lit*.85);
  } else {
    // plaster / brick / stone: brushwork that follows the wall
    // plaster: vertical strokes (slow in u, fast in v), light/dark patches painted not noised
    float st;
    if(uSurface<.5){
      // brick: courses in metres, a broken bond, mortar kept thin and tonal
      vec2 b=vec2(wq.x*2.15,y*5.);vec2 bf=fwidth(b);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      float brickV=hash(vec3(floor(b),1.));
      col*=1.+(brickV-.5)*.22*(1.-smoothstep(.15,.49,bf.y));
      col*=1.-.16*smoothstep(.43,.49,max(ln.x,ln.y))*(1.-smoothstep(.14,.43,max(bf.x,bf.y)));
      st=nyStroke(vec2(wq.x,y),.9,.35);
    } else if(uSurface<1.5){
      // stone: ashlar blocks and a long horizontal brush
      vec2 b=vec2(wq.x*.7,y*.9);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      col*=1.-.12*smoothstep(.45,.5,max(ln.x,ln.y))*near;
      st=nyStroke(vec2(wq.x,y),.45,.9);
    } else {
      // plaster: tall hand-laid strokes, patches of fresh paint, a pale wash at the eaves
      st=nyStroke(vec2(wq.x,y),1.4,.22);
      float paintP=vnoise(vec2(wq.x*.22,y*.08)+4.);
      col*=1.+(paintP-.5)*.12*mid_;
      col=mix(col,col*vec3(1.05,1.0,.93),smoothstep(.55,.8,paintP)*.5);
    }
    float brush=(st-.5)*(horiz>.5?.08:.18);
    col*=1.+brush*mid_*(.4+.6*near);
    // cast-shadow wedge under cornices and sills: a hard painted step, not a gradient
    float under=1.-smoothstep(.0,.05,fract(y*.2+.04)-.0);
    col*=1.-.16*under*(1.-horiz)*mid_*(1.-shade);
    float gables=(1.-smoothstep(35.,41.,abs(vAnchor.z)))*step(.8,N.z);
    float cut=smoothstep(.0,.14,y-5.-2.6*sin(floor(vAnchor.x/8.)*2.)+.5*mod(vAnchor.x,8.)+st*.28);
    col*=mix(vec3(1.),vec3(.48,.55,.8),gables*(1.-cut));
    col+=base*vec3(.29,.14,.046)*gables*cut;
  }

  // ---- halftone in shadow planes only; cream-lit planes stay clean
  if(uSurface<2.5 || (uSurface>3.5 && uSurface<4.5)){
    float r=mix(.16,.36,clamp((-.2-l)*1.7,0.,1.));
    float dots=benday(vAnchor,N,4.6,r)*shade*near;
    col=mix(col,col*vec3(.46,.5,.76),dots*.9);
    // ~30 degree hatch in the deepest masonry shadow
    float ph=dot(vAnchor,vec3(1.8,1.05,.8));float fw=max(.001,fwidth(ph));
    float hatch=1.-smoothstep(.03-fw*.5,.03+fw*.5,abs(fract(ph)-.5));
    col*=1.-hatch*.17*(1.-smoothstep(-.6,-.35,l))*(1.-smoothstep(.14,.34,fw));
  }

  // ---- cream trim gets a clean edge-light so it reads against the saturated plaster
  float cream=smoothstep(.62,.8,lum)*step(base.b*1.18,base.r+.02);
  col+=vec3(.1,.07,.04)*cream*(1.-shade)*.4;

  // ---- ink: heavy on silhouettes, thin interior, falling off with distance, tapering along the edge
  vec3 d=(vec3(.5)-abs(vLocal))*vScale;
  vec3 af=abs(vFace);
  float edge=af.x>.5?min(d.y,d.z):af.y>.5?min(d.x,d.z):min(d.x,d.y);
  float along=af.x>.5?vLocal.y:af.y>.5?vLocal.x:vLocal.x;
  float taper=.72+.28*sin(along*37.+hash(vec3(floor(vAnchor*.5)))*6.28);
  float penW=mix(1.45,.4,smoothstep(20.,155.,vDepth))*taper;
  float enamel=step(4.5,uSurface)*step(uSurface,5.5);
  penW*=1.+.8*enamel*(1.-smoothstep(40.,120.,vDepth));
  float pen=(1.-smoothstep(0.,max(.003,fwidth(edge))*penW,edge))*uBoxInk;
  // lines break: a few dashes dropped from long runs
  pen*=.85+.15*step(.12,hash(vec3(floor(vAnchor.x*.7),floor(vAnchor.y*.7),floor(vAnchor.z*.7))));
  col=mix(col,vec3(.03,.035,.1),pen*mix(.72,.94,enamel));

  // ---- atmosphere in painted tiers: cool indigo-blue with the afterglow warming the far west
  float f0=smoothstep(14.,230.,vDepth);
  float tier=f0*4.;
  float fog=mix(f0,(floor(tier)+smoothstep(.3,.7,fract(tier)))/4.,.6);
  float westward=smoothstep(-1.,1.,normalize(toEye).x*1.5-.2);
  vec3 mist=mix(uFog*vec3(.9,1.0,1.18),vec3(.24,.3,.52),.4);
  mist=mix(mist,vec3(.78,.42,.34),smoothstep(120.,380.,vDepth)*westward*.35);
  col=mix(col,mist,fog*(uSurface>7.5?.4:.62));
  // Close the model in a printed bank of sea mist rather than a flat end
  // to the street grid. Carry the same bank onto the sky dome.
  float air=smoothstep(125.,291.,length(toEye));
  col=mix(col,vec3(.48,.46,.63),air*.96);
  return col;
}`;

export const sky = /* glsl */`
float skHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(skHash(i),skHash(i+vec2(1.,0.)),f.x),mix(skHash(i+vec2(0.,1.)),skHash(i+vec2(1.,1.)),f.x),f.y);
}
// clouds drift on the wind: shear along +x with a slight rise, low-frequency anisotropic fbm
float skCloud(vec2 p){
  vec2 w=vec2(p.x*.55+skNoise(p*vec2(.35,.9))*1.5,p.y*1.6);
  float a=skNoise(w)*.55+skNoise(w*2.1+vec2(3.7,1.3))*.3+skNoise(w*4.3+vec2(1.1,7.9))*.15;
  return a;
}
vec3 paintSky(vec3 r){
  r=normalize(r);
  // read the same upright or upside-down: depend on elevation magnitude, mirror below the horizon
  float e=abs(r.y);
  float below=step(r.y,0.);
  vec2 az=normalize(r.xz+vec2(1e-4,0.));
  // sun is already below the western horizon (screen left of -Z): afterglow centre
  vec3 sunDir=normalize(vec3(-.78,.04,-.62));
  float toSun=clamp(dot(r,sunDir)*.5+.5,0.,1.);
  // palette, banded like gouache: four tiers with soft seams
  vec3 zen=vec3(.035,.07,.24),hi=vec3(.09,.19,.46),mid2=vec3(.22,.4,.64),lowb=vec3(.7,.58,.66),hz=vec3(.96,.58,.44);
  float t=clamp(e,0.,1.);
  float g=pow(1.-t,2.2);
  float band=g*5.;
  g=mix(g,(floor(band)+smoothstep(.35,.65,fract(band)))/5.,.55);
  vec3 c=mix(zen,hi,smoothstep(0.,.35,1.-g));
  c=mix(c,mid2,smoothstep(.3,.62,g));
  c=mix(c,lowb,smoothstep(.62,.84,g));
  c=mix(c,hz,smoothstep(.82,.97,g)*(.5+.5*toSun));
  // afterglow bloom around the sun azimuth, painted as stepped halo with halftone dots in the outer ring
  float halo=pow(toSun,6.)*exp(-e*7.);
  float haloStep=floor(halo*4.+.5)/4.;
  c=mix(c,vec3(1.,.72,.45),clamp(mix(halo,haloStep,.6),0.,1.)*.55);
  // clouds on a dome projected to a plane; the same layer is mirrored below so an inverted camera still sees sky
  vec2 p=r.xz/(e+.2);
  p=p*vec2(.9,1.4)+vec2(2.3,-.7);
  float cl=skCloud(p*.8);
  float dens=smoothstep(.5,.66,cl)*smoothstep(.04,.22,e)*(1.-smoothstep(.75,1.,e));
  // flat cel shading of the cloud: cool belly, apricot-salmon rim on the lit (sun) side
  float cl2=skCloud(p*.8+vec2(.07,.12)*(1.+(toSun-.5)*-1.));
  float rim=clamp((cl-cl2)*8.+.4,0.,1.)*smoothstep(.0,.5,toSun+.2);
  float inner=smoothstep(.66,.82,cl);
  vec3 body=mix(vec3(.45,.5,.74),vec3(.62,.62,.82),inner);
  body=mix(body,vec3(1.,.64,.5),rim*smoothstep(.2,.8,toSun)*.9);
  body=mix(body,vec3(.22,.26,.5),(1.-inner)*.18*(1.-toSun));
  // printed dot in the cloud's shaded belly
  vec2 dq=mat2(.7071,-.7071,.7071,.7071)*(p*9.);
  float dd=length(fract(dq)-.5);
  float dw=max(.04,fwidth(dd));
  float dots=(1.-smoothstep(.22-dw,.22+dw,dd))*(1.-inner)*(1.-rim)*(1.-smoothstep(.22,.5,dw));
  body*=1.-dots*.22;
  c=mix(c,body,dens*.9);
  // a faint second, thin high streak layer
  float cirr=smoothstep(.62,.8,skNoise(vec2(p.x*.3+p.y*3.,p.y*7.)));
  c=mix(c,vec3(.6,.55,.72),cirr*.12*smoothstep(.2,.7,e)*(1.-dens));
  // below the horizon (inverted view or looking down at the harbour): teal-deep mirror of the sky glow
  c=mix(c,vec3(.48,.46,.63),below*smoothstep(.0,.075,e));
  return c;
}`;
