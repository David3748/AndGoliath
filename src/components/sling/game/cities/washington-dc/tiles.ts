import type { Ctx, Neighbors } from '../../api';
import {R,P,E,L,poly,hash} from '../../pix';

export function paintTile(g:Ctx,name:string,x:number,y:number,t:number,n:Neighbors){
 const r=(a:number,b:number,w:number,h:number,c:number)=>R(g,x+a,y+b,w,h,c);
 const dot=(a:number,b:number,c:number)=>P(g,x+a,y+b,c),v=n.variant%4,k=[3,11,6,13][v];
 switch(name){
 case 'shaftLight': case 'shaftDark': {
   // Silhouette, marble courses and tiny recesses follow the complete obelisk, behind the scaffold.
   // The collider is intentionally invisible: a tiled upper shaft would destroy its taper.
   // One key pixel also suppresses the engine's generic fallback tile.
   dot(name==='shaftLight'?15:0,15,name==='shaftLight'?42:16);break;
 }
 case 'water': case 'water_top': case 'waterSurface':case 'water_surface': case 'waterBody': case 'water_body':case 'waterbody': {
   // Deep, dark and moving, so it never reads as a floor: the surface sits 4 px below the bank, a bright
   // wavering line with glints, foam where it laps the stone, a cold body that darkens with depth and
   // slow bubbles. (David walked onto the old flat slate thinking it was ground.)
   const surface=name!=='water'&&!name.toLowerCase().includes('body');
   if(surface){
     for(let i=0;i<16;i++){const ph=(x+i)*.42+t*3.1,w=Math.round(Math.sin(ph)*1.1+Math.sin((x+i)*.13-t*1.7)*.7);
       r(i,5+w,1,11-w,12);r(i,4+w,1,1,(Math.floor(x/16)*16+i+Math.floor(t*7))%9===0?41:18);r(i,5+w,1,1,16);
       if(((x+i)+Math.floor(t*4))%5===0)dot(i,7+w,14);}
     for(let j=10;j<16;j++)for(let i=(j&1);i<16;i+=2)dot(i,j,0);
     if(!n.l){r(0,3,3,2,41);r(0,5,2,3,17);dot(3,4,18)} if(!n.r){r(13,3,3,2,41);r(14,5,2,3,17);dot(12,4,18)}
     const b=Math.floor((t*.9+v*.31)%1*12);if(v!==1)dot(4+v*3,14-b,b<2?18:15);
   }else{
     r(0,0,16,16,0);for(let j=0;j<8;j++)for(let i=(j&1);i<16;i+=2)dot(i,j,12);
     const s=Math.floor((t*.6+v*.27)%1*16);dot(3+v*3,15-s,15);dot(4+v*3,15-s,13);
     const a=(v*5+Math.floor(t*2.2))%22-4;if(a>=0&&a<14)r(a,3,3,1,13);
   }
   break;
 }
 case 'paddle':{
   // A cast-iron blade of the sump wheel: riveted plate, lit top edge, dark bracket underneath.
   r(0,0,16,1,1);r(0,1,16,2,15);r(0,1,16,1,42);r(0,3,16,2,13);r(0,5,16,1,1);dot(3,2,43);dot(12,2,43);
   if(!n.l){r(0,0,1,6,1);r(1,1,1,1,43)}if(!n.r){r(15,0,1,6,1)}if(n.r){r(14,5,4,4,13);r(15,5,2,4,14);r(14,9,4,1,1)}break;
 }
 case 'piston':{
   // A pump piston head on a polished rod that runs down into the sump.
   r(0,0,16,1,1);r(0,1,16,3,31);r(0,1,16,1,10);r(0,4,16,2,30);r(0,6,16,1,1);dot(2,2,11);dot(13,2,33);
   if(!n.l)r(0,0,1,7,1);if(!n.r)r(15,0,1,7,1);
   if(n.r){r(13,7,6,90,1);r(14,7,4,90,14);r(14,7,1,90,42);r(17,7,1,90,13);for(let j=14;j<96;j+=14)r(14,j,4,1,13)}break;
 }
 case 'surveyDeck':{
   r(0,0,16,7,1);r(0,0,16,1,10);r(0,1,16,2,32);r(0,3,16,1,30);r(0,4,16,1,14);r(0,5,16,1,15);
   r(k,1,1,2,30);r(k-1,5,2,1,43);if(!n.l){r(0,0,2,6,8);r(0,6,2,4,13)}if(!n.r){r(13,0,2,5,8);r(14,6,2,3,13)}break;
 }
 case 'ironLadder':{
   r(2,0,3,16,13);r(2,0,1,16,43);r(12,0,3,16,13);r(12,0,1,16,42);
   for(let j=2;j<16;j+=7){r(3,j,10,2,14);r(3,j,10,1,43)}break;
 }
 case 'cornice': case 'redCornice': case 'oneway': case 'ledge': {
   const z=name==='redCornice';r(0,0,16,1,z?9:11);r(0,1,16,2,z?8:43);r(0,3,16,1,z?31:15);
   r(0,4,16,2,z?25:14);r(0,6,16,1,13);r(k,1,1,2,z?26:42);
   for(let a=2;a<16;a+=7){r(a,4,3,2,z?27:42);r(a+1,6,2,2,z?24:13)}break;
 }
 case 'lawn':{
   r(0,0,16,16,19);if(!n.u){r(0,0,16,2,17);r(0,1,16,3,22);r(0,4,16,2,21);r(k,1,2,1,23);r(k-3,4,4,1,22);r(k-2,6,3,1,20)}
   r(k-1,10,3,1,20);dot(k+1,9,20);if(v===2){dot(2,12,21);r(0,13,3,1,20)}if(!n.l)r(0,3,1,13,20);break;
 }
 case 'bump':case 'bump_used':{
   const spent=name==='bump_used';r(0,0,16,16,13);r(1,1,14,13,spent?14:31);r(2,1,12,1,spent?42:10);r(1,2,1,10,spent?15:33);r(14,2,1,11,spent?13:30);for(const a of [3,12])for(const b of [3,11])dot(a,b,spent?15:32);
   if(!spent){r(6,4,4,1,11);r(9,5,1,2,10);r(7,7,2,1,10);dot(7,8,10);dot(7,10,10)}break;
 }
 case 'pumpWall':{
   r(0,0,16,16,12);r(0,8,16,1,13);r(k,0,1,8,13);r((k+7)%16,9,1,7,13);
   if(!v){r(3,10,5,1,14);r(4,11,2,1,14)}break;
 }
 case 'westStep':{
   r(0,0,16,16,15);r(0,1,16,3,43);r(0,0,16,1,10);r(0,4,16,3,42);r(0,7,16,1,14);r(0,8,16,1,18);r(0,9,16,2,42);r(0,11,16,1,14);r(0,12,16,1,43);r(0,13,16,2,15);r(0,15,16,1,13);
   r(k,1,1,2,42);r((k+6)%16,9,1,2,15);if(!n.l)r(0,1,1,2,11);break;
 }
 case 'castle':case 'bank':case 'marble':case 'solid':{
   const bank=name==='bank',red=name==='castle',base=bank?14:red?25:42,shadow=bank?13:red?24:15,light=bank?15:red?26:43;
   r(0,0,16,16,base);
   // Sparse long ashlar courses, rather than every block boxed with mortar.
   const seam=v%2?7:9;r(0,15,16,1,shadow);r(0,0,16,1,light);r(k,0,1,15,shadow);
   if(v===1||v===2){r(2,seam,4,1,light);r(0,seam+1,3,1,light)}else r(v,11,4,1,light);
   if(!n.u){r(0,0,16,1,red?9:10);r(0,1,16,2,red?27:43);r(0,3,16,1,red?32:18);r(0,4,16,2,shadow);r(k,1,1,2,base);r(0,6,16,1,light)}
   if(!n.l)r(0,n.u?0:6,1,n.u?16:10,light);if(!n.r)r(15,n.u?0:5,1,n.u?16:11,shadow);
   if(bank){r(1+(k%4),13,3+v,1,20);dot(k,11,20);if(!n.u){r(1,6,14,1,15);r(4,9,8,1,13);r(5,10,6,1,13);r(5,9,6,1,42)}}
   if(!n.d)r(0,15,16,1,13);break;
 }
 }
}

