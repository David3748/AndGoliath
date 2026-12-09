// Elevations are painted at the native pixel size. Local (0,0) is top-left of each stamp.
import type { Ctx } from '../../api';
import {R,P,L,E,poly,hash} from '../../pix';
const mold=(g:Ctx,x:number,y:number,w:number)=>{R(g,x,y,w,1,10);R(g,x+1,y+1,w-2,2,43);R(g,x+2,y+3,w-4,1,15);R(g,x+3,y+4,w-6,1,13)};
function column(g:Ctx,x:number,y:number,w:number,h:number){
 R(g,x-1,y,w+2,2,43);R(g,x,y,w,1,10);R(g,x,y+2,w,2,42);R(g,x+1,y+4,w-2,h-7,43);
 for(let i=2;i<w-2;i+=3){R(g,x+i,y+4,1,h-8,i<w/2?10:42)}R(g,x+w-3,y+4,2,h-7,15);
 R(g,x,y+h-3,w,1,42);R(g,x-1,y+h-2,w+2,2,43);R(g,x-1,y+h-2,w,1,10);
}
function arch(g:Ctx,x:number,y:number,w:number,h:number,c:number,inner=13){
 R(g,x+2,y,w-4,1,c);R(g,x+1,y+1,w-2,h-1,c);R(g,x,y+3,w,h-3,c);
 R(g,x+2,y+3,w-4,h-4,inner);R(g,x+3,y+2,w-6,2,inner);R(g,x+2,y+h-2,w-4,1,42);
}
export function lincoln(g:Ctx){
 // A low flat-roofed Doric temple, no pediment. Beyond the columns is French's seated figure.
 R(g,3,24,181,89,15); R(g,6,37,172,68,14);R(g,40,37,113,68,13);R(g,71,45,54,57,12);
 for(let x=8;x<162;x+=18){R(g,x,36,1,60,15);R(g,x+2,65,8,1,15)}
 R(g,77,88,38,11,14);R(g,83,71,25,22,15);R(g,87,62,12,14,42);R(g,88,61,8,3,15);R(g,90,65,8,7,43);R(g,92,69,5,4,15);
 poly(g,42,[85,72,90,71,94,75,100,71,104,73,106,82,110,83,110,86,98,85,97,91,85,91,84,86,78,86,78,83,82,81]);
 R(g,90,84,4,11,43);R(g,100,84,4,11,42);R(g,88,94,7,3,42);R(g,100,94,7,3,42);R(g,76,98,40,2,43);
 // Attic above the entablature, states' wreaths and triglyph frieze.
 R(g,14,8,153,12,42);R(g,14,8,153,2,43);R(g,16,8,149,1,10);mold(g,8,17,167);
 R(g,6,21,173,13,43);for(let x=10;x<177;x+=9){R(g,x,25,4,6,15);R(g,x,24,4,1,42);R(g,x+1,25,1,5,10);R(g,x+3,25,1,5,42);P(g,x+6,26,15);P(g,x+7,27,42)}
 for(let x=23;x<163;x+=15){R(g,x,12,2,3,15);R(g,x+3,12,1,3,15);R(g,x+1,15,3,1,43)}
 mold(g,1,20,183);mold(g,1,33,183);
 for(let x=5;x<=178;x+=19)column(g,x,38,10,62);
 mold(g,0,100,187);mold(g,-2,106,191);R(g,1,111,186,2,42);
}
export function obelisk(g:Ctx){
 const c=38, apex=2, shoulder=25,base=337;
 poly(g,43,[c,apex,c+11,shoulder,c+28,base,c-31,base,c-12,shoulder]);
 poly(g,16,[c,apex,c+11,shoulder,c+28,base,c+2,base,c,shoulder]);
 poly(g,10,[c,apex,c,shoulder,c-12,shoulder]);poly(g,42,[c,apex,c+11,shoulder,c,shoulder]);
 L(g,c-12,shoulder,c-30,base-1,10);L(g,c-11,shoulder,c-29,base-1,10);
 // The stone changes at 150 feet, where work paused for twenty-three years.
 const left=(y:number)=>Math.round(c-12-19*(y-shoulder)/(base-shoulder));
 const right=(y:number)=>Math.round(c+11+17*(y-shoulder)/(base-shoulder));
 poly(g,18,[left(242)+2,242,c+1,242,c+2,base,left(base)+2,base]);
 poly(g,15,[c+1,242,right(242),242,right(base),base,c+2,base]);
 for(let y=36;y<base-2;y+=8){let a=left(y),b=right(y),v=hash(y,27);R(g,a+2+Math.floor(v*5),y,3+Math.round(v*6),1,y>242?17:42);if(y%24===4)R(g,b-5,y,4,1,y>242?14:15);if(v>.45){P(g,c-3,y-1,42);P(g,c-3,y-2,42)}}
 R(g,c-7,32,2,4,14);R(g,c-3,32,2,4,14);R(g,c+4,32,2,3,14);R(g,c+8,32,2,3,14);
 R(g,c-1,apex,2,2,11);P(g,c,0,41);mold(g,2,base-1,68);
}
function tower(g:Ctx,x:number,y:number,w:number,h:number,cone:boolean){
 R(g,x,y+10,w,h-10,25);R(g,x,y+10,Math.ceil(w*.56),h-10,26);R(g,x+2,y+14,2,h-15,27);R(g,x+w-3,y+11,3,h-11,24);
 for(let j=0;j<h/13;j++){let yy=y+17+j*12;if(yy<y+h-4){R(g,x+3,yy,4,1,27);R(g,x+w-7,yy+2,4,1,24)}}
 if(cone){poly(g,14,[x-4,y+10,x+w/2,y-24,x+w+4,y+10]);poly(g,15,[x-4,y+10,x+w/2,y-24,x+w*.42,y+10]);L(g,x+w/2,y-25,x+w/2,y-29,5);P(g,x+w/2,y-29,9)}
 else for(let a=0;a<w;a+=6){R(g,x+a,y+4,4,8,26);R(g,x+a,y+4,4,2,8)}
 R(g,x-3,y+10,w+6,2,8);R(g,x-1,y+12,w+2,2,25);
 for(let a=x+4;a<x+w-4;a+=8){arch(g,a,y+18,6,14,27,24);R(g,a+2,y+21,1,8,14);}
}
export function campanile(g:Ctx){
 // The Castle's much taller north tower. An open belfry under a small hipped roof,
 // with the optional upper stone separated by three storeys from the ordinary roof line.
 R(g,6,28,24,135,25);R(g,7,30,13,133,26);
 for(let i=0;i<9;i++){const y=50+i*12;R(g,8+i%3,y,5,1,27);R(g,24,y+4,4,1,24)}
 for(const yy of [40,67,93,119]){arch(g,9,yy,7,16,27,24);arch(g,17,yy,7,16,27,24);R(g,8,yy+16,17,2,25)}
 R(g,4,28,28,3,8);R(g,5,26,26,2,27);R(g,7,13,22,13,24);for(let i=0;i<3;i++){R(g,8+i*8,13,3,13,26);R(g,8+i*8,13,1,13,27)}
 poly(g,14,[2,13,12,3,22,1,33,13]);poly(g,15,[2,13,12,3,18,2,13,13]);R(g,2,13,31,2,27);P(g,18,0,43);
}
export function castle(g:Ctx){
 // Seneca red sandstone: irregular towers, corbel tables, paired rounded Norman openings.
 R(g,10,107,420,89,25);R(g,12,114,408,79,26);R(g,14,118,402,5,25);
 poly(g,14,[12,109,39,82,389,82,423,109]);poly(g,15,[11,109,39,82,397,82,369,91,35,91]);
 R(g,11,109,411,3,27);R(g,12,111,409,2,24);
 for(let a=19;a<415;a+=14){arch(g,a,135,9,19,27,24);R(g,a+3,139,1,11,6);R(g,a+5,139,1,11,13);R(g,a-1,156,11,2,25)}
 for(let a=12;a<421;a+=7){R(g,a,114,3,3,27);R(g,a+1,117,2,2,25)}
 for(let k=0;k<144;k++){let a=10+Math.floor(hash(k,23)*406),b=125+Math.floor(hash(k,41)*66);if(b<133||b>160)R(g,a,b,2+Math.floor(hash(k,11)*5),1,k%3?25:27)}
 // The tall west turret overlaps a lower gabled wing; narrow corner turrets flank its bell chamber.
 tower(g,12,15,55,181,false);tower(g,11,24,10,172,true);tower(g,60,24,9,172,true);
 arch(g,27,57,25,33,27,24);arch(g,30,60,9,24,26,13);arch(g,41,60,8,24,26,13);R(g,27,92,25,2,27);
 tower(g,126,45,39,151,true);tower(g,205,80,40,116,false);
 tower(g,315,100,25,96,true);tower(g,372,82,30,114,false);
 R(g,419,115,70,81,25);poly(g,15,[415,115,450,97,485,115]);R(g,417,114,72,3,27);
 tower(g,451,79,42,117,false);tower(g,480,88,13,108,true);
 arch(g,426,143,13,25,27,24);arch(g,461,121,9,18,27,24);
 arch(g,151,148,31,47,8,24);arch(g,155,152,23,43,25,13);arch(g,159,156,15,39,27,24);R(g,165,160,2,35,13);
}
export function capitol(g:Ctx){
 // Local center X=201, plinth at Y=230. Lantern roof, Statue of Freedom, oval ribs and the peristyle.
 const c=201, y0=63, y1=128;
 function led(x:number,y:number,w:number){mold(g,x,y,w)}
 R(g,0,178,402,52,42);R(g,1,188,400,41,15);R(g,15,175,102,5,43);R(g,284,175,102,5,43);
 for(let x=4;x<400;x+=12){arch(g,x,189,7,14,42,13);R(g,x+2,191,2,10,16);R(g,x,211,6,8,14);R(g,x+1,213,2,4,43)}
 led(0,181,402);led(0,205,402);for(let x=5;x<398;x+=9){R(g,x,178,2,4,15);R(g,x,178,1,4,43)}
 R(g,130,154,141,37,42);R(g,133,165,134,21,43);for(let x=137;x<266;x+=11){arch(g,x,164,6,17,42,14)}led(126,154,149);
 // Curved dome shaded by longitude; narrow seams converge naturally at the lantern.
 for(let y=y0;y<y1;y++){
   const rad=Math.max(2,Math.round(50*Math.sin(1.55*Math.pow((y-y0)/(y1-y0),.62))));
   R(g,c-rad,y,rad*2+1,1,43);R(g,c-rad+1,y,rad*.63,1,10);R(g,c+rad*.28,y,rad*.74,1,42);
   for(const f of [-.78,-.45,-.08,.29,.63,.87]){P(g,c+rad*f,y,f<0?42:15);P(g,c+rad*f-1,y,f<0?10:43)}
 }
 for(const dx of [-36,-20,0,19,35]){arch(g,c+dx,110+Math.abs(dx)/10,5,8,43,15)}
 led(c-52,126,105);R(g,c-50,131,101,21,14);for(let x=c-49;x<c+51;x+=8)column(g,x,130,5,23);led(c-54,152,109);
 led(c-13,61,27);R(g,c-10,46,21,16,14);for(let x=c-9;x<=c+9;x+=5)column(g,x,46,4,15);
 poly(g,43,[c-15,46,c-9,43,c-6,40,c,38,c+5,40,c+13,46]);R(g,c-8,38,16,3,42);
 // Freedom faces east: helmet feather, shield side and a separate outstretched hand.
 poly(g,16,[c-5,38,c-3,29,c-4,24,c-2,22,c-3,19,c,16,c+1,12,c+3,18,c+5,20,c+3,23,c+4,27,c+3,30,c+6,38]);
 L(g,c-3,25,c-6,26,17);P(g,c-4,20,10);R(g,c-7,37,15,2,17);
 R(g,c-83,181,168,44,14);R(g,c-51,182,99,47,13);
 for(let x=c-79;x<=c+75;x+=15)column(g,x,186,8,40);
 poly(g,10,[c-95,184,c,157,c+95,184]);poly(g,5,[c-87,182,c,160,c+87,182]);poly(g,43,[c-78,181,c,163,c+78,181]);
 for(let i=0;i<69;i++){let dx=Math.round((hash(i,45)-.5)*132),h=15*(1-Math.abs(dx)/79);let y=180-Math.round(hash(i,35)*h);R(g,c+dx,y,2+Math.round(hash(i,8)*3),1,42)}
 led(c-95,184,191);led(c-87,226,175);
}
