import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  m:{solid:'full',tile:'marble'}, l:{solid:'full',tile:'lawn'}, c:{solid:'full',tile:'castle'},
  t:{solid:'full',tile:'westStep'}, b:{solid:'full',tile:'bank'}, p:{solid:'oneway',tile:'cornice'}, v:{solid:'oneway',tile:'redCornice'},
  s:{solid:'oneway',tile:'surveyDeck'}, h:{solid:'climb',tile:'ironLadder'},
  a:{solid:'full',tile:'shaftLight'}, d:{solid:'full',tile:'shaftDark'}, i:{solid:'none',tile:'pumpWall'},
};
const W=186,H=34, grid=Array.from({length:H},()=>Array<string>(W).fill(' '));
const put=(x:number,y:number,ch:string)=>{grid[y][x]=ch;};
const run=(x:number,end:number,y:number,ch:string)=>{for(let i=x;i<=end;i++)put(i,y,ch);};
const fill=(x:number,end:number,y:number,bottom:number,ch:string)=>{for(let j=y;j<=bottom;j++)run(x,end,j,ch);};
const floor=(x:number,end:number,y:number,ch:string)=>fill(x,end,y,H-1,ch);
const at=(ch:string,points:number[][])=>points.forEach(([x,y])=>put(x,y,ch));
// Lincoln's stylobate, return line along the roof, Reflecting Pool.
floor(0,13,28,'m'); floor(14,17,29,'m'); floor(18,22,30,'b');
put(4,27,'@'); run(0,8,23,'p'); run(9,12,25,'p'); put(3,22,'o');
// Eased Dec 9 for thumbs: the west shore is five wide, so the respawn stands four tiles from the water, and
// the three stepping stones are four wide: a 2-tile gap, a 2-tile gap up a step, a 3-tile skip down, then 2.
fill(23,43,31,33,'w');run(23,43,30,'~');
floor(25,28,29,'b');floor(31,34,28,'b');floor(38,41,29,'b');run(34,36,26,'p');floor(44,48,29,'b');floor(49,80,30,'l');
run(48,51,27,'p');run(54,57,25,'p');put(53,29,'r');
// A 9+8-tile climb. A solid core prevents simply walking under the monument.
put(59,29,'K');put(135,29,'K');at('y',[[61,29],[66,29],[70,20]]);
fill(67,67,21,24,'h');run(68,80,21,'s');run(64,65,17,'s');put(64,16,'o');
fill(76,76,13,20,'h');run(77,92,13,'s');
fill(81,81,14,33,'a');fill(82,82,14,33,'d');
// The high road is a single falling line; you can always walk the Mall beneath it.
floor(83,145,30,'l');run(93,96,17,'s');run(100,103,19,'v');run(107,110,21,'v');
run(100,101,13,'v');put(101,12,'o');run(112,115,23,'v');run(119,124,25,'v');run(127,130,23,'v');
run(94,97,27,'p');run(98,100,25,'p');run(101,104,23,'v');run(130,134,27,'v');
floor(117,121,28,'b');floor(128,131,27,'b'); // steps into and out of the Haupt Garden if the roof line is missed
put(99,28,'j');put(123,29,'r');put(143,29,'j');put(138,26,'?');
run(140,143,28,'p');
// The west front: broad terraces, then a brief switchback and a relaxed finish.
for(let x=146;x<163;x++){const y=30-Math.floor((x-145)/3);floor(x,x,y,'m');put(x,y,'t');}
// The second real reflecting pool, on the Capitol's west front: the opening toe-jump,
// remixed as a two-tile rise across a wider basin before the final staircase.
fill(142,150,26,33,' ');fill(142,150,30,33,'w');run(142,150,30,'~');
run(140,143,28,'p');floor(147,148,26,'b');
floor(163,185,24,'m');run(157,160,21,'p');put(158,20,'o');
run(163,167,22,'p');run(168,171,20,'p');run(172,175,17,'p');run(175,178,14,'p');put(176,13,'G');
at('*',[[10,24],[7,22],[16,27],[21,27],[24,27],[30,26],[35,24],[37,26],[43,27],[50,25],[55,24],[59,27],[64,26],[66,23],[70,19],[73,18],[74,16],[75,14],[79,12],[84,11],[88,10],[91,11],[93,13],[95,15],[98,16],[101,17],[105,18],[108,19],[113,21],[116,22],[119,23],[124,23],[128,21],[132,24],[136,27],[141,26],[145,24],[148,24],[153,24],[156,23],[160,22],[164,20],[169,18],[172,16],[175,13]]);
export const map=grid.map(row=>row.join(''));
// Room geometry, in world tiles. sx/sy are a safe standing spot, intentionally before the action.
const cuts:Entity[]=[
 //      left, top, width, height, spawn column, feet row
 [0,0,17,32,4.5,28],[17,20,27,12,18.5,30],[44,19,18,13,47.5,29],
 [62,6,31,26,64.5,30],[93,9,20,23,94.5,17],[113,16,22,16,113.5,23],
 [135,0,23,32,135.5,30],[158,0,28,32,160.5,25],
].map(([x,y,w,h,center,feet])=>({kind:'room',x,y,w,h,sx:Math.floor(center),sy:feet-1}));
export const entities:Entity[]=[...cuts,
  {kind:'door',x:46,y:28,to:'pump'},
  {kind:'mover',x:66.4,y:29.9,w:2,path:[0,-4],period:8.4,tile:'surveyDeck'},
  {kind:'decor',x:44,y:29,name:'urn'}, {kind:'decor',x:20,y:30,name:'urn'},
  {kind:'decor',x:54,y:30,name:'bench'}, {kind:'decor',x:138,y:30,name:'bench'},
  {kind:'decor',x:64,y:30,name:'hoist'}, {kind:'decor',x:49,y:30,name:'flowers'},
  {kind:'decor',x:131,y:30,name:'flowers'}, {kind:'decor',x:120,y:28,name:'flowers'},{kind:'decor',x:129,y:27,name:'flowers'},{kind:'decor',x:146,y:30,name:'grant'},
  {kind:'sign',x:53,y:29,text:'Even the stone skips before it sinks.'},
  {kind:'sign',x:137,y:29,text:'From up there, the noise went quiet.'},
  {kind:'decor',x:2,y:28,name:'blossom'}, {kind:'decor',x:46,y:29,name:'sluice'},
  {kind:'decor',x:65,y:30,name:'chalk'}, {kind:'decor',x:70,y:21,name:'chalk'},
  ...[13,49,133,146].map(x=>({kind:'decor' as const,x,y:x===13?28:x===146?30:30,name:'lamp'})),
  ...[[80,13],[117,25],[166,22]].map(([x,y])=>({kind:'decor' as const,x,y,name:'flag'})),
];
// Pumpworks B-side: three rooms under the Mall, harder than the city above. A: the spillway (a six-tile
// gap, an overhead pipe, then up the far bank to the outflow). B: the flywheel, three paddles on a turning
// wheel over the sump: board as one rises, ride it over the top, leap to the far ledge. C: the pistons
// rising in turn out of the water; stone 2 hangs above the middle one for a whirl from its peak, kept only
// on the dry ledge beyond. Each room respawns at its own dry ledge; a hatch back up at both ends.
const chamber=[
 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
 'biiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii*ii*ii*iiiiiiiiiiiiiiioiiiiiiiiiiiiiiiiii',
 'biiiiiiiiiiiii*iiiiiiiiiiiiiiiiiiiiiiiiiiii*iiiiiiiiiiiiiiiiiiiiiiiiiiiiiii',
 'biiiiiiiiiiiipppiiiiiiii*iiiiiii*iiiiiiiiiiii*iiiiiiiiiiii*iiiiiiiiiiiiiiii',
 'biiiiiiiiiiiiiiiii*iiiibbbbbbbbiiiiiiiiiiiiiiibbbbbbbbiiiiiiiiiiiiiiiiiiiii',
 'biiiiiiiii*iiiiiiiivvvviiibbbbiiiiiiiiiiiiiiiibbbbbbbbiiiiiiiiiiii*iiiiiiii',
 'biiiiiii*iiiiiiiiiiiiiiiiibbbbiiiiiiiiiiiiiiiibbbbbbbbiiiiiiiiiiiiiiii*iiii',
 'biiiii*iiiiiipppiiiiiiiiibbbbbiiiiiiiiiiiiiiiibbbbbbbbiiiiiiiiiiiiiibbbbbbb',
 'biiipppiiiiiiiiiiiiiiiibbbbbbbiiiiiiiiiiiiiiiibbbbbbbbiiiiiiiiiiiiiibbbbbbb',
 'bi@iiiiiiiiiiiiiiiiiibbbbbbbbbiiiiiiiiiiiiiiiibbbbbbbbiiiiiiiiiiiiiibbbbbbb',
 'bbbbbbbb~~~~~~~~~bbbbbbbbbbbbb~~~~~~~~~~~~~~~~bbbbbbbb~~~~~~~~~~~~~~bbbbbbb',
 'bbbbbbbbwwwwwwwwwbbbbbbbbbbbbbwwwwwwwwwwwwwwwwbbbbbbbbwwwwwwwwwwwwwwbbbbbbb',
];
export const rooms:Record<string,Room>={pump:{map:chamber.map(row=>row.replace(/i/g,' ')),entities:[{kind:'room',x:0,y:0,w:27,h:12,sx:2,sy:9},{kind:'room',x:27,y:0,w:24,h:12,sx:28,sy:3},{kind:'room',x:51,y:0,w:24,h:12,sx:52,sy:3},{kind:'door',x:2,y:9,to:'back'},{kind:'door',x:72,y:6,to:'back'},
  ...[0,1/3,2/3].map(phase=>({kind:'mover' as const,x:38.5,y:7.3,w:3,orbit:{r:3.6,period:7,phase},tile:'paddle'})),
  ...[[56,0],[60,.33],[64,.66]].map(([x,phase])=>({kind:'mover' as const,x,y:9.6,w:2,path:[0,-3],period:2.6,phase,tile:'piston'})),
  {kind:'decor',x:38.5,y:7.3,name:'bigwheel'},{kind:'decor',x:44,y:1,name:'skylight'},{kind:'decor',x:62,y:5,name:'dripping'},{kind:'decor',x:18,y:10,name:'flywheel'},{kind:'decor',x:9,y:5,name:'dripping'},{kind:'decor',x:8,y:1,name:'skylight'},{kind:'decor',x:20,y:1,name:'skylight'}],sky(g){
 // Back wall lives behind the shaft of light and moving flywheel, not in the collision layer.
 g.fillStyle='#232a46';g.fillRect(0,0,320,180);g.fillStyle='#242038';
 for(let j=0;j<16;j++){const y=j*12;g.fillRect(0,y,320,1);for(let x=-12+(j%2)*13;x<320;x+=26)g.fillRect(x,y,1,12)}
 g.fillStyle='#323b58';for(let j=0;j<16;j++){let x=(j*67)%300;g.fillRect(x,j*11+1,8,1);g.fillRect(x+2,j*11+2,3,1)}
}}};
