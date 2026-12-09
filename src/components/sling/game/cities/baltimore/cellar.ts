import type {Ctx,Entity,TileRule} from '../../api';
import {R,P,E,L,poly,dither,hash} from '../../pix';

// B-side: the Tide Cellar. Below the stoop at 35 a coal cellar lets out onto the old harbor, and the
// harbor is an albumen photograph of about 1890: Federal Hill's observatory, the Shot Tower, the four
// stacks of the Pratt Street power house and the Constellation at her pier, in seven browns. Three rooms
// of the city's ideas at a city-4 pitch: piles over the water and a gull (the old pier), a sail-loft
// awning that bounces him to the rigging past a crab (the loft), a bugeye at the dock and two pilings
// up to the coal wharf, where the stone sits over the exit (the coal wharf).
const W=60,H=12,grid=Array.from({length:H},()=>Array<string>(W).fill('.'));
const line=(a:number,b:number,y:number,c:string)=>{for(let x=a;x<=b;x++)grid[y][x]=c};
const put=(x:number,y:number,c:string)=>{grid[y][x]=c};
for(let x=0;x<W;x++){grid[10][x]='~';grid[11][x]='w'}
// 1 · The old pier: off the cellar steps across piles, under a gull.
for(let y=9;y<H;y++)line(0,6,y,'q');put(4,8,'y');
line(9,10,8,'p');line(11,12,6,'p');line(15,16,7,'p');line(18,19,8,'p');put(17,1,'v');put(12,4,'*');put(17,5,'*');
// 2 · The sail loft: drop to the loft's awning, bounce to the yard, and stomp or pass the crab.
line(22,26,7,'p');line(28,29,9,'a');line(31,33,4,'t');line(35,39,6,'p');put(37,5,'b');put(29,3,'*');put(34,2,'*');
// 3 · The coal wharf: the bugeye to the pilings, a step to the trestle, the stone over the far door.
for(let y=8;y<H;y++)line(40,44,y,'q');line(54,55,6,'p');line(56,57,4,'c');for(let y=4;y<H;y++)line(58,59,y,'q');
put(50,2,'v');put(49,5,'*');put(53,4,'*');put(56,2,'o');
const rows=grid.map(r=>r.join(''));
export const cellarMap=rows;
export const cellarLegend:Record<string,TileRule>={
 q:{tile:'sepQuay',solid:'full'},p:{tile:'sepPier',solid:'oneway'},t:{tile:'sepYard',solid:'oneway'},c:{tile:'sepCoal',solid:'oneway'},
 a:{tile:'sepCanvas',solid:'bouncy'},'~':{tile:'sepWater_top',solid:'water',animated:true},w:{tile:'sepWater',solid:'water',animated:true},
};
export const cellarEntities:Entity[]=[
 {kind:'room',x:0,y:0,w:20,h:12,sx:2,sy:8},{kind:'room',x:20,y:0,w:20,h:12,sx:23,sy:6},{kind:'room',x:40,y:0,w:20,h:12,sx:40,sy:7},
 {kind:'door',x:1,y:8,to:'back'},{kind:'door',x:58,y:3,to:'back'},
 {kind:'sign',x:3,y:8,text:'The harbor the way Grandpa told it.'},
 {kind:'boat',tile:'sepBoat',x:45,y:8.25,w:3,path:[5,-1],period:5},
];

