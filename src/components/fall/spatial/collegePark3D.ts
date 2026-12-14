import * as THREE from 'three';
import type {CityKit,CitySpec,XYZ,Surface} from './types';

/** A campus quad, not a skyline: library steps, the long lawn, the glass Iribe terraces,
 * paths, trees and the bronze turtle all occupy the same ground as the little David. */
export function buildCollegePark(kit:CityKit):CitySpec{
  const brick='#8b544f',brickD='#613e48',stone='#bbb2ad',trim='#d5c7af',glass='#365367',grass='#455954';
  const box=(at:XYZ,size:XYZ,color:string,surface:Surface='brick',rotate?:XYZ)=>kit.box({at,size,color,surface,rotate});
  const panel=(at:XYZ,size:XYZ,color:string,surface:Surface='glass',rotate?:XYZ)=>kit.panel({at,size,color,surface,rotate});
  const cylinder=(at:XYZ,size:XYZ,color:string,surface:Surface='stone')=>kit.cylinder({at,size,color,surface});
  const orb=(at:XYZ,size:XYZ,color:string,surface:Surface='plaster')=>kit.orb?.({at,size,color,surface});
  const pi=Math.PI, gold='#ffbd4d', cream='#f6e9d0', blue='#37445e',iron='#312942',slate='#4b4657';
  let seed=603;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const gable=(at:XYZ,size:XYZ,color:string,surface:Surface='roof',rotate?:XYZ)=>kit.gable({at,size,color,surface,rotate});
  function column(x:number,z:number,y:number,h:number,d:number){
    cylinder([x,y+h*.5,z],[d,h,d],cream);
    for(const [f,k,b] of [[.025,1.47,.05],[.061,1.22,.021],[.93,1.12,.016],[.957,1.31,.032]]){
      cylinder([x,y+h*f,z],[d*k,h*b,d*k],trim);
    }
    box([x,y+.98*h,z],[d*1.49,h*.04,d*1.49],cream,'stone');
  }
  function clock(x:number,y:number,z:number,r:number){
    for(const [a,k,c] of [[0,1.23,iron],[.08,1.12,gold],[.15,1,cream]] as const)
      kit.cylinder({at:[x,y,z+a],size:[r*2*k,.16,r*2*k],color:c,surface:a===.15?'light':'metal',rotate:[pi/2,0,0]});
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      box([x+.82*r*Math.sin(a),y+.82*r*Math.cos(a),z+.25],[.09*r,.22*r,.06],iron,'flat',[0,0,-a]);
    }
    for(const [a,h] of [[.88,.65],[-1.08,.83]])box([x-Math.sin(a)*h*r/2,y+Math.cos(a)*h*r/2,z+.29],[.11*r,h*r,.09],iron,'flat',[0,0,a]);
  }
  function lantern(x:number,y:number,z:number,r:number,spire=false){
    for(const [f,w,h,c] of [[.43,1.67,.9,cream],[.92,1.88,.13,trim],[1.54,1.13,1.16,blue],[2.12,1.41,.16,cream]] as const)
      box([x,y+f*r,z],[w*r,h*r,w*r],c,'stone');
    clock(x,y+.44*r,z+.84*r,.29*r);
    for(const a of [-1,1])for(const b of [-1,1])column(x+a*.55*r,z+b*.55*r,y+.96*r,1.12*r,.145*r);
    for(const side of [-1,1]){
      panel([x,y+1.51*r,z+side*.576*r],[.65*r,.87*r,1],gold,'light',side<0?[0,pi,0]:undefined);
      for(let j=0;j<5;j++)box([x,y+(1.21+.15*j)*r,z+side*.6*r],[.68*r,.06*r,.08*r],iron,'metal');
    }
    cylinder([x,y+r*2.39,z],[1.15*r,.48*r,1.15*r],cream);
    if(spire)kit.cone({at:[x,y+4.49*r,z],size:[1.22*r,3.8*r,1.22*r],color:cream,surface:'stone'});
    else orb([x,y+2.57*r,z],[1.42*r,1.24*r,1.42*r],'#427f7a','metal');
    const tip=y+(spire?6.34:3.13)*r;
    cylinder([x,tip+.37*r,z],[.06*r,.86*r,.06*r],iron,'metal');
    orb([x,tip+.6*r,z],[.21*r,.21*r,.21*r],gold,'light');
  }
  // The mall's grade and paths, with no buildings in the falling corridor.
  box([0,-.4,-90],[800,.8,600],'#424d48','flat');
  box([0,.04,-18],[48,.08,104],grass,'plaster');
  for(const x of [-8,8])box([x,.105,-18],[3.6,.12,105],'#bd9780','stone');
  for(const z of [-47,-3]){
    const d=z===-47?22:40;
    box([0,.215,z],[11,.34,d+1],trim,'stone');
    box([0,.39,z],[10,.1,d],'#396774','water');
    for(const x of [-5.3,5.3])box([x,.52,z],[.56,.24,d+1],stone,'stone');
    for(let j=0;j<d/4-1;j++){
      const t=z-d*.5+4+j*4,h=1.6+Math.sin((j+1)*pi/5)*.63;
      kit.cone({at:[0,.46+h/2,t],size:[.24,h,.24],color:'#e6e7ed',surface:'light'});
      orb([0,.44+h,t],[.16,.24,.16],'#fff1dd','light');
      for(const a of [-1,1])for(let i=1;i<8;i++){
        const k=i/8;
        orb([a*k*1.14,.43+h*(1-k*k),t],[.093,.17,.083],'#cde9ed','light');
      }
      orb([0,.46,t],[1.29,.03,1.07],'#98cbce','water');
    }
  }
  for(const s of [-1,1])for(const z of [-52,-8,12]){
    box([s*17,.111,z],[19,.04,1.72],'#ae9786','stone',[0,s*.44,0]);
  }
  for(const x of [-26.5,26.5])box([x,.1,-18],[4,.12,108],'#a59791','stone');
  for(const z of [-63,-29,23])box([0,.14,z],[118,.14,4.5],'#aea19b','stone');
  // Low hedges separate the central lawn from the paths, with breaks at the crossings.
  for(const x of [-23.5,23.5])for(const [z,l] of [[-47,24],[-4,42],[35,17]])box([x,.5,z],[1,.9,l],'#2e4546','plaster');

  // McKeldin's east elevation, from Tomf688's 2006 front view. A single long
  // slate hip, white string course, paired outer columns, round oculus and
  // three arched entries. The steeple belongs to the chapel, not the library.
  const libW=84;
  box([0,11.54,-89],[libW,23.08,26],brick);
  box([0,3.23,-75.82],[libW+.31,6.46,.57],stone,'stone');
  box([0,10.82,-75.28],[14.8,16.92,1.54],brickD);
  box([0,4.5,-72.64],[16.65,4.46,5.11],trim,'stone');
  for(let j=0;j<6;j++){
    box([0,2.7+.675*j,-70.06],[16.68,.039,.06],'#94796b','stone');
    for(let i=-5;i<=5;i++)box([i*1.4+(j%2)*.69,3.04+.675*j,-70.05],[.031,.646,.049],'#987769','stone');
  }
  for(const [y,h,d,c] of [[6.52,.38,.87,trim],[16.55,.28,1.02,cream],[17.3,1.32,.81,trim],[18.04,.32,1.42,cream],[22.94,.48,.84,cream]] as const)
    box([0,y,-75.85],[libW+.61,h,d],c,'stone');
  for(let i=-62;i<=62;i++)box([i*.666,18.31,-75.62],[.25,.31,.56],cream,'stone');
  // Four sloping planes, with the ridge pulled back from both ends.
  const a:XYZ=[-42.8,23.16,-75.25],b:XYZ=[42.8,23.16,-75.25],c:XYZ=[42.8,23.16,-102.75],d:XYZ=[-42.8,23.16,-102.75];
  const l:XYZ=[-35.6,27.43,-89],r:XYZ=[35.6,27.43,-89];
  const hip=new THREE.BufferGeometry();
  hip.setAttribute('position',new THREE.Float32BufferAttribute([a,b,r,a,r,l,b,c,r,c,d,l,c,l,r,d,a,l].flat(),3));
  hip.computeVertexNormals();kit.add(new THREE.Mesh(hip,kit.material('roof','#686378')));
  box([0,27.48,-89],[71.6,.24,.47],stone,'stone');
  for(const x of [-26,-17,9,22,28])box([x,27.81,-89],[1.21,1.12,1.34],slate,'metal');
  function sash(x:number,y:number,z:number,w:number,h:number,lit:boolean){
    box([x,y,z],[w+.31,h+.3,.26],trim,'stone');
    panel([x,y,z+.14],[w,h,1],lit?'#ffd18c':glass,lit?'light':'glass');
    box([x,y-h/2-.17,z+.09],[w+.48,.16,.52],cream,'stone');
    for(let i=-1;i<=1;i++)box([x+i*w/4,y,z+.18],[.041,h,.055],trim,'stone');
    for(let i=-2;i<=2;i++)box([x,y+i*h/6,z+.18],[w,.047,.055],trim,'stone');
  }
  for(const s of [-1,1]){
    for(let col=0;col<9;col++)for(let j=0;j<3;j++){
      const x=s*(10.12+col*3.61);
      sash(x,[8.92,14.51,20.21][j],-75.87,1.36,j===2?2.19:2.91,rnd()<.19||(j===1&&col<3));
    }
    for(let z=-99;z<-76;z+=3.71)for(let j=0;j<3;j++){
      panel([s*42.07,[8.92,14.51,20.21][j],z],[1.44,2.6,1],glass,'glass',[0,s*pi/2,0]);
    }
    column(s*39.84,-75,6.47,10.01,.95);
    for(let j=0;j<7;j++)box([s*(13.97+j*3.96),3.35,-75.47],[1.61,1.94,.21],blue,'glass');
  }
  for(const x of [-3.84,0,3.84]){
    // Arched heads and bronze double doors at the walk-in level.
    kit.cylinder({at:[x,4.89,-69.94],size:[2.04,.16,2.04],surface:'glass',color:blue,rotate:[pi/2,0,0]});
    box([x,3.75,-69.91],[2.04,2.38,.19],blue,'glass');
    for(let i=0;i<11;i++){
      const a=(i+.5)*pi/11;
      box([x+1.15*Math.cos(a),4.89+1.15*Math.sin(a),-69.89],[.32,.28,.34],i===5?cream:stone,'stone',[0,0,a+pi/2]);
    }
    for(const u of [-1,0,1])box([x+u,3.81,-69.79],[.081,2.37,.085],iron,'metal');
    box([x,4.83,-69.77],[2.16,.14,.12],iron,'metal');
    for(const y of [9,14.4])sash(x,y,-74.39,1.63,3.12,x!==0||y<10);
  }
  for(const x of [-7.42,-5.8,-1.93,1.93,5.8,7.42])column(x,-70.99,6.66,10.19,1);
  for(const [w,y,h,depth,col] of [[16.8,6.59,.35,5.23,cream],[16.58,16.84,.32,5.17,cream],[16.4,17.53,1.13,5.02,trim],[17.1,18.24,.37,5.55,cream]] as const)
    box([0,y,-72.4],[w,h,depth],col,'stone');
  gable([0,20.95,-72.65],[17.3,5.09,6.19],cream,'stone');
  gable([0,20.83,-69.53],[15.94,4.37,.18],'#c9b59b','stone');
  for(let i=-16;i<=16;i++)box([i*.498,18.01,-69.77],[.24,.18,.33],cream,'stone');
  for(const x of [-4.27,4.27])box([x,20.93,-69.46],[10.17,.37,.36],cream,'stone',[0,0,-Math.sign(x)*.53]);
  for(const [radius,depth,color] of [[1.09,-69.35,cream],[.84,-69.23,blue]] as const)
    kit.cylinder({at:[0,20.3,depth],size:[radius*2,.16,radius*2],surface:'stone',color,rotate:[pi/2,0,0]});
  for(let i=-1;i<=1;i++){
    box([i*.39,20.3,-69.11],[.056,1.54,.075],cream,'stone');
    box([0,20.3+i*.39,-69.11],[1.54,.056,.075],cream,'stone');
  }
  // Lettering cut into the frieze; no font download or texture atlas.
  const alphabet:Record<string,string>={
    M:'10001 11011 10101 10001 10001',C:'111 100 100 100 111',K:'101 101 110 101 101',
    E:'111 100 110 100 111',L:'100 100 100 100 111',D:'110 101 101 101 110',I:'1 1 1 1 1',
    N:'1001 1101 1011 1001 1001',B:'110 101 110 101 110',R:'110 101 110 101 101',
    A:'010 101 111 101 101',Y:'101 101 010 010 010',' ':'00',
  };
  let px=-3.74;
  for(const letter of 'MCKELDIN LIBRARY'){
    const rows=alphabet[letter].split(' ');
    rows.forEach((row,j)=>Array.from(row).forEach((bit,i)=>{
      if(bit==='1')box([px+i*.121,17.74-j*.118,-69.87],[.123,.12,.093],iron,'metal');
    }));
    px+=(rows[0].length+1)*.121;
  }
  // Terrace split round Testudo, railings and hedges.
  box([0,1.22,-71.9],[41,2.44,12.51],brick);
  box([0,2.5,-71.9],[41.6,.2,12.52],trim,'stone');
  for(const s of [-1,1]){
    for(let i=0;i<11;i++)box([s*12.56,.27+i*.115,-60.4-i*.54],[9.2,.3+i*.23,.64],i%2?stone:trim,'stone');
    for(const x of [7.65,17.51]){
      box([s*x,1.52,-64],[.76,3.04,5.1],brick);
      box([s*x,3.13,-64],[.9,.18,5.25],trim,'stone');
    }
    for(let i=0;i<8;i++)orb([s*(10+i*1.29),3.03,-70],[1.84,1.37,2.62],'#3c5936');
  }
  for(let i=0;i<10;i++)box([0,.26+i*.121,-64.96-i*.39],[6.73,.37+i*.242,.42],stone,'stone');

  // Lost-wax terrapin. Broad scalloped carapace, polished beak, splayed feet.
  for(const s of [-1,1]){
    for(const x of [7.63,17.54]){
      kit.cylinder({at:[s*x,2.54,-63.1],size:[.088,6.76,.088],color:iron,surface:'metal',rotate:[-1.17,0,0]});
      for(let n=0;n<6;n++)cylinder([s*x,.874+n*.455,-60.27-n*1.11],[.078,1.07,.078],iron,'metal');
    }
  }
  box([0,.55,-64.4],[2.6,1.1,1.85],'#8c837d','stone');box([0,1.17,-64.4],[2.85,.2,2.05],stone,'stone');
  const bronze='#776440',patina='#455142',buff='#c59243';
  const shell=new THREE.SphereGeometry(1,32,13,0,2*pi,0,pi*.56);
  shell.scale(.916,.618,1.015);shell.translate(0,1.53,-64.37);
  kit.add(new THREE.Mesh(shell,kit.material('metal',patina)));
  for(let j=0;j<22;j++){
    const a=j*pi/11,x=Math.sin(a),z=Math.cos(a);
    kit.orb?.({at:[.889*x,1.535+.032*Math.cos(a*4),-64.37+z],
      size:[.34,.138,.167],rotate:[0,a,.071],color:j%3?bronze:buff,surface:'metal'});
  }
  for(const side of [-1,1])for(const end of [-1,1]){
    kit.orb?.({at:[side*.687,1.41,-64.37+end*.672],size:[.613,.312,.33],rotate:[0,-end*side*.64,0],surface:'metal',color:patina});
    for(let k=-1;k<=1;k++)orb([side*.886+.086*k,1.329,-64.37+end*.849],[.085,.113,.19],bronze,'metal');
  }
  kit.orb?.({at:[0,1.576,-63.345],size:[.378,.353,.87],rotate:[-.42,0,0],color:bronze,surface:'metal'});
  orb([0,1.777,-63.074],[.454,.358,.49],bronze,'metal');
  orb([0,1.717,-62.889],[.379,.214,.267],buff,'metal');
  kit.cone({at:[0,1.42,-65.4],size:[.16,.65,.16],color:'#77714b',surface:'metal',rotate:[Math.PI/2,0,0]});
  for(const s of [-1,1])orb([s*.157,1.818,-62.917],[.089,.075,.071],'#191d1c','flat');
  for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++){
    const x=i*.447,z=j*.354;
    if(x*x+z*z>.66)continue;
    const y=1.53+.618*Math.sqrt(1-(x/.916)**2-(z/1.015)**2);
    kit.cylinder({at:[x,y-.02,-64.37+z],size:[.493,.139,.407],rotate:[z*.786,.246,-x*.88],color:j===0?'#a98146':bronze,surface:'metal'});
  }
  kit.box({at:[0,.705,-63.46],size:[.736,.422,.045],surface:'metal',color:patina,profile:'fillet'});
  for(let i=0;i<4;i++)box([0,.81-.069*i,-63.426],[i%3?.49:.331,.026,.026],buff,'metal');
  // Iribe: curved glass, continuous copper brows, recessed lobby and cantilever.
  const ix=53,iz=-48;
  box([ix+6,2.74,iz],[24,5.48,21],glass,'glass');
  for(let i=0;i<5;i++)for(const z of [iz-8,iz,iz+8])cylinder([ix-17+i*4,2.73,z],[.67,5.46,.67],'#b35d32','metal');
  const outline=(i:number):XYZ=>{
    if(i<7){const a=(7-i)*pi/14;return [ix-15-5*Math.sin(a),0,iz+7+5*Math.cos(a)];}
    return [ix-15+(i-7)*1.73,0,iz+12+1.2*Math.sin((i-7)*pi/20)];
  };
  for(let i=0;i<27;i++){
    const [x,,z]=outline(i),[u,,v]=outline(i+1),a=-Math.atan2(v-z,u-x),w=Math.hypot(v-z,u-x);
    const bay=(y:number,h:number,d:number,c:string,t:Surface,push=0)=>box([(x+u)/2+push*Math.sin(a),y,(z+v)/2+push*Math.cos(a)],[w+.05,h,d],c,t,[0,a,0]);
    bay(16.39,21.8,.26,glass,'glass');
    for(let j=0;j<6;j++){
      const y=5.5+3.62*j;
      bay(y,.34,1.38,'#d4733c','metal',.21);
      bay(y+.31,.36,.36,blue,'metal',.07);
      if((Math.floor(i/4)*3+j*7)%9<2)bay(y+2.1,2.13,.05,'#f5b371','light',.146);
    }
    box([x,16.4,z],[.14,21.8,.46],slate,'metal',[0,a,0]);
    bay(27.3,.37,1.5,'#ff9952','metal',.22);
  }
  box([ix+2,16.38,iz-2],[35,21.8,18],glass,'glass');
  box([ix-19.92,16.38,iz-2],[.23,21.8,18],glass,'glass');
  box([ix-.18,27.28,iz],[39.46,.28,22.7],slate,'roof');
  for(let j=0;j<=6;j++)box([ix-20,5.5+j*3.62,iz-2],[1.2,.34,18.4],'#e2763b','metal');
  for(let j=0;j<14;j++)box([ix-20,16.4,iz+6.79-j*1.35],[.44,21.8,.15],blue,'metal');
  box([ix+5,29.03,iz],[18,3.22,11],'#914129','metal');
  for(let i=0;i<26;i++)box([ix-4+i*.7,29.03,iz+5.55],[.19,3.3,.34],'#de7842','metal');

  // Georgian halls close both sides of the Mall. Vary the ridge, dormers and
  // projecting entrance; keep the far layers simple enough to read in haze.
  function hall(x:number,z:number,w:number,h:number,close:boolean){
    const c=rnd()>.4?brick:brickD;
    box([x,h*.5,z],[w,h,17],c);
    box([x,h,z],[w+.84,.47,17.8],cream,'stone');
    gable([x,h+1.83,z],[17.6,3.66,w+.63],slate,'roof',[0,pi/2,0]);
    for(const s of [-1,1])box([x+s*w*.38,h+3.37,z],[1.19,3.53,1.25],brick);
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){
      const u=x+(i-3)*w/8,y=2.51+j*h*.295,lit=rnd()<.18;
      panel([u,y,z+8.53],[1.34,2.12,1],lit?'#ffba74':glass,lit?'light':'glass');
      if(close)box([u,y-1.09,z+8.58],[1.72,.19,.28],trim,'stone');
    }
    if(!close)return;
    const s=-Math.sign(x);
    for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
      const y=2.51+j*h*.295;
      box([x+s*(w/2+.03),y,z+k*3],[.22,2.6,1.89],cream,'stone');
      panel([x+s*(w/2+.15),y,z+k*3],[1.43,2.21,1],glass,'glass',[0,s*pi/2,0]);
    }
    for(let i=-2;i<=2;i++){
      box([x+i*w/6,h+1.53,z+6.74],[1.73,1.92,2.21],trim,'stone');
      panel([x+i*w/6,h+1.49,z+7.88],[1.2,1.35,1],glass);
      gable([x+i*w/6,h+2.85,z+6.74],[2.12,.84,2.74],slate);
    }
  }
  for(const s of [-1,1]){
    for(const z of [11,-14,-43,-77])if(!(s>0&&z===-43))hall(s*49,z,28,13+rnd()*4,true);
    for(const z of [-65,-94,-121])for(let j=0;j<3;j++)hall(s*(89+j*37),z,29,13+rnd()*6,false);
  }
  for(let j=-6;j<=6;j++)hall(j*33,-157+rnd()*8,29,10+rnd()*13,false);
  for(let j=-11;j<=11;j++){
    const h=9+rnd()*15;
    box([j*26,h*.5,-203],[24,h,25],brickD);
    gable([j*26,h+2,-203],[26,4,26],slate);
  }
  // Memorial Chapel: stepped white steeple and lit clock.
  const cx=-48,cz=-112;
  box([cx,8.5,cz],[23,17,37],brick);
  gable([cx,19.4,cz],[24,4.8,38],brick,'brick');
  for(let j=0;j<4;j++)column(cx+(j-1.5)*3.63,-90,0,14,1.18);
  box([cx,14.55,-92],[13.53,1.21,6],cream,'stone');
  gable([cx,16.68,-92],[14,3.12,6.43],cream,'stone');
  for(const s of [-1,1])panel([cx+s*8.23,8,-93.4],[2.17,8,1],'#ffd296','light');
  lantern(cx,20,-104,4.4,true);

  const leaves=['#b33e2b','#cf5329','#ee852d','#cb8c36','#687632','#843536','#d04b2e'];
  function tree(x:number,z:number,h:number,near:boolean){
    const i=Math.floor(rnd()*leaves.length);
    cylinder([x,h*.37,z],[h*.065,h*.74,h*.065],'#50333b','plaster');
    for(let j=0;j<(near?8:3);j++){
      const a=j*2.39+rnd()*.3,d=h*(.15+.19*rnd()),w=h*(.43+.27*rnd());
      const u=x+Math.sin(a)*d,v=z+Math.cos(a)*d;
      if(near&&j<4)box([(x+u)/2,h*.49,(z+v)/2],[.25,h*.59,.26],'#603837','brick',[Math.cos(a)*.47,0,-Math.sin(a)*.47]);
      kit.box({at:[u,h*(.64+.33*rnd()),v],size:[w,w*(.86+.46*rnd()),w*.96],rotate:[.27,a,-.3],
        profile:'crown',surface:'plaster',color:leaves[(i+(j%3===0?1:0))%leaves.length]});
      if(near)orb([u+.95,h*.96,v-.54],[w*.61,w*.54,w*.49],leaves[i]);
    }
    orb([x,h*.99,z],[h*.63,h*.57,h*.56],leaves[i]);
    if(near)for(let j=0;j<11;j++){
      const a=j*2.399,d=h*(.28+rnd()*.16);
      const u=x+d*Math.cos(a),v=z+d*Math.sin(a),y=h*(.77+.34*rnd());
      kit.box({at:[u,y,v],size:[h*.344,h*.315,h*.31],rotate:[a,.42,a*.39],profile:'crown',surface:'plaster',color:leaves[i]});
      // Broken silhouettes, including a lit fringe of leaves on open air.
      for(let k=0;k<6;k++){
        const b=a+k*1.8;
        panel([u+h*.147*Math.cos(b),y+h*.14*Math.sin(b),v+h*.087],[h*.052,h*.034,1],
          k%2?'#f7ac4f':leaves[i],'plaster',[0,-.21,b]);
      }
    }
    orb([x+h*.15,.093,z],[1.17*h,.017,h*.77],'#373445','flat');
  }
  for(const s of [-1,1]){
    for(let j=0;j<9;j++)tree(s*(21.7+rnd()*2.35),27-j*11,7+rnd()*4.37,true);
    for(let i=0;i<26;i++)tree(s*(32+rnd()*82),-95-rnd()*49,8+rnd()*7,false);
    for(let i=0;i<15;i++)tree(s*(68+rnd()*67),-19-rnd()*47,7+rnd()*7,false);
  }
  for(let i=0;i<150;i++){
    const x=(i%2?1:-1)*(10+rnd()*14),z=24-rnd()*84;
    box([x,.132,z],[.19,.026,.35],leaves[i%7],'flat',[0,rnd()*pi,0]);
  }
  // Scale cues on the Mall. Walkers follow scroll, never a separate timer;
  // leave the library's central crossing free for the animated David.
  for(const [x,z,s] of [[-8,-46,1],[-9,-44,1],[8,-36,-1],[7,-42,1],[-8,-23,-1],[8,-15,1],[13,-62,0],[-18,-62,0]]){
    const travel:XYZ=[s===0?4:0,0,s*4.3];
    const coat=['#bc272e','#eba743','#623856','#272940'][Math.floor(rnd()*4)];
    const yaw=s===0?pi/2:s===1?0:pi;
    const form=(u:number,y:number,v:number,size:XYZ,color:string,lean=0)=>{
      kit.orb?.({at:[x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z+v*Math.cos(yaw)-u*Math.sin(yaw)],
        size,rotate:[lean,yaw,0],surface:'metal',color,travel});
    };
    form(0,1.676,.083,[.296,.347,.308],'#aa6450');
    form(0,1.749,.013,[.338,.294,.35],iron);
    form(0,1.185,.029,[.487,.824,.38],coat,.11);
    form(0,1.389,-.055,[.545,.32,.44],coat);
    form(0,1.135,-.219,[.421,.647,.271],blue,.158);
    form(0,1.023,-.337,[.307,.26,.108],iron);
    for(const d of [-1,1]){
      const stride=d*(x%2?.171:-.137);
      form(d*.117,.651,stride*.52,[.19,.579,.192],iron,-stride*2);
      form(d*.117,.321,stride,[.151,.524,.155],blue,.12);
      form(d*.117,.146,stride+.07,[.158,.139,.32],cream);
      form(d*.249,1.283,-stride*.46,[.162,.408,.184],coat,stride*2);
      form(d*.264,1.049,-stride*.94+.066,[.139,.36,.14],coat,.42);
    }
  }
  // Lamps and benches on the side paths; the horizontal walk is open.
  for(const x of [-29,29])for(let z=-59;z<=33;z+=18){
    cylinder([x,2.6,z],[.14,5.2,.14],'#252d38','metal');orb([x,5.35,z],[.58,.77,.58],'#d4bd8f','light');kit.cone({at:[x,5.88,z],size:[.9,.4,.9],color:'#2b3540',surface:'metal'});
    const pole=x*.61;
    cylinder([pole,2.13,z],[.123,4.26,.123],iron,'metal');
    for(const h of [.22,.91,3.97,4.22])cylinder([pole,h,z],[.31,.17,.31],iron,'metal');
    orb([pole,4.56,z],[.59,.76,.59],'#ffcf8f','light');
    if(z<0){
      const dx=-Math.sign(pole);
      box([pole+dx*.72,3.89,z],[1.66,.083,.083],iron,'metal');
      box([pole+dx*.84,2.72,z],[1.26,2.21,.046],'#ce182e','metal');
      for(const side of [-1,1]){
        box([pole+dx*.84+.38*side,2.79,z+.038],[.12,.86,.051],cream,'stone');
        box([pole+dx*.84+.19*side,2.91,z+.04],[.12,.67,.05],cream,'stone',[0,0,-side*.65]);
      }
      box([pole+dx*.84,1.89,z+.038],[1.25,.15,.04],gold,'metal');
    }
    const seat=x+Math.sign(x)*2;
    for(let i=0;i<5;i++)box([seat,.632,z+3.73+.132*i],[2.34,.071,.102],'#87523b','plaster');
    for(let i=0;i<4;i++)box([seat,.759+.14*i,z+4.29+.027*i],[2.34,.112,.072],'#704234','plaster');
    for(const d of [-.93,.93]){
      for(const t of [3.8,4.23])cylinder([seat+d,.359,z+t],[.095,.614,.095],iron,'metal');
      box([seat+d,.88,z+4.37],[.09,.93,.09],iron,'metal',[.171,0,0]);
      box([seat+d,.564,z+4],[.104,.102,.725],iron,'metal');
    }
  }
  return {name:'College Park',fall:[42,6],walk:{y:.32,z:-59,left:-22,right:22,stops:[{x:0,half:2.1}]},focus:[0,15,-76]};
}
