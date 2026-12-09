import type { Entity, Room, TileRule } from '../../api';
import {cellarSky} from './cellar';

const width=175, height=16;
const rows=Array.from({length:height},()=>Array<string>(width).fill('.'));
const line=(x:number,end:number,y:number,c:string)=>{for(let i=x;i<=end;i++)rows[y][i]=c};
const put=(x:number,y:number,c:string)=>{rows[y][x]=c};
// World coordinates shared by the playfield and the architectural elevations.
export const houses=[{x:0,w:4,y:8},{x:4,w:4,y:8},{x:8,w:4,y:8},{x:15,w:3,y:7},{x:18,w:3,y:7},{x:23,w:3,y:6},{x:26,w:4,y:6},{x:32,w:3,y:8},{x:35,w:3,y:8}];
for(let y=13;y<height;y++){line(0,46,y,'q');line(80,88,y,'q');line(128,174,y,'q')}
for(let x=47;x<128;x++)if(x<80 || x>88){put(x,14,'~');put(x,15,'w')}
for(const h of houses)line(h.x,h.x+h.w-1,h.y,'c');
export const stoops=[0,8,18,23,32];for(const x of stoops)put(x,12,'m');
line(12,13,10,'a');for(let y=9;y<13;y++)put(14,y,'i');line(21,22,9,'a');line(29,31,10,'a');
put(3,12,'@');put(6,12,'y');put(13,8,'*');put(15,6,'*');put(20,5,'*');line(23,24,4,'h');line(27,28,3,'h');put(26,2,'*');put(28,1,'o');put(37,12,'*');put(44,12,'y');
// Pier fingers then a sheltered lane wide enough for the taxi to slide right up to both wharves.
for(const [a,b,y] of [[47,50,13],[53,55,12],[58,62,12],[75,79,12]])line(a,b,y,'p');
line(41,45,11,'s');line(55,57,13,'u');put(48,12,'b');put(56,12,'b');
for(const [x,y] of [[51,11],[54,10],[57,10],[60,10],[64,11],[68,8],[72,6]])put(x,y,'*');
line(73,76,6,'t');put(75,5,'o');put(61,11,'y');put(82,12,'K');put(85,12,'y');put(87,9,'!');
line(89,91,12,'p');line(92,117,11,'d');line(118,120,12,'p');line(126,126,13,'p');
for(const [x,y] of [[95,9],[102,8],[109,9]])line(x,x+3,y,'r');line(98,101,6,'r');line(104,107,4,'r');line(111,113,6,'r');
for(let y=5;y<11;y++)put(105,y,'l');line(104,106,2,'n');put(105,1,'o');put(100,10,'y');
for(const [x,y] of [[94,10],[97,8],[99,5],[103,7],[108,3],[112,5],[117,9],[121,10],[125,11]])put(x,y,'*');put(112,4,'v');
for(const [x,b,y] of [[130,133,12],[134,139,11],[140,174,10]])for(let j=y;j<13;j++)line(x,b,j,'f');
put(137,10,'b');put(141,9,'K');put(142,9,'y');line(143,145,8,'t');line(146,147,6,'t');line(165,167,6,'t');line(168,169,8,'t');put(162,4,'o');put(166,5,'G');
for(let x=150;x<166;x+=4)put(x,5,'*');put(152,2,'v');
export const map=rows.map(row=>row.join(''));
export const legend:Record<string,TileRule>={s:{tile:'shack',solid:'oneway'},u:{tile:'potfloat',solid:'oneway'},h:{tile:'dormer',solid:'oneway'},i:{tile:'gate',solid:'full'},q:{tile:'quay',solid:'full'},m:{tile:'marble',solid:'full'},a:{tile:'canvas',solid:'bouncy'},c:{tile:'cornice',solid:'oneway'},p:{tile:'pier',solid:'oneway'},t:{tile:'iron',solid:'oneway'},d:{tile:'deck',solid:'oneway'},r:{tile:'yard',solid:'oneway'},l:{tile:'shroud',solid:'climb'},n:{tile:'basket',solid:'oneway'},f:{tile:'foundry',solid:'full'}};
export const entities:Entity[]=[{kind:'sign',x:6,y:12,text:'Plant the Y, step in, pull back, let go.'},{kind:'door',x:35,y:12,to:'cellar'},{kind:'boat',tile:'taxi',x:62,y:12.25,w:4,path:[9,0],period:6}];
entities.push({kind:'sign',x:46,y:12,text:'Someone always sets an extra place.'},{kind:'sign',x:35,y:8,text:'Someone left the upstairs light on.'},{kind:'sign',x:84,y:12,text:'Stay a minute. The boat comes back.'},{kind:'faller',x:123,y:13,w:3,tile:'loose'});
// Horizontal cuts fall on broad safe landings. Each individual room retains its own vertical headroom.
for(const [x,end,sx,sy] of [[0,20,3,12],[20,40,25,5],[40,59,41,12],[59,79,60,11],[79,99,83,12],[99,119,100,10],[119,143,119,11],[143,175,144,9]]){
 entities.push({kind:'room',x,y:0,w:end-x,h:16,sx,sy});
}
// The maintenance shoes sit on the actual six glyphs; phase is a fraction of the period.
export const neonPhase=(bank:number)=>(6-bank)*.13;
for(let i=0;i<6;i++)entities.push({kind:'blink',tile:'neon'+'SUGARS'[i],x:148+(4+i*42)/16,y:6,w:2,period:3.6,phase:neonPhase(i),duty:.7});
const roomRows=[
 '........................',
 '........................',
 '............o...........',
 '........................',
 '............tt..........',
 '.........*..............',
 '................*.......',
 '........................',
 '.......*........aa....*.',
 '...................ttttt',
 '...........pp...........',
 '..@..y..................',
 'qqqqqqqq................',
 'qqqqqqqq~~~~~~~~~~~~~~~~',
 'qqqqqqqqwwwwwwwwwwwwwwww',
];
export const rooms:Record<string,Room>={cellar:{map:roomRows,sky:cellarSky,entities:[{kind:'room',x:0,y:0,w:24,h:15,sx:2,sy:11},{kind:'sign',x:4,y:11,text:'Tide cellar • B-side'},{kind:'door',x:2,y:11,to:'back'},{kind:'door',x:22,y:8,to:'back'}]}};
