/** London at blue midnight (the Thames), painted in the New York style bible's terms but on its own colour script:
 * ultramarine and violet shadow masses, a turquoise moon behind the towers cutting cyan edges, and one butterscotch
 * pool of lamplight on the Elizabeth Tower and the Palace. Flat designed value planes, brush strokes that follow the
 * masonry, halftone anchored in set metres and only in shadow, tapered ink, a banded sky with an engraved moon and
 * storm clouds edged in cyan. Procedural only: no textures, no draw calls.
 *
 * `surface` is injected into the kit fragment shader after benday(); it uses the kit's varyings, uniforms, hash(),
 * vnoise() and benday(), and defines `vec3 paintCity(vec3 base, vec3 N)`. `sky` is self-contained and defines
 * `vec3 paintSky(vec3 r)` for a normalised world ray (-Z forward, Y up); it reads the same upright or inverted.
 * The moon sits at normalized direction (.16,.25,-1) in both, so the walls' cool edges and the water's column agree
 * with the disc. The Elizabeth Tower stands at about (-44, -118) in set metres, the Palace running west from it. */

export const surface = /* glsl */`
// Brush: broken directional strokes in set metres. Slow along one axis, fast across the other.
float thStroke(vec2 q,float freqU,float freqV){
  return vnoise(vec2(q.x*freqU,q.y*freqV))*.65+vnoise(vec2(q.x*freqU*2.9+5.,q.y*freqV*.8+9.))*.35;
}
vec3 paintCity(vec3 base,vec3 N){
  vec3 M=normalize(vec3(.16,.25,-1.));                  // the moon
  float l=dot(N,M);
  float aa=max(.014,fwidth(l));
  float y=vAnchor.y;
  float lum=dot(base,vec3(.299,.587,.114));
  float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
  float near=1.-smoothstep(.04,.45,fp);                 // brush and dots only while they resolve
  float mid_=1.-smoothstep(60.,210.,vDepth);
  vec2 wq=vec2(dot(vAnchor.xz,abs(N.zx)),y);
  float horiz=step(.7,abs(N.y));
  vec3 V=normalize(toEye);

  // ---- the lamplit pool: butterscotch on the Elizabeth Tower and the Palace river front, painted in three steps
  vec2 pc=vec2((vAnchor.x+52.)/104.,(vAnchor.z+112.)/62.);
  float pd=length(pc);
  float pool0=(1.-smoothstep(.5,1.,pd))*smoothstep(-.35,.1,N.z+.28*horiz)*(1.-.45*smoothstep(95.,125.,y));
  float pool=mix(pool0,floor(pool0*3.+.5)/3.,.62);

  // ---- value planes in blue midnight: ultramarine-black shadow, violet-blue middle, moon-turquoise light
  float lo=dot(base,vec3(.333));
  vec3 sat=normalize(base+.001)*lo;
  vec3 lowc=base*vec3(.12,.15,.42)+vec3(.004,.008,.05);
  vec3 midc=mix(base,sat,.3)*vec3(.3,.4,.86)+vec3(.006,.014,.06);
  vec3 highc=mix(base,sat,.2)*vec3(.5,.98,1.15)+vec3(.012,.07,.09);
  vec3 col=mix(lowc,midc,smoothstep(-.12-aa,-.12+aa,l));
  col=mix(col,highc,smoothstep(.2-aa,.2+aa,l));
  float shade=1.-smoothstep(-.12-aa,-.12+aa,l);
  // one big hand-cut shadow wedge across the camera-facing masses: deep dark, so detail reads against it
  float wedge=smoothstep(-.03,.03,sin(wq.x*.045-y*.034+1.3)+.35*sin(wq.x*.011+2.));
  col*=1.-.38*wedge*(1.-horiz)*(1.-pool*.5);
  // cool sky fill on roofs and ledges
  col+=uRim*base*.05*max(0.,N.y);

  float inkPool=0.;
  if(uSurface>7.5){
    // lit rooms and lamps: gilded, economical, warm against the dark; a mullion cross and a blind
    vec2 uv=vLocal.xy+.5;
    float room=step(.82,vScale.y)*step(.86,vScale.x)*uBoxInk;
    float bar=1.-smoothstep(.02,.02+max(.001,fwidth(uv.x)),abs(uv.x-.5));
    float blind=smoothstep(.62,.66,uv.y);
    col=base*mix(.9,1.5,clamp(uv.y,0.,1.));
    col*=mix(1.,1.-max(bar*.8,blind*.3),room);
    col+=vec3(.16,.08,.015)*room*(1.-uv.y);
    // lamp reflections lying on the water: dashed warm strokes across the river
    float onWater=step(.85,N.y);
    float dash=smoothstep(.3,.6,vnoise(vec2(vAnchor.x*.9,vAnchor.z*.28)));
    col=mix(col,col*vec3(1.2,1.0,.75)*(.5+.9*dash),onWater);
  } else if(uSurface>6.5){
    // flat: road paint, lettering. Graphic lit plane, ultramarine on the dark side
    col=base*mix(.34,.86,smoothstep(-.3,.3,l));
    col=mix(col,col*vec3(.45,.55,1.),shade*.5);
    col+=vec3(.2,.1,.02)*pool*.25;
  } else if(uSurface>5.5){
    // the Thames: deep ultramarine body, brushed turquoise bands, the moon's broken column, warm palace lamps standing in it
    vec2 q=vAnchor.xz;
    float ripple=vnoise(vec2(q.x*.22,q.y*1.5));
    float body=vnoise(vec2(q.x*.07,q.y*.045));
    vec3 deep=vec3(.006,.022,.17),bright=vec3(.016,.1,.46);
    vec3 w=mix(deep,bright,smoothstep(.3,.8,body)*.75+.12*ripple);
    // turquoise brushed bands: long horizontal strokes
    float band=thStroke(q,.09,1.2);
    w=mix(w,vec3(.02,.3,.5),smoothstep(.58,.7,band)*.4);
    // the moon's reflection: a column that breaks into dashes, narrowing toward the far bank
    vec3 rf=reflect(-V,N);
    float az=dot(normalize(rf.xz+vec2(1e-4,0.)),normalize(vec2(.16,-1.)));
    float colm=1.-smoothstep(.0007,.0042,1.-az);
    float brk=smoothstep(.34,.6,vnoise(vec2(q.x*.55,q.y*2.1)));
    w=mix(w,vec3(.3,.95,.88),colm*brk*.85);
    w+=vec3(.05,.3,.3)*(1.-smoothstep(.0,.0125,1.-az))*brk*.4;
    // the lit Palace stands in the water below it: vertical-ish warm strokes in three steps, nearest the far bank
    float inx=smoothstep(-136.,-120.,q.x)*(1.-smoothstep(-26.,-6.,q.x));
    float nearBank=1.-smoothstep(0.,48.,abs(q.y+108.5));
    float sx=vnoise(vec2(q.x*.8,q.y*.22));
    float pl=inx*nearBank*smoothstep(.42,.64,sx)*(.45+.55*vnoise(vec2(q.x*.2,q.y*3.)));
    w=mix(w,vec3(.9,.5,.14)*(.5+.6*sx),floor(pl*3.+.5)/3.*.62);
    // halftone in the darker bands, anchored in metres, printed a touch out of register
    float dots=benday(vAnchor+vec3(.14,0.,.05),vec3(0.,1.,0.),2.2,.2+.12*(1.-smoothstep(.3,.7,body)));
    w*=1.-dots*(1.-smoothstep(.3,.65,body))*.4*near;
    col=w*mix(.78,1.,mid_);
  } else if(uSurface>4.5){
    // metal: gilded detail, copper-green ironwork, red enamel. Flat cel, cyan rim from the moon, one cut glint
    float fres=pow(1.-clamp(dot(N,V),0.,1.),2.2);
    float gilt=step(.3,base.r)*step(base.b,.14)*step(.17,base.g);
    float red=step(.1,base.r)*step(base.g*2.6,base.r)*step(base.b*2.,base.r);
    col*=.95;
    col+=gilt*(vec3(.72,.4,.07)*(.45+.9*lum)+vec3(.35,.16,.02)*pool);
    col+=uRim*.35*smoothstep(.4,.5,fres*(.5+.5*smoothstep(-.2,.4,l)));
    float r=mix(.14,.34,clamp((-.12-l)*1.6,0.,1.));
    col=mix(col,col*vec3(.35,.45,.95),benday(vAnchor,N,5.2,r)*shade*(1.-gilt)*(1.-red)*.8);
    float gl=dot(reflect(-V,N),M);
    col+=vec3(.5,1.,.95)*smoothstep(.94,.965,gl)*(1.-shade)*(.4+lum);
    // the red bus stays bright: a flat poster red with a cyan edge, nothing dips it into the blue
    col=mix(col,base*vec3(2.5,1.2,1.2)+vec3(.12,.0,.02)+uRim*.1*fres,red);
    inkPool=gilt*.4;
  } else if(uSurface>3.5){
    // roof: slate and lead courses, horizontal strokes; cyan edge on the moon-facing runs, warm only in the pool
    float course=fract(y*1.5+dot(vAnchor.xz,vec2(.3,.7))*.9);
    float seam=(1.-smoothstep(.0,.07,abs(course-.5)*2.-.8))*near;
    float tileBreak=hash(vec3(floor(wq.x*1.7),floor(y*1.5+dot(vAnchor.xz,vec2(.3,.7))*.9),3.));
    col*=.9+.2*tileBreak*near*(1.-shade*.5);
    col*=1.-clamp(seam,0.,1.)*.28;
    float dry=thStroke(wq,.5,2.2);
    float cut=smoothstep(.32,.39,fract(y*.07+wq.x*.03+dry*.11));
    col*=.62+.46*cut+.3*dry;
    col+=vec3(.0,.08,.12)*smoothstep(.58,.68,dry)*near*(1.-shade);
    col=mix(col,col+base*vec3(1.6,.8,.22)*(.4+lum),pool*.5*(1.-shade*.4));
  } else if(uSurface>2.5){
    // glass: ultramarine panes with a painted diagonal of the moonlit sky; a few lamplit rooms
    float pane=hash(vec3(floor(wq.x/1.1),floor(y/1.5),1.));
    float sk=smoothstep(.3,.5,fract(wq.x*.33-y*.5))*(1.-smoothstep(.5,.6,fract(wq.x*.33-y*.5)));
    col=mix(vec3(.004,.012,.07),vec3(.03,.07,.26),pane*.6)+vec3(.03,.22,.28)*sk*.35*(1.-shade*.4);
    float lit=step(.94,pane)*(1.-horiz);
    col=mix(col,vec3(1.,.62,.22)*1.15,lit*.85);
  } else {
    // stone / plaster / brick: brushwork that follows the wall, deep shadow masses, the pool laid over
    float st;
    if(uSurface<.5){
      vec2 b=vec2(wq.x*2.1,y*5.);vec2 bf=fwidth(b);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      col*=1.+(hash(vec3(floor(b),1.))-.5)*.2*(1.-smoothstep(.15,.49,bf.y));
      col*=1.-.16*smoothstep(.43,.49,max(ln.x,ln.y))*(1.-smoothstep(.14,.43,max(bf.x,bf.y)));
      st=thStroke(vec2(wq.x,y),.9,.35);
    } else if(uSurface<1.5){
      vec2 b=vec2(wq.x*.7,y*.9);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      col*=1.-.12*smoothstep(.45,.5,max(ln.x,ln.y))*near;
      st=thStroke(vec2(wq.x,y),.45,.9);
    } else {
      st=thStroke(vec2(wq.x,y),1.3,.22);
      col*=1.+(vnoise(vec2(wq.x*.2,y*.08)+4.)-.5)*.14*mid_;
    }
    col*=1.+(st-.5)*(horiz>.5?.08:.2)*mid_*(.4+.6*near);
    // cast-shadow wedge under cornices and sills: a hard painted step, not a gradient
    float under=1.-smoothstep(.0,.05,fract(y*.2+.04));
    col*=1.-.2*under*(1.-horiz)*mid_*(1.-shade);
    // the pool: butterscotch laid on in vertical strokes, light on the masonry and dark in the recesses
    vec3 butter=vec3(1.,.6,.19)*(.16+1.35*lum)*(.82+.4*st);
    butter=mix(butter,vec3(.62,.25,.1)*(.16+1.1*lum),smoothstep(.25,.9,1.-pool));
    float onWall=1.-horiz;
    col=mix(col,butter,clamp(pool*.92*(onWall*.95+.3*horiz),0.,.95));
    inkPool=pool*.6;
  }

  // ---- halftone in shadow planes only, anchored in metres; lit and pooled planes stay clean
  if(uSurface<2.5 || (uSurface>3.5 && uSurface<4.5)){
    float r=mix(.16,.36,clamp((-.12-l)*1.7,0.,1.));
    float dots=benday(vAnchor,N,4.4,r)*shade*near*(1.-pool*.8);
    col=mix(col,col*vec3(.4,.5,.95),dots*.9);
    float ph=dot(vAnchor,vec3(1.8,1.05,.8));float fw=max(.001,fwidth(ph));
    float hatch=1.-smoothstep(.03-fw*.5,.03+fw*.5,abs(fract(ph)-.5));
    col*=1.-hatch*.2*(1.-smoothstep(-.6,-.3,l))*(1.-smoothstep(.14,.34,fw))*(1.-pool*.6);
  }

  // ---- moon edge-light: a thin cyan line on silhouettes that face the moon, a cool plane step on tops
  float edgeL=smoothstep(.18,.32,l);
  col+=vec3(.05,.45,.5)*edgeL*(1.-shade)*(.3+.7*(1.-pool))*.5;

  // ---- ink: dark ultramarine on silhouettes, thinner inside, tapering and falling off with distance
  vec3 d=(vec3(.5)-abs(vLocal))*vScale;
  vec3 af=abs(vFace);
  float edge=af.x>.5?min(d.y,d.z):af.y>.5?min(d.x,d.z):min(d.x,d.y);
  float along=af.x>.5?vLocal.y:af.y>.5?vLocal.x:vLocal.x;
  float taper=.72+.28*sin(along*37.+hash(vec3(floor(vAnchor*.5)))*6.28);
  float penW=mix(1.45,.4,smoothstep(20.,155.,vDepth))*taper;
  float metal=step(4.5,uSurface)*step(uSurface,5.5);
  penW*=1.+.7*metal*(1.-smoothstep(40.,120.,vDepth));
  float pen=(1.-smoothstep(0.,max(.003,fwidth(edge))*penW,edge))*uBoxInk;
  pen*=.85+.15*step(.12,hash(vec3(floor(vAnchor*.7))));
  vec3 inkc=mix(vec3(.004,.006,.045),vec3(.07,.025,.02),inkPool);
  col=mix(col,inkc,pen*mix(.72,.94,metal));

  // ---- atmosphere in painted tiers: ultramarine near, violet closing the model at distance.
  // The pool pushes the haze back, so the tower keeps its value at 100-150 m.
  float f0=smoothstep(55.,330.,vDepth);
  float tier=f0*4.;
  float fog=mix(f0,(floor(tier)+smoothstep(.3,.7,fract(tier)))/4.,.6);
  vec3 mist=mix(uFog*vec3(.28,.5,1.1)+vec3(.01,.02,.1),vec3(.1,.08,.36),smoothstep(120.,320.,vDepth));
  fog*=1.-.62*pool;
  col=mix(col,mist,fog*(uSurface>7.5?.4:.64));
  float air=smoothstep(150.,300.,length(toEye));
  col=mix(col,vec3(.19,.12,.37),air*.96);
  return col;
}`;