// ── the photograph ──
let plate:HTMLCanvasElement|undefined;
function photo(g:Ctx){
 // Sky: the plate's emulsion bleaches the sky to cream, darker toward the top where the coating pooled.
 R(g,0,0,320,180,10);dither(g,0,0,320,26,32,10,.5);dither(g,0,26,320,22,10,32,.25);dither(g,0,96,320,10,10,11,.3);
 for(const [x,y,w] of [[20,30,70],[150,22,90],[250,40,60]])for(let j=0;j<3;j++)R(g,x+j*7,y+j,w-j*14,1,33);
 const hz=112;
 // Federal Hill on the left, its observatory tower and the flagstaff that signalled ships in.
 poly(g,31,[0,hz,0,78,22,72,48,70,74,76,96,88,118,hz]);dither(g,0,84,110,hz-84,31,30,.18);
 R(g,40,52,10,19,30);R(g,38,50,14,3,2);R(g,42,46,6,4,30);R(g,44,40,1,6,2);R(g,41,56,3,4,32);R(g,45,56,3,4,32);R(g,60,48,1,24,2);L(g,60,48,68,51,30);
 // Row houses climbing the hill's foot, cornices catching the left light.
 for(let i=0;i<9;i++){const x=70+i*12,h=14+(i%3)*3;R(g,x,hz-h,12,h,30);R(g,x,hz-h,12,1,32);R(g,x+11,hz-h,1,h,2);for(let k=0;k<2;k++)R(g,x+2+k*5,hz-h+4,2,3,i%4===k?33:2)}
 // The Shot Tower, tapering brick, 234 feet.
 poly(g,30,[176,hz,178,40,186,40,188,hz]);R(g,178,40,8,2,2);R(g,177,38,10,2,30);for(let y=48;y<hz;y+=9)R(g,180,y,2,3,2);R(g,178,41,1,hz-41,31);
 // The power house's four stacks on Pratt Street, one of them smoking (drawn per frame).
 R(g,214,hz-22,80,22,30);poly(g,2,[212,hz-22,254,hz-30,296,hz-22]);for(let i=0;i<4;i++){R(g,222+i*18,hz-58,6,36,2);R(g,222+i*18,hz-58,1,36,30);R(g,221+i*18,hz-60,8,2,30)}
 for(let x=218;x<292;x+=8)R(g,x,hz-15,4,7,31);
 // The Constellation at her pier, three masts, yards squared, broadside on.
 const sx=96;poly(g,1,[sx,hz+6,sx+4,hz,sx+96,hz,sx+104,hz-3,sx+98,hz+8,sx+8,hz+10]);R(g,sx+6,hz+2,88,1,31);for(let i=0;i<10;i++)R(g,sx+10+i*8,hz+2,3,2,1);
 for(const [mx,h] of [[sx+24,46],[sx+52,56],[sx+78,40]]){R(g,mx,hz-h,1,h,1);for(const [y,w] of [[.35,26],[.6,20],[.82,12]])R(g,mx-w/2,hz-Math.round(h*y),w,1,2);L(g,mx,hz-Math.round(h*.35),mx-9,hz,30);L(g,mx,hz-Math.round(h*.35),mx+9,hz,30)}
 L(g,sx+24,hz-46,sx+52,hz-56,30);L(g,sx+52,hz-56,sx+78,hz-40,30);L(g,sx+78,hz-40,sx+104,hz-3,30);
 L(g,sx+104,hz-3,sx+122,hz-12,1);
 // The harbor, flat and pale in a long exposure; reflections soft.
 R(g,0,hz,320,68,33);dither(g,0,hz,320,8,32,33,.5);dither(g,0,hz+8,320,60,33,10,.12);
 for(const x of [44,180,222,240,258,276])dither(g,x,hz+2,6,22,33,31,.35);
 R(g,0,hz,320,1,30);
 // The vignette: corners burnt down to the paper's dark.
 for(let j=0;j<34;j++){const w=Math.round((34-j)*(34-j)/12);R(g,0,j,w,1,2);R(g,320-w,j,w,1,2);R(g,0,179-j,w,1,2);R(g,320-w,179-j,w,1,2)}
 dither(g,0,0,320,3,2,30,.5);dither(g,0,177,320,3,2,30,.5);
}
export function cellarSky(g:Ctx,t:number){
 if(!plate&&typeof document!=='undefined'){plate=document.createElement('canvas');plate.width=320;plate.height=180;const a=plate.getContext('2d');if(a)photo(a)}
 if(plate)g.drawImage(plate,0,0);else photo(g);
 // one stack smokes, drifting right; a gull wheels slowly; silver flecks and a scratch come and go
 for(let n=0;n<6;n++){const d=(t*4+n*9)%54;E(g,Math.round(277+d*.8),Math.round(50-d*.45),2+Math.floor(d/12),1+Math.floor(d/20),d<20?30:31)}
 const gx=Math.round(150+Math.sin(t*.3)*60),gy=Math.round(34+Math.sin(t*.7)*5),w=Math.sin(t*5)>0?1:-1;L(g,gx-4,gy-w,gx,gy,2);L(g,gx,gy,gx+4,gy-w,2);
 const f=Math.floor(t*10);for(let i=0;i<50;i++)P(g,Math.floor(hash(i,f)*320),Math.floor(hash(f,i+99)*180),i%3?31:11);
 if(f%9<4){const x=30+Math.floor(hash(Math.floor(f/9),5)*260);R(g,x,0,1,180,11);if(f%2)R(g,x+1,40,1,80,33)}
}

