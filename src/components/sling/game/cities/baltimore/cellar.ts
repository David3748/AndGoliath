import type {Ctx} from '../../api';
import {R,E,L,poly} from '../../pix';
// A coal cellar whose small high grates look back out onto the harbor. Dark enough that the stair
// brackets and stone glint read first. Draw once; only wick and light through the grates flicker.
let cache:HTMLCanvasElement|undefined;
function masonry(g:Ctx){
 R(g,0,0,320,180,24);
 for(let y=0;y<180;y+=7)for(let x=y%14?-12:0;x<320;x+=24){R(g,x+1,y+1,22,6,((x*3+y)%5===0)?5:3);if((x+y)%4===0)R(g,x+3,y+1,13,1,44)}
 for(const x of [48,158,268]){
  E(g,x,68,43,45,30);R(g,x-43,68,87,112,30);E(g,x,69,38,40,2);R(g,x-38,69,77,111,2);E(g,x,72,33,35,1);R(g,x-33,72,67,108,1);
  for(let j=-2;j<=2;j++){const a=j*.43;L(g,x+39*Math.sin(a),69-41*Math.cos(a),x+44*Math.sin(a),69-47*Math.cos(a),24,2)}
  for(let yy=68;yy<180;yy+=12){R(g,x-43,yy,6,1,24);R(g,x+38,yy,6,1,24)}
  E(g,x,61,14,15,13);R(g,x-14,61,29,8,14);R(g,x-13,64,27,1,15);
  for(let a=-9;a<12;a+=6)R(g,x+a,47,2,23,1);R(g,x-14,58,28,2,2);R(g,x-16,70,33,3,5);
 }
 // Salt light through each separate opening of the storm grate. Parallel shadows stripe the vault.
 g.save();g.globalAlpha=.105;for(const x of [48,158,268])for(let j=0;j<4;j++){const a=x-13+j*7;poly(g,23,[a,71,a+4,71,a+49+j*3,172,a+39+j*3,172])}g.restore();
 // Chain-operated flood gate, anchored in the masonry rather than a prop floating over the water.
 R(g,228,0,3,86,13);for(let y=1;y<86;y+=6){R(g,227,y,5,3,14);R(g,229,y,1,1,2)}E(g,229,90,7,7,14);E(g,229,90,5,5,2);L(g,225,86,233,94,15);L(g,225,94,233,86,15);R(g,228,89,3,3,30);
}
export function cellarSky(g:Ctx,t:number){if(!cache&&typeof document!=='undefined'){cache=document.createElement('canvas');cache.width=320;cache.height=180;const a=cache.getContext('2d');if(a)masonry(a)}if(cache)g.drawImage(cache,0,0);else masonry(g);for(const x of [98,209]){R(g,x,69,1,12,13);R(g,x-3,80,7,10,13);R(g,x-2,82,5,6,31);R(g,x-1,83,3,4,Math.sin(t*6+x)>.7?10:33);R(g,x-4,80,9,1,15)}}
