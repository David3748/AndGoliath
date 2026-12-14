/** The Piazza, the fall's landing: seen from overhead right after Florence, the same warm dawn palette turning into
 * dramatic violet-blue cast shadow across an ornate stone piazza. Painted in the New York style bible's terms:
 * flat designed value planes, inlays kept in the mesh's own colours with their pigment varied slab by slab (deep blue
 * and green, pale gold), faint old marble veins, chipped dry-brush scumbles that all lean one way, the angled shadow of
 * the surrounding arcade cut across the corners as a hard graphic shape (scalloped by the arches, with shafts of
 * light through them, a cobalt misregister line on its edge), Ben-Day dots and hatching in that shadow only, and a
 * painted sky reflected in polished puddles. The centre (r < ~2.4, the crater and the actor) stays quiet: no dots, no
 * veins; the pattern, the gold rays and the glow open out toward the edge. Palazzi are masonry in the same planes,
 * bronze and gilt are cel metal, lanterns are hot. Procedural only: no textures, no draw calls. All colours are linear.
 *
 * `surface` is injected into the kit fragment shader after benday(); it uses the kit's varyings, uniforms, hash(),
 * vnoise() and benday(), and defines `vec3 paintCity(vec3 base, vec3 N)`. `sky` is self-contained and defines
 * `vec3 paintSky(vec3 r)` for a normalised world ray (-Z forward, Y up), identical upright or inverted.
 * The sun is low in the east: its horizontal heading is (+.9 x, -.42 z), so the arcade's shadow falls toward
 * the south-west from the east and north sides. The shadow fronts sit at 5.2 m and 6.4 m from the actor along those
 * headings (constants pzFrontA/pzFrontB below) and are the two numbers to tune once the piazza's real size is known. */

