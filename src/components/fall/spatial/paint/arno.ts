/** Florence printed at cinematic dawn: a sunlit gouache poster after the New York style bible's terms, turned warm.
 * Colour script: coral-red dome sails against a celadon sky, sage-and-cream marble inlay with directional hatching,
 * a patchwork of ochre, plum and terracotta roofs, bold blue-violet cut shadows, honey glints, a mint and blue Arno
 * that repeats the buildings in broken, narrow brush strokes. Darkest values live on silhouette edges (plum ink).
 * Light comes from the right (east): a dusty yellow sun rising beside the coral-pink horizon.
 * Procedural only: no textures, no draw calls. All colours are linear.
 *
 * `surface` is injected into the kit fragment shader after benday(); it uses the kit's varyings, uniforms, hash(),
 * vnoise() and benday(), and defines `vec3 paintCity(vec3 base, vec3 N)`. `sky` is self-contained and defines
 * `vec3 paintSky(vec3 r)` for a normalised world ray (-Z forward, Y up), identical upright or inverted. */

export const surface = /* glsl */`
// Brush: broken directional strokes in set metres (freqU along the wall, freqV up it).
float flStroke(vec2 q,float freqU,float freqV){
  return vnoise(vec2(q.x*freqU,q.y*freqV))*.65+vnoise(vec2(q.x*freqU*2.7+7.,q.y*freqV*.8+3.))*.35;
}
// the patchwork: one pigment per house-sized cell
vec3 flPatch(vec2 p,float k){
  float h=hash(vec3(floor(p),k));
  return h<.2?vec3(.78,.5,.16):h<.4?vec3(.7,.22,.1):h<.58?vec3(.34,.12,.22):h<.78?vec3(.58,.17,.08):vec3(.86,.62,.3);
}
// what the river repeats: a pigment for a column of the far bank, by its world x
vec3 flReflect(float rx,float h){
  float dome=1.-smoothstep(6.,13.,abs(rx+22.));
  float bridge=step(23.,rx)*step(rx,37.);
  vec3 c=h<.2?vec3(.82,.52,.16):h<.4?vec3(.72,.22,.1):h<.58?vec3(.36,.13,.24):h<.8?vec3(.9,.76,.5):vec3(.28,.5,.36);
  c=mix(c,h<.5?vec3(.95,.13,.08):vec3(.92,.8,.58),dome);
  c=mix(c,h<.5?vec3(.62,.32,.1):vec3(.2,.08,.18),bridge);
  return c;
}
vec3 paintCity(vec3 base,vec3 N){
  vec3 L=normalize(vec3(.72,.5,.28));              // sun low in the east, raking from the right
  float l=dot(N,L);
  float aa=max(.014,fwidth(l));
  float y=vAnchor.y;
  float lum=dot(base,vec3(.299,.587,.114));
  float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
  float near=1.-smoothstep(.04,.45,fp);            // brush and dots only while they resolve
  float mid_=1.-smoothstep(60.,210.,vDepth);
  vec2 wq=vec2(dot(vAnchor.xz,abs(N.zx)),y);       // u along the wall, v up it
  float horiz=step(.7,abs(N.y));

  // ---- three value planes. Shadows go blue-violet, never grey; lights are honey
  float hueSat=dot(base,vec3(.333));
  vec3 sat=normalize(base+.001)*hueSat;
  vec3 lowc=mix(base*vec3(.3,.3,.68),vec3(.1,.07,.27),.3)+vec3(.012,.008,.03);
  vec3 midc=mix(base,sat,.35)*vec3(.9,.8,.9);
  vec3 highc=mix(base,sat,.2)*vec3(1.26,1.07,.78);
  vec3 col=mix(lowc,midc,smoothstep(-.05-aa,-.05+aa,l));
  col=mix(col,highc,smoothstep(.45-aa,.45+aa,l));
  float shade=1.-smoothstep(-.05-aa,-.05+aa,l);

  // bold cast-shadow shapes: slanted parallelograms of violet laid across the camera-facing walls
  float cs=fract(wq.x*.03-y*.02+.37*floor(wq.x*.03));
  float castS=smoothstep(.66,.69,cs)*(1.-smoothstep(.93,.96,cs));
  col=mix(col,lowc*1.12,castS*(1.-horiz)*(1.-shade)*mid_*.8);
  // dawn light bouncing from the pink horizon into the shaded planes
  col+=base*vec3(.16,.05,.05)*shade*(1.-horiz);
  // sky-cool light on roofs and ledges
  col+=uRim*base*.1*max(0.,N.y);

  // ---- per-material painting
  if(uSurface>7.5){
    // lit rooms: honey windows with a mullion cross and a drawn blind
    vec2 uv=vLocal.xy+.5;
    float room=step(.82,vScale.y)*step(.86,vScale.x)*uBoxInk;
    float bar=1.-smoothstep(.02,.02+max(.001,fwidth(uv.x)),abs(uv.x-.5));
    float blind=smoothstep(.62,.66,uv.y);
    col=base*mix(.8,1.35,clamp(uv.y,0.,1.));
    col*=mix(1.,1.-max(bar*.8,blind*.3),room);
    col+=vec3(.2,.1,.02)*room*(1.-uv.y);
  } else if(uSurface>6.5){
    // paving, shutters, signs: lit plane plus a violet misregister on the dark side, horizontal brush on the ground
    float st=flStroke(wq,.55,2.1);
    col*=1.+(st-.5)*.2*horiz*mid_;
    col=mix(col,col*vec3(.62,.58,.95),shade*.4);
    float lay=smoothstep(.62,.7,vnoise(vec2(vAnchor.x*.35,vAnchor.z*1.4)))*horiz*near;
    col+=vec3(.14,.07,.02)*lay*(1.-shade);
  } else if(uSurface>5.5){
    // the Arno: mint and blue bands, narrow broken brush columns repeating the banks, honey dashes at the crests
    vec2 q=vAnchor.xz;
    float rip=vnoise(vec2(q.x*.5,q.y*1.1));
    float body=vnoise(vec2(q.x*.06,q.y*.07));
    vec3 mint=vec3(.12,.58,.47),blue=vec3(.04,.24,.58),deepb=vec3(.025,.09,.34);
    float band=fract(q.y*.16+body*.7+.1*rip);
    vec3 w=mix(blue,mint,smoothstep(.42,.5,band)*(1.-smoothstep(.86,.92,band)));
    w=mix(w,deepb,smoothstep(.55,.8,body)*.55);
    float drift=q.x+.28*sin(q.y*3.1)+.5*vnoise(vec2(q.x*.4,q.y*3.));
    float cx=floor(drift/.7);
    float h=hash(vec3(cx,2.,5.));
    float run=hash(vec3(cx,floor(q.y*.32+h*9.),7.));
    float across=abs(fract(drift/.7)-.5)*2.;
    float seg=step(.42,run)*(1.-smoothstep(.55,.92,across))*(.55+.45*rip);
    w=mix(w,flReflect(cx*.7,h),seg*.82);
    // thin honey and cream dashes, laid horizontally
    float dash=step(.9,hash(vec3(floor(q.x*1.1),floor(q.y*2.4),4.)))*near;
    float riffle=vnoise(q*vec2(.8,6.));
    w+=vec3(.55,.62,.4)*dash*smoothstep(.45,.66,riffle)*.7;
    w+=vec3(.3,.2,.06)*smoothstep(.74,.8,riffle)*near*.6;
    // darker water under the banks and the bridge's arches
    float underBank=smoothstep(-3.,2.,q.y)+(1.-smoothstep(-40.,-36.,q.y));
    w*=.8+.28*riffle-.3*underBank;
    col=w*mix(.82,1.,mid_);
    float dots=benday(vAnchor+vec3(.1,0.,0.),vec3(0.,1.,0.),2.4,.2+.1*smoothstep(.5,.8,body));
    col*=1.-dots*smoothstep(.45,.75,body)*.3*near;
  } else if(uSurface>4.5){
    // gold, iron and copper: flat cel, a honey rim toward the sun, a cool one toward the sky, one cut glint
    vec3 V=normalize(toEye);
    float fres=pow(1.-clamp(dot(N,V),0.,1.),2.2);
    float toSun=smoothstep(-.15,.55,dot(N,normalize(vec3(.6,.3,-.7))));
    col*=.92;
    float gilt=step(.55,base.r)*step(base.b,.4)*step(.3,base.g);
    col+=gilt*vec3(.5,.26,.05);
    col+=vec3(1.,.62,.18)*(.35+.9*lum)*smoothstep(.34,.42,fres*toSun)*.8;
    col+=uRim*.4*smoothstep(.44,.52,fres*(1.-toSun))*.5;
    float r=mix(.14,.34,clamp((-.05-l)*1.6,0.,1.));
    col=mix(col,col*vec3(.42,.42,.74),benday(vAnchor,N,5.5,r)*shade*.85);
    float gl=dot(reflect(-V,N),normalize(vec3(.6,.4,-.65)));
    col+=vec3(1.,.82,.42)*smoothstep(.93,.955,gl)*(1.-shade)*(.5+lum);
  } else if(uSurface>3.5){
    // roofs: horizontal tile courses, a patchwork of pigments from house to house, and the coral dome
    float course=fract(y*1.5+dot(vAnchor.xz,vec2(.3,.7))*.9);
    float seam=(1.-smoothstep(.0,.07,abs(course-.5)*2.-.8))*near;
    float brk=hash(vec3(floor(wq.x*1.7),floor(y*1.5+dot(vAnchor.xz,vec2(.3,.7))*.9),3.));
    float dry=flStroke(wq,.5,2.2);
    // the patchwork picks pigment per house, keeping the model's own value
    vec3 pat=flPatch(vAnchor.xz*.11,3.);
    vec3 rb=mix(base,pat*(.55+lum*.9),.62);
    vec3 rlow=mix(rb*vec3(.3,.28,.66),vec3(.14,.06,.24),.3);
    vec3 rcol=mix(rlow,rb*vec3(.92,.82,.9),smoothstep(-.05-aa,-.05+aa,l));
    rcol=mix(rcol,rb*vec3(1.3,1.08,.76),smoothstep(.45-aa,.45+aa,l));
    // the dome: coral sails, emphatic at distance, violet-crimson in the cut shadow, long strokes up the slope
    float rad=length(vAnchor.xz-vec2(-22.,-108.));
    float domeZ=(1.-smoothstep(23.,29.,rad))*smoothstep(37.,40.,y);   // the shell springs from the drum at y 40
    float tribune=(1.-smoothstep(.06,.12,length(base-vec3(.485,.09,.043))))*(1.-smoothstep(30.,38.,rad))*smoothstep(10.,13.,y);
    float coral=max(domeZ,tribune);
    float sl=flStroke(vec2(wq.x,y),1.0,.14);
    vec3 clow=vec3(.2,.025,.15),cmid=vec3(.72,.075,.06),chi=vec3(1.,.2,.1);
    vec3 dcol=mix(clow,cmid,smoothstep(-.1-aa,-.1+aa,l));
    dcol=mix(dcol,chi,smoothstep(.3-aa,.3+aa,l));
    dcol*=.86+.3*sl;
    dcol+=vec3(.3,.1,.02)*smoothstep(.62,.7,sl)*(1.-shade)*near;
    col=mix(rcol,dcol,coral);
    col*=.9+.2*brk*near*(1.-shade*.5);
    col*=1.-clamp(seam,0.,1.)*.28;
    float cut=smoothstep(.32,.39,fract(y*.08+wq.x*.03+dry*.11));
    col*=.68+.38*cut+.26*dry;
    col+=vec3(.14,.07,.02)*smoothstep(.6,.68,dry)*near*(1.-shade);
  } else if(uSurface>2.5){
    // glass: violet panes, one painted diagonal of the pink sky, a few honey rooms
    float pane=hash(vec3(floor(wq.x/1.1),floor(y/1.5),1.));
    float sk=smoothstep(.3,.5,fract(wq.x*.35-y*.5))*(1.-smoothstep(.5,.6,fract(wq.x*.35-y*.5)));
    col=mix(vec3(.07,.05,.17),vec3(.2,.18,.38),pane*.6)+vec3(.55,.2,.14)*sk*.3*(1.-shade*.3);
    float lit=step(.94,pane)*(1.-horiz);
    col=mix(col,vec3(1.,.72,.3),lit*.85);
  } else {
    // masonry: marble inlay, plaster in ochre, rose and cream, brick
    float st;
    float marble=step(.52,lum)*step(.5,uSurface)*step(uSurface,1.5);
    if(uSurface<.5){
      vec2 b=vec2(wq.x*2.1,y*5.);vec2 bf=fwidth(b);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      col*=1.+(hash(vec3(floor(b),1.))-.5)*.2*(1.-smoothstep(.15,.49,bf.y));
      col*=1.-.16*smoothstep(.43,.49,max(ln.x,ln.y))*(1.-smoothstep(.14,.43,max(bf.x,bf.y)));
      st=flStroke(vec2(wq.x,y),.9,.35);
    } else if(uSurface<1.5){
      if(marble>.5){
        // Florentine banding: a cream face cut by sage stripes and lozenges, then hatched with the sun's grain
        vec2 b=vec2(wq.x*.5,y*.5);
        vec2 p=fract(b)-.5;
        float diamond=abs(p.x)+abs(p.y);
        float loz=(1.-smoothstep(.3,.34,diamond))*step(.4,hash(vec3(floor(b),5.)));
        float stripe=smoothstep(.46,.5,fract(y*.26))*(1.-smoothstep(.56,.6,fract(y*.26)));
        float ink=max(loz,stripe);
        col=mix(col,col*vec3(.55,.86,.64)+vec3(0.,.02,.0),ink*.85);
        // thin dark-green line around each lozenge
        float edgeL=smoothstep(.3,.33,diamond)*(1.-smoothstep(.34,.37,diamond))*step(.4,hash(vec3(floor(b),5.)));
        col=mix(col,vec3(.07,.15,.12),edgeL*.5*near);
        float ph=dot(vec2(wq.x,y),vec2(1.15,.8))*3.6;float fwh=max(.001,fwidth(ph));
        float hatch=1.-smoothstep(.05-fwh,.05+fwh,abs(fract(ph)-.5));
        col=mix(col,col*vec3(.6,.58,.9),hatch*(.28+.55*shade)*(1.-smoothstep(.14,.34,fwh)));
        st=flStroke(vec2(wq.x,y),.9,.5);
      } else {
        vec2 b=vec2(wq.x*.7,y*.9);b.x+=mod(floor(b.y),2.)*.5;
        vec2 ln=abs(fract(b)-.5);
        col*=1.-.13*smoothstep(.45,.5,max(ln.x,ln.y))*near;
        st=flStroke(vec2(wq.x,y),.45,.9);
      }
    } else {
      // plaster: tall hand-laid strokes, one pigment per house, a pale wash under the eaves
      st=flStroke(vec2(wq.x,y),1.4,.22);
      float h2=hash(vec3(floor(vAnchor.xz/9.),8.));
      vec3 tint=h2<.25?vec3(1.12,.88,.58):h2<.5?vec3(1.12,.74,.66):h2<.75?vec3(.98,.96,.78):vec3(1.2,.84,.48);
      col*=mix(vec3(1.),tint,.55*(1.-horiz));
      float paintP=vnoise(vec2(wq.x*.22,y*.08)+4.);
      col*=1.+(paintP-.5)*.14*mid_;
      col=mix(col,col*vec3(1.06,1.0,.92),smoothstep(.55,.8,paintP)*.5);
    }
    float brush=(st-.5)*(horiz>.5?.08:.2);
    col*=1.+brush*mid_*(.4+.6*near);
    // cast-shadow wedge under cornices and sills: a hard painted step
    float under=1.-smoothstep(.0,.05,fract(y*.2+.04));
    col=mix(col,lowc,under*(1.-horiz)*mid_*.34*(1.-shade));
  }

  // ---- halftone in the shadow planes only; lit planes stay clean
  if(uSurface<2.5 || (uSurface>3.5 && uSurface<4.5)){
    float r=mix(.16,.36,clamp((-.05-l)*1.7,0.,1.));
    float dots=benday(vAnchor,N,4.6,r)*shade*near;
    col=mix(col,col*vec3(.48,.46,.82),dots*.9);
    // second grain: ~30 degree hatch in the deepest shade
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
  float penW=mix(1.5,.42,smoothstep(20.,155.,vDepth))*taper;
  float pen=(1.-smoothstep(0.,max(.003,fwidth(edge))*penW,edge))*uBoxInk;
  pen*=.85+.15*step(.12,hash(vec3(floor(vAnchor.x*.7),floor(vAnchor.y*.7),floor(vAnchor.z*.7))));
  col=mix(col,vec3(.05,.025,.1),pen*.8);

  // ---- atmosphere in painted tiers: celadon-lavender to the left, honey-pink toward the sun
  float f0=smoothstep(16.,240.,vDepth);
  float tier=f0*4.;
  float fog=mix(f0,(floor(tier)+smoothstep(.3,.7,fract(tier)))/4.,.6);
  float warm=smoothstep(-.9,.9,-normalize(toEye).x*1.5+.1);
  vec3 mist=mix(vec3(.52,.64,.62),vec3(.96,.58,.42),warm);
  col=mix(col,mist,fog*(uSurface>7.5?.4:.6));
  // close the set in the same coral-rose bank the sky ends in
  float air=smoothstep(125.,291.,length(toEye));
  col=mix(col,vec3(.8,.5,.44),air*.96);
  return col;
}`;

