/** College Park's Mall at last light, painted in the New York bible's terms with its own colour script.
 * Script: honey and crimson brick pooling into indigo-violet shade; copper, gold and crimson leaves lit from the west
 * and backlit from the glow; a flat painted green lawn crossed by long violet tree shadows and mown bands; amber lamp
 * pools; classroom windows warm against violet glass; a reflecting pool that holds the pink bank and the library's
 * lit windows; one high rose-coral cloud bank standing behind McKeldin.
 * Print language: stepped value planes, shadow-only anchored halftone, ink in aubergine not black, directional brush
 * (courses on masonry, mow lines and drybrush on turf, daubs on leaves, long horizontal dashes on water).
 * Procedural only; no textures, no draw calls.
 *
 * `surface` is injected into the kit fragment shader after benday(): uses the kit's varyings, uniforms, hash(),
 * vnoise(), benday(), toEye, and defines `vec3 paintCity(vec3 base, vec3 N)` returning final linear colour.
 * `sky` is self-contained and defines `vec3 paintSky(vec3 r)` for a normalised world ray (-Z forward, Y up); it reads
 * the same upright or inverted.
 * Trees: surface plaster with vAnchor.y>1 && vScale.x>1 && uBoxInk==0 are leaf orbs; plaster with vScale.x<1 and
 * uBoxInk==0 are trunks; low horizontal plaster is turf; low narrow plaster is hedge. */