export const sky = /* glsl */`
float skHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(skHash(i),skHash(i+vec2(1.,0.)),f.x),mix(skHash(i+vec2(0.,1.)),skHash(i+vec2(1.,1.)),f.x),f.y);
}
// storm clouds shear along +x: low-frequency, anisotropic fbm
float skCloud(vec2 p){
  vec2 w=vec2(p.x*.5+skNoise(p*vec2(.35,.9))*1.7,p.y*1.5);
  return skNoise(w)*.55+skNoise(w*2.1+vec2(3.7,1.3))*.3+skNoise(w*4.3+vec2(1.1,7.9))*.15;
}
vec3 paintSky(vec3 r){
  r=normalize(r);
  // read the same upright or upside-down: depend on elevation magnitude
  float e=abs(r.y);
  float below=step(r.y,0.);
  vec3 ra=vec3(r.x,e,r.z);
  vec3 M=normalize(vec3(.16,.25,-1.));
  // blue midnight in five painted tiers: ultramarine-black zenith, deep ultramarine, violet closing at the horizon
  vec3 zen=vec3(.004,.01,.095),hi=vec3(.015,.045,.3),mid2=vec3(.04,.1,.52),lowb=vec3(.14,.12,.5),hz=vec3(.19,.12,.37);
  float g=pow(1.-clamp(e,0.,1.),2.2);
  float band=g*5.;
  g=mix(g,(floor(band)+smoothstep(.35,.65,fract(band)))/5.,.55);
  vec3 c=mix(zen,hi,smoothstep(0.,.35,1.-g));
  c=mix(c,mid2,smoothstep(.3,.62,g));
  c=mix(c,lowb,smoothstep(.62,.84,g));
  c=mix(c,hz,smoothstep(.82,.97,g));
  // the city's own glow low on the horizon, one dusty apricot band
  c+=vec3(.2,.075,.03)*smoothstep(.9,.995,g)*.55;

  // ---- the moon: an original turquoise disc, an engraved crescent, a stepped halo with printed dots
  float cm=dot(ra,M);
  vec3 rt=normalize(cross(M,vec3(0.,1.,0.)));
  vec3 up2=cross(rt,M);
  vec2 p=vec2(dot(ra,rt),dot(ra,up2))/max(cm,.25);
  float front=smoothstep(.0,.2,cm);
  float rd=length(p);
  float aw=max(.0012,fwidth(rd));
  float R=.085;
  float disc=1.-smoothstep(R-aw,R+aw,rd);
  vec2 c2=vec2(.036,.024);
  float d2=length(p-c2);
  float cutR=R*.93;
  float lune=disc*smoothstep(cutR-aw,cutR+aw,d2);
  // halo: stepped rings, turquoise, with a printed dot in the outer ring
  float hh=exp(-rd*8.5);
  float ring=mix(hh,floor(hh*5.+.5)/5.,.6);
  c=mix(c,vec3(.05,.42,.5),clamp(ring*front,0.,1.)*.55);
  vec2 dq=mat2(.7071,-.7071,.7071,.7071)*(p*46.);
  float dd=length(fract(dq)-.5);
  float dw=max(.05,fwidth(dd));
  float dotm=(1.-smoothstep(.2-dw,.2+dw,dd))*smoothstep(.1,.16,rd)*(1.-smoothstep(.2,.32,rd))*(1.-smoothstep(.22,.5,dw));
  c+=vec3(.05,.36,.38)*dotm*front*.55;
  // the dark limb of the disc: earthshine blue with a fine dot
  vec3 limb=vec3(.02,.12,.3)*(.8+.4*skNoise(p*60.));
  c=mix(c,limb,disc*front*(1.-lune));
  // the lit crescent, engraved in lines that follow its inner arc, brightest at the rim
  float ln=d2*70.;
  float lw=max(.08,fwidth(ln));
  float eng=1.-smoothstep(.18-lw,.18+lw,abs(fract(ln)-.5));
  eng*=1.-smoothstep(.3,.6,lw);
  float rimm=smoothstep(R*.8,R,rd);
  vec3 moonc=mix(vec3(.45,1.,.92),vec3(.9,1.,.96),rimm*.6);
  moonc=mix(moonc,vec3(.05,.52,.58),eng*.55*(1.-rimm));
  c=mix(c,moonc,lune*front);

  // ---- storm clouds on a dome projected to a plane, mirrored below; edged in cool cyan on the moon side
  vec2 q=ra.xz/(e+.22);
  q=q*vec2(.9,1.4)+vec2(1.7,-.5);
  float cl=skCloud(q*.8);
  float toMoon=clamp(cm*.5+.5,0.,1.);
  float away=smoothstep(.1,.3,rd);
  float dens=smoothstep(.47,.6,cl)*smoothstep(.03,.2,e)*(1.-smoothstep(.8,1.,e))*mix(1.,away,front);
  vec2 mq=M.xz/(M.y+.22);
  vec2 dir=normalize(mq-ra.xz/(e+.22)+vec2(1e-3,0.));
  float cl2=skCloud(q*.8+dir*.1);
  float rim=clamp((cl-cl2)*10.+.35,0.,1.);
  float inner=smoothstep(.62,.8,cl);
  vec3 body=mix(vec3(.025,.035,.17),vec3(.07,.075,.3),inner);
  // directional brush marks: long horizontal strokes, darker and lighter
  float stk=skNoise(vec2(q.x*.7+q.y*.25,q.y*15.));
  body*=.72+.5*smoothstep(.3,.75,stk);
  body=mix(body,vec3(.1,.4,.6),rim*.5*smoothstep(.2,.7,toMoon+.25));
  // printed dot in the cloud belly
  vec2 cq=mat2(.7071,-.7071,.7071,.7071)*(q*9.);
  float cd=length(fract(cq)-.5);
  float cw=max(.04,fwidth(cd));
  float cdots=(1.-smoothstep(.22-cw,.22+cw,cd))*(1.-inner)*(1.-rim)*(1.-smoothstep(.22,.5,cw));
  body*=1.-cdots*.3;
  c=mix(c,body,dens*.92);
  // the cyan edge itself: a thin graphic line where the cloud begins
  float edgeLine=smoothstep(.47,.5,cl)*(1.-smoothstep(.5,.54,cl))*smoothstep(.03,.2,e)*mix(1.,away,front);
  c=mix(c,vec3(.2,.85,.95)*(.4+.6*smoothstep(.1,.8,toMoon+rim*.4)),edgeLine*.85);
  // below the horizon (inverted view): the violet that closes the model
  c=mix(c,vec3(.19,.12,.37),below*smoothstep(.0,.075,e));
  return c;
}`;
