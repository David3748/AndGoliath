/** Painted pass for the real city's ordinary buildings (styles 0 masonry, 1 Deco, 2 curtain wall).
 * Owner: the facade painter. Called after the set's toon light and hatching, before lit windows.
 * In: col (lit colour so far, linear), alb (albedo after windows), N (world normal), vA (set metres),
 * vF (u along wall, wall width, bottom, top; vF.x < -.05 is a roof), wall, style, seed (0..63),
 * l (N·key), depth (view metres), lit (lit-window mask). Return the painted colour.
 *
 * What it paints (docs/art-direction/ny-style-bible.md):
 *  - directional brush: strokes run vertical on piers, horizontal on spandrels, plus a few large painted
 *    value patches per wall (low-frequency, never TV noise); strokes fade with distance, patches stay;
 *  - light and shadow as designed planes: warm gold glaze on the sunlit walls, cool plum (not black) in
 *    the shade, a thin cyan rim light on shaded corners;
 *  - Ben-Day halftone dots in the shadow planes (dots grow with shadow depth and toward the street, and
 *    below the sun's cut-off line; the dot screen re-scales by octaves with the pixel size so it holds
 *    on phones and in the distance), ~30 deg hatching in the deepest masonry shadow;
 *  - tapered, breaking ink on cornices and window heads (+ corbel ticks under the cornice, lit sills,
 *    a diagonal glint in some panes), all concentrated near the camera;
 *  - curtain walls as painted sky reflections: posterized bands of coral, rose, violet and street plum
 *    with brush-wobbled edges, a pale glint stripe, mullion ink.
 * Derivatives are only taken at the top level (never inside a branch). */
