import type {Ctx} from '../../api';
import {R,L,P,E,poly} from '../../pix';
const alphabet:Record<string,string[]>={A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['011','100','100','100','011'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],H:['101','101','111','101','101'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],O:['010','101','101','101','010'],P:['110','101','110','100','100'],R:['110','101','110','101','101'],S:['011','100','010','001','110'],T:['111','010','010','010','010'],Y:['101','101','010','010','010']};
function label(g:Ctx,s:string,x:number,y:number,col:number){for(const ch of s){alphabet[ch]?.forEach((r,j)=>{for(let i=0;i<3;i++)if(r[i]==='1')P(g,x+i,y+j,col)});x+=4}}
// One uninterrupted neon circuit: the claw and leg tubes bend independently from the carapace.
const lines=[[-15,1,-12,-2,-8,-4,-5,-3,-3,-5,0,-4,3,-5,5,-3,8,-4,12,-2,15,1,13,4,8,7,3,8,-4,8,-10,6,-15,1],[-10,0,-7,-1,-5,0,-2,-2,1,-1,4,-2,7,0,9,0],[-5,-4,-6,-8,-5,-9],[-3,8,-8,5,-11,2]];
const limb=[[-12,1,-16,-2,-20,-8,-23,-9,-25,-12,-24,-16,-21,-11,-19,-11,-17,-15,-17,-10,-19,-7],[-12,4,-18,5,-23,3,-26,5],[-10,6,-17,8,-21,7,-25,10],[-7,8,-11,12,-16,12,-19,15],[-5,9,-7,14,-12,16,-14,15]];
function tubing(g:Ctx,path:number[],x:number,y:number,flip:number,col:number,w:number){for(let i=2;i<path.length;i+=2)L(g,x+path[i-2]*flip,y+path[i-1],x+path[i]*flip,y+path[i+1],col,w)}
let signPlate:HTMLCanvasElement|undefined;
function crabSign(g:Ctx){const x=31,y=19;g.save();for(let pass=0;pass<4;pass++){
 const width=[6,4,2,1][pass];g.globalAlpha=pass===0?.12:1;
 for(const path of lines)tubing(g,path,x,y,1,[28,24,28,33][pass],width);
 for(const s of [1,-1])for(let j=0;j<limb.length;j++)tubing(g,limb[j],x,y,s,pass===0?36:pass===1?12:pass===2?34:j===0?29:36,width);
 }g.restore();for(const s of [-1,1]){R(g,x+6*s,y-7,2,4,30);R(g,x+6*s,y-8,2,2,11)}}
function pot(g:Ctx,x:number,y:number){poly(g,20,[x,y-6,x+4,y-10,x+17,y-10,x+20,y-7,x+20,y,x,y]);R(g,x+1,y-6,17,6,19);for(let j=0;j<15;j+=4){L(g,x+j+1,y-6,x+j+5,y-1,21);L(g,x+j+5,y-6,x+j+1,y-1,22)}L(g,x,y-6,x+18,y-6,16);L(g,x+18,y-6,x+20,y-9,15);R(g,x+3,y-10,14,1,16);R(g,x,y,20,1,30);R(g,x+8,y-3,4,3,13);R(g,x+12,y-10,1,4,32)}
export function shack(g:Ctx,cx:number,t:number){
 if(cx>59*16||cx+320<40*16)return;const x=41*16,y=11*16;g.save();g.translate(x,y);
 // Corrugated roof on a faded blue-green shanty, with an open service hatch, a pass and Old Bay tins.
 R(g,1,0,77,32,12);R(g,2,4,73,27,21);for(let j=6;j<32;j+=4){R(g,2,j,74,1,20);R(g,3,j+1,70,1,22)}
 R(g,6,9,39,19,19);R(g,7,10,36,13,2);R(g,7,10,34,2,30);R(g,22,15,2,7,32);R(g,24,17,6,5,30);R(g,10,16,6,5,32);R(g,11,15,3,1,18);R(g,9,20,9,2,24);R(g,30,16,9,5,14);R(g,31,15,7,1,18);R(g,34,13,2,2,13);R(g,5,23,40,2,10);R(g,6,25,38,2,30);
 R(g,49,9,23,18,24);R(g,50,10,21,16,19);label(g,'HOT',55,12,10);label(g,'CRABS',51,19,32);
 // Freestanding crab sign framed like a cut-out, with steel bracket, return wires and a tiny chase.
 for(const a of [12,49]){R(g,a,-24,2,25,13);L(g,a,-16,a+11,-1,14)}
 R(g,7,-13,53,10,24);R(g,8,-12,51,8,19);label(g,'CRAB SHACK',15,-10,10);R(g,8,-3,51,1,30);
 g.save();g.translate(2,-52);if(typeof document!=='undefined'){if(!signPlate){signPlate=document.createElement('canvas');signPlate.width=65;signPlate.height=41;const a=signPlate.getContext('2d');if(a)crabSign(a)}g.drawImage(signPlate,0,0)}else crabSign(g);g.restore();P(g,13+Math.floor(t*7)%41,-12,33);
 // Distinct objects on the paper: two split shells, two wooden mallets and the blue/red/yellow tin.
 R(g,64,23,35,3,30);R(g,66,26,2,6,24);R(g,94,26,2,6,24);poly(g,32,[63,19,95,19,99,22,98,24,91,23,87,25,83,23,63,23]);R(g,65,20,15,1,33);
 for(const [a,b] of [[70,21],[89,20]]){R(g,a,b-1,4,2,27);R(g,a+1,b-2,3,2,32);P(g,a-1,b,26);P(g,a+4,b,26)}L(g,66,19,71,16,31);L(g,68,15,71,18,33,2);L(g,91,22,97,19,30);R(g,94,18,3,3,33);
 R(g,78,7,14,14,13);R(g,79,8,12,6,33);R(g,79,14,12,6,26);R(g,79,7,12,1,17);label(g,'OLD',79,9,12);label(g,'BAY',79,15,11);
 pot(g,3,31);pot(g,103,32);g.restore();
}
