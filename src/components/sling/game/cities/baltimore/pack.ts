import type { CityPack } from '../../api';
import {layers,sky} from './backdrop';
import {map,legend,entities,rooms} from './map';
import {enemies} from './enemies';
import {paintTile} from './tiles';
import {L,R,P,poly} from '../../pix';

const baltimore:CityPack={id:'baltimore',title:'Inner Harbor, Baltimore',accent:33,map,legend,entities,rooms,enemies,paintTile,sky,layers,
 music:{bpm:116,voices:['F4 A4 C5 - A4 G4 F4 - D4 F4 A4 - G4 C5 - -','F2 - C3 - D2 - A2 - Bb2 - F3 - C3 - G2 -']},
 paintDecor(g,name,x,y,t){if(name==='sign'){
 // Small blue heritage plaques leave the objects themselves — a table, a bench, a window — visible.
 R(g,x,y-10,2,10,19);R(g,x-4,y-14,10,6,12);R(g,x-3,y-13,8,4,21);R(g,x-2,y-12,5,1,17);R(g,x-2,y-10,3,1,23);return
 }if(name==='cat'){
 // A black cat on the cornice, staring left at the stone, tail flicking, eyes catching the transom light.
 const f=Math.sin(t*2)>.6?1:0,bl=Math.floor(t*.7)%6===0;R(g,x+3,y-7,7,7,0);R(g,x+2,y-5,9,5,0);R(g,x+1,y-11,6,5,0);P(g,x+1,y-12,0);P(g,x+5,y-12,0);R(g,x+3,y-7,1,3,45);
 if(!bl){P(g,x+2,y-9,33);P(g,x+4,y-9,33)}R(g,x+10,y-2-f,2,2,0);R(g,x+11,y-5-f,1,3,0);R(g,x+12,y-7-f,1,2,0);return
 }if(name==='sugar'){
 // Sugar sifting out at the foot of the painted wall, into a small drift that tells you it's hollow.
 // the stone's cell behind the painted wall, bricked like the rest so the stone only glints through
 R(g,x+16,y-16,32,16,24);for(let j=0;j<4;j++){R(g,x+16,y-15+j*4,32,3,[25,30,25,24][j]);R(g,x+16+(j%2?7:0),y-16+j*4,1,4,24);R(g,x+25+(j%2?7:0),y-16+j*4,1,4,24)}
 R(g,x+1,y-1,10,1,11);R(g,x+2,y-2,6,1,10);R(g,x+3,y-3,3,1,11);for(let i=0;i<4;i++){const u=(t*.8+i*.25)%1;P(g,x+6+((i*3)%4),y-14+u*12,u<.5?11:10)}return
 }if(name==='door'){
 R(g,x-7,y-22,15,22,24);R(g,x-6,y-21,13,20,19);R(g,x-5,y-20,11,4,32);R(g,x-4,y-19,4,2,10);R(g,x+1,y-19,4,2,9);R(g,x-4,y-14,3,11,21);R(g,x+1,y-14,4,11,20);R(g,x+4,y-7,2,1,33);R(g,x-7,y-1,16,1,18);return
 }if(name==='goal'){
 // The refinery's rooftop windsock and lit shift bell mark the finish catwalk.
 R(g,x-4,y-2,9,2,12);R(g,x-1,y-35,2,34,13);R(g,x-1,y-34,1,32,17);R(g,x-2,y-35,4,2,33);
 const d=Math.round(Math.sin(t*4)*2);poly(g,28,[x+1,y-33,x+9,y-32,x+21,y-32+d,x+16,y-28+d,x+19,y-25+d,x+8,y-25,x+1,y-26]);R(g,x+2,y-32,4,6,33);L(g,x+7,y-31,x+9,y-31,10);
 }}
};export default baltimore;
