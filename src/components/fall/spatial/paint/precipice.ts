/** The Precipice, the fall's opening: a dangerous snowy crag at the origin rising out of a sea of cumulus at sunrise.
 * Painted in the New York style bible's terms on its own colour script: a bold hot apricot sun on the right of the hero,
 * magenta-violet stratus with gilded edges, a turquoise upper sky, misty lavender rising from below, and a long ribbon
 * cloud sea. Stone is cold crystalline slate, cut in tilted strata and hard facets, shadows in plum and cobalt,
 * split light and a gilded rim from the right; snow is warm cream in the light and cyan in the shade; the cumulus sea
 * is streaky warm light on lavender shadow; bronze takes a hot rim and one cut glint; ice-slate is dark and cyan at
 * its edges; lamps glow. Halftone dots are meter-scale, anchored in set metres, only in shadow; ink is plum.
 * Procedural only: no textures, no draw calls. All colours are linear.
 *
 * `surface` is injected into the kit fragment shader after benday(); it uses the kit's varyings, uniforms, hash(),
 * vnoise() and benday(), and defines `vec3 paintCity(vec3 base, vec3 N)`. `sky` is self-contained and defines
 * `vec3 paintSky(vec3 r)` for a normalised world ray (-Z forward, Y up). The sun sits at normalised (.175,.135,-1)
 * in both, so the rim on the crag, the glow in the mist and the disc agree. The cloud sea in the sky continues the
 * mesh sea (y -8) to the horizon: below the horizon the sky paints the same ribbons, in the same three tiers. */

