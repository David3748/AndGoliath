import type { Ctx, Neighbors } from '../../api';
import {signLetter} from './industry';
import {sepiaTile} from './cellar';
import { R,L,P,poly } from '../../pix';

export function paintTile(g:Ctx,k:string,x:number,y:number,t:number,n:Neighbors){
 const v=n.variant&3, r=(a:number,b:number,w:number,h:number,i:number)=>R(g,x+a,y+b,w,h,i),p=(a:number,b:number,i:number)=>P(g,x+a,y+b,i);
 if(k.startsWith('sep')){sepiaTile(g,k,x,y,t,n);return}
 if(k==='fakeplain'){paintTile(g,'foundry',x,y,t,{...n,u:true,d:true,l:true,r:true});return}
 if(k==='fakebrick'){
  // Only paint: the foundry's brick, matched course for course, with one hairline crack and a dark seam.
  paintTile(g,'foundry',x,y,t,{...n,u:true,d:true,l:true,r:true});L(g,x+9,y,x+7,y+5,24);L(g,x+7,y+5,x+10,y+10,24);L(g,x+10,y+10,x+8,y+16,24);p(8,6,1);p(9,11,1);return
 }
 if(k==='bitt'){
  // A cast-iron double bitt bolted to a pile cap, a mooring line in a figure-eight round its posts.
  r(0,12,16,4,19);r(0,12,16,1,17);r(1,13,14,1,20);for(const a of [2,12])p(a,14,16);
  for(const a of [2,10]){r(a,3,4,9,13);r(a,3,1,9,16);r(a+3,3,1,9,12);r(a-1,1,6,2,14);r(a-1,1,6,1,17);r(a,0,4,1,13)}
  L(g,x+3,y+5,x+12,y+9,32,2);L(g,x+12,y+5,x+3,y+9,33,2);r(5,6,6,2,30);p(7,6,33);L(g,x+14,y+9,x+16,y+12,32);return
 }
 if(k==='cabin'){
  // The gantry's signal cabin: board-and-batten in harbor green, a tin roof lit from the left.
  r(0,0,16,16,21);for(let a=1;a<16;a+=5){r(a,0,1,16,20);r(a+1,0,1,16,22)}r(15,0,1,16,19);
  if(!n.u){r(-1,0,18,3,17);r(-1,0,18,1,18);r(-1,3,18,1,13);for(let a=1;a<16;a+=4)r(a,0,1,3,16)}
  if(!n.d){r(0,14,16,2,19)}return
 }
 if(k==='shutter'){
  // A louvred shutter gone soft with salt: warm light leaks through its cracked slats, and it hums.
  r(0,0,16,16,20);r(1,1,14,14,21);for(let j=2;j<15;j+=3){r(2,j,12,1,22);r(2,j+1,12,1,19)}
  const on=Math.sin(t*2.3+y)>-.3;L(g,x+6,y+2,x+9,y+8,on?33:32);L(g,x+9,y+8,x+7,y+14,on?32:30);p(4,5+(y&3),on?33:30);p(12,10,on?10:32);r(0,0,1,16,23);return
 }
 if(k==='quay'||k==='foundry'){
  const brick=k==='foundry';r(0,0,16,16,brick?24:13);
  for(let j=0;j<4;j++){const yy=j*4,stagger=j%2?7:0;
   r(0,yy+1,16,3,brick?[25,30,25,24][(v+j)%4]:[14,13,14,14][(v+j)%4]);
   if(!brick)r(stagger+1,yy+1,6-(j%2),1,15);
   r(stagger,yy,1,4,brick?24:13);if(brick){r((stagger+9)%16,yy,1,4,24);p((v*5+j)%16,yy+1,31)}
  }
  if(!n.u){r(0,0,16,1,1);r(0,1,16,2,brick?31:17);r(0,3,16,1,brick?24:15);r(v*4,1,1,2,brick?30:14);r(1,4,14,1,brick?24:13)}
  // The sugar house's tall arched windows, most lit for the night shift, mullions dark against the glow.
  if(brick&&n.u&&n.d&&n.l&&n.r&&Math.floor(x/16)%3===1){const lit=v!==3;r(4,0,8,16,24);r(5,3,6,13,lit?33:13);r(6,2,4,1,lit?33:13);r(5,3,1,1,24);r(10,3,1,1,24);
   if(lit){r(5,9,6,7,32);r(6,4,2,4,10)}r(7,2,1,14,30);r(5,8,6,1,30);r(3,15,10,1,31);r(4,0,1,16,31)}
  if(!n.l)r(0,1,1,15,brick?30:15);if(!n.r)r(15,1,1,15,brick?24:12);return;
 }
 if(k==='gate'){for(let j=1;j<16;j+=4){r(j,1,2,15,12);r(j,2,1,14,15);if(!n.u){r(j-1,1,4,2,30);r(j,0,2,2,32)}}r(0,5,16,2,13);r(0,5,16,1,16);L(g,x+2,y+8,x+7,y+13,14);L(g,x+7,y+13,x+12,y+8,14);return}
 if(k==='shack'){r(0,0,16,2,12);r(0,1,16,2,23);r(0,3,16,4,21);for(const a of [0,5,10,15])r(a,2,1,4,16);r(0,7,16,1,19);return}
 if(k==='potfloat'){r(0,0,16,1,18);r(0,1,16,2,30);r(0,3,16,12,19);for(let a=-3;a<15;a+=4){L(g,x+Math.max(0,a),y+5,x+Math.min(15,a+5),y+10,21);L(g,x+Math.min(15,a+5),y+5,x+Math.max(0,a),y+10,22)}r(0,12,16,1,15);r(1,4,1,9,16);return}
 if(k==='dormer'){r(0,0,16,1,12);r(0,1,16,2,17);r(0,3,16,2,21);r(2,5,12,2,20);r(2,7,11,3,19);r(4+v,10,7,1,21);return}
 if(k==='loose'){r(0,0,16,1,24);r(0,1,16,2,32);r(0,3,16,2,30);r(1,5,14,2,24);r(12,0,2,4,13);r(4,1,1,2,30);r(5,3,1,2,24);r(6,5,1,2,1);return}
 if(k==='cornice'){r(0,0,16,2,12);r(0,2,16,2,18);r(0,4,16,1,31);r(0,5,16,3,24);for(const a of [1,9]){r(a,5,4,2,32);r(a,7,3,2,30)}r(0,9,16,1,30);if(!n.l)r(0,0,1,4,10);return}
 if(k==='marble'){r(0,0,16,16,14);for(let j=0;j<3;j++){r(0,j*5+1,16,4,18);r(0,j*5,16,1,11);r(9-v*2,j*5+1,4,1,17);r(1+v,j*5+2,2,1,17)}if(!n.r)r(15,0,1,16,15);return}
 if(k==='canvas'){r(0,0,16,6,1);for(let j=0;j<4;j++){r(j*4,1,4,3,j%2?17:22);r(j*4,4,4,2,j%2?16:21);r(j*4+1,6,3,2,j%2?15:20)}return}
 if(k==='pier'||k==='deck'){
  r(0,0,16,1,1);r(0,1,16,2,k==='deck'?33:32);r(0,3,16,3,30);r(0,6,16,2,k==='deck'?10:24);r(0,8,16,1,1);r(3+v*2,1,1,2,30);r(1,4,6,1,31);p(14,3,1);
  if(k==='pier'){r(2,8,4,8,19);r(2,9,1,7,30);r(2,10,4,2,21);r(11,8,2,8,20);L(g,x+5,y+15,x+11,y+9,30,2)}return
 }
 if(k==='yard'||k==='basket'){r(0,0,16,1,1);r(0,1,16,2,32);r(0,3,16,1,30);r(2+v*2,0,2,4,18);if(k==='basket'){r(0,4,16,3,30);for(let i=0;i<16;i+=5)r(i,3,1,5,24)}else{r(0,4,16,1,17);r(3,5,6,1,16);r(10,5,4,2,15)}return}
 if(k==='shroud'){for(let i=0;i<3;i++)r(2+i*5,0,1,16,30);for(let j=2;j<16;j+=4)r(2,j,11,1,16);return}
 if(k.startsWith('neon')){const on=!k.endsWith('_off');if(!n.l)signLetter(g,k.charAt(4),x,y+3,on);if(on){r(0,0,16,1,1);r(0,1,16,2,39);r(0,3,16,1,24)}else{r(1,2,3,1,25);r(12,2,3,1,25)}return}
 if(k==='iron'){r(0,0,16,1,1);r(0,1,16,2,17);r(0,3,16,1,13);r(1,4,2,2,14);r(12,4,2,2,14);return}
 if(k==='taxi'){
  const left=n.l?0:2,right=n.r?16:10;r(left,0,right-left,1,24);r(left,1,right-left,2,33);r(left,3,right-left,2,32);r(left+1,5,2,10,13);r(left+1,5,1,10,17);
  if(!n.l){r(1,9,8,5,30);r(2,9,7,2,32);r(0,14,16,6,18);r(0,14,16,2,11);r(2,20,14,4,14);r(4,24,12,3,12);r(0,26,5,1,17)}else if(!n.r){poly(g,14,[x+1,y+5,x+5,y+5,x+11,y+14,x+1,y+14]);L(g,x+5,y+5,x+11,y+14,18);r(2,11,4,3,19);r(0,14,16,2,11);poly(g,18,[x,y+16,x+16,y+16,x+14,y+20,x,y+20]);poly(g,14,[x,y+20,x+14,y+20,x+8,y+25,x,y+25]);r(0,25,7,2,12);r(7,26,8,1,17)}else{r(0,14,16,2,11);r(0,16,16,4,18);r(0,20,16,4,14);r(0,24,16,3,12);r(4,10,8,4,30);r(4,10,8,1,32);r(6,16,4,1,27);r(5,17,2,2,27);r(9,17,2,2,27);r(6,19,4,1,27)}return
 }
 if(k==='~'||k==='water'||k==='water_top'||k==='water_surface'||k==='waterTop'||k==='w'||k==='water_body'||k==='waterBody'){
  // Harbor water that reads as deadly at a glance: the surface sits 4 px below the quay, a bright lapping
  // line with foam against the stone, a deep cold body, and broken streaks of the lit windows.
  const deep=['w','water','water_body','waterBody'].includes(k);
  if(!deep){
   for(let i=0;i<16;i++){const w=Math.round(Math.sin((x+i)*.3+t*2.4)*.8);
    r(i,5+w,1,11-w,19);r(i,4+w,1,1,((x+i)+Math.floor(t*6))%11===0?41:18);r(i,5+w,1,1,21);if(((x+i)*7+Math.floor(t*3))%13<3)p(i,7,23);}
   for(let j=10;j<16;j++)for(let i=(j&1);i<16;i+=2)p(i,j,0);
   const s=Math.floor(t*3+v*2)%14;if(v!==3)r(s,8,2+v%2,1,v===0?10:33);
   if(!n.l){r(0,3,3,2,41);r(0,5,2,3,18);p(3,4,17)}if(!n.r){r(13,3,3,2,41);r(14,5,2,3,18);p(12,4,17)}
  }else{
   r(0,0,16,16,0);for(let j=0;j<8;j++)for(let i=(j&1);i<16;i+=2)p(i,j,19);
   const s=Math.floor(t*2+v*5)%22-4;if(s>=0&&s<14)r(s,4,3,1,20);const b=Math.floor((t*.6+v*.27)%1*16);p(3+v*3,15-b,21);
  }
  return
 }
 if(k==='bump'||k==='bump_used'){r(0,0,16,16,1);r(1,1,14,14,30);r(1,1,14,1,33);r(2,2,1,11,32);r(2,14,12,1,24);for(const a of [3,12])for(const b of [3,12])p(a,b,17);if(k==='bump'){r(5,4,6,2,10);r(9,5,2,3,10);r(7,8,3,2,10);p(7,11,10)}}
}
