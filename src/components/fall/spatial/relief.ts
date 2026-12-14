import * as THREE from 'three';

/** Art-directed relief on the closest measured OTI walls. Units are the same as
 * the decoded city, not original survey feet. Sweep mouldings once into a single
 * indexed draw. The original mesh remains the backing of the window recesses. */
type Point = [number, number, number];
type Face = (u:number, y:number, out:number)=>Point;
const front = (z:number, slope=0, x0=0):Face => (x,y,n)=>[x,y,z+n+(x-x0)*slope];
const side = (x:number, east=1):Face => (z,y,n)=>[x+n*east,y,z];
const ink=0x18162c, iron=0x292239, shade=0x352942, tin=0x696184, glint=0xc08b85;
const lime=0x86637a, amber=0xffc182, blue=0x5d779a;

export function fifthRelief(opacity:THREE.IUniform, compact=false){
  const points:number[]=[], colours:number[]=[], indices:number[]=[];
  let seed=29531;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Colors are chosen in display space; linearise once in the vertex stage.
  function quad(a:Point,b:Point,c:Point,d:Point,paint:number,top=paint){
    const j=points.length/3;
    points.push(...a,...b,...c,...d);
    for(const p of [paint,paint,top,top]) colours.push(p>>16,p>>8&255,p&255);
    indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  function patch(f:Face,a:number,b:number,y:number,h:number,n:number,col:number,top=col){
    quad(f(a,y,n),f(b,y,n),f(b,y+h,n),f(a,y+h,n),col,top);
  }
  // Section is an ordered list of height, projection and the pigment of the
  // facet leading to the next knot. Undercuts, bevels and catches survive orbit.
  function sweep(f:Face,a:number,b:number,y:number,profile:Point[]){
    for(let i=1;i<profile.length;i++){
      const [h,n,c]=profile[i-1],[k,m]=profile[i];
      quad(f(a,y+h,n),f(b,y+h,n),f(b,y+k,m),f(a,y+k,m),c);
    }
  }
  function pier(f:Face,x:number,y:number,h:number,w:number,n:number,col:number,lit=lime){
    const section=[[x-w/2,0,ink],[x-w/2,n*.74,lit],[x-w*.33,n,col],[x+w*.33,n,shade],[x+w/2,n*.74,ink],[x+w/2,0,0]];
    for(let i=1;i<section.length;i++){
      const [a,d,c]=section[i-1],[b,e]=section[i];
      quad(f(a,y,d),f(b,y,e),f(b,h,e),f(a,h,d),c);
    }
  }
  function cornice(f:Face,a:number,b:number,y:number,warm=false){
    const lip=warm?0xf4b783:glint,body=warm?0xb16b56:lime;
    sweep(f,a-.39,b+.39,y,[[-1.39,0,ink],[-1.28,.33,body],[-1.17,.36,shade],[-.87,.29,ink],[-.69,.66,body],[-.59,.72,lip],[-.54,.76,iron],[-.45,.72,ink],[-.31,1.03,body],[-.15,1.06,lip],[-.1,1.02,body],[-.04,.88,tin],[.08,.03,ink],[.07,-.4,ink]]);
    for(let u=a+.24;u<b-.12;u+=.62){
      sweep(f,u-.099,u+.099,y,[[-1.18,.28,iron],[-1.02,.58,body],[-.86,.63,iron]]);
    }
    // A rolled coping catches sky blue on its top face.
    sweep(f,a,b,y,[[0,.1,iron],[.53,.1,body],[.57,.21,litCap(warm)],[.64,.18,tin],[.68,0,shade],[.61,-.31,ink],[0,-.31,ink]]);
  }
  function litCap(warm:boolean){return warm?0xffd699:0x9cacc5;}
  function belt(f:Face,a:number,b:number,y:number){
    sweep(f,a,b,y,[[-.27,.02,ink],[-.12,.48,lime],[.03,.52,glint],[.10,.43,tin],[.15,.03,ink]]);
  }
  function bar(f:Face,x:number,y:number,u:number,v:number,n:number,w:number,c:number){
    const k=.5*w/Math.hypot(u-x,v-y),dx=(y-v)*k,dy=(u-x)*k;
    quad(f(x-dx,y-dy,n),f(u-dx,v-dy,n),f(u+dx,v+dy,n),f(x+dx,y+dy,n),c);
  }
  function arch(f:Face,x:number,y:number,r:number,n:number,w:number,col:number){
    const p=(i:number,R:number,z:number)=>f(x+R*Math.cos(i*Math.PI/16),y+R*Math.sin(i*Math.PI/16),z);
    for(let i=0;i<16;i++){
      quad(p(i,r-w,n),p(i+1,r-w,n),p(i+1,r,n),p(i,r,n),i<6?lime:col);
      quad(p(i,r-w,n),p(i+1,r-w,n),p(i+1,r-w,.05),p(i,r-w,.05),ink);
    }
  }
  // A complete sash bay: character comes from groups of rooms sharing a use,
  // not white pixels sampled independently. The upper transom catches the sky.
  function room(f:Face,a:number,b:number,y:number,h:number,on:boolean,shop=false){
    const w=b-a, t=rand(), bottom=on?(shop?0xb45342:0x954747):t<.4?ink:0x29243f;
    const top=on?(t>.82?0xffebba:amber):t<.4?0x352b47:t<.72?0x625275:0x455170;
    patch(f,a,b,y,h,.115,bottom,top);
    const transom=y+h*.72;
    patch(f,a,b,transom,.073,.17,ink);
    patch(f,a,b,y+h-.18,.18,.17,iron);
    patch(f,a,a+.09,y,h,.18,shade);
    patch(f,b-.09,b,y,h,.18,ink);
    const lights=shop?4:w>2.6?3:2;
    for(let i=1;i<lights;i++)patch(f,a+w*i/lights-.04,a+w*i/lights+.04,y,h,.19,ink);
    if(t<.29&&!shop){
      const d=h*(.22+.46*rand());
      patch(f,a+.10,b-.09,y+h-d,d-.13,.145,on?0xbd7255:0x52455c);
      patch(f,a+.1,b-.09,y+h-d,.06,.16,on?amber:tin);
    }else if(t>.81&&!on){
      quad(f(a+.1,y+h*.38,.16),f(b-.10,y+h*.38,.16),f(b-.10,y+h*.66,.47),f(a+.1,y+h*.66,.47),ink,blue);
      patch(f,a+.1,b-.10,y+h*.66,.05,.47,glint);
    }
    if(on){
      // Glints in the transom, objects silhouetted on a desk or shop counter.
      patch(f,a+w*.17,b-w*.20,y+h*.79,.068,.16,0xffefc6);
      for(let j=0;j<3;j++){
        const u=a+w*(.05+.27*j);
        patch(f,u,u+w*(.13+.13*rand()),y,.09+.36*rand(),.154,0x352134);
      }
    }
    if(!shop && !on && t>.66&&t<.8&&!compact){
      sweep(f,b-.89,b-.11,y,[[0,.09,ink],[.05,.61,0x665870],[.42,.61,0xaca1a4],[.49,.11,ink]]);
      for(let j=0;j<3;j++)patch(f,b-.82,b-.25,y+.12+j*.086,.037,.625,iron);
    }
    sweep(f,a-.07,b+.07,y,[[-.2,.02,ink],[-.11,.38,0x655371],[.01,.4,tin],[.06,.11,shade]]);
  }
  // West corner: a two-storey base, grouped Chicago windows with a narrow
  // central stack, a belt floor, paired arched lights and an iron escape.
  function loft(f:Face,a:number,b:number,widths:number[]){
    const k=(b-a)/widths.reduce((u,v)=>u+v,0);
    const edges=[a];widths.forEach(w=>edges.push(edges[edges.length-1]+k*w));
    for(let i=0;i<widths.length;i++){
      const l=edges[i],r=edges[i+1],x=(l+r)/2;
      room(f,l+.29,r-.29,.36,3.47,i!==1,true);
      for(let j=0;j<9;j++){
        const y=4.68+j*2.5;
        const lit=(j===3&&i<2)||(j===6&&i>=3&&i<=4)||rand()<.043;
        room(f,l+.31,r-.31,y,j===0?1.74:1.91,lit);
        if(j===1||j===7)patch(f,l+.18,r-.18,y-.41,.2,.16,shade);
      }
      const rad=(r-l)*.215;
      for(const u of [x-rad,x+rad]){
        room(f,u-rad+.12,u+rad-.12,27.6,2.09,rand()<.13);
        const paneX=(j:number)=>u+rad*Math.cos(j*Math.PI/16);
        const p=(j:number)=>f(paneX(j),29.64+rad*Math.sin(j*Math.PI/16),.12);
        for(let q=0;q<16;q++){
          quad(p(q),p(q+1),f(paneX(q+1),29.64,.12),f(paneX(q),29.64,.12),0x36314c,ink);
        }
        arch(f,u,29.64,rad,.39,.16,lime);
        patch(f,u-.09,u+.09,29.64,rad-.02,.41,tin);
      }
    }
    for(const x of edges){
      pier(f,x,.12,4.1,.71,.58,0x77556a,0xbb8577);
      for(let i=0;i<7;i++)patch(f,x-.24,x+.24,.42+.49*i,.06,.60,shade);
      pier(f,x,4.1,31.62,.46,.41,0x58415a,0x987478);
      for(const y of [6.85,26.9,31.3])sweep(f,x-.35,x+.35,y,[[-.5,.22,iron],[-.21,.56,lime],[0,.61,glint],[.06,.3,tin]]);
    }
    for(const y of [4.1,7,27])belt(f,a,b,y);
    cornice(f,a,b,32.8);
    for(let i=0;i<widths.length;i++){
      const l=edges[i]+.12,r=edges[i+1]-.12;
      if(i%3===1)continue;
      const paint=i<2?0x436166:0x9e3945;
      sweep(f,l,r,3.6,[[-.99,.23,ink],[-.88,1.69,paint],[-.64,1.72,paint],[-.1,.2,iron]]);
      patch(f,l,r,2.75,.045,1.73,amber);
    }
  }
  const west=front(-58.56,.015,-19.5);
  loft(west,-44.72,-19.51,[3.65,3.65,2.2,4.1,2.2,3.65,3.65]);
  loft(side(-19.48),-73,-58.62,[3,3.7,3.7,3]);
  // Stair stringers, alternate landings and stiles.
  for(let i=0;i<7;i++){
    const y=9.43+2.5*i,l=-39.4,r=-34.2;
    sweep(west,l,r,y,[[-.12,.24,ink],[-.10,1.46,ink],[.04,1.46,blue],[.05,.31,ink]]);
    patch(west,l,r,y+.81,.08,1.46,ink);
    for(let j=0;j<=14;j++){
      const u=l+(r-l)*j/14;
      patch(west,u-.027,u+.027,y,.85,1.46,ink);
    }
    for(const x of [l+.13,r-.13])quad(west(x,y-.88,.19),west(x,y-.76,.19),west(x,y,1.4),west(x,y,1.2),iron);
    if(i===6)break;
    const a=i%2?l+.48:r-.48,b=l+r-a;
    bar(west,a,y,b,y+2.5,1.16,.15,ink);bar(west,a,y+.72,b,y+3.22,1.21,.076,iron);
    if(!compact)for(let j=1;j<11;j++){
      const x=a+(b-a)*j/11,h=y+2.5*j/11;
      patch(west,x-.15,x+.15,h,.074,1.14,ink);
      if(j%2===0)patch(west,x-.026,x+.026,h,.72,1.19,iron);
    }
  }
  // East return: taller ribs, quieter bays. Keep the shader's painted glass
  // and vary the masses of the upper and lower table, not every other brick.
  for(const [f,a,b] of [[front(-56.66,.007,52),21.65,52.22],[side(18.77,-1),-85,-56.82]] as [Face,number,number][]){
    const count=Math.round((b-a)/1.9);
    for(let i=0;i<=count;i+=2){
      const x=a+i*(b-a)/count;
      pier(f,x,4.1,54,.37,.36,0x714053,0xbf7255);
      sweep(f,x-.32,x+.32,52.5,[[-1,.2,shade],[-.38,.63,0xb76553],[0,.66,glint],[.18,.22,lime]]);
    }
    for(const y of [4,9.24,49.56])belt(f,a,b,y);
    // Recessed loggias at the top and a repeating limestone apron under paired bays.
    for(let i=0;i<count-1;i+=2){
      const l=a+i*(b-a)/count,r=a+(i+2)*(b-a)/count,mid=(l+r)*.5;
      patch(f,l+.19,r-.19,49.78,3.94,.095,ink,0x533246);
      pier(f,mid,49.82,53.79,.18,.28,0x694151,glint);
      for(const h of [49.95,52.16,53.69])sweep(f,l+.18,r-.18,h,[[-.21,.1,ink],[-.08,.39,0x85505a],[.05,.41,glint],[.11,.12,ink]]);
      for(let j=3;j<=17;j+=3){
        const h=4.2+j*2.52;
        sweep(f,l+.14,r-.14,h,[[-.34,.016,ink],[-.22,.25,0x823945],[.04,.28,0xdb8356],[.14,.05,shade]]);
        patch(f,mid-.32,mid+.32,h-.3,.34,.32,0xae614f);
      }
    }
    cornice(f,a,b,55.4,true);
    for(let i=0;i<5;i++)room(f,a+i*(b-a)/5+.14,a+(i+1)*(b-a)/5-.14,.31,3.43,i!==2,true);
  }
  // The tower behind the corner has a very different scale. Broad bronze
  // outriggers make a break in the reflective curtain wall at mechanical levels.
  for(const [f,a,b] of [[front(-67.28,.016,-61.84),-84.25,-61.82],[side(-61.77),-91.42,-67.32]] as [Face,number,number][]){
    for(let j=0;j<=5;j++)pier(f,a+(b-a)*j/5,8,87,.28,.35,iron,blue);
    for(const y of [28.5,60.9,86.9]){
      sweep(f,a,b,y,[[-1.4,.01,ink],[-1.2,.56,iron],[.12,.56,glint],[.2,.1,iron]]);
      for(let i=0;i<3;i++)patch(f,a,b,y-1.04+i*.39,.065,.58,tin);
    }
  }
  // The 2014 survey predates the Textile Building's penthouse. The outer
  // arcade follows the entire Fifth Avenue parapet, including its two offsets.
  for(const [a,b,x,num] of [[-36.15,-12.25,19.94,4],[-12.25,29,20.03,7]]){
    const f=side(x,-1);
    cornice(f,a,b,42.7,true);
    for(let i=0;i<=num;i++){
      const u=a+i*(b-a)/num;
      pier(f,u,4.18,41.5,.47,.32,0xab614e,0xf4a769);
      sweep(f,u-.37,u+.37,40,[[-1,.3,shade],[-.25,.49,0xbe7761],[0,.51,amber],[.11,.11,lime]]);
    }
    for(const y of [4.25,9.22,37.04])belt(f,a,b,y);
  }
  // Barrel-vaulted penthouse with a real intrados, deep bronze ribs and glass.
  // The existing mechanical room rises behind the glazing at x=24.5.
  const loftFace=side(23.13,-1);
  const vaultCount=10, step=5.5;
  for(let j=0;j<vaultCount;j++){
    const z=-31+(j+.5)*step, r=step*.49, spring=48.32;
    const at=(i:number,x:number,R=r):Point=>[x,spring+R*Math.sin(i*Math.PI/20),z+R*Math.cos(i*Math.PI/20)];
    const col=j===2||j===7?0xe79659:0x684865;
    patch(loftFace,z-r,z+r,42.78,5.55,.012,iron,col);
    for(let i=0;i<20;i++){
      const a=at(i,23.12),b=at(i+1,23.12);
      const c=i<5?0x564462:i<9?0x8f6872:i<12?0xfab276:i<16?0xa96155:0x54334a;
      quad(a,at(i,43),at(i+1,43),b,c);
      quad([23.12,spring,a[2]],[23.12,spring,b[2]],b,a,col,0x98555a);
      if(!compact)for(const x of [27,36])quad(at(i,x,r+.04),at(i,x+.1,r+.04),at(i+1,x+.1,r+.04),at(i+1,x,r+.04),iron);
    }
    arch(loftFace,z,spring,r,.17,.19,amber);
    for(let k=-2;k<=2;k++){
      const u=z+k*r*.5;
      pier(loftFace,u,42.8,spring+r*Math.sqrt(1-k*k*.25),k%2===0?.145:.089,.14,iron,glint);
    }
    for(const h of [45.5,48.3])patch(loftFace,z-r,z+r,h,.133,.18,iron);
  }
  // Sloped rooftop service decks, vent cowls and the old cedar tanks.
  function ring(x:number,z:number,y:number,r:number,h:number,R:number,tones:number[]){
    const point=(k:number,d:number,t:number):Point=>[x+Math.cos(k*Math.PI/12)*d,t,z+Math.sin(k*Math.PI/12)*d];
    for(let i=0;i<24;i++){
      const light=(1-Math.cos((i+.5)*Math.PI/12))*.5;
      quad(point(i,r,y),point(i+1,r,y),point(i+1,R,y+h),point(i,R,y+h),tones[Math.floor(light*tones.length)]);
    }
  }
  function tank(x:number,z:number,y:number,r:number){
    const toe=y+1.68*r, hip=y+4.05*r;
    for(const sign of [-1,1]){
      const f=front(z+sign*r*.74);
      for(const dir of [-1,1]){
        const a=x+dir*r*.72;
        patch(f,a-.086,a+.086,y,toe-y,.01,ink);
        bar(f,a,y+.11,x-dir*r*.72,toe,0,.09,ink);
        bar(side(a),z-.74*r,y,z+.74*r,toe,0,.11,ink);
      }
      patch(f,x-r,x+r,toe-.27,.29,0,iron);
    }
    ring(x,z,toe,r,hip-toe,r,[0x352039,0x482840,0x673549,0x853e44,0xac5950]);
    for(let i=0;i<6;i++)ring(x,z,toe+.08+i*(hip-toe-.19)/5,r+.032,.075,r+.032,[ink,iron,shade]);
    ring(x,z,hip,r+.23,r*.77,.035,[ink,iron,shade,tin,glint]);
    ring(x,z,hip-.11,r+.23,.13,r+.23,[ink,ink,glint]);
    if(!compact){
      // Folded standing seams converge over the cedar staves at the vent.
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const at=(d:number,h:number,t:number):Point=>[x+d*Math.cos(a)-t*Math.sin(a),h,z+d*Math.sin(a)+t*Math.cos(a)];
        quad(at(r+.242,hip+.039,-.033),at(r+.242,hip+.039,.033),at(.064,hip+r*.77,.02),at(.064,hip+r*.77,-.02),i<4?glint:ink);
        quad(at(r+.012,toe,-.014),at(r+.012,toe,.014),at(r+.012,hip,.014),at(r+.012,hip,-.014),ink);
      }
      ring(x,z,hip+r*.667,.194,.364,.194,[iron,shade,glint]);
      ring(x,z,hip+r*.667+.364,.271,.137,.005,[iron,tin,glint]);
    }
    const f=front(z+r+.09);
    for(const d of [-.23,.23])patch(f,x+d-.04,x+d+.04,toe-.21,hip-toe+.56,0,ink);
    for(let h=toe;h<hip+.3;h+=.39)patch(f,x-.25,x+.25,h,.053,.02,iron);
  }
  tank(-38.65,-63,34.93,1.87);
  tank(41,-63,55.4,1.69);
  tank(-27,-86.6,22.37,1.38);
  for(const [x,z,y] of [[-27,-63,34.93],[-34,-64,34.93],[31,-62,55.4],[37,-65,55.4]]){
    const f=front(z);
    patch(f,x-1.45,x+1.45,y,1.57,0,iron);
    patch(side(x+1.45),z-1.65,z,y,1.57,0,shade);
    patch(side(x-1.45),z-1.65,z,y,1.57,0,glint);
    quad([x-1.45,y+1.57,z],[x+1.45,y+1.57,z],[x+1.45,y+1.57,z-1.65],[x-1.45,y+1.57,z-1.65],tin);
    for(let i=0;i<6;i++)patch(f,x-1.35,x+1.35,y+.21+.19*i,.073,.045,tin);
    ring(x,z-.87,y+1.57,.57,.24,.57,[ink,lime]);ring(x,z-.87,y+1.81,.57,0,0,[ink]);
  }
  // Street plinths join the dressed road (2014 building offsets vary by lot).
  for(const s of [-1,1]){
    for(let j=0;j<13;j++){
      const a=s*(14+j*2.6),b=a+s*2.6;
      quad([a,.18,-50.25],[b,.18,-50.25],[b,.18,-60],[a,.18,-60],0x393349,j%3===1?0x6f525b:0x584257);
      quad([a,.19,-50.25],[a+s*.043,.19,-50.25],[a+s*.043,.19,-60],[a,.19,-60],iron);
      patch(front(-50.24),a,b,.015,.16,0,tin);
    }
  }
  // Empire State, OTI BIN 1015862. Trace the measured setback edges; avoid
  // wrapping a new box around the tower. Widths step IN at each terrace.
  function parapet(f:Face,a:number,b:number,y:number,hot:boolean){
    sweep(f,a,b,y,[[-1.22,.04,0x744960],[-.76,.53,0x593951],[-.17,.62,hot?0xffdf99:0xea9274],
      [.09,.6,hot?0xffedb5:glint],[.22,-.75,0x966378]]);
  }
  for(const [x0,x1,z,h] of [[-110.8,-21,-260.86,17.7],[-91.1,-75.9,-263.98,66.8],[-56.24,-41.04,-263.99,66.8],
    [-85.94,-46.41,-267.08,186.5],[-84.4,-47.75,-268.54,209.4],[-81.68,-50.38,-271.46,220.8],[-80.84,-51.34,-272.25,225.9]]){
    parapet(front(z),x0,x1,h,h>170);
    parapet(side(x1),h>180?z-21:z-7,z,h,h>170);
  }
  for(const [z,a,b,low,high,count] of [[-267.04,-85.94,-46.41,184.9,186.5,14],[-268.48,-84.41,-73.5,186.5,209.4,4],
    [-268.5,-58.96,-47.75,186.5,209.4,4],[-271.4,-81.65,-50.43,209.4,220.8,12],[-272.18,-80.8,-51.4,220.8,225.9,12]]){
    for(let i=0;i<=count;i++){
      const x=a+(b-a)*i/count, f=front(z);
      patch(f,x-.32,x+.32,low,high-low,.34,0xf19749,0xffefb9);
      patch(f,x+.32,x+.64,low,high-low,.26,0x814861,0xc7846d);
    }
  }
  for(const [y,r] of [[226,11.4],[233.5,7.65],[235.3,6.9],[259.1,4.36],[264,4.2],[267.4,2.47],[293.4,1.45],[304.2,.92]]){
    ring(-66.12,-281.6,y-.65,r,.65,r,[0x8f596d,0xbc787b,0xffdd94]);ring(-66.12,-281.6,y,r,.25,r-.37,[0xffe9be]);
  }
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,rx=Math.cos(a),rz=Math.sin(a);
    const fin=(y:number,r:number,w:number):Point=>[-66.12+r*rx-w*rz,y,-281.6+r*rz+w*rx];
    const profile=[[235.3,6.57],[244,5.41],[259,3.51],[263.7,3.41]];
    for(let k=1;k<profile.length;k++){
      const [h,r]=profile[k-1],[t,R]=profile[k];
      quad(fin(h,r,-.32),fin(h,r,.32),fin(t,R,.23),fin(t,R,-.23),0xffbd6c,0xffefcd);
    }
  }
  ring(-66.12,-281.6,309.75,.58,.93,.4,[0xff523d]);
  // Hazy, irregular roofline at the optical end of the avenue, below the
  // landmark. Stops the geometry ending in a straight line against the sky.
  for(let i=0;i<6;i++){
    const x=-24+i*8,h=9+rand()*14;
    const f=front(-424+rand()*4);
    patch(f,x,x+9,0,h,0,0xa4586e,0xdf836a);
    patch(f,x+1,x+7,h,rand()*2,0,0xd58179);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('color',new THREE.Uint8BufferAttribute(colours,3,true));g.setIndex(indices);g.computeBoundingSphere();
  const mat=new THREE.ShaderMaterial({uniforms:{opacity},side:THREE.DoubleSide,
    vertexShader:`attribute vec3 color;varying vec3 pigment,at;varying float depth;
      void main(){vec4 v=modelViewMatrix*vec4(position,1.);at=position;depth=-v.z;
      pigment=pow(color,vec3(2.2));gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform float opacity;varying vec3 pigment,at;varying float depth;
      void main(){vec3 col=pigment;
      float shadow=1.-smoothstep(.0,.55,at.y+at.x*.44+at.z*.18-1.4);
      float plane=1.-smoothstep(.0,.28,at.y+at.x*.7+at.z*.16-4.8);
      float glow=smoothstep(.39,.75,col.r);
      col*=mix(vec3(1.),vec3(.43,.49,.75),(.55*shadow+.45*plane)*(1.-glow));
      float mist=smoothstep(17.,140.,depth)*(1.-smoothstep(300.,400.,depth));
      col=mix(col,vec3(.138,.055,.151),mist*.46*(1.-glow));
      gl_FragColor=vec4(col,opacity);}`});
  const mesh=new THREE.Mesh(g,mat);mesh.name='Fifth | carved stone, ironwork and rooftop silhouettes';mesh.raycast=()=>{};
  return mesh;
}