export const surface = /* glsl */`
// Brush: broken directional strokes in set metres (freqU along the face, freqV across it).
float pcStroke(vec2 q,float freqU,float freqV){
  return vnoise(vec2(q.x*freqU,q.y*freqV))*.65+vnoise(vec2(q.x*freqU*2.7+7.,q.y*freqV*.8+3.))*.35;
}
vec3 paintCity(vec3 base,vec3 N){
  vec3 L=normalize(vec3(.8,.42,-.42));              // painted key: split light from the right, a little behind the crag
  vec3 S=normalize(vec3(.175,.135,-1.));            // the real sun, rising behind the hero on its right
  vec3 V=normalize(toEye);
  float l=dot(N,L);
  float aa=max(.014,fwidth(l));
  float y=vAnchor.y;
  float lum=dot(base,vec3(.299,.587,.114));
  float fp=max(length(dFdx(vAnchor)),length(dFdy(vAnchor)));
  float near=1.-smoothstep(.03,.4,fp);              // brush and dots only while they resolve
  float mid_=1.-smoothstep(30.,115.,vDepth);
  vec2 wq=vec2(dot(vAnchor.xz,abs(N.zx)),y);         // u along the face, v up it
  float horiz=step(.7,abs(N.y));
  vec2 pq=mix(wq,vAnchor.xz,horiz);                  // paint coordinates: on tops, the ground plane
  float fres=pow(1.-clamp(dot(N,V),0.,1.),2.2);
  float toSun=smoothstep(-.1,.7,dot(N,normalize(vec3(.75,.25,-.6))));
  float rim=fres*toSun;

  // ---- three value planes: plum and cobalt shadow, cold slate middle, apricot light
  float hueSat=dot(base,vec3(.333));
  vec3 sat=normalize(base+.001)*hueSat;
  vec3 lowc=mix(base*vec3(.36,.26,.64),vec3(.15,.07,.25),.35)+vec3(.012,.006,.03);
  vec3 midc=mix(base,sat,.3)*vec3(.82,.76,1.0);
  vec3 highc=mix(base,sat,.2)*vec3(1.4,1.02,.7);
  vec3 col=mix(lowc,midc,smoothstep(-.1-aa,-.1+aa,l));
  col=mix(col,highc,smoothstep(.38-aa,.38+aa,l));
  float shade=1.-smoothstep(-.1-aa,-.1+aa,l);
  float deep=1.-smoothstep(-.75,-.25,l);
  // turquoise sky fill into the shade, lavender bounce from the cloud sea into the undersides
  col+=vec3(.01,.06,.08)*base*shade*(.4+.6*max(N.y,0.))*2.;
  col+=vec3(.14,.08,.2)*base*max(-N.y,0.);

  // ---- per-material painting
  if(uSurface>7.5){
    // lamps: a hot honey core that falls to amber at the grazing edge, a cut halo step
    float core=pow(clamp(dot(N,V),0.,1.),2.5);
    col=mix(base*vec3(1.1,.8,.45),vec3(1.,.9,.58),core);
    col+=vec3(.35,.14,.02)*(1.-core);
    col=mix(col,vec3(1.,.97,.8),smoothstep(.82,.88,core));
  } else if(uSurface>6.5){
    // icy dark slate: blue-black, a turquoise sheen on the lit planes, frost scratched along the grain
    vec3 ice=mix(vec3(.035,.05,.12),vec3(.12,.26,.36),smoothstep(-.1,.55,l));
    col=mix(col,ice*(.55+lum*1.3),.78);
    float fr=pcStroke(pq,1.7,.5);
    col+=vec3(.05,.2,.24)*smoothstep(.58,.7,fr)*(1.-shade)*near*.8;
    col=mix(col,col*vec3(.55,.5,.9),shade*.35);
    col+=vec3(.12,.55,.6)*smoothstep(.3,.4,fres*(1.-toSun))*.55;
  } else if(uSurface>5.5){
    // the sea of cumulus: long ribbons of streaky warm light on lavender shadow, in three stepped tiers
    vec2 q=vAnchor.xz;
    float warp=vnoise(vec2(q.x*.03,q.y*.08))*2.;
    float body=vnoise(vec2(q.x*.045+warp,q.y*.16))*.6+vnoise(vec2(q.x*.11,q.y*.45)+3.)*.4;
    float streak=vnoise(vec2(q.x*.12+warp*.5,q.y*1.9));
    float t=body*.78+streak*.22;
    vec3 shd=vec3(.34,.26,.58),mdc=vec3(.66,.5,.78),top=vec3(1.,.74,.56),hot=vec3(1.,.9,.7);
    vec3 w=mix(shd,mdc,smoothstep(.38,.43,t));
    w=mix(w,top,smoothstep(.56,.61,t));
    w=mix(w,hot,smoothstep(.72,.76,t));
    // the far side, toward the sun, is warm; the near side keeps its lavender
    float sunSide=smoothstep(6.,-95.,q.y);
    w=mix(w,w*vec3(1.2,.95,.8)+vec3(.1,.04,0.),sunSide*.55);
    // honey dashes laid along the crests, a printed dot rim in the lows
    float dash=step(.86,hash(vec3(floor(q.x*.5),floor(q.y*3.),4.)))*smoothstep(.5,.7,t)*near;
    w+=vec3(.5,.3,.12)*dash*.6;
    float lows=1.-smoothstep(.4,.5,t);
    w=mix(w,w*vec3(.55,.45,.85),benday(vAnchor,vec3(0.,1.,0.),3.65,.17+.1*lows)*lows*mid_*.8);
    w=mix(w,w*base*2.2,.15);
    col=w;
  } else if(uSurface>4.5){
    // bronze: flat cel, a hot rim toward the sun, a cool one toward the sky, one cut glint
    col*=vec3(.95,.82,.7);
    col+=step(.3,base.r)*vec3(.28,.13,.02);
    col+=vec3(1.,.58,.16)*(.35+.9*lum)*smoothstep(.34,.42,rim)*.9;
    col+=vec3(.2,.5,.6)*smoothstep(.44,.52,fres*(1.-toSun))*.45;
    float r=mix(.14,.34,clamp((-.1-l)*1.6,0.,1.));
    col=mix(col,col*vec3(.42,.38,.75),benday(vAnchor,N,5.,r)*shade*.85);
    float gl=dot(reflect(-V,N),S);
    col+=vec3(1.,.82,.45)*smoothstep(.93,.955,gl)*(1.-shade)*(.5+lum);
  } else if(uSurface>3.5){
    // tiles: scalloped courses laid down the slope, cold slate-teal in the light-eaten shade, honey on the lit edges
    float cr=y*2.1+dot(vAnchor.xz,vec2(.4,.6))*1.2;
    float course=fract(cr);
    float seam=(1.-smoothstep(.0,.08,abs(course-.5)*2.-.78))*near;
    float brk=hash(vec3(floor(wq.x*1.9+mod(floor(cr),2.)*.5),floor(cr),3.));
    vec3 tile=mix(base,base*vec3(.7,1.0,1.1)+vec3(0.,.02,.03),.5);
    vec3 rlow=mix(tile*vec3(.3,.28,.66),vec3(.1,.06,.22),.3);
    vec3 rcol=mix(rlow,tile*vec3(.9,.84,1.),smoothstep(-.1-aa,-.1+aa,l));
    rcol=mix(rcol,tile*vec3(1.4,1.04,.72),smoothstep(.38-aa,.38+aa,l));
    col=rcol*(.88+.24*brk*near+.12*(1.-near));
    col*=1.-clamp(seam,0.,1.)*.32;
    col+=vec3(.5,.28,.08)*smoothstep(.9,.98,course)*(1.-shade)*near*.35;
  } else if(uSurface>2.5){
    // glass: violet panes, one painted diagonal of the sunrise, a few lit rooms
    float pane=hash(vec3(floor(wq.x/1.1),floor(y/1.5),1.));
    float sk=smoothstep(.3,.5,fract(wq.x*.35-y*.5))*(1.-smoothstep(.5,.6,fract(wq.x*.35-y*.5)));
    col=mix(vec3(.06,.07,.2),vec3(.18,.3,.42),pane*.6)+vec3(.8,.34,.2)*sk*.3*(1.-shade*.3);
    col=mix(col,vec3(1.,.72,.3),step(.94,pane)*(1.-horiz)*.85);
  } else {
    // masonry: sandstone towers, snow, mountain
    float st;
    if(uSurface<.5){
      // sandstone: dressed blocks in broken bond, pale cream in the light, a violet cut in the shade
      vec2 b=vec2(wq.x*1.4,y*2.8);vec2 bf=fwidth(b);b.x+=mod(floor(b.y),2.)*.5;
      vec2 ln=abs(fract(b)-.5);
      float bh=hash(vec3(floor(b),1.));
      col*=.9+(bh-.5)*.3*(1.-smoothstep(.15,.49,bf.y));
      col=mix(col,col*vec3(1.1,1.0,.78)+vec3(.04,.02,0.),step(.7,bh)*(1.-shade)*.6);
      col*=1.-.24*smoothstep(.42,.49,max(ln.x,ln.y))*(1.-smoothstep(.14,.43,max(bf.x,bf.y)));
      st=pcStroke(vec2(wq.x,y),.7,.5);
    } else if(uSurface<1.5){
      // crystalline striated slate: tilted strata in stepped values, hard facets, a few cyan crystals
      float tilt=pq.y*1.15+pq.x*.14+vnoise(pq*vec2(.28,.45))*1.6;
      float bi=floor(tilt);
      float bh=hash(vec3(bi,3.,9.));
      col*=.8+.34*bh;
      col+=vec3(.16,.06,.0)*step(.72,bh)*(1.-shade)*near;
      float fwt=max(.012,fwidth(tilt));
      float dline=min(fract(tilt),1.-fract(tilt));
      float line=(1.-smoothstep(.015,.015+fwt,dline))*(1.-smoothstep(.2,.55,fwt));
      col=mix(col,lowc*.5,line*.7);
      vec2 fq=vec2(pq.x*.8+pq.y*.3,pq.y*.75-pq.x*.25);
      vec2 fc=floor(fq);
      float fh=hash(vec3(fc,5.));
      col*=.88+.24*fh;
      vec2 ff=abs(fract(fq)-.5);
      float fe=smoothstep(.44,.5,max(ff.x,ff.y))*(1.-smoothstep(.1,.45,max(fwidth(fq.x),fwidth(fq.y))));
      col=mix(col,lowc*.6,fe*.4*near);
      float crystal=step(.9,fh)*(1.-shade);
      col=mix(col,col*vec3(.7,1.15,1.25)+vec3(0.,.05,.07),crystal*.65);
      st=pcStroke(pq,.8,2.4);
    } else {
      // snow: warm cream in the light, cyan in the shade, long strokes down the slope, a few sparkles
      vec3 slow=base*vec3(.42,.6,.94)+vec3(0.,.02,.06);
      vec3 smid=base*vec3(.88,.88,.98);
      vec3 shi=base*vec3(1.3,1.12,.86);
      col=mix(slow,smid,smoothstep(-.1-aa,-.1+aa,l));
      col=mix(col,shi,smoothstep(.38-aa,.38+aa,l));
      col+=vec3(.0,.05,.08)*shade*.6;
      st=pcStroke(vec2(wq.x,y),1.2,.35);
      float ps=hash(floor(vAnchor*19.));
      vec2 chip=abs(fract(pq*19.)-.5);
      col+=vec3(.34,.32,.27)*step(.984,ps)*(1.-shade)*near*(1.-smoothstep(.18,.36,chip.y+chip.x*.47));
      float bevel=abs(fract(y*1.72+vAnchor.x*.56+vAnchor.z*.32+.2*vnoise(pq*1.4))-.5);
      col*=1.-smoothstep(.36,.49,bevel)*.21*shade*near;
      col=mix(col,col*vec3(1.08,1.0,.9),smoothstep(.55,.8,vnoise(vec2(wq.x*.18,y*.12)+4.))*.4*(1.-shade));
    }
    float brush=(st-.5)*(horiz>.5?.1:.22);
    col*=1.+brush*mid_*(.4+.6*near);
    // a hard wedge of cast shadow under each ledge
    float under=1.-smoothstep(.0,.06,fract(y*.45+.05));
    col=mix(col,lowc,under*(1.-horiz)*mid_*.2*(1.-shade));
  }

  // ---- gilded rim from the sun on every solid; a cool turquoise one on the other side
  col+=vec3(1.,.62,.28)*smoothstep(.34,.42,rim)*(.35+.7*lum)*.55*step(uSurface,4.5);
  col+=vec3(.15,.55,.6)*smoothstep(.46,.54,fres*(1.-toSun))*.35*step(uSurface,4.5);

  // ---- halftone in the shadow planes only, at meter scale: dots bold, the deepest shade cross-hatched
  if(uSurface<2.5 || (uSurface>3.5 && uSurface<4.5)){
    float r=mix(.2,.42,clamp((-.1-l)*1.5,0.,1.));
    float dots=benday(vAnchor,N,6.6,r*.84)*shade*mid_;
    vec3 dt=uSurface>1.5?vec3(.56,.74,1.0):vec3(.44,.36,.78);   // snow dots are cyan, rock dots are plum-cobalt
    col=mix(col,col*dt,dots*.95);
    float ph2=dot(vAnchor,vec3(1.4,.8,.6));float fw2=max(.001,fwidth(ph2));
    float hatch2=1.-smoothstep(.04-fw2*.5,.04+fw2*.5,abs(fract(ph2)-.5));
    col*=1.-hatch2*.2*deep*(1.-smoothstep(.14,.34,fw2));
  }

  // ---- heavy plum ink on silhouettes, thin inside, tapering and breaking, lighter with distance
  vec3 d=(vec3(.5)-abs(vLocal))*vScale;
  vec3 af=abs(vFace);
  float edge=af.x>.5?min(d.y,d.z):af.y>.5?min(d.x,d.z):min(d.x,d.y);
  float along=af.x>.5?vLocal.y:vLocal.x;
  float taper=.72+.28*sin(along*37.+hash(vec3(floor(vAnchor*.5)))*6.28);
  float penW=mix(1.7,.45,smoothstep(12.,105.,vDepth))*taper;
  float pen=(1.-smoothstep(0.,max(.003,fwidth(edge))*penW,edge))*uBoxInk;
  pen*=.85+.15*step(.12,hash(vec3(floor(vAnchor*.7))));
  col=mix(col,vec3(.05,.02,.1),pen*.82);

  // ---- atmosphere: fog from 15 m to 105 m in painted tiers, lavender toward the left and apricot toward the sun;
  // mist rises out of the cloud sea below the crag
  float f0=smoothstep(15.,105.,vDepth);
  float tier=f0*4.;
  float fog=mix(f0,(floor(tier)+smoothstep(.3,.7,fract(tier)))/4.,.6);
  float ts=pow(clamp(dot(-V,S)*.5+.5,0.,1.),3.);
  vec3 mist=mix(vec3(.58,.46,.8),vec3(1.,.62,.42),ts);
  col=mix(col,mist,fog*(uSurface>7.5?.4:.72));
  float isSea=step(5.5,uSurface)*step(uSurface,6.5);
  float rise=smoothstep(1.,-9.,y)*(.2+.55*smoothstep(4.,40.,vDepth))*(1.-.75*isSea);
  col=mix(col,vec3(.62,.5,.82),rise*(uSurface>7.5?.3:.6));
  // close the set in the same hot horizon band the sky ends in
  float air=smoothstep(105.,175.,length(toEye));
  col=mix(col,mist,air*.97);
  return col;
}`;