export const FACADE_GLSL = /* glsl */`
float fcH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float fcN(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(fcH(i),fcH(i+vec2(1.,0.)),f.x),mix(fcH(i+vec2(0.,1.)),fcH(i+vec2(1.,1.)),f.x),f.y);
}
// One Ben-Day screen at 45 deg: coverage = fraction of paper covered (dot area), pitch in metres.
float fcDots(vec2 P,float pitch,float cover){
  vec2 q=vec2(P.x+P.y,P.y-P.x)*.7071/pitch;
  float aa=max(fwidth(q.x),fwidth(q.y))*.8+.01;
  float r=.5642*sqrt(clamp(cover,0.,1.));
  float d=1.-smoothstep(r-aa,r+aa,length(fract(q)-.5));
  return mix(d,cover,smoothstep(.22,.5,aa))*step(.004,cover);
}
// Two nested screens cross-faded by octave of the pixel footprint (px, metres per pixel): the dots stay
// a few pixels wide at any distance or resolution, without swimming.
float fcHalf(vec2 P,float px,float cover){
  float lv=log2(max(px*9./.18,1.)),a=floor(lv);
  return mix(fcDots(P,.18*exp2(a),cover),fcDots(P,.18*exp2(a+1.),cover),smoothstep(0.,1.,fract(lv)));
}
vec3 paintFacade(vec3 col,vec3 alb,vec3 N,vec3 vA,vec4 vF,bool wall,float style,float seed,float l,float depth,float lit){
  float albL=dot(alb,vec3(.299,.587,.114));
  float sd=seed*9.13,y=vA.y;
  float nr=1.-smoothstep(35.,125.,depth);            // near: full painting
  float detail=1.-smoothstep(60.,210.,depth);       // mid: strokes and ink; beyond: only big shapes
  vec2 P=wall?vec2(vF.x+sd,y):vA.xz+sd;
  vec2 fP=fwidth(P);float px=max(max(fP.x,fP.y),.001);
  float vp=fcN(P*vec2(.05,.035)+3.1);                // the wall's big painted value patches
  // The set's sun (kit.ts): warm key from the west, cut off below a sloping line.
  float sunFace=max(0.,dot(N,normalize(vec3(-.62,.27,-.74))));
  float shadowLine=44.-.30*vA.x+.12*vA.z+floor(vA.z/28.)*2.;
  float sun=smoothstep(shadowLine-.28,shadowLine+.28,y);
  float gl=sun*sunFace;                              // sunlit planes
  float shadeAmt=(1.-smoothstep(-.22,.16,l))*(1.-smoothstep(0.,.25,gl));
  float deepAmt=1.-smoothstep(-.55,-.2,l);
  float sCut=smoothstep(.05,.3,sunFace)*(1.-sun);    // faces the sun but stands in a cast shadow
  float below=smoothstep(0.,12.,shadowLine-y);
  float ao=1.+.7*(1.-smoothstep(0.,28.,y));          // the street canyon darkens toward the ground

  if(!wall){
    // Roofs: broad horizontal pulls of dark tar and a light dry-brush dot screen.
    float rs=fcN(P*vec2(.42,.12));
    col*=.84+.3*rs;
    col=mix(col,col*.55,fcHalf(P,px,.22)*.5*smoothstep(0.,.3,.9-l));
    return col;
  }

  if(style<.5&&seed==13.&&vF.w>32.7&&vF.w<32.9&&vA.x<0.&&vA.z< -57.&&vA.z> -73.2){
    // Copper-brown spandrels and the sharply cast shadow of a neighbouring
    // parapet. Real carved bays take the light independently of the backing.
    float cut=smoothstep(0.,.34,y+vA.x*.48+vA.z*.2-3.+vp*.9);
    return mix(vec3(.043,.024,.063),vec3(.203,.082,.096),cut)*(.68+.49*vp);
  }
  float u=vF.x,W=max(vF.y,.1),y0=vF.z,y1=vF.w;
  // The same bay/floor grid realCity draws, to find piers, spandrels, window heads.
  float bay=style<.5?1.9:style<1.5?1.5:style<2.5?1.05:1.25;
  float flo=style<2.5&&style>1.5?2.7:2.52;
  float nb=max(1.,floor(W/bay+.5)),bw=W/nb;
  vec2 g=vec2(u/bw,(y-4.2)/flo),f=fract(g),cell=floor(g);
  vec2 fw=max(fwidth(g),vec2(.0005));
  float fade=1.-smoothstep(.22,.6,max(fw.x,fw.y));
  vec2 aw=fw*.75;
  vec2 wa=style<.5?vec2(.27,.2):style<1.5?vec2(.2,.14):vec2(.06,.24);
  vec2 wb=style<.5?vec2(.73,.78):style<1.5?vec2(.8,.86):vec2(.94,.98);
  float upper=step(4.2,y)*step(y,y1-.9);
  float win=cellBox(f,wa,wb,aw)*upper;
  float inY=smoothstep(wa.y-aw.y,wa.y+aw.y,f.y)*(1.-smoothstep(wb.y-aw.y,wb.y+aw.y,f.y))*upper;
  float pier=(1.-win)*inY;
  float gls=step(1.5,style)*step(style,2.5);
  float cornice=step(3.,y1-y0);

  // ---- brush: vertical on piers, horizontal on spandrels; one stroke noise, anisotropy by zone ----
  vec2 fr=mix(vec2(.16,1.8),vec2(2.6,.1),pier);
  float s=.7*fcN(P*fr+5.3)+.3*fcN(P*fr*2.9+1.7);
  float amp=(.3*nr+.1)*(1.-.75*win*fade)*(1.-.4*gls);
  col*=1.+(mix(s,smoothstep(.3,.7,s),.5)-.5)*amp*1.9;
  col*=mix(.84,1.1,smoothstep(.4,.6,vp));            // big value patches: planes, not gradients

  // ---- designed light: gold glaze on lit walls, cool plum (not black) in the shade ----
  col+=alb*gl*vec3(1.,.66,.28)*(.1+.6*smoothstep(.5,.78,s)*nr);
  vec3 plum=mix(vec3(.02,.024,.05),vec3(.05,.04,.088),vp)*(.4+2.6*albL)+alb*vec3(.5,.3,.3);
  col=mix(col,plum+col*.55,shadeAmt*.8);
  col*=1.-.22*sCut*below;                            // the cast shadow is a painted plane
  // a hair of cyan rim on shaded corners, just inside the ink line
  float dE=min(u,W-u)/px;
  float rim=smoothstep(2.4,3.,dE)*(1.-smoothstep(3.3,4.2,dE))*step(.3,fcN(vec2(y*.09,sd)));
  col+=vec3(.02,.05,.065)*rim*shadeAmt*(.3+.7*nr);

  // Cast-shadow planes from neighbours: big diagonal wedges, brush-edged, on walls the sun or sky lights.
  float tcs=y*.016-u*.011*(step(.5,fcH(vec2(seed,1.7)))*2.-1.)+vp*1.3+seed*.31;
  float wedge=smoothstep(.0,.05,fract(tcs)-.56+(s-.5)*.07)*(1.-smoothstep(.0,.05,fract(tcs)-.96))*(1.-shadeAmt)*nr;
  col*=1.-.3*wedge;
  // ---- Ben-Day dots in the shadow planes, bigger with depth of shadow and toward the street ----
  float ramp=smoothstep(.1,.95,1.-y/48.+(vp-.5)*1.1);   // dots swell toward the street and into the deepest shade
  float cover=max((1.-smoothstep(-.3,.12,l))*.42*(1.-smoothstep(0.,.25,gl)),sCut*below*.5)*(.04+.96*ramp)*ao;
  cover=max(cover,wedge*.3);
  float win2=cellBox(f,wa-vec2(.1,.08),wb+vec2(.1,.08),aw)*upper;   // dots keep clear of the window and its halo
  cover=clamp(cover,0.,.6)*(1.-win2)*(1.-.5*gls)*smoothstep(30.,50.,depth);
  float dm=fcHalf(P,px,cover);
  col=mix(col,col*.34+vec3(.002,.003,.012),dm*(.55+.35*nr));
  // ~30 deg hatching, only in the deepest masonry shadow of the near walls, strokes that taper and break
  float ph=(-.5*P.x+.866*P.y)/.45,along=.866*P.x+.5*P.y,lid=floor(ph+.5);
  float hw=.17*smoothstep(.2,.95,.5+.5*sin(along*.8+lid*4.37));
  float haa=fwidth(ph);
  float hatch=(1.-smoothstep(hw-haa,hw+haa,abs(ph-lid)))*(1.-smoothstep(.3,.7,haa));
  col*=1.-hatch*.7*deepAmt*(1.-gl)*(1.-gls)*detail*(1.-.8*win);

  // ---- tapered ink: cornice line, corbel ticks, window heads, lit sills ----
  float yc=y1-.65;
  float tpr=fract(u*.33+seed*.37);
  float tk=max(.05,px*1.1)*(.35+1.3*(1.-abs(tpr*2.-1.)));
  float brk=step(.2,fcH(vec2(floor(u*.33+seed*.37),seed)));
  float cm=(1.-smoothstep(tk*.5-px*.5,tk*.5+px*.5,abs(y-yc)))*brk*cornice;
  float underM=step(y1-1.05,y)*step(y,yc)*cornice*(1.-gls);
  float tick=step(.62,fract(u/.55));
  col*=1.-.32*tick*underM*nr;
  float hr=fcH(cell+vec2(seed,3.));
  float tkh=max(.08+.1*nr,px*1.1);
  float tp=1.-.75*smoothstep(wa.x,wb.x,f.x);
  float xr=smoothstep(wa.x-.06,wa.x-.02,f.x)*(1.-smoothstep(wb.x+.02,wb.x+.06,f.x));
  float dyh=y-(4.2+(cell.y+wb.y)*flo);
  float head=xr*smoothstep(-px*.5,px*.5,dyh)*(1.-smoothstep(tkh*tp-px*.5,tkh*tp+px*.5,dyh))*step(.16,hr)*upper*(1.-gls);
  float dys=(4.2+(cell.y+wa.y)*flo)-y;
  float sill=xr*smoothstep(0.,px,dys)*(1.-smoothstep(.07,.07+px,dys))*upper*(1.-gls);
  vec3 ink=vec3(.018,.026,.045);
  col=mix(col,ink,clamp(cm*.85+head*.9*fade*detail,0.,1.));
  float lintel=xr*smoothstep(tkh*tp,tkh*tp+px*.5,dyh)*(1.-smoothstep(tkh*tp+.05+px*.5,tkh*tp+.05+px*1.2,dyh))*step(.3,hr)*upper*(1.-gls);
  col+=vec3(.1,.075,.17)*lintel*shadeAmt*fade*detail;
  // brick courses on the nearest masonry
  col*=1.-.1*(1.-smoothstep(.15,.5,abs(fract(y/.3)-.5)))*(1.-win2)*step(style,.5)*(1.-smoothstep(.014,.03,px))*upper;
  col+=(vec3(.2,.1,.05)*gl+vec3(.05,.04,.1)*shadeAmt)*sill*nr*fade*1.5;
  // a diagonal glint in some panes: low sun on the glass, a streak of coral or cool sky
  float gs=f.x*.9+f.y*.55;
  float glint=win*fade*nr*step(.91,fcH(cell*vec2(1.78,.62)+vec2(seed,9.)))*smoothstep(.5,.54,gs)*(1.-smoothstep(.62,.66,gs));
  col+=mix(vec3(.05,.1,.14),vec3(.32,.11,.07),clamp(gl*2.,0.,1.))*glint*.55;

  // ---- curtain walls: painted reflections of the sky, in posterized bands ----
  if(style>1.5&&style<2.5){
    float sf=clamp(sunFace*1.5,0.,1.);
    float b=y*.028-.3+(vp-.5)*1.1+(s-.5)*.5+(1.-sf)*.5;
    float bi=floor(clamp(b,0.,3.));
    vec3 rf=bi<.5?vec3(.05,.04,.1):bi<1.5?vec3(.42,.1,.2):bi<2.5?vec3(.82,.23,.15):vec3(.14,.09,.3);
    rf=mix(rf,vec3(.12,.1,.3),(1.-sf)*.5);
    float pane=mix(.35,1.,max(win,1.-fade));
    col=mix(col,rf*(.45+.5*sf)+col*.3,(.38+.28*sf)*pane);
    // pale glint stripe, brush-edged, on some bands only
    float dg=(y*.55+u*.9)/17.;
    float stripe=smoothstep(.0,.03,fract(dg))*(1.-smoothstep(.1,.14,fract(dg)))*step(.45,fcH(vec2(floor(dg),sd)));
    col+=vec3(.5,.28,.2)*stripe*(.1+.35*sf)*pane*detail;
    // The western glass slab catches the opposite parapet, pushed across
    // the reflected peach sky in three large broken shapes, not uniform cells.
    if(seed==14. && vA.x< -60. && vA.z> -95.){
      float silhouette=y-.49*u+floor(u*.23)*1.25+vp*3.;
      float cut=smoothstep(35.,35.32,silhouette);
      float glint=smoothstep(51.,51.4,silhouette)*(1.-smoothstep(55.,55.3,silhouette));
      vec3 refl=mix(vec3(.016,.018,.063),vec3(.18,.056,.123),cut);
      refl=mix(refl,vec3(.62,.185,.115),glint*.52);
      col=mix(col,refl,.59);
      col*=.81+.30*fcN(vec2(floor(g.x*.5),y*.062));
    }
    // mullions: thin vertical ink between panes
    float dm2=min(f.x,1.-f.x)*bw;
    col*=1.-.4*(1.-smoothstep(px*.4,px*1.3,dm2))*fade*detail*upper;
  }
  return col;
}`;