export const surface = /* glsl */`
// Brush: broken directional strokes, frequencies in strokes per metre.
float mlStroke(vec2 q,float fu,float fv){
  return vnoise(vec2(q.x*fu,q.y*fv))*.65+vnoise(vec2(q.x*fu*2.6+5.,q.y*fv*.8+9.))*.35;
}
// Autumn crown colour, one per tree, picked from the crown's cell along the rows (linear).
vec3 mlLeaf(float h){
  return h<.24?vec3(.8,.42,.04):h<.46?vec3(.55,.12,.03):h<.66?vec3(.36,.03,.06):h<.86?vec3(.74,.27,.035):vec3(.28,.3,.05);
}
// Long evening shadow of one tree row: stripes that lean east and slightly toward the viewer, tapering and brush-edged.
float mlRowShadow(vec3 p,float s0,float x0,float x1,float fadeA,float fadeB){
  float s=p.z-.24*p.x;
  float d=(fract((s-s0)/11.+.5)-.5)*11.;
  float t=clamp((p.x-x0)/(x1-x0),0.,1.);
  float w=mix(3.1,1.2,t);
  float wob=(vnoise(vec2(p.x*.35,s*.5))-.5)*1.1;
  float body=1.-smoothstep(w-.35,w+.35,abs(d)+wob);
  float reach=smoothstep(x0-1.5,x0+.5,p.x)*(1.-smoothstep(fadeA,fadeB,p.x));
  return body*reach;
}
vec3 paintCity(vec3 base,vec3 N){
  float lk=dot(N,uKey);
  vec3 msun=normalize(vec3(-.9,.11,.2));              // last light: low in the west, a touch behind the lens
  float ls=dot(N,msun);
  float l=mix(lk,ls,.7);
  float aa=max(.014,fwidth(l));
  float y=vAnchor.y;
  float lum=dot(base,vec3(.299,.587,.114));
  float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
  float near=1.-smoothstep(.04,.45,fp);                // brush and dots only while they resolve
  float mid_=1.-smoothstep(60.,210.,vDepth);
  vec2 wq=vec2(dot(vAnchor.xz,abs(N.zx)),y);
  float horiz=step(.7,abs(N.y));
  float shade=1.-smoothstep(-.2-aa,-.2+aa,l);
  float rimW=pow(max(0.,dot(N,msun)),2.)*smoothstep(-.3,.3,l+.3);   // west-facing edge light

  vec3 col=base;
  float sh=0.;                                          // cast shadow strength on the ground (for halftone)
  float isGround=0.;

  if(uSurface>7.5){
    // lit rooms and lanterns: amber, a mullion cross on the big panes, a lived-in sill
    vec2 uv=vLocal.xy+.5;
    float big=step(1.2,vScale.x)*step(1.2,vScale.y);
    float bar=1.-smoothstep(.025,.025+max(.001,fwidth(uv.x)),abs(uv.x-.5));
    float bar2=1.-smoothstep(.02,.02+max(.001,fwidth(uv.y)),abs(uv.y-.5));
    vec3 amber=vec3(1.,.52,.1);
    col=mix(amber*.9,vec3(1.,.8,.4),smoothstep(.2,.9,uv.y)*.6)*1.1;
    col=mix(base*1.4,col,.6+.3*big);
    col*=1.-big*max(bar,bar2*.6)*.55;
    col+=vec3(.14,.05,.0)*(1.-uv.y)*big;
  } else if(uSurface>6.5){
    // flat ground: the quiet indigo-plum verge, with the long tree shadows and lamp pools laid over it
    isGround=horiz;
    col=mix(base*vec3(.5,.42,.9),base*vec3(1.2,1.0,.8)*.8,smoothstep(-.2,.4,l));
    float lawnBrush=mlStroke(vAnchor.xz,.22,.9);
    col*=.84+.3*lawnBrush;
    float leaf=step(.981,hash(vec3(floor(vAnchor.xz*4.3),5.)))*near;
    col=mix(col,mix(vec3(.5,.14,.03),vec3(.8,.4,.05),hash(vec3(floor(vAnchor.xz*1.3),6.))),leaf*.8);
  } else if(uSurface>5.5){
    // reflecting pool: a violet-indigo mirror carrying the rose bank, long horizontal dashes, lit-window streaks
    vec2 q=vAnchor.xz;
    vec3 V=normalize(toEye);
    float fres=pow(1.-clamp(V.y,0.,1.),1.6);
    float body=vnoise(vec2(q.x*.09,q.y*.12));
    float riffle=vnoise(vec2(q.x*.55,q.y*5.4));
    float north=clamp(.5-q.y/160.,0.,1.);                   // the far end mirrors the bank's glow
    vec3 deep=vec3(.02,.018,.1),rose=vec3(.62,.18,.3);
    vec3 w=mix(deep,rose,clamp(north*.7+fres*.45,0.,1.)*(.35+.65*smoothstep(.25,.75,body)));
    // the library's lit panes and crown, hung under it as ragged vertical-ish strokes
    float drift=q.x+.35*sin(q.y*1.7)+.5*vnoise(vec2(q.x*.3,q.y*4.));
    float cx=floor(drift*.75);
    float h=hash(vec3(cx,3.,8.));
    float across=abs(fract(drift*.75)-.5)*2.;
    float seg=step(.56,h)*(1.-smoothstep(.5,.95,across))*(.45+.55*riffle)*smoothstep(-30.,-5.,q.y);
    vec3 refl=h<.7?vec3(.95,.45,.08):vec3(.85,.2,.3);
    w=mix(w,refl,seg*.5);
    float dash=step(.86,hash(vec3(floor(q.x*.7),floor(q.y*2.),4.)))*near;
    w*=.7+.38*riffle;
    w+=vec3(.6,.38,.3)*dash*smoothstep(.45,.65,riffle)*.7;
    w+=vec3(.3,.12,.1)*smoothstep(.75,.8,riffle)*near;
    float dots=benday(vAnchor+vec3(.1,0.,0.),vec3(0.,1.,0.),2.5,.22);
    w*=1.-dots*(1.-smoothstep(.3,.65,body))*.3*near;
    col=w;
  } else if(uSurface>4.5){
    // metal: bronze and iron as flat cel, gold rim toward the sun, violet rim from the sky, one cut glint
    vec3 V=normalize(toEye);
    float fres=pow(1.-clamp(dot(N,V),0.,1.),2.);
    float toSun=smoothstep(.0,.6,dot(N,msun));
    vec3 pat=base*vec3(.95,.8,.55);
    col=mix(pat*vec3(.2,.16,.5),pat*vec3(.65,.55,.7),smoothstep(-.2-aa,-.2+aa,l));
    col=mix(col,pat*vec3(1.35,1.05,.7),smoothstep(.35-aa,.35+aa,l));
    col+=vec3(1.,.5,.08)*toSun*smoothstep(.3,.5,fres+toSun*.3)*.55;
    col+=vec3(.25,.12,.4)*smoothstep(.45,.6,fres)*(1.-toSun)*.4;
    float gl=dot(reflect(-V,N),msun);
    col+=vec3(1.,.75,.4)*smoothstep(.93,.96,gl)*(1.-shade)*.8;
  } else if(uSurface>3.5){
    // slate roof: horizontal courses, violet where shaded, a gold edge toward the sun
    float course=fract(y*1.5+dot(vAnchor.xz,vec2(.3,.7))*.9);
    float seam=(1.-smoothstep(.0,.07,abs(course-.5)*2.-.86+.06))*near;
    vec3 sl=base*vec3(1.0,.85,1.1);
    col=mix(sl*vec3(.25,.2,.6)+vec3(.01,.008,.04),sl*vec3(.7,.5,.8),smoothstep(-.25-aa,-.25+aa,l));
    col=mix(col,sl*vec3(1.3,.95,.7)+vec3(.04,.015,.0),smoothstep(.4-aa,.4+aa,l));
    float dry=mlStroke(wq,.5,2.1);
    col*=.76+.4*dry;
    col*=1.-clamp(seam,0.,1.)*.25;
    col+=vec3(.6,.25,.04)*rimW*.3;
  } else if(uSurface>2.5){
    // glass: violet-indigo panes with a painted diagonal of the pink sky and, in some, a classroom lit
    float lit;float pid;
    if(vScale.x<4.&&vScale.y<6.){
      vec3 tg=vec3(N.z,0.,-N.x);
      vec3 ctr=vAnchor-vLocal.x*vScale.x*tg-vec3(0.,vLocal.y*vScale.y,0.);
      // Keep centres on a single side of the quantisation boundary even at
      // z=-74.25. Otherwise a single pane flashes a checkerboard of light.
      pid=hash(floor(ctr*2.+.371));
    }else{
      pid=hash(vec3(floor(wq.x/2.3),floor(y/4.1),floor(vAnchor.z/40.)));
    }
    lit=step(.74,pid)*(1.-horiz);
    float sk=fract(wq.x*.3-y*.45);
    float diag=smoothstep(.3,.5,sk)*(1.-smoothstep(.5,.6,sk));
    col=mix(vec3(.03,.025,.12),vec3(.2,.1,.34),pid*.7)+vec3(.55,.16,.3)*diag*.28*(1.-shade*.3);
    col=mix(col,vec3(1.,.5,.1)*1.15,lit*.88);
    // lit classroom: mullion and a sill shadow so it reads as a room, not a lamp
    vec2 uv=vLocal.xy+.5;
    float bar=1.-smoothstep(.03,.03+max(.001,fwidth(uv.x)),abs(uv.x-.5));
    col*=1.-lit*bar*.4*step(vScale.x,4.)*(1.-horiz);
    col=mix(col,col*vec3(.8,.62,.5),lit*smoothstep(.55,.9,1.-uv.y)*.5*step(vScale.x,4.));
  } else if(uSurface>.5 && uSurface<1.5){
    // stone: pale limestone, rose-cream in light, lavender in shade, ashlar blocks and a long brush
    vec2 b=vec2(wq.x*.75,y*1.);b.x+=mod(floor(b.y),2.)*.5;
    vec2 ln=abs(fract(b)-.5);
    float st=mlStroke(wq,.4,.9);
    vec3 stn=base*vec3(1.05,.9,.95);
    vec3 lowc=stn*vec3(.2,.16,.55)+vec3(.01,.008,.04);
    vec3 midc=stn*vec3(.6,.42,.66);
    vec3 highc=stn*vec3(1.45,1.1,.8)+vec3(.04,.015,.0);
    col=mix(lowc,midc,smoothstep(-.2-aa,-.2+aa,l));
    col=mix(col,highc,smoothstep(.35-aa,.35+aa,l));
    col*=1.-.1*smoothstep(.45,.5,max(ln.x,ln.y))*near*(1.-horiz);
    col*=1.+(st-.5)*.2*mid_;
    col+=vec3(.5,.22,.05)*rimW*.2;
    if(horiz>.5){
      isGround=step(y,.6);
      float skylight=pow(clamp(N.y,0.,1.),2.)*.25;
      col+=vec3(.12,.05,.1)*skylight;
      float leaf=step(.986,hash(vec3(floor(vAnchor.xz*4.1),7.)))*near*step(y,.6);
      col=mix(col,mix(vec3(.55,.15,.03),vec3(.85,.45,.06),hash(vec3(floor(vAnchor.xz*1.1),8.))),leaf*.85);
    }
    float cut=1.-smoothstep(.0,.05,fract(y*.25+.04));          // cornice cast-shadow wedge
    col*=1.-.15*cut*(1.-horiz)*mid_;
  } else if(uSurface<.5){
    // brick: honey and crimson laid brick by brick, a broken bond, a drybrushed pool of sun
    vec2 b=vec2(wq.x*2.15,y*5.);vec2 bf=fwidth(b);b.x+=mod(floor(b.y),2.)*.5;
    vec2 ln=abs(fract(b)-.5);
    float bv=mix(.48,hash(vec3(floor(b),1.)),1.-smoothstep(.48,1.2,max(bf.x,bf.y)));
    float body=smoothstep(.04,.14,lum);
    float hon=clamp(.2+.55*bv+.3*body+.2*smoothstep(0.,22.,y)-.25,0.,1.);
    vec3 brk=mix(vec3(.3,.045,.05),vec3(.62,.29,.065),hon);
    float st=mlStroke(vec2(wq.x,y),.9,.35);
    brk*=1.+(st-.5)*.3*mid_;
    vec3 lowc=brk*vec3(.17,.14,.55)+vec3(.012,.01,.05);
    vec3 midc=brk*vec3(.5,.34,.64);
    vec3 highc=brk*vec3(1.25,1.0,.75);
    col=mix(lowc,midc,smoothstep(-.2-aa,-.2+aa,l));
    col=mix(col,highc,smoothstep(.35-aa,.35+aa,l));
    col*=1.-.17*smoothstep(.43,.49,max(ln.x,ln.y))*(1.-smoothstep(.14,.43,max(bf.x,bf.y)));
    col+=vec3(.4,.17,.03)*rimW*.35*(1.-shade);
    // sky fill: the pink bank bounces rose onto the shaded walls that face it
    col+=vec3(.05,.015,.05)*shade;
    float cut=1.-smoothstep(.0,.05,fract(y*.2+.04));
    col*=1.-.16*cut*(1.-horiz)*mid_*(1.-shade);
  } else {
    // plaster family: leaves, trunks, hedges, turf, and anything painted plaster
    float leafy=step(1.,y)*step(1.,vScale.x)*(1.-step(.5,uBoxInk));
    float trunk=(1.-step(1.,vScale.x))*(1.-step(.5,uBoxInk));
    float turf=horiz*step(y,.35)*step(8.,vScale.x);
    float hedge=(1.-horiz)*step(y,1.15)*(1.-leafy)*(1.-trunk)*step(vScale.x,1.2);
    if(leafy>.5){
      float h=hash(vec3(floor(abs(vAnchor.x)/16.),floor((vAnchor.z-21.5)/11.),2.));
      vec3 lc=mlLeaf(h);
      vec3 lc2=mlLeaf(fract(h*7.3+.31));
      float dab=vnoise(vAnchor.xz*1.9+vAnchor.y*1.5);
      float dab2=vnoise(vAnchor.xz*4.1-vAnchor.y*3.);
      lc=mix(lc,lc2,smoothstep(.55,.7,dab)*.55);
      lc=mix(lc,base,.45);
      if(y<4.&&vAnchor.z< -67.)lc=base;
      float nl=l+(dab-.5)*.6+(dab2-.5)*.18+(y>4.?.08:0.);
      vec3 lowc=lc*vec3(.22,.13,.5)+vec3(.03,.012,.07);
      vec3 midc=lc*vec3(.72,.5,.55);
      vec3 highc=lc*vec3(1.35,1.15,.75)+vec3(.05,.02,.0);
      col=mix(lowc,midc,smoothstep(-.25,-.2,nl));
      col=mix(col,highc,smoothstep(.2,.26,nl));
      float cl=smoothstep(.62,.7,dab2)*near;
      col+=lc*vec3(.5,.35,.1)*cl*.5*(1.-shade*.6);
      // translucent glow where the leaves face the sunset
      float back=pow(clamp(dot(N,msun)*.5+.5,0.,1.),3.);
      col+=lc*vec3(.9,.38,.05)*back*.7;
      col+=vec3(.7,.3,.04)*rimW*.25;
      // anchored halftone in the shade side of each crown, and a few cut sky holes
      float dots=benday(vAnchor,N,3.3,mix(.16,.34,clamp((-.2-nl)*1.6,0.,1.)))*(1.-smoothstep(-.25,-.2,nl))*near;
      col=mix(col,col*vec3(.45,.35,.8),dots*.85);
      float hole=step(.82,vnoise(vAnchor.xz*2.3+vAnchor.y*.4+11.))*near*smoothstep(.0,.5,N.y+.3);
      col=mix(col,vec3(.4,.15,.3),hole*.45);
    } else if(trunk>.5){
      float bark=mlStroke(vec2(vAnchor.x+vAnchor.z,y),2.,.5);
      vec3 bk=vec3(.1,.04,.045)*(.7+.8*bark);
      float wl=smoothstep(-.2,.35,l);
      col=mix(bk*vec3(.5,.45,1.4),bk*vec3(2.4,1.5,1.0),wl)+vec3(.05,.02,.0)*rimW;
    } else if(turf>.5){
      isGround=1.;
      // flat painted green: mown bands in z, drybrush along the lawn, gold where the sun still lands
      float band=mod(floor(vAnchor.z/6.),2.);
      float strokeL=mlStroke(vAnchor.xz,.35,.16);
      vec3 gA=vec3(.15,.3,.045),gB=vec3(.2,.36,.05);
      col=mix(gA,gB,band);
      col*=.88+.24*strokeL;
      col=mix(col,vec3(.4,.34,.04),smoothstep(.62,.72,strokeL)*.35*near);
      // grass ticks along the mow, fine and anchored
      float tick=step(.9,hash(vec3(floor(vAnchor.x*3.),floor(vAnchor.z*.9),9.)))*near;
      col+=vec3(.08,.12,.02)*tick;
      // drift of fallen leaves, thicker toward the tree rows
      float rowNear=(1.-smoothstep(2.,8.,abs(abs(vAnchor.x)-26.)));
      float lf=step(.989-.04*rowNear,hash(vec3(floor(vAnchor.xz*vec2(5.,9.)),10.)))*near;
      col=mix(col,mix(vec3(.55,.15,.03),vec3(.85,.5,.06),hash(vec3(floor(vAnchor.xz*1.2),11.))),lf*.85);
    } else if(hedge>.5){
      float dab=vnoise(vAnchor.xz*2.+vAnchor.y*3.);
      vec3 hg=mix(vec3(.02,.075,.07),vec3(.12,.2,.04),smoothstep(.45,.7,dab));
      col=mix(hg*vec3(.4,.4,1.2),hg*vec3(1.4,1.2,.8),smoothstep(-.2,.35,l));
    } else {
      float st=mlStroke(wq,.8,.4);
      vec3 pl=base*vec3(1.05,.85,.8);
      col=mix(pl*vec3(.22,.16,.55),pl*vec3(.75,.55,.7),smoothstep(-.2-aa,-.2+aa,l));
      col=mix(col,pl*vec3(1.35,1.0,.75),smoothstep(.4-aa,.4+aa,l));
      col*=1.+(st-.5)*.18*mid_;
    }
  }

  // The portico shadows the reading rooms. The west grove casts a jagged
  // wedge across the brickwork while the high band still catches the sun.
  if(vAnchor.z< -73.&&vAnchor.z> -76.4&&uSurface<4.5&&y>2.){
    float grove=1.-smoothstep(0.,.23,y-8.+.235*vAnchor.x+1.4*mlStroke(wq,.32,.23));
    float recess=(1.-smoothstep(7.4,7.7,abs(vAnchor.x)))*(1.-smoothstep(15.,16.,y));
    col*=mix(vec3(1.),vec3(.43,.42,.66),max(grove,recess));
  }

  // ---- ground: long tree shadows, mown-light pools, amber lamp pools
  if(isGround>.5){
    vec3 p=vAnchor;
    float shW=mlRowShadow(p,32.4,-23.,-6.,-10.,-3.);
    float shE=mlRowShadow(p,21.6,22.,40.,39.,52.);
    sh=max(shW,shE);
    vec3 shc=col*vec3(.22,.25,.62)+vec3(.014,.01,.055);
    col=mix(col,shc,sh*.82);
    // pooled sunlight along the lit east half: a stepped gold glaze, brush-edged
    float pool=smoothstep(2.,36.,p.x)*(1.-sh)*(1.-smoothstep(60.,90.,p.x));
    float poolStep=floor(pool*3.+.5)/3.;
    col+=vec3(.2,.1,.01)*mix(pool,poolStep,.6)*.4;
    // lamp pools: two painted tiers of amber around each lamp, plus window spill below the library steps
    float dz=abs(mod(p.z+68.,18.)-9.);
    float dx=abs(abs(p.x)-29.);
    float ld=length(vec2(dx,dz))+(vnoise(p.xz*.6)-.5)*.9;
    float pl1=1.-smoothstep(2.8,3.4,ld);
    float pl2=1.-smoothstep(5.4,6.2,ld);
    col+=vec3(.5,.22,.025)*pl2*.28*(1.-sh*.6)+vec3(.7,.34,.05)*pl1*.38;
    float spill=(1.-smoothstep(-70.,-58.,p.z))*smoothstep(-84.,-72.,p.z)*(1.-smoothstep(10.,24.,abs(p.x)));
    col+=vec3(.5,.2,.03)*spill*.32;
    // anchored halftone in the shadow, dot size growing with depth of the tone
    float dots=benday(p,vec3(0.,1.,0.),3.,.2+.12*sh)*sh*near;
    col=mix(col,col*vec3(.5,.45,.85),dots*.7);
  }

  // ---- halftone in shadow planes of masonry, hatch in the deepest
  if(uSurface<2.5 && uSurface>-.5 && isGround<.5){
    float r=mix(.16,.36,clamp((-.2-l)*1.7,0.,1.));
    float dots=benday(vAnchor,N,4.4,r)*shade*near;
    col=mix(col,col*vec3(.45,.4,.8),dots*.88);
    float ph=dot(vAnchor,vec3(1.8,1.05,.8));float fw=max(.001,fwidth(ph));
    float hatch=1.-smoothstep(.03-fw*.5,.03+fw*.5,abs(fract(ph)-.5));
    col*=1.-hatch*.16*(1.-smoothstep(-.6,-.35,l))*(1.-smoothstep(.14,.34,fw));
  }

  // ---- ink: aubergine, heavy on silhouettes, thin inside, tapering and breaking, falling off with distance
  vec3 d=(vec3(.5)-abs(vLocal))*vScale;
  vec3 af=abs(vFace);
  float edge=af.x>.5?min(d.y,d.z):af.y>.5?min(d.x,d.z):min(d.x,d.y);
  float along=af.x>.5?vLocal.y:af.y>.5?vLocal.x:vLocal.x;
  float taper=.72+.28*sin(along*37.+hash(vec3(floor(vAnchor*.5)))*6.28);
  float penW=mix(1.4,.4,smoothstep(20.,155.,vDepth))*taper;
  float enamel=step(4.5,uSurface)*step(uSurface,5.5);
  penW*=1.+.7*enamel*(1.-smoothstep(40.,120.,vDepth));
  float pen=(1.-smoothstep(0.,max(.003,fwidth(edge))*penW,edge))*uBoxInk;
  pen*=.85+.15*step(.12,hash(vec3(floor(vAnchor*.7))));
  col=mix(col,vec3(.03,.012,.06),pen*mix(.7,.92,enamel));

  // ---- atmosphere in painted tiers: violet-indigo air, rose toward the glow, closing in a bank of mist
  float f0=smoothstep(30.,260.,vDepth);
  float tier=f0*4.;
  float fog=mix(f0,(floor(tier)+smoothstep(.3,.7,fract(tier)))/4.,.6);
  vec3 V2=normalize(toEye);
  float toGlow=smoothstep(-.2,1.,dot(-V2,normalize(vec3(-.85,0.,-.5))));
  vec3 mist=mix(vec3(.2,.1,.32),vec3(.52,.2,.3),clamp(f0*1.1,0.,1.));
  mist=mix(mist,vec3(.85,.34,.2),toGlow*smoothstep(80.,300.,vDepth)*.4);
  col=mix(col,mist,fog*(uSurface>7.5?.3:.55));
  float air=smoothstep(130.,295.,length(toEye));
  col=mix(col,vec3(.5,.19,.3),air*.96);
  return col;
}`;

