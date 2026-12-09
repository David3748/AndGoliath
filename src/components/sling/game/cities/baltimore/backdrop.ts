import type {Ctx,Layer} from '../../api';
import {R,P,E,L,poly,hash} from '../../pix';
import {houses,stoops} from './map';
import {refinery} from './industry';
import {sunRoad,windowWeather,wharfDetails} from './atmosphere';
import {shack} from './crabshack';

// Ordered flecks, not translucent gradients: the whole frame shares one palette.
let plate:HTMLCanvasElement|undefined;
export function sky(g:Ctx){
 if(plate){g.drawImage(plate,0,0);return}
 const c=typeof document==='undefined'?null:document.createElement('canvas');if(c){c.width=320;c.height=180}
 const a=c?.getContext('2d')??g;
 const bands=[[0,12],[22,13],[42,14],[58,44],[72,6],[84,7],[96,8],[108,9],[122,10],[134,16],[139,15],[151,14],[166,13]];
 for(let i=0;i<bands.length;i++){const [y,col]=bands[i];R(a,0,y,320,(bands[i+1]?.[0]??180)-y,col);if(i&&i<9)for(let j=0;j<4;j++)for(let x=(3*j)%5;x<320;x+=5)if((x+2*j)%4<3-j/2)R(a,x,y-4+j,1+j%2,1,col)}
 for(let i=0;i<48;i++){const x=Math.floor(hash(i,7)*320),y=Math.floor(hash(2,i)*53);P(a,x,y,i%5?15:18)}
 for(const [x,y,w,h,col] of [[7,27,59,3,13],[49,30,42,2,13],[172,54,53,2,14],[222,56,69,2,14],[256,72,54,2,6],[10,79,40,2,6],[164,92,61,2,7]]){R(a,x,y,w,h,col);R(a,x+w/4,y-2,w/3,2,col)}
 // Broken banks of cloud follow the sunset, with a warm rim under the west-facing shoulders.
 for(const [x,y,w,col,edge] of [[-19,51,101,13,14],[167,38,75,13,14],[17,90,91,7,8],[183,84,62,6,7],[280,99,72,7,8]]){poly(a,col,[x,y+4,x+6,y+2,x+w*.19,y+2,x+w*.28,y-2,x+w*.39,y-2,x+w*.48,y-5,x+w*.56,y-5,x+w*.64,y-2,x+w*.75,y-2,x+w*.83,y+1,x+w*.94,y+1,x+w,y+4]);R(a,x+w*.15,y+4,w*.72,1,edge)}
 // Low copper sun glimpsed through the city. Two thin cloud stripes cut the disc.
 a.save();for(const [rx,ry,alpha] of [[40,29,.05],[30,23,.07],[23,18,.1],[15,13,.13]]){a.globalAlpha=alpha;E(a,251,101,rx,ry,10)}a.globalAlpha=.09;poly(a,11,[211,76,220,77,249,129,222,129]);poly(a,11,[227,74,229,73,258,128,246,129]);a.restore();
 E(a,251,101,10,10,10);R(a,240,97,24,1,8);R(a,241,103,22,2,9);
 if(c){plate=c;g.drawImage(c,0,0)}
}
function skyline(g:Ctx,cx:number,cy:number,t:number){
 const horizon=133-Math.round(cy),off=Math.round(cx);const r=(x:number,y:number,w:number,h:number,i:number)=>R(g,x-off,horizon+y,w,h,i);
 for(let k=Math.floor(off/520);k<=Math.floor((off+320)/520);k++){
 const origin=k*520;
 // Federal Hill across the basin: a grassy bluff, its tree line, and the flag on the hill's signal staff.
 {const h0=origin+222;poly(g,5,[h0-off,horizon,h0+14-off,horizon-30,h0+40-off,horizon-38,h0+82-off,horizon-36,h0+104-off,horizon-24,h0+120-off,horizon]);
 for(let j=0;j<9;j++){const tx=h0+18+j*9,ty=-37+Math.round(Math.abs(j-4)*.8);E(g,tx-off,horizon+ty,4,3,j%2?5:4);P(g,tx-2-off,horizon+ty-2,6)}
 R(g,h0+40-off,horizon-38,26,1,6);r(h0+62,-58,1,21,15);const fw=Math.round(Math.sin(t*3+k)*1);poly(g,27,[h0+63-off,horizon-58,h0+71-off,horizon-57+fw,h0+70-off,horizon-53+fw,h0+63-off,horizon-54]);R(g,h0+64-off,horizon-56,3,1,29)}
 for(let i=0;i<42;i++){const x=i*13+origin,ht=10+Math.round(hash(i,1)*20);r(x,-ht,15,ht,6);r(x+1,-ht-2,10,2,6);for(let j=2;j<ht-2;j+=5)if((i+j)%3!==1)r(x+3,-j,6,1,7)}
 // Bromo Seltzer Tower: clock stage, four corner pinnacles and pyramidal crown.
 const b=origin+49;r(b,-49,16,49,5);r(b-2,-52,20,3,6);r(b,-65,16,14,6);r(b-1,-66,18,2,7);for(const a of [0,13])r(b+a,-70,3,5,6);poly(g,6,[b+1-off,horizon-66,b+8-off,horizon-76,b+15-off,horizon-66]);E(g,b+7-off,horizon-59,4,4,8);r(b+7,-62,1,4,5);r(b+7,-59,3,1,5);for(let j=0;j<4;j++)r(b+2+j*3,-48,1,22,6);
 const w=origin+185;r(w,-57,26,57,14);poly(g,15,[w-off,horizon-57,w+11-off,horizon-62,w+26-off,horizon-57]);r(w+1,-57,10,57,15);for(let j=0;j<16;j++)r(w,-54+3*j,26,1,14);
 const a=origin+311;r(a,-25,47,25,5);poly(g,16,[a-4-off,horizon-25,a+18-off,horizon-47,a+41-off,horizon-25]);poly(g,15,[a+18-off,horizon-47,a+28-off,horizon-25,a+41-off,horizon-25]);L(g,a-4-off,horizon-25,a+18-off,horizon-47,17);
 for(let i=0;i<4;i++){const x=origin+415+i*9;r(x,-41,4,25,6);r(x-1,-42,6,2,7)}r(origin+398,-18,72,18,6);
 }
 // Sea mist conceals the bases of distant buildings, never the actual collision geometry.
 g.save();g.globalAlpha=.13;R(g,0,horizon-8,320,9,8);g.globalAlpha=.11;R(g,0,horizon-4,320,4,10);g.restore();
 R(g,0,horizon,320,180-horizon,14);R(g,0,horizon,320,2,15);sunRoad(g,horizon,t);
 for(let j=0;j<44;j++){const yy=4+(j*13)%48,xx=(j*83+Math.floor(t*(j%3+2))-(off%320)+640)%320;R(g,xx,horizon+yy,4+j%13,1,j%7===0?8:j%4===0?16:15)}
}
function mid(g:Ctx,cx:number,cy:number,t:number){
 // The opposite brick waterfront: sheds, wharf decks on legs, moored launches. No groundless foliage.
 const base=142-Math.round(cy);for(let k=Math.floor((cx-140)/244);k<=Math.ceil((cx+320)/244);k++){
 const x=Math.round(k*244-cx); R(g,x,base-9,78,9,5);poly(g,14,[x-3,base-9,x+11,base-17,x+66,base-17,x+80,base-9]);R(g,x+12,base-17,54,1,15);
 for(let j=3;j<75;j+=11){R(g,x+j,base-7,6,6,13);R(g,x+j+1,base-7,4,2,6)}R(g,x-6,base,103,3,13);for(let j=0;j<100;j+=13)R(g,x+j-4,base+3,2,4,14);
 const bx=x+147,by=base+7+Math.round(Math.sin(t*1.7+k));poly(g,13,[bx,by,bx+32,by,bx+26,by+4,bx+4,by+4]);R(g,bx+9,by-3,14,3,16);L(g,bx+16,by-4,bx+16,by-25,15);poly(g,17,[bx+15,by-23,bx+15,by-5,bx+3,by-5]);poly(g,16,[bx+18,by-18,bx+18,by-5,bx+26,by-5]);R(g,bx+1,by+7,26,1,15);
 }
}
function sash(g:Ctx,x:number,y:number,w:number,h:number,lit:boolean){R(g,x-1,y-1,w+2,h+2,30);R(g,x-1,y-2,w+2,2,43);R(g,x,y,w,h,3);R(g,x+1,y+1,w-2,h-2,lit?32:14);R(g,x+2,y+2,w-4,2,lit?9:15);R(g,x+Math.floor(w/2),y+1,1,h-2,lit?30:13);R(g,x,y+Math.floor(h/2),w,1,3);R(g,x-1,y+h,w+2,2,43)}
function facades(g:Ctx,cx:number){houses.forEach(({x:tx,y:ty,w:tw},i)=>{
 const x=tx*16,w=tw*16,y=ty*16+6,base=13*16;if(x>cx+320||x+w<cx)return;
 const r=(a:number,b:number,ww:number,hh:number,c:number)=>R(g,x+a,y+b,ww,hh,c);const walls=[25,30,24,30,25,24,25,30,25],light=walls[i]===30?31:26;
 r(0,0,w,base-y,walls[i]);g.save();g.globalAlpha=.22;poly(g,12,[x,y+4,x+w,y+4,x+w,y+16,x+w*.7,y+16,x+w*.58,y+9,x,y+9]);g.restore();r(w-3,0,3,base-y,24);r(1,5,w-5,2,24);
 // Few irregular individual bricks instead of a continuous high-frequency grid.
 for(let by=10;by<base-y-4;by+=5)for(let bx=(by%10?8:0);bx<w-5;bx+=12){if(hash(bx+i,by)>.55)r(bx,by,4+Math.round(hash(by,bx)*4),1,light)}
 for(let j=0;j<3;j++){const wx=6+Math.round(j*(w-22)/2);sash(g,x+wx,y+13,9,16,(i+j)%3===0)}
 // Transom, recessed panels, marble lintel and descending marble stoop.
 const raised=stoops.includes(tx),door=raised?1:i===8?3:7,landing=base-(raised?16:0),dy=landing-31;r(door-2,dy-y-3,17,3,18);r(door-1,dy-y,15,33,24);r(door+1,dy-y+1,11,29,3);r(door+2,dy-y+2,9,4,i===8?33:16);r(door+2,dy-y+8,9,21,19);r(door+3,dy-y+9,3,8,21);r(door+7,dy-y+9,3,8,20);r(door+3,dy-y+20,7,6,20);r(door+9,dy-y+19,1,2,33);
 if(!raised)for(let j=0;j<3;j++){R(g,x+door-2-j,base-6+j*2,17+j*2,1,10);R(g,x+door-2-j,base-5+j*2,17+j*2,1,16)}
 else{L(g,x+16,landing-9,x+24,base-7,13);L(g,x+16,landing-8,x+16,landing,13);L(g,x+24,base-7,x+24,base-1,13);P(g,x+16,landing-10,17)}
 if(i%3!==1){sash(g,x+w-22,base-34,14,19,i%3===0);r(w-20,base-y-13,13,2,30)}else{
 // Canted three-sided oriel, copper cap, shaded outer sashes and carved lower panel.
 const bx=x+w-35,by=base-40;poly(g,13,[bx-2,by+3,bx+4,by-3,bx+23,by-3,bx+29,by+3]);R(g,bx,by+3,27,31,21);R(g,bx+5,by+3,16,31,22);R(g,bx+21,by+3,5,31,20);sash(g,bx+6,by+6,13,17,true);R(g,bx+1,by+6,3,17,14);R(g,bx+22,by+6,3,17,13);R(g,bx+6,by+25,14,2,23);R(g,bx+2,by+32,23,2,19)}
 // Bracketed cast-iron cornice, rain leader and shade over its secondary entrance.
 if(i%3===1){r(w-4,6,2,base-y-6,20);r(w-4,7,1,base-y-9,22);for(let a=6;a<w-5;a+=13){r(a,4,3,5,10);r(a+1,8,2,2,31)}}
 if(i===3||i===6){const wx=x+w-21;R(g,wx,base-13,12,3,30);for(let a=0;a<11;a+=2){R(g,wx+a,base-16-(a%3),2,4,21);P(g,wx+a+1,base-17-(a%3),27)}}
 // Roofline objects are low contrast: the playable edge is the bright cornice.
 r(w-14,-16,7,12,24);r(w-15,-18,9,3,30);r(w-13,-15,2,10,25);
 });}
