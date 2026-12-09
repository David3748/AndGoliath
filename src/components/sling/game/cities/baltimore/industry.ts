import type {Ctx} from '../../api';
import {R,L,E,poly} from '../../pix';

// Points traced in signwriter space; the real sign has a sweeping, connected capital D and script title.
const title:number[][]=[
 [4,22,0,21,1,17,7,13,16,12,22,13,28,18,30,23,29,27,24,31,16,33,7,33,12,29,18,22,23,13,24,7,23,4,20,5,17,10,16,16,17,19],
 [23,31,31,28,37,23,42,23,42,27,39,31,35,33,32,32,32,29,36,25,40,24,42,26,47,25],
 [43,32,48,23,50,23,48,29,54,24,57,23,56,27,53,32,60,25,64,23,64,26,60,31,61,33,67,30,71,25],
 [68,32,73,23,75,23,71,30,72,32,75,32,80,28], [76,19,78,17],
 [77,33,83,23,85,23,82,29,88,24,92,23,92,26,88,31,89,33,96,29,99,25],
 [106,24,103,23,100,24,95,29,95,32,98,33,103,30,106,25,108,25,113,26,119,23],
 [4,38,19,36,43,35,65,35,88,36,100,36,108,35]
];
const caps:Record<string,string[]>={S:['11111','10000','10000','11111','00001','00001','11111'],U:['10001','10001','10001','10001','10001','10001','01110'],G:['01111','10000','10000','10111','10001','10001','01111'],A:['01110','10001','10001','11111','10001','10001','10001'],R:['11110','10001','10001','11110','10100','10010','10001']};
export function refinery(g:Ctx,t:number){
 g.save();g.translate(148*16,0);
 // Sugar house roof monitors / smokestack and pipework lead toward the large independent sign frame.
 for(let j=0;j<3;j++){const x=-182+j*31,h=46-j*8;R(g,x,177-h,11,h,25);R(g,x+1,177-h,3,h,30);R(g,x-1,175-h,13,3,30);for(let z=2;z<h;z+=8)R(g,x,177-z,11,1,24);
 for(let n=0;n<4;n++){const drift=(t*5+n*7)%30;E(g,Math.round(x+6+drift*.55),Math.round(174-h-drift),3+Math.floor(drift/7),2,drift<10?6:14)}}
 poly(g,13,[-193,173,-174,160,-128,160,-116,173]);R(g,-188,174,70,12,25);
 for(let x=-185;x<-122;x+=9){R(g,x,176,5,7,14);R(g,x,176,1,7,31)}
 // Unpainted lattice sits behind the luminous strokes. The top plane of the second tier is playable.
 for(let x=0;x<=252;x+=42){R(g,x,49,3,111,13);R(g,x,49,1,110,14);if(x<252)for(let yy=54;yy<148;yy+=34){L(g,x+2,yy,x+42,yy+32,14);L(g,x+2,yy+32,x+42,yy,14)}}
 for(const y of [56,82,96,128,151]){R(g,-3,y,261,2,13);R(g,-3,y,261,1,15)}
 const yOff=12;
 for(let pass=0;pass<3;pass++)for(const path of title){for(let i=2;i<path.length;i+=2){L(g,8+path[i-2]*2,yOff+path[i-1]*2,8+path[i]*2,yOff+path[i+1]*2,pass===0?24:pass===1?27:33,pass===0?6:pass===1?4:2)}}
 g.restore();
}
// Draw the bulbs in the engine's actual collision-state paint pass, not from the scenery clock:
// the card, a return from the cellar, and a death can each make those clocks disagree.
export function signLetter(g:Ctx,ch:string,a:number,yy:number,light:boolean){caps[ch]?.forEach((row,b)=>{for(let c=0;c<row.length;c++)if(row[c]==='1'){R(g,a+c*6+1,yy+b*4+1,7,5,24);R(g,a+c*6,yy+b*4,6,4,light?28:25);R(g,a+c*6+1,yy+b*4+1,4,2,light?33:26)}})}
