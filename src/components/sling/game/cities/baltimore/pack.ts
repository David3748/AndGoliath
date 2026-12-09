import type { CityPack } from '../../api';
import {layers,sky} from './backdrop';
import {map,legend,entities,rooms} from './map';
import {enemies} from './enemies';
import {paintTile} from './tiles';
import {L,R,poly} from '../../pix';

const baltimore:CityPack={id:'baltimore',title:'Inner Harbor, Baltimore',accent:33,map,legend,entities,rooms,enemies,paintTile,sky,layers,
 music:{bpm:116,voices:['F4 A4 C5 - A4 G4 F4 - D4 F4 A4 - G4 C5 - -','F2 - C3 - D2 - A2 - Bb2 - F3 - C3 - G2 -']},
 paintDecor(g,name,x,y,t){if(name==='sign'){
 // Small blue heritage plaques leave the objects themselves — a table, a bench, a window — visible.
 R(g,x,y-10,2,10,19);R(g,x-4,y-14,10,6,12);R(g,x-3,y-13,8,4,21);R(g,x-2,y-12,5,1,17);R(g,x-2,y-10,3,1,23);return
 }if(name==='door'){
 R(g,x-7,y-22,15,22,24);R(g,x-6,y-21,13,20,19);R(g,x-5,y-20,11,4,32);R(g,x-4,y-19,4,2,10);R(g,x+1,y-19,4,2,9);R(g,x-4,y-14,3,11,21);R(g,x+1,y-14,4,11,20);R(g,x+4,y-7,2,1,33);R(g,x-7,y-1,16,1,18);return
 }if(name==='goal'){
 // The refinery's rooftop windsock and lit shift bell mark the finish catwalk.
 R(g,x-4,y-2,9,2,12);R(g,x-1,y-35,2,34,13);R(g,x-1,y-34,1,32,17);R(g,x-2,y-35,4,2,33);
 const d=Math.round(Math.sin(t*4)*2);poly(g,28,[x+1,y-33,x+9,y-32,x+21,y-32+d,x+16,y-28+d,x+19,y-25+d,x+8,y-25,x+1,y-26]);R(g,x+2,y-32,4,6,33);L(g,x+7,y-31,x+9,y-31,10);
 }}
};export default baltimore;