function flag(g:Ctx,x:number,y:number,t:number){const v=Math.round(Math.sin(t*4));poly(g,27,[x,y,x+6,y+1,x+13,y+v,x+10,y+3+v,x+5,y+4,x,y+3]);R(g,x+1,y+1,4,1,29)}
let shipPlate:HTMLCanvasElement|undefined;
function ship(g:Ctx,t:number,fromCache=false){
 const x=92*16,y=11*16;
 // Several thousand one-pixel ropes should not cost several thousand draw calls every frame.
 if(typeof document!=='undefined'&&!fromCache){if(!shipPlate){const c=document.createElement('canvas');c.width=476;c.height=218;const a=c.getContext('2d');if(a){a.translate(52-x,-10);ship(a,0,true);shipPlate=c}}if(shipPlate){g.drawImage(shipPlate,x-52,10);for(const [mx,top] of [[96,-104],[216,-145],[335,-100]])flag(g,x+mx+2,y+top,t+mx);return}}
 g.save();g.translate(x,y);
 // A single long, raked black sloop-of-war with pale gun stripe and coppered underwater body.
 const hull=[-28,-4,-12,-2,5,0,62,2,160,4,244,4,325,2,385,-1,408,-5,419,-6,417,18,396,32,350,41,297,46,95,46,48,39,19,29,1,16];poly(g,1,hull);poly(g,12,[-16,1,50,5,210,7,334,5,413,-1,411,16,377,28,302,36,99,36,44,28,10,16]);poly(g,18,[-9,4,60,9,202,11,325,9,414,3,412,9,329,15,198,18,61,16,8,11]);
 for(let j=0;j<4;j++)for(let i=0;i<11;i++){const px=48+i*30+((j%2)*9),py=19+j*3+3*Math.sin(i/4);if(j+i%3<5)R(g,px,py,10+(j+i)%11,1,j===0?13:1)}
 for(let i=0;i<22;i++){const a=11+i*18,b=Math.round(8+4*Math.sin(i*Math.PI/21));R(g,a,b,7,6,1);R(g,a,b,6,1,14);R(g,a+2,b+2,4,2,12)}
 poly(g,30,[18,23,81,34,181,37,298,36,380,27,415,15,397,30,348,40,298,44,96,44,50,37]);L(g,-29,-6,7,6,32,2);L(g,-48,-15,-8,-1,30,2);L(g,-49,-16,-10,-3,33);R(g,380,-10,28,8,24);for(let j=0;j<4;j++){R(g,382+j*6,-8,4,4,16);R(g,382+j*6,-8,4,1,10)}
 const masts=[[96,-104,63],[216,-145,73],[335,-100,52]];
 for(const [mx,top,span] of masts){
  // Tapered standing rigging and ratlines tied back to the channels. Rope behind the warm masts.
  L(g,mx,top+10,mx-span,1,15);L(g,mx,top+10,mx+span,2,15);
  for(let k=0;k<4;k++)L(g,mx-2,top*.66,mx-26+k*6,1,5);
  for(let yy=top*.66+5;yy<0;yy+=6){const q=(yy-top*.66)/(-top*.66);L(g,mx-2-q*24,yy,mx-2-q*6,yy,15)}
  R(g,mx-2,top,4,-top+1,30);R(g,mx-2,top+2,1,-top-2,32);R(g,mx-1,top+2,1,-top-2,31);
  for(const [sy,wide] of [[Math.round(top*.77),span*.60],[Math.round(top*.52),span*.80],[Math.round(top*.27),span]]){
   const left=Math.round(mx-wide),right=Math.round(mx+wide);L(g,left,sy,mx,sy+1,31,2);L(g,mx,sy+1,right,sy-1,31,2);
   // Furled canvas: swags with a tiny dark binding at each lift, not cartoon white triangles.
   for(let xx=left+3;xx<right-8;xx+=9){const b=sy+2+(xx<mx?1:0);R(g,xx,b,8,2,16);R(g,xx+1,b+2,6,2,15);R(g,xx+2,b,4,1,17);P(g,xx+8,b+1,30)}
   L(g,left+2,sy,mx,sy-15,16);L(g,mx,sy-15,right-2,sy-1,16);
  }
  if(!fromCache)flag(g,mx+2,top,t+mx);R(g,mx-6,Math.round(top*.69),13,2,30);
 }
 L(g,-47,-16,96,-100,15);L(g,-26,-5,96,-81,15);L(g,96,-100,216,-139,15);L(g,216,-138,335,-96,15);L(g,335,-96,411,-6,15);
 // Rail, deckhouse, two boats on davits, capstan. Keep deck surface level with actual collision.
 for(let j=6;j<409;j+=12)R(g,j,-5,1,5,16);R(g,3,-6,404,1,17);R(g,178,-8,26,7,30);R(g,177,-9,28,2,18);for(const a of [57,276]){L(g,a,-2,a,-12,14);L(g,a+24,-2,a+24,-12,14);poly(g,18,[a-1,-10,a+28,-10,a+24,-6,a+5,-6]);R(g,a+2,-11,23,1,30)}g.restore();
}
function lamp(g:Ctx,x:number,y:number){R(g,x-3,y-2,7,2,13);R(g,x-1,y-28,3,27,19);R(g,x,y-27,1,25,15);R(g,x-3,y-34,7,7,13);R(g,x-2,y-33,5,4,9);R(g,x-1,y-33,2,4,11);R(g,x-4,y-35,9,2,13);R(g,x-2,y-37,5,2,13);P(g,x,y-38,13)}
function quay(g:Ctx,cx:number,t:number){
 if(cx<800){for(const a of [39,45])lamp(g,a*16+8,208);for(let a=40*16;a<47*16;a+=22){R(g,a,199,2,9,13);R(g,a-1,197,4,3,15);if(a<46*16){L(g,a+1,200,a+11,203,14);L(g,a+11,203,a+22,200,14)}}}
 for(const [a,b,y] of [[47,50,13],[53,55,12],[58,62,12],[75,79,12],[89,91,12],[118,120,12],[123,126,13]]){if(a*16>cx+322||b*16<cx-20)continue;for(let x=a*16+5;x<(b+1)*16;x+=27){R(g,x,y*16-4,5,229-y*16,19);R(g,x,y*16-4,2,223-y*16,30);R(g,x-1,y*16-5,7,2,31);R(g,x,y*16+9,5,2,17);R(g,x,y*16+12,5,2,15)}}
 if(cx<1250&&cx+320>73*16){const x=74*16;for(let i=0;i<2;i++){R(g,x+i*20,98,3,125,13);R(g,x+i*20,98,1,124,15)}for(let j=100;j<215;j+=20){L(g,x+3,j,x+19,j+18,14);L(g,x+19,j,x+3,j+18,14)}R(g,x+9,40,3,10,13);R(g,x+6,38,9,3,13);R(g,x+7,33,7,5,13);R(g,x+8,34,5,4,Math.sin(t*3)>.4?33:26);R(g,x+5,32,11,2,13);R(g,x+8,30,5,2,15)}
}
export const layers:Layer[]=[{parallax:.17,parallaxY:.11,paint:skyline},{parallax:.37,parallaxY:.17,paint:mid},{parallax:1,parallaxY:1,paint(g,cx,cy,t){g.save();g.translate(-cx,-cy);facades(g,cx);windowWeather(g,cx,t);quay(g,cx,t);wharfDetails(g,cx,t);shack(g,cx,t);if(cx+320>89*16&&cx<119*16)ship(g,t);if(cx+320>135*16)refinery(g,t);g.restore()}}];