export const sky = /* glsl */`
float skHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(skHash(i),skHash(i+vec2(1.,0.)),f.x),mix(skHash(i+vec2(0.,1.)),skHash(i+vec2(1.,1.)),f.x),f.y);
}
// long horizontal stratus, sheared a little by the wind at altitude
float skStrata(vec2 p){
  vec2 w=vec2(p.x*.16+skNoise(p*vec2(.2,.7))*1.2,p.y*2.8);
  return skNoise(w)*.6+skNoise(w*vec2(2.3,2.1)+vec2(4.,1.))*.3+skNoise(w*vec2(5.,4.)+vec2(9.,3.))*.1;
}
vec3 paintSky(vec3 r){
  r=normalize(r);
  float e=abs(r.y);
  float up=step(0.,r.y);
  vec3 S=normalize(vec3(.175,.135,-1.));
  float ds=distance(r,S);
  float ts=pow(clamp(dot(r,S)*.5+.5,0.,1.),3.);
  vec3 hz=mix(vec3(.58,.46,.8),vec3(1.,.62,.42),ts);          // the horizon band: lavender left, apricot at the sun
  // the palette, stepped: deep teal zenith, turquoise, violet, magenta, then the hot band
  float g=pow(1.-clamp(e,0.,1.),2.2);
  float band=g*6.;
  g=mix(g,(floor(band)+smoothstep(.35,.65,fract(band)))/6.,.6);
  vec3 c=vec3(.03,.34,.5);
  c=mix(c,vec3(.12,.66,.7),smoothstep(.05,.3,g));
  c=mix(c,vec3(.52,.42,.8),smoothstep(.3,.5,g));
  c=mix(c,vec3(.88,.3,.54),smoothstep(.45,.65,g));
  c=mix(c,hz,smoothstep(.65,.95,g));
  // the sun: a hot disc, then stepped rings of honey and apricot with rays cut into the outer ring
  float disc=1.-smoothstep(.046,.052,ds);
  float ring1=1.-smoothstep(.1,.108,ds);
  float ring2=1.-smoothstep(.22,.23,ds);
  float ring3=1.-smoothstep(.5,.52,ds);
  float ang=atan(r.y-S.y,dot(r,vec3(.985,0.,.17)));
  float rays=step(.5,fract(ang*3.2));
  c=mix(c,c*.6+vec3(.8,.28,.08)*.5,ring3*.35);
  c=mix(c,vec3(1.,.55,.2),ring2*(.34+.22*rays));
  c=mix(c,vec3(1.,.74,.32),ring1*.85);
  c=mix(c,vec3(1.,.93,.62),disc);
  // stratus: magenta-violet flat banks, a gilded edge on the sunward tops, a deep violet underside
  vec2 p=r.xz/(e+.18);
  p=p*vec2(.9,1.1)+vec2(1.3,-.5);
  float cl=skStrata(p*.8);
  float cl2=skStrata(p*.8+vec2(-.05,.12));
  float on=smoothstep(.54,.57,cl)*up*smoothstep(.05,.15,e)*(1.-smoothstep(.55,.9,e));
  float under=clamp((cl-cl2)*9.+.35,0.,1.);
  vec3 top=mix(vec3(.82,.34,.54),vec3(1.,.6,.42),ts);
  vec3 belly=vec3(.34,.2,.52);
  vec3 cc=mix(top,belly,smoothstep(.42,.5,under));
  float gild=smoothstep(.54,.57,cl)*(1.-smoothstep(.6,.64,cl));
  cc=mix(cc,vec3(1.,.78,.34),gild*(.45+.55*ts)*(1.-smoothstep(.42,.5,under)*.5));
  c=mix(c,cc,on*.96);
  // a long thin ribbon of cloud lying on the horizon, lavender below and warm on top
  float az=atan(r.x,-r.z);
  float rt=.04+.035*skNoise(vec2(az*7.,1.))+.02*skNoise(vec2(az*21.,5.));
  float rib=(1.-smoothstep(rt,rt+.007,e))*up;
  vec3 ribc=mix(vec3(.5,.38,.7),vec3(1.,.7,.5),smoothstep(.0,rt,e)*(.35+.65*ts));
  c=mix(c,ribc,rib*.95);
  // the cloud sea below the horizon: the same three tiers as the mesh sea, ribbons running to the haze
  vec2 q=r.xz/(e+.05)*14.;
  float warp=skNoise(vec2(q.x*.03,q.y*.08))*2.;
  float body=skNoise(vec2(q.x*.045+warp,q.y*.16))*.6+skNoise(vec2(q.x*.11,q.y*.45)+3.)*.4;
  float t=body*.78+skNoise(vec2(q.x*.12+warp*.5,q.y*1.9))*.22;
  vec3 w=mix(vec3(.34,.26,.58),vec3(.66,.5,.78),smoothstep(.38,.43,t));
  w=mix(w,vec3(1.,.74,.56),smoothstep(.56,.61,t));
  w=mix(w,vec3(1.,.9,.7),smoothstep(.72,.76,t));
  w=mix(w,w*vec3(1.2,.95,.8)+vec3(.1,.04,0.),ts*.7);
  w=mix(hz,w,smoothstep(.0,.2,e));
  c=mix(c,w,1.-up);
  // printed dots on the violet-to-magenta transition, anchored to the dome of the sky
  vec2 dq=mat2(.7071,-.7071,.7071,.7071)*vec2(az*72.,e*106.);
  float dd=length(fract(dq)-.5);
  float dw=max(.04,fwidth(dd));
  float dotsOn=(1.-smoothstep(.2-dw,.2+dw,dd))*(1.-smoothstep(.22,.5,dw));
  float gradeBand=smoothstep(.08,.2,e)*(1.-smoothstep(.2,.4,e))*up;
  c=mix(c,vec3(.95,.5,.62),dotsOn*(gradeBand*.4+on*smoothstep(.42,.5,under)*.3));
  return c;
}`;