export const surface = /* glsl */`
float pzStroke(vec2 q,float freqU,float freqV){
  return vnoise(vec2(q.x*freqU,q.y*freqV))*.65+vnoise(vec2(q.x*freqU*2.7+7.,q.y*freqV*.8+3.))*.35;
}
vec3 paintCity(vec3 base,vec3 N){
  const float pzFrontA=5.2,pzFrontB=6.4;
  vec3 L=normalize(vec3(.9,.55,-.42));              // the dawn sun, low in the east
  vec3 V=normalize(toEye);
  float l=dot(N,L);
  float aa=max(.014,fwidth(l));
  float y=vAnchor.y;
  float lum=dot(base,vec3(.299,.587,.114));
  float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
  float near=1.-smoothstep(.04,.45,fp);              // brush and dots only while they resolve
  float mid_=1.-smoothstep(26.,90.,vDepth);
  vec2 p=vAnchor.xz;
  float r=length(p);
  float gate=smoothstep(2.4,6.5,r);                  // quiet centre, busy edge
  float edgeR=smoothstep(7.,17.,r);                  // the radiant edge
  vec2 wq=vec2(dot(vAnchor.xz,abs(N.zx)),y);
  float horiz=step(.7,abs(N.y));
  float fres=pow(1.-clamp(dot(N,V),0.,1.),2.2);
  float toSun=smoothstep(-.15,.55,dot(N,normalize(vec3(.8,.3,-.5))));

  // ---- three value planes (walls and roofs): cobalt-violet shadow, soft middle, honey-peach light
  float hueSat=dot(base,vec3(.333));
  vec3 sat=normalize(base+.001)*hueSat;
  vec3 lowc=mix(base*vec3(.28,.32,.78),vec3(.09,.08,.3),.3)+vec3(.012,.014,.05);
  vec3 midc=mix(base,sat,.35)*vec3(.88,.84,.98);
  vec3 highc=mix(base,sat,.2)*vec3(1.3,1.08,.8);
  vec3 col=mix(lowc,midc,smoothstep(-.05-aa,-.05+aa,l));
  col=mix(col,highc,smoothstep(.45-aa,.45+aa,l));
  float shade=1.-smoothstep(-.05-aa,-.05+aa,l);
  col+=base*vec3(.08,.1,.2)*shade*.5;                // violet-blue skylight in every shaded plane
  col+=base*vec3(.16,.06,.02)*shade*(1.-horiz)*edgeR*.5;   // and a warm bounce off the lit paving near the edge

  float flatPaving=step(6.5,uSurface)*step(uSurface,7.5);
  if(uSurface>7.5){
    // lanterns: a hot honey core falling to amber, a hard halo step
    float core=pow(clamp(dot(N,V),0.,1.),2.2);
    col=mix(base*vec3(1.1,.8,.4),vec3(1.,.92,.6),core);
    col+=vec3(.4,.16,.02)*(1.-core);
    col=mix(col,vec3(1.,.97,.82),smoothstep(.8,.86,core));
  } else if(flatPaving>.5){
    // ---- paving and inlay: the mesh colour, its pigment varied slab by slab
    vec2 sc=floor(p/1.6);
    float sh=hash(vec3(sc,2.));
    vec3 tint=sh<.2?vec3(.84,1.02,1.14):sh<.4?vec3(.86,1.1,.98):sh<.55?vec3(1.14,1.05,.8):vec3(1.);
    vec3 pig=base*mix(vec3(1.),tint,.16+.2*gate)*(.94+.12*hash(vec3(sc,7.)));
    vec3 litc=pig*vec3(1.22,1.04,.82);
    vec3 shc=pig*vec3(.3,.36,.86)+vec3(.012,.02,.08);
    // the arcade's angled shadow: two fronts, scalloped by the arches, with shafts of light through them
    vec2 dA=normalize(vec2(.9,-.42)),tA=vec2(-dA.y,dA.x);
    float sA=dot(p,dA),uA=dot(p,tA)/3.4;
    float teethA=abs(fract(uA)-.5)*2.;
    float eA=sA-(pzFrontA-1.1*teethA*teethA);
    vec2 dB=normalize(vec2(-.38,.92)),tB=vec2(-dB.y,dB.x);
    float sB=dot(p,dB),uB=dot(p,tB)/3.4;
    float teethB=abs(fract(uB)-.5)*2.;
    float eB=sB-(pzFrontB-1.3*teethB*teethB);
    float wA=max(.025,fwidth(eA)*1.3),wB=max(.025,fwidth(eB)*1.3);
    float slitA=smoothstep(.66,.7,fract(uA))*(1.-smoothstep(.9,.94,fract(uA)))*smoothstep(.8,2.2,eA);
    float slitB=smoothstep(.66,.7,fract(uB))*(1.-smoothstep(.9,.94,fract(uB)))*smoothstep(.8,2.2,eB);
    float shA=smoothstep(-wA,wA,eA)*(1.-slitA*.88);
    float shB=smoothstep(-wB,wB,eB)*(1.-slitB*.88);
    float cshd=max(shA,shB);
    cshd*=smoothstep(2.2,5.,r);                       // nothing falls on the quiet centre
    float depthIn=clamp(max(eA,eB)/5.,0.,1.);
    col=mix(litc,mix(shc,shc*vec3(.62,.62,.98),depthIn),cshd);
    // a thin gold plate just outside the shadow, a cobalt misregister line on its edge
    float eM=max(eA,eB);
    col+=vec3(.2,.11,.02)*(1.-smoothstep(.0,.35,abs(eM+.3)))*(1.-cshd)*near*gate;
    col=mix(col,vec3(.1,.08,.36),(1.-smoothstep(.0,.14,abs(eM-.26)))*.5*near*step(.5,cshd)*gate);

    // old marble: pale veins with a second gold thread, kept faint, and absent from the centre
    vec2 vq=vec2(dot(p,vec2(.8,.6)),dot(p,vec2(-.6,.8)));
    float vw=vnoise(vq*.35)*3.;
    float vn=abs(vnoise(vec2(vq.x*.55+vw,vq.y*.12))-.5)*2.;
    float vein=1.-smoothstep(.0,.05+fwidth(vn),vn);
    col=mix(col,col*vec3(.74,.8,.95),vein*.45*gate*mid_);
    float vn2=abs(vnoise(vec2(vq.y*.8-vw,vq.x*.2)+7.)-.5)*2.;
    float vein2=1.-smoothstep(.0,.035+fwidth(vn2),vn2);
    col+=vec3(.1,.07,.01)*vein2*step(.62,sh)*(1.-cshd)*gate*mid_;
    // chipped dry-brush scumbles that all lean the same way (about 25 degrees)
    vec2 sq=vec2(dot(p,vec2(.9,.42)),dot(p,vec2(-.42,.9)));
    float scr=pzStroke(sq,.4,5.2);
    float chip=smoothstep(.62,.7,scr)*smoothstep(.35,.6,vnoise(sq*vec2(1.2,.4)+2.));
    col+=vec3(.12,.07,.02)*chip*(1.-cshd)*gate*near;
    col=mix(col,col*vec3(.78,.82,1.12),chip*cshd*gate*near*.6);

    // painted reflections: polished marble holds the dawn sky in puddle-shaped sheets with a dot rim
    float pud=vnoise(p*vec2(.22,.16)+3.)*.65+vnoise(p*.55)*.35;
    float sheet=smoothstep(.58,.62,pud)*smoothstep(3.,8.,r);
    vec3 refl=mix(vec3(.28,.34,.84),vec3(1.,.62,.4),smoothstep(-.4,.6,p.x*.05+.2));
    col=mix(col,col*.55+refl*.42,sheet*.4);
    float rimDots=benday(vAnchor+vec3(.3,0.,0.),vec3(0.,1.,0.),3.2,.2)*smoothstep(.54,.58,pud)*(1.-smoothstep(.58,.62,pud))*near*gate;
    col+=vec3(.2,.1,.05)*rimDots*(1.-cshd);
    // columns of the arcade, reflected: thin radial streaks near the edge
    float ang=atan(p.y,p.x)*(24./6.28318);
    float fa=min(fwidth(ang),.3);
    float rf=abs(fract(ang)-.5);
    float ray=(1.-smoothstep(.0,.06+fa,rf*2.))*smoothstep(7.,13.,r);
    col+=vec3(.26,.16,.03)*ray*(1.-cshd)*.5;
    // the graphic cut of the shadow: bold dots, then hatching, in the shade only
    float dr=mix(.2,.38,clamp(depthIn,0.,1.));
    float dots=benday(vAnchor,vec3(0.,1.,0.),4.4,dr*.92)*cshd*gate*mid_;
    col=mix(col,col*vec3(.55,.56,.96),dots*.9);
    float ph=dot(p,vec2(.8,.6)*1.5);float fwp=max(.001,fwidth(ph));
    float hatch=1.-smoothstep(.04-fwp*.5,.04+fwp*.5,abs(fract(ph)-.5));
    col*=1.-hatch*.18*cshd*smoothstep(.4,1.,depthIn)*gate*(1.-smoothstep(.14,.34,fwp));
    // the radiant edge: warm light gathering, a violet bloom in the shade
    col+=vec3(.12,.06,.015)*edgeR*(1.-cshd)*(.5+.5*vnoise(p*.4));
    col+=vec3(.02,.03,.12)*edgeR*cshd;
  } else if(uSurface>5.5){
    // fountain water: blue-green bands, the sky laid across in broken dashes
    vec2 q=p;
    float rip=vnoise(vec2(q.x*.9,q.y*2.4));
    float band=fract(q.y*.3+.4*vnoise(q*.12));
    vec3 w=mix(vec3(.04,.26,.5),vec3(.1,.55,.52),smoothstep(.42,.5,band)*(1.-smoothstep(.86,.92,band)));
    w=mix(w,vec3(.95,.62,.4)*.7,smoothstep(.72,.78,rip)*.5*near);
    col=w*mix(.85,1.,mid_);
    col+=vec3(.5,.55,.45)*step(.92,hash(vec3(floor(q.x*1.6),floor(q.y*3.),4.)))*near*.5;
  } else if(uSurface>4.5){
    // furniture and gilt fillets: flat cel, a honey rim toward the sun, a cool one toward the sky, one cut glint
    float gilt=step(.5,base.r)*step(.3,base.g)*step(base.b,.55);
    col*=.92;
    col=mix(col,base*vec3(1.35,1.0,.5)+vec3(.1,.06,0.),gilt*.7);
    col+=vec3(1.,.64,.2)*(.35+.9*lum)*smoothstep(.34,.42,fres*toSun)*.8;
    col+=vec3(.2,.3,.8)*smoothstep(.44,.52,fres*(1.-toSun))*.35;
    float dr=mix(.14,.34,clamp((-.05-l)*1.6,0.,1.));
    col=mix(col,col*vec3(.4,.42,.8),benday(vAnchor,N,5.5,dr)*shade*.85);
    float gl=dot(reflect(-V,N),normalize(vec3(.8,.5,-.4)));
    col+=vec3(1.,.84,.45)*smoothstep(.93,.955,gl)*(1.-shade)*(.5+lum);
  } else if(uSurface>3.5){
    // roofs: terracotta courses, honey on the lit slope and violet in the shaded one, the same step as the walls
    float cr=y*1.5+dot(p,vec2(.3,.7))*.9;
    float course=fract(cr);
    float seam=(1.-smoothstep(.0,.07,abs(course-.5)*2.-.8))*near;
    float brk=hash(vec3(floor(wq.x*1.7),floor(cr),3.));
    float dry=pzStroke(wq,.5,2.2);
    float pat=hash(vec3(floor(p/6.),3.));
    vec3 rb=base*(pat<.3?vec3(1.1,.84,.62):pat<.6?vec3(1.0,.74,.7):vec3(1.14,.96,.7));
    vec3 rlow=mix(rb*vec3(.3,.3,.78),vec3(.1,.07,.28),.3);
    col=mix(rlow,rb*vec3(.9,.84,.96),smoothstep(-.05-aa,-.05+aa,l));
    col=mix(col,rb*vec3(1.32,1.08,.78),smoothstep(.45-aa,.45+aa,l));
    col*=.9+.2*brk*near;
    col*=1.-clamp(seam,0.,1.)*.26;
    col*=.78+.34*dry;
    col+=vec3(.14,.07,.02)*smoothstep(.6,.68,dry)*near*(1.-shade);
  } else if(uSurface>2.5){
    // glass: violet-blue panes, one painted diagonal of the dawn, a few honey rooms
    float pane=hash(vec3(floor(wq.x/1.1),floor(y/1.5),1.));
    float sk=smoothstep(.3,.5,fract(wq.x*.35-y*.5))*(1.-smoothstep(.5,.6,fract(wq.x*.35-y*.5)));
    col=mix(vec3(.06,.07,.2),vec3(.18,.22,.45),pane*.6)+vec3(.55,.2,.16)*sk*.3*(1.-shade*.3);
    col=mix(col,vec3(1.,.72,.3),step(.94,pane)*(1.-horiz)*.85);
  } else {
    // palazzi: rusticated stone, plaster in a pigment per house, brick in broken bond
    float st;
    if(uSurface<.5){
      vec2 b=vec2(wq.x*2.1,y*5.);vec2 bf=fwidth(b);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      col*=1.+(hash(vec3(floor(b),1.))-.5)*.2*(1.-smoothstep(.15,.49,bf.y));
      col*=1.-.16*smoothstep(.43,.49,max(ln.x,ln.y))*(1.-smoothstep(.14,.43,max(bf.x,bf.y)));
      st=pzStroke(vec2(wq.x,y),.9,.35);
    } else if(uSurface<1.5){
      // ashlar: big blocks, a cool joint, pale and gilt variation block to block
      vec2 b=vec2(wq.x*.7,y*.9);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      float bh=hash(vec3(floor(b),6.));
      col*=.92+.16*bh;
      col=mix(col,col*vec3(1.12,1.04,.8),step(.82,bh)*(1.-shade)*.5);
      col*=1.-.15*smoothstep(.45,.5,max(ln.x,ln.y))*near;
      st=pzStroke(vec2(wq.x,y),.45,.9);
    } else {
      st=pzStroke(vec2(wq.x,y),1.4,.22);
      float h2=hash(vec3(floor(p/9.),8.));
      vec3 tint=h2<.25?vec3(1.12,.88,.58):h2<.5?vec3(1.12,.74,.66):h2<.75?vec3(.98,.96,.78):vec3(1.2,.84,.48);
      col*=mix(vec3(1.),tint,.55*(1.-horiz));
      float paintP=vnoise(vec2(wq.x*.22,y*.08)+4.);
      col*=1.+(paintP-.5)*.14*mid_;
    }
    col*=1.+(st-.5)*(horiz>.5?.08:.2)*mid_*(.4+.6*near);
    float under=1.-smoothstep(.0,.05,fract(y*.2+.04));
    col=mix(col,lowc,under*(1.-horiz)*mid_*.34*(1.-shade));
    // the sun's gilded rim on the palazzi's eastern edges
    col+=vec3(1.,.6,.25)*smoothstep(.34,.42,fres*toSun)*(.3+.6*lum)*.5;
  }

  // ---- halftone in the shadow planes of the buildings (the paving does its own), 30 degree hatching in the deepest
  if(flatPaving<.5 && (uSurface<2.5 || (uSurface>3.5 && uSurface<4.5))){
    float dr=mix(.16,.36,clamp((-.05-l)*1.7,0.,1.));
    float dots=benday(vAnchor,N,4.6,dr)*shade*near;
    col=mix(col,col*vec3(.46,.48,.88),dots*.9);
    float ph2=dot(vAnchor,vec3(1.8,1.05,.8));float fw2=max(.001,fwidth(ph2));
    float hatch2=1.-smoothstep(.03-fw2*.5,.03+fw2*.5,abs(fract(ph2)-.5));
    col*=1.-hatch2*.17*(1.-smoothstep(-.7,-.4,l))*(1.-smoothstep(.14,.34,fw2));
  }

  // ---- heavy plum ink on silhouettes, thin inside, tapering and breaking, lighter with distance
  vec3 d=(vec3(.5)-abs(vLocal))*vScale;
  vec3 af=abs(vFace);
  float edge=af.x>.5?min(d.y,d.z):af.y>.5?min(d.x,d.z):min(d.x,d.y);
  float along=af.x>.5?vLocal.y:vLocal.x;
  float taper=.72+.28*sin(along*37.+hash(vec3(floor(vAnchor*.5)))*6.28);
  float penW=mix(1.5,.42,smoothstep(14.,70.,vDepth))*taper;
  float pen=(1.-smoothstep(0.,max(.003,fwidth(edge))*penW,edge))*uBoxInk*(1.-flatPaving*.65);
  pen*=.85+.15*step(.12,hash(vec3(floor(vAnchor*.7))));
  col=mix(col,vec3(.05,.025,.13),pen*.8);

  // ---- atmosphere: a light painted haze from the east (apricot) to the west (violet), closing in the sky's band
  float f0=smoothstep(26.,90.,vDepth);
  float tier=f0*4.;
  float fog=mix(f0,(floor(tier)+smoothstep(.3,.7,fract(tier)))/4.,.6);
  float warm=smoothstep(-.9,.9,-V.x*1.5);
  vec3 mist=mix(vec3(.46,.4,.76),vec3(.98,.6,.44),warm);
  col=mix(col,mist,fog*(uSurface>7.5?.3:.5));
  float air=smoothstep(95.,170.,length(toEye));
  col=mix(col,mist,air*.96);
  return col;
}`;