export const sky = /* glsl */`
float mlsH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float mlsN(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mlsH(i),mlsH(i+vec2(1.,0.)),f.x),mix(mlsH(i+vec2(0.,1.)),mlsH(i+vec2(1.,1.)),f.x),f.y);
}
// a long banked cloud: stretched along x, layered in strata
float mlsCloud(vec2 p){
  vec2 w=vec2(p.x*.5+mlsN(p*vec2(.3,1.1))*1.6,p.y*1.9);
  float a=mlsN(w)*.52+mlsN(w*2.2+vec2(3.1,1.7))*.3+mlsN(w*4.6+vec2(1.3,6.1))*.18;
  return a+(mlsN(vec2(p.x*.12,p.y*7.))-.5)*.28;
}
vec3 paintSky(vec3 r){
  r=normalize(r);
  // same upright or inverted: depend on |elevation|, mirror below the horizon
  float e=abs(r.y);
  float below=step(r.y,0.);
  float fr=clamp(-r.z,0.,1.);                         // how squarely the ray looks up the Mall at McKeldin
  vec3 gDir=normalize(vec3(-.85,.04,-.5));
  float tg=clamp(dot(r,gDir)*.5+.5,0.,1.);
  // gouache bands: indigo zenith, violet, plum-magenta, coral, an apricot-gold seam on the horizon
  vec3 zen=vec3(.012,.01,.09),hi=vec3(.06,.03,.24),md=vec3(.22,.06,.32),lo=vec3(.62,.13,.3),hz=vec3(.95,.36,.2);
  float g=pow(1.-clamp(e,0.,1.),2.4);
  float band=g*6.;
  g=mix(g,(floor(band)+smoothstep(.35,.65,fract(band)))/6.,.55);
  vec3 c=mix(zen,hi,smoothstep(.0,.3,g));
  c=mix(c,md,smoothstep(.3,.58,g));
  c=mix(c,lo,smoothstep(.58,.82,g));
  c=mix(c,hz,smoothstep(.82,.97,g)*(.55+.45*tg));
  // sunset bloom in the west: stepped halo, printed dots in the outer ring
  float halo=pow(tg,6.)*exp(-e*6.);
  float haloStep=floor(halo*4.+.5)/4.;
  c=mix(c,vec3(1.,.55,.14),clamp(mix(halo,haloStep,.6),0.,1.)*.55);
  // the high bank: a wide pink strata of cloud, centred above the library, lit from underneath and from the west
  float a=abs(r.z);
  vec2 p=vec2(r.x/(a+.35)*3.2,e*10.4)+vec2(1.7,-.35);
  float cl=mlsCloud(p);
  float envY=smoothstep(.05,.17,e)*(1.-smoothstep(.4,.72,e));
  float envX=.3+.7*smoothstep(-.1,.55,fr);
  float dens=smoothstep(.44,.49,cl)*envY*envX;
  float c2=mlsCloud(p+vec2(-.12,-.2));               // sample toward the sun: edges facing it are lit
  float rim=clamp((cl-c2)*7.+.3,0.,1.);
  float inner=smoothstep(.6,.76,cl);
  float under=1.-smoothstep(.1,.5,e);                 // low in the bank is hot, the top goes lilac
  vec3 top=vec3(.78,.3,.66),belly=vec3(1.,.27,.31);
  vec3 body=mix(top,belly,under);
  body=mix(vec3(.17,.07,.34),body,mix(.4,1.,inner));          // violet belly in the thin edges
  body=mix(body,vec3(1.,.66,.28),rim*smoothstep(.15,.7,tg+.25)*.85);
  body=mix(body,vec3(.3,.1,.42),(1.-inner)*(1.-rim)*.35);
  // printed dots in the shaded belly, at 45 degrees, anchored to the sky
  vec2 dq=mat2(.7071,-.7071,.7071,.7071)*(p*9.);
  float dd=length(fract(dq)-.5);
  float dw=max(.04,fwidth(dd));
  float dots=(1.-smoothstep(.22-dw,.22+dw,dd))*(1.-inner)*(1.-rim)*(1.-smoothstep(.22,.5,dw));
  body*=1.-dots*.24;
  c=mix(c,body,dens*.92);
  // halftone across the violet-to-plum seam, the way a print holds a gradient
  float seam=smoothstep(.28,.4,g)*(1.-smoothstep(.4,.56,g));
  vec2 sq=mat2(.7071,-.7071,.7071,.7071)*(vec2(r.x/(a+.35),r.y)*14.);
  float sd=length(fract(sq)-.5);
  float sw=max(.04,fwidth(sd));
  float sdots=(1.-smoothstep(.2-sw,.2+sw,sd))*(1.-smoothstep(.25,.55,sw));
  c=mix(c,c*vec3(.7,.55,.9),sdots*seam*.5*(1.-dens));
  // thin high streaks above the bank
  float cirr=smoothstep(.62,.8,mlsN(vec2(p.x*.3+p.y*3.,p.y*8.)));
  c=mix(c,vec3(.55,.2,.5),cirr*.14*smoothstep(.3,.7,e)*(1.-dens));
  // below the horizon (inverted view or the world seen from above): the same rose-violet mist the walls close in
  c=mix(c,vec3(.5,.19,.3),below*smoothstep(.0,.075,e));
  return c;
}`;
