import type {Ctx,Layer} from '../../api';
import {R,P,E,L,poly,hash} from '../../pix';
import {lincoln,obelisk,campanile,castle,capitol} from './landmarks';

type Art=(g:Ctx)=>void;
const cache=new Map<string,HTMLCanvasElement>();
// Only rasterize reliefs once. Offscreen culling also matters here: the obelisk is nearly two screens tall.
function stamp(g:Ctx,key:string,x:number,y:number,w:number,h:number,paint:Art){
 x=Math.round(x);y=Math.round(y);if(x+w<=0||x>=320||y+h<=0||y>=180)return;
 let im=cache.get(key);if(!im){im=document.createElement('canvas');im.width=w;im.height=h;paint(im.getContext('2d')!);cache.set(key,im)}g.drawImage(im,x,y);
}
const field=(g:Ctx)=>{
 const bands=[[0,12],[69,13],[89,14],[110,15],[129,42],[147,7],[160,8],[173,9]];
 bands.forEach(([y,c],i)=>{R(g,0,y,320,246-y,c);if(i)for(let j=-2;j<=2;j++)for(let x=0;x<320;x++)if(((x*3+((y+j)&1)*4)&7)>=j+3)P(g,x,y+j,bands[i-1][1])});
 for(let j=0;j<102;j++){const x=hash(j,648)*320,y=hash(j,25)*83;if(j%22===0){R(g,x-1,y,3,1,15);R(g,x,y-1,1,3,15)}P(g,x,y,j%4===0?18:15)}
 E(g,105,66,4,5,18);E(g,107,64,4,5,12);
 // Rose light escapes through narrow breaks under the western cloud bank; very low contrast,
 // to avoid reading like another set of jump guides. Rasterized only once with the sky.
 g.save();g.globalAlpha=.075;poly(g,9,[7,147,18,147,105,191,70,191]);poly(g,10,[33,155,38,155,101,190,89,190]);poly(g,29,[47,151,55,151,152,191,131,191]);g.restore();
};
export function sky(g:Ctx,t:number,_x:number,camY:number){
 const shift=Math.max(0,Math.min(50,Math.round((346-camY)*.15)));
 stamp(g,'sky',0,-51+shift,320,246,field);
 const y=51+shift;P(g,235,y-45,Math.floor(t*2)%7===0?18:15);
}
function cloud(g:Ctx,x:number,y:number,s:number,c:number){
 const shape=[[0,1],[11,0],[16,-2],[21,-2],[27,-5],[32,-5],[39,-9],[45,-9],[51,-6],[56,-3],[70,-3],[76,0],[91,1],[108,3],[88,4],[11,4]];
 poly(g,c,shape.flatMap(([a,b])=>[x+a*s,y+b*s]));R(g,x+s*18,y+s*5,s*50,1,c+1);R(g,x+s*77,y+s*6,s*21,1,c);R(g,x+s*32,y+s*8,s*17,1,c+1);
}
function grove(g:Ctx,x:number,y:number,s:number,shade:number,seed:number){
 E(g,x,y,s,Math.round(s*.59),shade);E(g,x-2,y-2,s-2,Math.round(s*.47),shade+1);
 for(let j=0;j<s*2;j++){const a=(hash(j,seed)-.5)*s*1.8,b=(hash(seed,j)-.5)*s*.86;if(a*a+3*b*b<s*s*.76)R(g,x+a,y+b-2,j%4+1,1,j%6?shade+2:shade+1)}
}
function allee(g:Ctx){
 // Outer row of tall American elms, with vista breaks rather than a continuous hedge.
 R(g,0,41,384,9,17);R(g,0,44,384,6,22);
 for(let j=0;j<30;j++){let x=j*13+hash(j,117)*6,y=27+Math.round(Math.sin(j/3)*3);if(j%11===5||j%11===8)continue;
   R(g,x-1,y,3,48-y,20);L(g,x,y+12,x-6,y+4,21);L(g,x+1,y+10,x+7,y+3,20);R(g,x,y+13,1,48-y-13,22);
   let s=9+Math.floor(hash(j,2)*5);grove(g,x-s*.45,y,s*.7|0,20,j+3);grove(g,x+s*.45,y-1,s*.8|0,20,j+7);grove(g,x,y-4,s,20,j+11)}
 R(g,0,47,384,38,22);R(g,0,49,384,2,17);R(g,0,52,384,26,21);R(g,0,55,384,2,22);R(g,0,66,384,3,20);
 for(let j=0;j<62;j++){R(g,hash(j,47)*384,56+hash(13,j)*21,1+j%5,1,22)}
}
// Petal clusters recur only in the opening bough, not as confetti all over the play band.
function cherry(g:Ctx){
 poly(g,1,[0,155,0,118,10,100,13,80,26,62,23,47,16,31,22,28,31,48,36,48,67,26,81,4,84,2,73,29,49,47,30,63,22,83,17,105,9,123,5,155]);
 poly(g,2,[0,104,14,81,22,61,22,47,28,54,29,61,20,83,17,98,4,114]);L(g,42,48,76,44,2,2);L(g,74,44,92,30,2);
 for(const [x,y,s] of [[8,25,27],[26,19,16],[55,11,22],[74,12,17],[87,4,23],[72,32,12],[89,32,11],[31,43,13],[15,63,11],[4,75,10]]){
 E(g,x,y,s,Math.round(s*.53),24);for(let j=0;j<s*4;j++){const a=(hash(j,x)-.5)*s*2,b=(hash(y,j)-.5)*s;if(a*a+3*b*b>s*s*.87)continue;const c=b>0?25:26;R(g,x+a,y+b,2+j%4,2,c);if(j%2===0)R(g,x+a,y+b-1,2+j%2,1,c+1);if(j%11===0)P(g,x+a+1,y+b-2,29)}}
}
function ridge(g:Ctx){
 for(let x=0;x<436;x+=2){let y=17+Math.sin(x/39)*4+Math.sin(x/12)*2+hash(x,4)*1.8;R(g,x,y,2,45,6)}
 // Hazy low government buildings and their rooflights, below the tree line.
 for(const [x,y,w] of [[11,13,48],[26,10,31],[64,17,48],[144,13,47],[187,12,72],[205,9,26],[332,17,22],[373,12,49]]){
 R(g,x,y,w,14,6);R(g,x-2,y,w+3,1,42);R(g,x,y+2,w,1,42);for(let a=x+2;a<x+w-2;a+=6)R(g,a,y+6,2,4,15)}
 // The copper rotunda of Natural History and the Old Post Office tower punctuate the north skyline.
 E(g,85,16,13,11,15);E(g,82,15,8,10,42);R(g,71,16,28,3,42);R(g,74,19,22,9,15);
 R(g,83,4,4,4,42);R(g,84,1,2,3,15);R(g,296,3,12,25,42);R(g,298,5,3,8,15);R(g,303,5,3,8,15);
 poly(g,15,[293,3,301,-6,311,3]);R(g,294,14,15,2,43);R(g,295,19,14,10,6);R(g,278,24,53,9,42);
 for(let x=0;x<436;x+=6){grove(g,x,31+Math.sin(x/17)*2,7+Math.floor(hash(x,14)*3),14,x%31+1)}
}
// A section along the Mall, seen obliquely from the survey deck. As the camera rises the close elms
// drop faster than the Library-green lawns, revealing the axial paths and little east-front skyline.
function axialVista(g:Ctx){
 const c=154;R(g,c-38,28,77,10,42);R(g,c-40,27,81,1,43);R(g,c-14,21,29,12,42);E(g,c,21,10,11,42);poly(g,43,[c-10,22,c-8,15,c-4,12,c-1,11,c-3,22]);R(g,c-2,8,4,5,42);R(g,c-3,8,6,1,43);R(g,c,5,1,3,15);R(g,c-12,21,25,2,43);for(let a=c-10;a<c+11;a+=4)R(g,a,23,1,5,15);
 // A broad, low avenue with thin sunlit paths and repeated *horizontal* lawn panels.
 // Tall ellipses at the edges are the receding elm rows, not a triangular green roof.
 poly(g,16,[c-52,37,c+53,37,346,81,346,106,0,106,0,81]);
 for(let y=38;y<107;y++){const u=(y-38)/68,half=Math.round(7+u*122),walk=Math.max(1,Math.round(1+u*5));R(g,c-half,y,half*2,1,22);R(g,c-half-walk-1,y,walk,1,17);R(g,c+half+2,y,walk,1,17);
   if([40,44,51,64,83].includes(y))R(g,c-half,y,half*2,1,23)}
 for(let j=0;j<9;j++){const yy=39+Math.floor(j*j*.88),width=Math.round((yy-38)*2.02+15);for(const s of [-1,1]){const x=c+s*width,h=Math.max(1,Math.round((yy-37)*.05));R(g,x,yy,1,h+1,15);grove(g,x,yy-1,Math.max(3,Math.round((yy-37)*.14)),j<3?14:20,j+3)}}
}
export const layers:Layer[]=[
 {parallax:.15,parallaxY:.13,paint(g,cx,cy,t){
   const dy=45-cy,dx=(cx+Math.floor(t*.65))%368;
   for(let i=-1;i<=1;i++){const x=i*368-dx;cloud(g,x+8,47+dy,.63,14);cloud(g,x+130,26+dy,.68,13);cloud(g,x+264,86+dy,.85,7)}
   const yy=99+dy;R(g,0,yy+31,320,155,16);R(g,0,yy+40,320,3,17);R(g,0,yy+52,320,2,22);for(let i=-1;i<=1;i++)stamp(g,'ridge',i*436-cx%436,yy,436,58,ridge);
   // Perspective view of the far end of the Reflecting Pool before the course turns onto the Mall.
   const x=239-cx*2.8;if(x>0){const base=132+dy;poly(g,43,[x-4,base,x-2,base-51,x,base-56,x+2,base-51,x+4,base]);poly(g,16,[x,base-56,x+2,base-51,x+4,base,x,base]);L(g,x-2,base-50,x-3,base-1,18)}
 }},
 {parallax:.42,parallaxY:.38,paint(g,cx,cy,t){
   const y=93+131-cy;if(cx>340&&cx<960)stamp(g,'vista',753-cx-154,68+Math.round((131-cy)*.38),346,107,axialVista);for(let i=-1;i<2;i++)stamp(g,'allee',i*384-cx%384,y,384,85,allee);
   // A low wall, reflecting water before the obelisk; broad stretches of the Mall beyond.
   if(cx<400){const sy=y+49;R(g,0,sy,320,44,15);R(g,0,sy,320,1,17);for(let j=0;j<90;j++){const x=((hash(j,37)*390-cx*.6+t*(j%4+1))%390+390)%390-28;R(g,x,sy+2+hash(j,16)*40,2+j%9,1,[14,16,42][j%3])}}
   // Long low pools of bluish mist float over the tree roots, not across the playable path.
   g.save();g.globalAlpha=.22;for(let j=0;j<8;j++){let xx=((61*j-cx*.55+t*(1+j%3))%395+395)%395-65;let yy=y+42+j%3;R(g,xx,yy,20+j*3,1,43);R(g,xx+9,yy-1,14+j,1,17)}g.restore();
 }},
 {parallax:1,parallaxY:1,paint(g,cx,cy,t){
   const draw=(key:string,wx:number,wy:number,w:number,h:number,fn:Art)=>stamp(g,key,wx-cx,wy-cy,w,h,fn);
   draw('lincoln',-38,348,192,116,lincoln);
   // Two victory pavilions at the pool's east end: low-contrast architecture behind the piers.
   if(cx+320>400&&cx<780){const ox=700-cx,oy=464-cy;for(let j=0;j<7;j++){const x=ox-j*17,y=oy-23-Math.round(6*Math.sin(j*.55));R(g,x,y,6,31,15);R(g,x,y,2,29,42);R(g,x-1,y,8,2,43);E(g,x+3,y+5,2,2,16);P(g,x+3,y+5,15)}
    const xx=ox-10,yy=oy-63;poly(g,42,[xx,yy+9,xx+7,yy+3,xx+12,yy,xx+21,yy,xx+28,yy+4,xx+35,yy+9]);R(g,xx-1,yy+9,37,2,43);R(g,xx+1,yy+11,33,5,42);R(g,xx+2,yy+16,7,45,42);R(g,xx+26,yy+16,7,45,15);R(g,xx+3,yy+16,2,44,43);R(g,xx+26,yy+17,2,43,42);E(g,xx+18,yy+21,9,3,16);R(g,xx+9,yy+14,17,4,15);}

   draw('obelisk',1274,143,79,342,obelisk);
   // Braced scaffold bays (always behind their usable ochre boards); upstages the white shaft much less than a wall.
   if(cx+320>976&&cx<1536){
    const pole=(x:number,y:number,X:number,Y:number,c:number)=>L(g,x-cx,y-cy,X-cx,Y-cy,c);
    for(const [left,right,top,bottom] of [[68,80,21,30],[77,92,13,21],[64,65,17,21],[93,96,17,30]]){
     for(let xx=left;xx<=right;xx+=3){const end=Math.min(xx+3,right);pole(xx*16+2,top*16+5,xx*16+2,bottom*16,14);pole(xx*16+3,top*16+6,xx*16+3,bottom*16,42);
      if(xx<end)for(let j=top;j<bottom;j+=3){const bot=Math.min(j+3,bottom);pole(xx*16+3,j*16+7,end*16+2,bot*16-1,15);pole(end*16+1,j*16+7,xx*16+4,bot*16-1,15);pole(xx*16+3,bot*16-2,end*16+1,bot*16-2,14);P(g,xx*16+2-cx,bot*16-2-cy,10)}
     }
    }
   }
   if(cx+320>1090&&cx<1540){
     // Permeable plum wind screens and a counterweight sheave give the maintenance scaffold a face.
     for(const [wx,wy,w,h] of [[1091,345,42,26],[1137,345,39,21],[1240,216,37,17],[1400,215,41,20]]){
       const x=wx-cx,y=wy-cy;poly(g,5,[x,y,x+w,y,x+w-1,y+h-3,x+w/2,y+h,x+1,y+h-2]);R(g,x,y,w,1,42);
       for(let k=4;k<w;k+=7)L(g,x+k,y+2,x+k-1,y+h-5,6);for(let k=4;k<h-3;k+=5)R(g,x+2,y+k,w-3,1,6);P(g,x+1,y+1,10);P(g,x+w-2,y+1,10);
     }
     const x=1464-cx,y=211-cy;L(g,x,y,x-19,y-24,14,2);L(g,x-19,y-24,x-4,y-12,15);E(g,x-19,y-24,3,3,13);P(g,x-20,y-25,43);L(g,x-19,y-22,x-19,y+18,15);R(g,x-22,y+17,7,6,30);R(g,x-22,y+17,7,1,32);
   }
   draw('campanile',1599,180,36,164,campanile);draw('castle',1592,284,515,200,castle);draw('capitol',2623,154,403,233,capitol);
   // Cherry branch crops out as soon as the player leaves the memorial; the pool stays unobscured.
   draw('cherry',-29,296,112,160,cherry);
   if(cx>1150&&cx<1520){const v=Math.floor(t*2)%8;if(v===0)P(g,1312-cx,142-cy,11)}
 }},
];
