import type {Ctx} from '../../api';
import {R,P,L,poly,E,hash} from '../../pix';

// Light on the water is an object, not a gradient: ripples interrupt sun-paths, and differently sized
// highlights slide in different directions. No white particles along the jumping edges to mimic sparks.
export function sunRoad(g:Ctx,horizon:number,t:number){
 for(let i=0;i<32;i++){const row=i+1,width=3+row*.5,xx=251+Math.sin(i*3.14+t*.7)*width*.45;
  for(let j=0;j<3;j++){const sh=Math.sin(i*1.14+j*3+t*(.4+j*.2));if(sh<-.6)continue;R(g,xx+(j-1)*width*.5+sh*3,horizon+row+Math.round(row*row/102),2+Math.abs(sh)*width*.65,1,j===1&&i%3?8:6)}
 }
}
export function windowWeather(g:Ctx,cx:number,t:number){
 // Rooftop lanterns grow out of these two elevations; their caps are the actual optional platforms.
 if(cx<482&&cx+320>352){for(const [tx,ty,base] of [[23,4,96],[27,3,96]]){const x=tx*16,y=ty*16+5,half=tx===27;R(g,x+3,y,26,base-y,24);R(g,x+5,y+2,22,base-y-2,half?21:25);R(g,x+4,y+4,23,2,half?22:30);
 for(let a=0;a<3;a++){R(g,x+6+7*a,y+9,5,12,13);R(g,x+7+7*a,y+11,3,8,half&&a===1?32:15);R(g,x+7+7*a,y+11,3,1,half&&a===1?10:16)}R(g,x+4,y+22,24,2,half?23:30);if(half){R(g,x+5,y+28,22,6,20);R(g,x+14,y-18,1,13,14);L(g,x+7,y-15,x+21,y-15,30);P(g,x+21,y-16,33);R(g,x+8,y-17,2,3,32);R(g,x+11,y-19,6,3,30);P(g,x+16,y-20,32)}}}
 // Wet highlights on stoops and pavement. One drop falls from each overflow pipe and breaks in a ring.
 for(const [x,b] of [[61,208],[126,208],[188,208],[285,208],[471,208],[598,208]]){if(x<cx-30||x>cx+350)continue;const phase=(t*.46+x*.29)%1;R(g,x-8,b-1,19,1,16);R(g,x-2,b-1,7,1,18);if(phase<.63){const fall=phase/.63;R(g,x,b-54+fall*fall*52,1,2,16)}else if(phase<.86){const d=Math.floor((phase-.63)*28);R(g,x-d,b-2,d+1,1,17);R(g,x+d,b-2,2,1,17)}}
 // A late light falls from the transom of the secret house, repeating below the door in short slivers.
 const x=35*16;if(cx<x+80&&cx+330>x){for(let j=0;j<3;j++)R(g,x+3+j,204+j,13+j*2,1,[31,32,31][j]);for(let i=0;i<6;i++){const u=(t*.12+hash(i,4))%1;P(g,x+4+i*2+Math.sin(t+i)*2,181+u*21,i%2?31:26)}}
}
export function wharfDetails(g:Ctx,cx:number,t:number){
 // Benches attach to the coping, life buoys have both pale quarters and a loose tarred rope.
 const bench=84*16;if(cx+320>bench-16&&cx<bench+35){R(g,bench-11,198,30,3,30);R(g,bench-11,198,30,1,32);for(const x of [bench-9,bench+13]){R(g,x,196,2,12,13);R(g,x+1,188,2,9,13)}R(g,bench-10,189,28,2,31);R(g,bench-10,192,28,2,30)}
 for(const [x,y] of [[48*16+5,208],[59*16+5,192],[78*16,192],[128*16+4,208]]){if(x>cx+330||x<cx-20)continue;R(g,x,y-15,2,15,30);E(g,x+1,y-10,5,5,26);E(g,x+1,y-10,2,2,13);R(g,x-3,y-13,3,2,18);R(g,x+3,y-8,2,2,18);L(g,x+4,y-13,x+8,y-10,16);L(g,x+8,y-10,x+7,y-3,15);R(g,x+6,y-3,2,1,16)}
 // Sparkling fresnel glass, not an arrow: motion points back to the docking lane.
 const bx=74*16+10,by=72;if(cx<bx+42&&cx+320>bx-45){const s=Math.sin(t*2);if(s>.28){g.save();g.globalAlpha=.18;poly(g,10,[bx,by-1,bx+45*s,by-6,bx+51*s,by+4,bx,by+2]);g.restore()}P(g,bx,by,s>.4?11:32)}
}