export function paintDecor(g:Ctx,name:string,x:number,y:number,t:number){
 const r=(a:number,b:number,w:number,h:number,c:number)=>R(g,x+a,y+b,w,h,c);
 if(name==='goal'){
   // A brass survey star in the lantern's parapet. Keep the skyline clear all the way to Freedom.
   for(const a of [-19,17]){r(a,-11,3,11,14);r(a,-10,1,10,43);r(a-1,-12,5,2,43);r(a,-13,3,1,10)}
   for(let j=0;j<16;j++){const b=-8+Math.round(Math.sin(Math.PI*j/15)*2);r(-17+j,b,1,2,j%4?23:17);r(2+j,b,1,2,j%4?23:17)}
   r(-3,-9,7,7,30);r(-2,-10,5,8,32);r(-2,-9,5,1,8);r(-1,-8,3,5,33);r(-2,-6,5,1,10);r(0,-8,1,5,11);if(Math.sin(t*3)>.6){r(2,-10,3,1,10);r(3,-11,1,3,11)}
 }else if(name==='flag'){
   r(1,-23,2,23,14);r(1,-24,1,23,43);r(0,-24,3,2,10);
   for(let i=0;i<13;i++){let dy=Math.round(Math.sin(i*.34-t*5)*Math.min(i/6,1));for(let j=0;j<7;j++)r(3+i,-22+j+dy,1,1,i<5&&j<4?14:j%2?43:27)}
 }else if(name==='hoist'){
   r(2,-146,3,143,14);r(2,-144,1,141,42);r(2,-146,62,3,15);r(2,-147,63,1,43);L(g,x+4,y-127,x+23,y-144,14);r(59,-144,1,139,15);E(g,x+59,y-144,4,4,13);E(g,x+59,y-144,2,2,42);
   r(3,-117,13,22,25);r(4,-116,11,18,26);r(6,-114,7,1,8);r(6,-111,2,2,43);r(10,-111,2,2,43);r(6,-106,6,1,43);r(6,-103,4,1,43);
 }else if(name==='flywheel'){
   const cy=y-24,cx=x+16;r(-106,-7,165,6,13);r(-106,-8,165,2,22);for(let i=-99;i<43;i+=27){r(i,-10,4,10,20);r(i,-9,4,1,23)}
   r(-6,-33,43,32,19);r(-6,-33,43,2,22);E(g,cx,cy,21,21,20);E(g,cx,cy,19,19,22);E(g,cx,cy,17,17,13);
   for(let i=0;i<6;i++){const ang=i*Math.PI/3+t*.45;L(g,cx,cy,cx+Math.cos(ang)*17,cy+Math.sin(ang)*17,21,2)}
   E(g,cx,cy,6,6,19);E(g,cx-1,cy-1,4,4,23);P(g,cx-2,cy-3,18);
   r(43,-38,9,36,30);r(43,-38,2,36,32);r(42,-13,11,4,31);r(37,-40,16,5,31);r(37,-41,15,2,32);r(36,-62,6,22,31);r(36,-62,2,22,32);
 }else if(name==='bigwheel'){
   // The sump wheel's rim and hub; its three blades are the moving platforms riding this circle.
   const cx=x,cy=y+5,rad=57;g.save();g.globalAlpha=.85;
   for(let i=0;i<220;i++){const a=i/220*Math.PI*2;R(g,cx+Math.cos(a)*rad-1,cy+Math.sin(a)*rad-1,3,3,1);}
   for(let i=0;i<220;i++){const a=i/220*Math.PI*2;R(g,cx+Math.cos(a)*rad,cy+Math.sin(a)*rad,2,2,a>Math.PI*1.1&&a<Math.PI*1.7?15:14);}
   for(let i=0;i<6;i++){const a=i*Math.PI/3+t*Math.PI*2/6;L(g,cx,cy,cx+Math.cos(a)*(rad-2),cy+Math.sin(a)*(rad-2),13,2);P(g,cx+Math.cos(a)*rad,cy+Math.sin(a)*rad,43)}
   g.restore();E(g,cx,cy,9,9,1);E(g,cx,cy,8,8,13);E(g,cx,cy,5,5,15);E(g,cx-1,cy-1,2,2,42);
 }else if(name==='skylight'){
   // Light from a street grate catches the humid pump-room air.
   g.save();g.globalAlpha=.1;for(let j=0;j<4;j++){const a=x+j*5;poly(g,23,[a,y,a+3,y,a+40,y+83,a+26,y+83])}g.restore();r(-2,-3,25,3,13);for(let j=0;j<5;j++)r(j*5,-3,2,2,42);
   for(let j=0;j<5;j++){const v=(t*(.06+j*.009)+j*.27)%1;r(4+j*3+v*26,5+v*63,1,1,j%2?16:22)}
 }else if(name==='dripping'){
   r(-22,-42,43,6,21);r(-22,-42,43,1,23);r(18,-40,6,16,21);r(18,-40,1,16,22);r(17,-27,8,3,19);const dy=(t*31)%66;r(20,-23+dy,1,3,23);r(21,-22+dy,1,1,42);
 }else if(name==='bench'){
   for(let a=0;a<29;a+=22){r(a,-13,2,14,19);r(a,-12,1,12,22);r(a-1,-1,4,1,13)}for(const b of [-14,-10,-5]){r(-2,b,30,3,30);r(-2,b,30,1,32);r(2,b+1,2,1,42);r(21,b+1,2,1,42)}
 }else if(name==='grant'){
   // Grant sits still on Cincinnati, looking west, a small patinated silhouette beyond the basin.
   const shape=(c:number,a:number[])=>poly(g,c,a.map((v,i)=>v+(i%2?y:x)));
   r(-6,-5,39,5,15);r(-4,-8,35,3,42);r(0,-22,27,14,42);r(1,-21,17,11,43);r(-3,-24,33,2,43);r(-2,-26,31,2,15);
   shape(20,[-2,-43,0,-46,1,-51,4,-47,9,-45,13,-44,22,-45,28,-43,29,-37,27,-33,27,-27,25,-27,24,-34,23,-37,20,-36,19,-31,16,-28,15,-29,17,-33,17,-36,10,-36,9,-31,7,-27,5,-27,6,-31,6,-37,4,-41,2,-42,0,-39,-4,-39,-5,-41]);
   L(g,x+28,y-42,x+32,y-32,20,2);P(g,x+1,y-45,23);R(g,x+7,y-45,5,1,22);
   shape(21,[11,-45,12,-51,15,-54,19,-53,20,-49,19,-45,18,-43,15,-42,14,-35,12,-35,13,-43]);r(14,-57,5,4,20);r(13,-58,7,1,21);r(15,-60,4,2,20);r(15,-56,2,1,23);L(g,x+14,y-51,x+11,y-48,22);L(g,x+11,y-48,x+4,y-44,20);
 }else if(name==='urn'){
   r(3,-9,9,7,42);r(2,-2,12,2,43);r(4,-10,7,2,10);poly(g,15,[x+1,y-16,x+14,y-16,x+11,y-11,x+9,y-10,x+6,y-10,x+3,y-12]);r(1,-17,13,2,43);r(3,-14,5,2,43);r(1,-17,12,1,10);r(6,-9,2,6,43);
 }else if(name==='flowers'){
   for(let j=0;j<20;j++){const a=j*2+Math.round(hash(j,2)*2),b=-4-Math.round(hash(j,13)*4);L(g,x+a,y-1,x+a+1,y+b,21);r(a+1,b,3,2,j%3?26:27);r(a+1,b,2,1,j%4?28:10)}
 }else if(name==='lamp'){
   g.save();g.globalAlpha=.09;E(g,x+7,y-20,10,9,9);g.globalAlpha=.16;E(g,x+7,y-20,6,5,10);g.restore();const phase=t*2.3+x; r(7+Math.cos(phase)*7,-20+Math.sin(phase*1.4)*4,1,1,18);
   r(6,-19,2,19,19);r(6,-17,1,15,22);r(4,-2,6,2,19);r(3,-24,8,2,13);r(4,-22,6,6,19);r(5,-21,4,4,9);r(5,-21,2,3,11);r(6,-26,2,2,14);r(6,-26,1,1,43);
 }else if(name==='chalk'){r(0,-1,12,1,42);r(8,-3,2,1,10);r(10,-2,2,1,10)}
 else if(name==='sluice'){r(0,-19,26,19,13);r(1,-20,24,1,43);r(2,-22,22,2,15);r(2,-17,22,16,12);for(let a=3;a<23;a+=4){r(a,-16,2,15,14);r(a,-16,1,15,15)}r(0,-1,26,1,42);r(8,-13,10,8,30);r(8,-13,10,1,32);r(11,-11,1,4,9);r(12,-11,2,1,9);r(13,-10,1,2,9);r(12,-9,2,1,9);r(12,-8,2,1,9);}
 else if(name==='blossom'){
   for(let j=0;j<6;j++){const u=(t*(.13+j*.012)+j*.237)%1;const a=Math.round(12+u*53+Math.sin(u*8+j)*7),b=Math.round(-111+u*111);r(a,b,2,1,27);r(a+1,b-1,1,1,29)}
 }
}