export const sky = /* glsl */`
float skHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(skHash(i),skHash(i+vec2(1.,0.)),f.x),mix(skHash(i+vec2(0.,1.)),skHash(i+vec2(1.,1.)),f.x),f.y);
}
// long horizontal banks, sheared a little to the left by the dawn wind
float skBank(vec2 p){
  vec2 w=vec2(p.x*.5+skNoise(p*vec2(.3,.8))*1.6,p.y*2.4);
  return skNoise(w)*.58+skNoise(w*2.2+vec2(3.7,1.3))*.28+skNoise(w*4.6+vec2(1.1,7.9))*.14;
}
vec3 paintSky(vec3 r){
  r=normalize(r);
  float e=abs(r.y);                               // identical upright or upside-down
  float below=step(r.y,0.);
  vec3 sunDir=normalize(vec3(.62,.08,-.78));      // rising on the right
  float toSun=clamp(dot(r,sunDir)*.5+.5,0.,1.);
  // the palette: celadon high, pale mint, pink, coral at the rim
  vec3 zen=vec3(.2,.46,.44),hi=vec3(.36,.62,.52),pale=vec3(.62,.78,.62),rose=vec3(.93,.52,.44),coralH=vec3(.92,.24,.17);
  float t=clamp(e,0.,1.);
  float g=pow(1.-t,2.4);
  float band=g*5.;
  g=mix(g,(floor(band)+smoothstep(.35,.65,fract(band)))/5.,.6);
  vec3 c=mix(zen,hi,smoothstep(.0,.3,1.-g));
  c=mix(c,pale,smoothstep(.3,.58,g));
  c=mix(c,rose,smoothstep(.58,.82,g));
  c=mix(c,coralH,smoothstep(.8,.97,g)*(.55+.45*toSun));
  // the sun: a dusty-yellow disc, then two stepped rings of honey and apricot, with rays cut into the outer ring
  float ds=distance(r,sunDir);
  float disc=1.-smoothstep(.052,.058,ds);
  float ring1=1.-smoothstep(.11,.118,ds);
  float ring2=1.-smoothstep(.24,.25,ds);
  float ang=atan(r.y-sunDir.y,dot(r,vec3(.78,0.,.62)));
  float rays=step(.5,fract(ang*3.2));
  c=mix(c,vec3(1.,.66,.3),ring2*(.28+.2*rays));
  c=mix(c,vec3(1.,.78,.36),ring1*.8);
  c=mix(c,vec3(.98,.84,.38),disc);
  // bold graphic negative shapes: flat banks with hard edges, cream-gold tops and coral undersides, sky left between
  vec2 p=r.xz/(e+.25);
  p=p*vec2(.8,1.1)+vec2(1.7,-.4);
  float cl=skBank(p*.8);
  float cl2=skBank(p*.8+vec2(-.05,.11));            // sampled lower: the difference is the shadowed underside
  float body=smoothstep(.55,.58,cl)*smoothstep(.05,.2,e)*(1.-smoothstep(.62,.9,e));
  float under=clamp((cl-cl2)*9.+.35,0.,1.);
  vec3 top=mix(vec3(.98,.9,.68),vec3(1.,.8,.55),toSun);
  vec3 belly=mix(vec3(.9,.34,.3),vec3(.56,.32,.5),smoothstep(.0,.6,1.-toSun));
  vec3 cc=mix(top,belly,smoothstep(.45,.5,under));
  // a second, darker rose layer of small broken dashes behind the banks
  float dash=smoothstep(.6,.63,skNoise(vec2(p.x*.9+p.y*.4,p.y*9.)))*smoothstep(.1,.3,e)*(1.-smoothstep(.5,.8,e));
  c=mix(c,vec3(.84,.5,.5),dash*.55*(1.-body));
  c=mix(c,cc,body*.96);
  // printed dots on the rose-to-celadon transition and in the bellies, anchored to the dome of the sky
  vec2 dq=mat2(.7071,-.7071,.7071,.7071)*(vec2(atan(r.x,-r.z)*34.,e*52.));
  float dd=length(fract(dq)-.5);
  float dw=max(.04,fwidth(dd));
  float dotsOn=(1.-smoothstep(.2-dw,.2+dw,dd))*(1.-smoothstep(.22,.5,dw));
  float gradeBand=smoothstep(.12,.3,e)*(1.-smoothstep(.3,.5,e));
  c=mix(c,vec3(.95,.55,.46),dotsOn*(gradeBand*.4+body*smoothstep(.45,.5,under)*.3));
  // below the horizon (an inverted view): the same rose-coral bank the set closes in
  c=mix(c,vec3(.8,.5,.44),below*smoothstep(.0,.075,e));
  return c;
}`;