// ── its tiles, in the photograph's browns ──
export function sepiaTile(g:Ctx,k:string,x:number,y:number,t:number,n:{u:boolean;l:boolean;r:boolean;variant:number}):boolean{
 const v=n.variant&3,r=(a:number,b:number,w:number,h:number,i:number)=>R(g,x+a,y+b,w,h,i);
 if(k==='sepQuay'){
  // granite ashlar, two courses a tile, joints offset; the lit top is worn smooth
  r(0,0,16,16,30);for(let j=0;j<2;j++){const o=(j+v)%2?8:0;r(0,j*8,16,1,2);r(o,j*8,1,8,2);r(o+1,j*8+1,6,1,31);r((o+9)%16,j*8+1,5,1,31);if((v+j)%3===0)P(g,x+(o+4)%16,y+j*8+5,2)}
  if(!n.u){r(0,0,16,2,33);r(0,0,16,1,11);r(0,2,16,1,1);P(g,x+3+v*3,y+1,10)}if(!n.l)r(0,0,1,16,31);if(!n.r)r(15,0,1,16,2);return true}
 if(k==='sepPier'){
  r(0,0,16,1,1);r(0,1,16,1,11);r(0,2,16,3,30);r(0,5,16,1,1);r(4+v*3,2,1,3,2);P(g,x+2,y+3,31);
  if(!n.l){r(1,6,3,10,2);r(1,6,1,10,30)}if(!n.r){r(12,6,3,10,2);r(12,6,1,10,30)}if(n.l&&n.r&&v===1){L(g,x+2,y+6,x+13,y+14,30)}return true}
 if(k==='sepYard'){r(0,0,16,1,1);r(0,1,16,1,11);r(0,2,16,2,30);r(0,4,16,1,1);for(let a=2;a<16;a+=5)r(a,5,1,4,2);return true}
 if(k==='sepCoal'){
  // the coal wharf's trestle deck, a black heap of coal at the far end
  r(0,0,16,1,1);r(0,1,16,1,11);r(0,2,16,3,30);r(0,5,16,1,1);for(const a of [2,10]){r(a,6,2,10,2);L(g,x+a+1,y+6,x+(a<8?a+7:a-6),y+15,30)}
  if(v===2){P(g,x+5,y,1);P(g,x+6,y,2);P(g,x+11,y,1)}return true}
 if(k==='sepCanvas'){for(let j=0;j<4;j++){r(j*4,1,4,4,j%2?10:31);r(j*4,5,4,1,j%2?33:30);r(j*4+1,6,3,1,j%2?32:2)}r(0,0,16,1,2);return true}
 if(k==='sepWater_top'||k==='sepWater'){
  if(k==='sepWater'){r(0,0,16,16,30);dither(g,x,y,16,8,31,30,.5);const s=Math.floor(t*2+v*5)%22-4;if(s>=0&&s<14)r(s,4,3,1,32);return true}
  for(let i=0;i<16;i++){const w=Math.round(Math.sin((x+i)*.3+t*2.2)*.8);r(i,5+w,1,11-w,31);r(i,4+w,1,1,((x+i)+Math.floor(t*5))%9===0?11:33)}
  dither(g,x,y+10,16,6,31,30,.5);const s=Math.floor(t*3+v*2)%14;r(s,8,2,1,10);return true}
 if(k==='sepBoat'){
  // a Chesapeake bugeye: raked mast, low freeboard, a carved trailboard at the bow
  r(0,0,16,1,1);r(0,1,16,1,11);r(0,2,16,3,31);
  if(!n.l){poly(g,30,[x,y+5,x+16,y+5,x+16,y+12,x+5,y+12]);L(g,x,y+5,x+5,y+12,2);r(4,6,6,1,10)}
  else if(!n.r){poly(g,30,[x,y+5,x+16,y+5,x+12,y+12,x,y+12]);r(13,-20,1,20,2);L(g,x+13,y-20,x+2,y,31);L(g,x+13,y-20,x+16,y,31)}
  else{r(0,5,16,7,30);r(0,6,16,1,31);r(6,-12,1,12,2)}
  r(0,12,16,1,2);return true}
 return false;
}