export const sky = /* glsl */`
float skHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(skHash(i),skHash(i+vec2(1.,0.)),f.x),mix(skHash(i+vec2(0.,1.)),skHash(i+vec2(1.,1.)),f.x),f.y);
}
float skBank(vec2 p){
  vec2 w=vec2(p.x*.5+skNoise(p*vec2(.3,.8))*1.6,p.y*2.4);
  return skNoise(w)*.58+skNoise(w*2.2+vec2(3.7,1.3))*.28+skNoise(w*4.6+vec2(1.1,7.9))*.14;
}
vec3 paintSky(vec3 r){
  r=normalize(r);
  float e=abs(r.y);                               // identical upright or upside-down
  float below=step(r.y,0.);
  vec3 S=normalize(vec3(.9,.1,-.42));             // the sun, low in the east, on the right
  float ds=distance(r,S);
  float toSun=clamp(dot(r,S)*.5+.5,0.,1.);
  // dawn at the rim, cooling through violet to cobalt-blue overhead
  vec3 zen=vec3(.04,.1,.4),hi=vec3(.1,.2,.6),vio=vec3(.42,.32,.74),rose=vec3(.93,.46,.46),apr=vec3(1.,.6,.36);
  float g=pow(1.-clamp(e,0.,1.),2.4);
  float band=g*5.;
  g=mix(g,(floor(band)+smoothstep(.35,.65,fract(band)))/5.,.6);
  vec3 c=mix(zen,hi,smoothstep(.0,.3,1.-g));
  c=mix(c,vio,smoothstep(.3,.55,g));
  c=mix(c,rose,smoothstep(.55,.8,g));
  c=mix(c,apr,smoothstep(.78,.97,g)*(.5+.5*toSun));
  // the sun: a honey disc, two stepped rings, rays cut into the outer ring
  float disc=1.-smoothstep(.052,.058,ds);
  float ring1=1.-smoothstep(.11,.118,ds);
  float ring2=1.-smoothstep(.24,.25,ds);
  float ang=atan(r.y-S.y,dot(r,vec3(.42,0.,.9)));
  float rays=step(.5,fract(ang*3.2));
  c=mix(c,vec3(1.,.62,.3),ring2*(.28+.2*rays));
  c=mix(c,vec3(1.,.76,.36),ring1*.8);
  c=mix(c,vec3(1.,.9,.5),disc);
  // flat banks of cloud with hard edges: warm tops and violet bellies, sky left between
  vec2 p=r.xz/(e+.25);
  p=p*vec2(.8,1.1)+vec2(1.7,-.4);
  float cl=skBank(p*.8);
  float cl2=skBank(p*.8+vec2(-.05,.11));
  float body=smoothstep(.55,.58,cl)*smoothstep(.05,.2,e)*(1.-smoothstep(.62,.9,e));
  float under=clamp((cl-cl2)*9.+.35,0.,1.);
  vec3 top=mix(vec3(.98,.82,.66),vec3(1.,.72,.5),toSun);
  vec3 belly=mix(vec3(.82,.36,.4),vec3(.3,.26,.6),smoothstep(.0,.6,1.-toSun));
  vec3 cc=mix(top,belly,smoothstep(.45,.5,under));
  c=mix(c,cc,body*.96);
  // printed dots on the rose-to-violet transition
  vec2 dq=mat2(.7071,-.7071,.7071,.7071)*(vec2(atan(r.x,-r.z)*34.,e*52.));
  float dd=length(fract(dq)-.5);
  float dw=max(.04,fwidth(dd));
  float dotsOn=(1.-smoothstep(.2-dw,.2+dw,dd))*(1.-smoothstep(.22,.5,dw));
  float gradeBand=smoothstep(.12,.3,e)*(1.-smoothstep(.3,.5,e));
  c=mix(c,vec3(.9,.5,.5),dotsOn*(gradeBand*.4+body*smoothstep(.45,.5,under)*.3));
  // below the horizon: the same warm band the piazza's haze closes in
  c=mix(c,vec3(.8,.52,.5),below*smoothstep(.0,.075,e));
  return c;
}`;
