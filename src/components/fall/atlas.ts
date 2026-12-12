// The suspended atlas: four offset ink plates, drawn once at the current screen size.
// All coordinates are printer's units (1000 per frame height); nothing is downloaded.
import { drawNewYork } from './nyc';
import { drawOldWorld } from './oldworld';
import { drawCollegePark } from './collegePark';
import { drawCopenhagen } from './copenhagen';
import { drawFlorence } from './florence';
import { colorScript } from './colorScript';
type Pen = CanvasRenderingContext2D;
const tau = 2*Math.PI;
// The site's own tokens (tailwind.config.js, globals.css, the Writing page's reading-room):
// background #0F111D, current-line #1A1D2E, comment #6272A4, primary #B39DFF, pink #FF79C6,
// cyan #8BE9FD, yellow #F1FA8C, green #50FA7B, orange #FFB86C, red #FF5555, foreground #F8F8F2.
export const SITE = { bg:'#0F111D', line:'#1A1D2E', comment:'#6272A4', primary:'#B39DFF', pink:'#FF79C6', cyan:'#8BE9FD', yellow:'#F1FA8C', green:'#50FA7B', orange:'#FFB86C', red:'#FF5555', fg:'#F8F8F2', muted:'#9185ba', rule:'#3b2f5d' };
function random(seed:number){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function poly(c:Pen, fill:string,...pts:number[]){c.fillStyle=fill; c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();}
function line(c:Pen,col:string,width:number,...pts:number[]){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.strokeStyle=col;c.lineWidth=width;c.stroke();}
export const PLACES = ['New York','Washington','London','Copenhagen','Florence','New York','Washington','London','Washington','Rome'];
const colors=[['#a69ccc','#9b91c4','#b3a8d8','#c1b5e4'],['#7a7aad','#6c6ea1','#8c89bd','#a19bcd'],['#444a79','#363b68','#585e90','#6272A4'],['#1e2140','#141730','#2a2e51','#3c416e']];
// City is upright in local coordinates (+y toward the hanging roofs). Columns,
// recessed bays and the shaded return are painted in separate spot colours.
function tower(c:Pen,x:number,w:number,h:number,layer:number,seed:number){
 const r=random(seed), [face,shade,rib,lip]=colors[layer],d=w*(.12+r()*.24),k=d*(.17+r()*.4),bias=r()>.5?1:-1;
 const ink=layer===3?SITE.bg:shade, neon=[SITE.pink,SITE.cyan,SITE.primary,SITE.yellow,SITE.pink,SITE.cyan][Math.floor(r()*6)];
 c.save();c.translate(x,0);c.scale(bias,1);
 const story=(a:number,b:number,l:number,y:number)=>{
   const width=b-a; c.fillStyle=face;c.fillRect(a,l,width,y-l);poly(c,shade,b,l,b+d,l-k,b+d,y-k,b,y);poly(c,lip,a,y,b,y,b+d,y-k,a+d,y-k);
   const cols=Math.max(3,Math.floor(width/(layer===3?7:4))),cw=width/cols,rh=layer===3?6.3:5;
   for(let j=0;j<cols;j++){
    const left=a+j*cw+cw*.2;c.fillStyle=rib;c.globalAlpha=.5;c.fillRect(left,l,cw*.13,y-l);c.globalAlpha=1;
    for(let i=l+3;i<y-2;i+=rh){c.fillStyle=r()<.037 && layer>1?neon:r()<.35?rib:shade;c.fillRect(left+cw*.19,i,cw*(r()<.2?.25:.52),rh*.35);}
   }
   for(let i=l+24;i<y-3;i+=27){line(c,shade,1.2,a,i,b,i,b+d,i-k);}
   line(c,ink,1.4,a,y,b,y,b+d,y-k);if(layer>1&&r()<.65){line(c,neon,.95,a+1,l+4,a+1,y-2,b,y-2);}
 };
 story(-w/2,w/2,-120,h);let y=h,a=w/2;
 const steps=Math.floor(r()*4);for(let j=0;j<steps;j++){const ht=w*(.12+r()*.36);a*=.67;story(-a,a,y-1,y+ht);y+=ht;}
 c.fillStyle=shade;c.fillRect(-a*.75,y-1,a*.55,3+r()*7);if(r()<.57){line(c,ink,1.4,a*.3,y,a*.3,y+w*(.25+r()*.7));}
 c.restore();
}
// Each city's landmarks, drawn in local units with +y toward the hanging tips (screen-down).
export type CityName = 'New York' | 'Washington' | 'College Park' | 'London' | 'Copenhagen' | 'Florence';
export const CITY_NAMES: CityName[] = ['New York', 'Washington', 'College Park', 'London', 'Copenhagen', 'Florence'];
// [which, level, x as a fraction of the width, scale]
const CITY_LANDMARKS: Record<CityName, [number, number, number, number][]> = {
  'New York': [[0, 2, .33, .8], [1, 1, .7, .62]],
  'Washington': [[0, 2, .66, .82], [1, 1, .28, .62]],
  'London': [[0, 2, .32, .82], [1, 1, .72, .6], [2, 1, .1, .5]],
  'Copenhagen': [],     // drawn with its fabric (copenhagen.ts)
  'Florence': [],       // drawn with its fabric (florence.ts)
  'College Park': [],   // its landmarks are drawn with its fabric (collegePark.ts)
};
const CITY_SEED: Record<CityName, number> = { 'New York': 0, 'Washington': 1, 'London': 2, 'Copenhagen': 3, 'Florence': 4, 'College Park': 5 };
function landmark(c:Pen,x:number,y:number,s:number,place:CityName,which:number,level:number){
 c.save();c.translate(x,y);c.scale(s,s);
 const a=level===2?'#2b2f52':'#5d6092',b=level===2?SITE.line:'#4c507f',hi=level===2?SITE.comment:'#9a96c8',lit=SITE.pink,gold='#FFB86C';
 const rect=(x:number,y:number,w:number,h:number,col=a)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const dome=(cx:number,y0:number,rx:number,ry:number,col=a)=>{c.fillStyle=col;c.beginPath();c.ellipse(cx,y0,rx,ry,0,0,Math.PI);c.fill();};
 if(place==='New York'&&which===0){ // Empire State
   const blocks=[[-64,-170,128,190],[-49,20,98,34],[-34,54,68,65],[-23,119,46,27],[-13,146,26,24],[-7,170,14,26]];
   blocks.forEach(([x,y,w,h])=>{rect(x,y,w,h);rect(x+w*.7,y,w*.3,h,b);for(let i=x+4;i<x+w*.67;i+=6)rect(i,y+1,1.8,h-2,hi);rect(x,y+h-2,w,2,lit);});line(c,b,3,0,196,0,229);line(c,lit,1,0,225,0,242);
 }else if(place==='New York'){ // Chrysler: stacked sunburst arches and the needle
   rect(-42,-200,84,236);for(let i=-36;i<40;i+=8)rect(i,-200,2,236,hi);
   for(let j=0;j<6;j++){const w=38-j*6,y0=34+j*15;c.fillStyle=j%2?b:a;c.beginPath();c.ellipse(0,y0,w,17,0,0,Math.PI);c.fill();
     for(let q=-2;q<=2;q++){poly(c,gold,q*w*.33-2,y0+2,q*w*.33+2,y0+2,q*w*.3,y0+9);} }
   line(c,b,2.4,0,120,0,205);line(c,gold,.9,0,180,0,200);
 }else if(place==='Washington'&&which===0){ // the Monument
   poly(c,a,-37,-250,37,-250,17,195,0,231,-17,195);poly(c,hi,-37,-250,-2,-250,0,231,-17,195);poly(c,b,0,231,17,195,0,199);rect(7,187,4,2,SITE.red);
 }else if(place==='Washington'){ // the Capitol, in marble: two wings, the portico, the colonnaded drum, dome, lantern, Freedom
   const m='#9d98c9',ms='#7d79b0',ml='#c9c1e6',mc='#5d6092';
   for(const sx of [-1,1]){const x0=sx<0?-178:58;rect(x0,-160,120,148,m);rect(x0+(sx<0?0:96),-160,24,148,ms);for(let i=x0+6;i<x0+114;i+=7)rect(i,-44,2.4,30,mc);rect(x0-2,-14,124,4,ml);
     const cx=x0+60;c.fillStyle=ml;c.beginPath();c.moveTo(cx-26,-10);c.lineTo(cx+26,-10);c.lineTo(cx,4);c.fill();}
   rect(-60,-160,120,172,m);rect(32,-160,28,172,ms);for(let i=-52;i<56;i+=8)rect(i,-30,3,38,mc);rect(-62,10,124,4,ml);
   c.fillStyle=ml;c.beginPath();c.moveTo(-36,14);c.lineTo(36,14);c.lineTo(0,32);c.fill();
   rect(-44,24,88,10,ms);rect(-40,34,80,30,m);for(let i=-36;i<38;i+=7)rect(i,36,2.6,26,mc);rect(-44,62,88,4,ml);rect(-36,66,72,8,m);
   c.fillStyle=ml;c.beginPath();c.ellipse(0,74,36,46,0,0,Math.PI);c.fill();c.fillStyle=m;c.beginPath();c.ellipse(9,74,27,44,0,0,Math.PI);c.fill();
   for(const n of [-.75,-.4,0,.4,.75])line(c,ms,1.2,n*35,75,n*12,116);
   rect(-7,118,14,15,ms);for(let i=-5;i<6;i+=3.4)rect(i,120,1.4,11,ml);c.fillStyle=ml;c.beginPath();c.ellipse(0,133,8,7,0,0,Math.PI);c.fill();line(c,mc,2,0,139,0,152);rect(-2,150,4,4,lit);
 }else if(place==='London'&&which===0){ // Big Ben
   rect(-24,-220,48,300);for(let i=-18;i<20;i+=9)rect(i,-200,3,270,hi);
   rect(-30,78,60,60,b);c.fillStyle='#F1FA8C';c.shadowColor='#F1FA8C';c.shadowBlur=10;c.beginPath();c.arc(0,108,20,0,tau);c.fill();c.shadowBlur=0;
   line(c,b,2.2,0,108,0,93);line(c,b,2.2,0,108,11,113);
   rect(-24,138,48,26);for(let i=-18;i<20;i+=12){c.fillStyle=b;c.beginPath();c.moveTo(i,142);c.lineTo(i+7,142);c.lineTo(i+7,156);c.quadraticCurveTo(i+3.5,161,i,156);c.fill();}
   poly(c,a,-28,164,28,164,0,238);poly(c,hi,-28,164,0,164,0,238);
   for(const sx of [-26,26]){poly(c,b,sx-4,160,sx+4,160,sx,182);}line(c,b,2,0,236,0,250);
 }else if(place==='London'&&which===1){ // St Paul's
   rect(-120,-160,240,175);rect(-56,15,112,34);for(let i=-52;i<54;i+=9)rect(i,17,3,30,hi);rect(-60,48,120,5,b);
   dome(0,52,54,58);for(const n of [-.6,-.2,.2,.6])line(c,hi,1.4,n*52,54,n*22,100);
   rect(-9,108,18,26,b);dome(0,133,9,9,a);line(c,b,2,0,141,0,160);line(c,b,2,-5,153,5,153);
 }else if(place==='London'){ // Tower Bridge
   for(const sx of [-60,60]){rect(sx-16,-160,32,230);poly(c,a,sx-18,70,sx+18,70,sx,112);for(const px of [-14,14])poly(c,b,sx+px-3,66,sx+px+3,66,sx+px,88);c.fillStyle=b;c.beginPath();c.moveTo(sx-8,20);c.lineTo(sx+8,20);c.lineTo(sx+8,46);c.quadraticCurveTo(sx,54,sx-8,46);c.fill();}
   rect(-44,30,88,10,b);rect(-44,52,88,6,b);for(let i=-40;i<44;i+=10)line(c,hi,1,i,40,i+6,52);
   line(c,hi,2,-150,-20,-76,40);line(c,hi,2,150,-20,76,40);
 }else if(place==='Copenhagen'&&which===0){ // Our Saviour's: the corkscrew spire with its gold stair
   rect(-30,-220,60,250);for(let i=-24;i<26;i+=8)rect(i,-200,2.4,225,hi);rect(-34,28,68,8,b);
   poly(c,a,-24,36,24,36,3,206,-3,206);
   for(let j=0;j<9;j++){const y0=40+j*18,y1=y0+18,w0=24*(1-(y0-36)/172),w1=24*(1-(y1-36)/172);line(c,gold,2.2,-w0,y0,w1*.2,y0+9,w1,y1);}
   c.fillStyle=gold;c.beginPath();c.arc(0,212,5,0,tau);c.fill();line(c,b,1.6,0,216,0,232);
 }else if(place==='Copenhagen'){ // Nyhavn: a row of narrow gabled houses in their colours
   const fronts=['#c98a52','#a8544a','#5a6fa8','#d4b25c','#7e5a8a','#c97a6a','#4f7f86','#d9a066'];
   for(let i=0;i<8;i++){const x0=-170+i*42,h=40+((i*29)%30);const col=fronts[i];
     rect(x0,-160,40,160+h,level===2?col:col);c.globalAlpha=.25;rect(x0,-160,40,160+h,'#1A1D2E');c.globalAlpha=1;
     if(i%2){poly(c,col,x0,h,x0+40,h,x0+30,h+12,x0+30,h+20,x0+10,h+20,x0+10,h+12);}else{poly(c,col,x0,h,x0+40,h,x0+20,h+30);}
     for(let wy=h-12;wy>-60;wy-=16)for(const wx of [8,24]){c.fillStyle=((i*7+wy)%5===0)?'#F1FA8C':'#1A1D2E';c.fillRect(x0+wx,wy,8,9);}}
 }else if(place==='Florence'&&which===0){ // the Duomo
   // the nave and the three apses under Brunelleschi's drum: marble banded in green and white
   const marble='#8d86b8',band='#6f8a86';
   rect(-170,-200,340,168,marble);for(let x=-166;x<170;x+=22){rect(x,-140,2.4,100,band);}rect(-172,-34,344,4,band);
   poly(c,'#a85a4e',-174,-32,174,-32,150,-14,-150,-14);
   for(const sx of [-1,1]){rect(sx*112-38,-14,76,14,marble);c.fillStyle='#a85a4e';c.beginPath();c.ellipse(sx*112,0,40,26,0,0,Math.PI);c.fill();for(const n of [-.5,0,.5])line(c,'#7f4a52',1.2,sx*112+n*38,2,sx*112+n*10,24);}
   rect(-70,-14,140,84,marble);rect(-70,-14,140,3,band);rect(-70,40,140,3,band);
   rect(-82,58,164,18,b);poly(c,'#7f4a72',-79,76,79,76,66,111,42,150,9,182,-9,182,-42,150,-66,111);
   for(const n of [-1,-.58,0,.58,1]){line(c,'#c48ab4',2.8,n*76,77,n*61,117,n*33,155,n*7,182);}
   rect(-9,180,18,18,hi);poly(c,b,-10,198,10,198,0,211);line(c,b,2,0,209,0,221);line(c,b,2,-4,216,4,216);
   for(let i=-48;i<60;i+=32){c.fillStyle=b;c.beginPath();c.arc(i,22,8,0,tau);c.fill();c.strokeStyle=hi;c.lineWidth=1.6;c.stroke();}
 }else if(place==='Florence'&&which===1){ // Giotto's campanile: banded marble, tall windows, cornice
   rect(-20,-220,40,380);for(let yy=-200;yy<150;yy+=38){rect(-20,yy,40,3,'#a8798f');rect(-20,yy+7,40,2,'#6f8a86');}
   for(const yy of [40,90])for(const wx of [-11,4]){c.fillStyle=b;c.beginPath();c.moveTo(wx,yy);c.lineTo(wx+7,yy);c.lineTo(wx+7,yy+30);c.quadraticCurveTo(wx+3.5,yy+36,wx,yy+30);c.fill();}
   rect(-26,160,52,8,b);rect(-22,168,44,6,hi);
 }else{ // Florence: Palazzo Vecchio's tower above its crenellated block
   rect(-70,-160,140,190);for(let i=-66;i<70;i+=14)rect(i,30,8,9,a);
   rect(-13,30,26,110);rect(-18,140,36,18,b);for(let i=-16;i<18;i+=8)rect(i,158,5,6,b);
   rect(-8,164,16,24);poly(c,a,-10,188,10,188,0,206);line(c,b,1.6,0,206,0,216);
 }
 c.restore();
}
function layer(w:number,h:number,dpr:number,level:number,k:number,place:CityName){
 const cv=document.createElement('canvas');cv.width=Math.ceil(w*dpr);cv.height=Math.ceil(h*dpr);const c=cv.getContext('2d')!;c.scale(dpr,dpr);const r=random(301+(k+CITY_SEED[place]*7)*1207+level*2077);
 // each city paints its own fabric (nyc.ts, oldworld.ts), then the old landmarks go on top
 if(place==='New York')drawNewYork(c,w,level,r,{tower,colors});
 else if(place==='Copenhagen')drawCopenhagen(c,w,level,r,{tower,colors});
 else if(place==='College Park')drawCollegePark(c,w,level,r,{tower,colors});
 else if(place==='Florence')drawFlorence(c,w,level,r,{tower,colors});
 else{drawOldWorld(c,w,level,r,place,{tower,colors});for(const [which,lv,fx,sc] of CITY_LANDMARKS[place]) if(lv===level) landmark(c,w*fx,127,sc,place,which,level);}
 const mood=colorScript(place);
 c.globalCompositeOperation='source-atop';
 // Far buildings are designed masses, not equally sharp little windows. Near ink keeps
 // its authored masonry and warm window colour; atmospheric perspective separates them.
 if(level<2){c.fillStyle=mood.distant[level];c.fillRect(0,0,w,h);}
 else{c.fillStyle='#132039';c.globalAlpha=.12;c.fillRect(0,0,w,h);c.globalAlpha=1;}
 const wash=c.createLinearGradient(0,60,0,400);wash.addColorStop(0,mood.haze+'00');wash.addColorStop(1,mood.haze+['60','35','18','00'][level]);c.fillStyle=wash;c.fillRect(0,0,w,h);
 c.fillStyle=mood.haze;
 for(let yy=110;yy<330;yy+=4.2){c.globalAlpha=(yy-110)/220*[.06,.04,.02,0][level];for(let x=(Math.round(yy/4.2)%2)*2.1;x<w;x+=4.2)c.fillRect(x,yy,.95,.95);}
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 return cv;
}
// Cut-paper joints in profile; weight stays in the chest, not the hands or feet.
function figure(c:Pen,x:number,y:number,s:number,t:number,angle:number){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);const dark=SITE.bg,lit='#2b2f52',red=SITE.red;
 // far leg bends at the knee; boot and raised toe are separate silhouettes
 poly(c,lit,-9,4,1,7,-10,31,-32,43,-37,39,-13,22);poly(c,lit,-32,39,-36,33,-42,34,-42,37,-37,46,-30,44);
 // far arm, reaching up
 poly(c,lit,4,-23,11,-26,17,-44,33,-54,36,-51,23,-38,17,-18,9,-12);poly(c,lit,32,-54,36,-58,38,-58,36,-55,41,-57,40,-54,35,-50);
 // linen mantle, animated with two creases and a flyaway thread
 const f=4*Math.sin(t*.9); c.fillStyle=red;c.beginPath();c.moveTo(-1,-26);c.bezierCurveTo(-21,-39,-26,-63,-48+f,-71);c.bezierCurveTo(-61,-77,-52,-92+f,-68,-101+f);c.bezierCurveTo(-46,-95,-46,-84,-41,-79);c.bezierCurveTo(-28,-65,-14,-69,4,-31);c.closePath();c.fill();
 poly(c,dark,-17,-26,-9,-32,7,-33,14,-23,10,-5,4,6,-11,10,-18,2,-14,-8);poly(c,dark,-18,-1,7,-2,9,14,4,12,1,18,-6,13,-11,16,-16,11,-22,10);
 // neck, hair, nose, chin
 poly(c,dark,-3,-25,-2,-36,4,-47,12,-50,20,-46,22,-39,25,-36,22,-34,22,-30,15,-29,9,-22);poly(c,dark,-4,-35,-5,-44,-1,-50,8,-54,15,-53,20,-49,20,-44,11,-44,6,-39,4,-33);
 // foreground leg angles across the picture
 poly(c,dark,-4,6,7,6,19,24,18,32,5,55,-2,56,9,29,-5,18);poly(c,dark,4,48,8,52,2,59,-10,62,-16,60,-15,58,-5,55,-1,49);
 // hanging arm, wrist and fingers
 poly(c,dark,-10,-29,-18,-24,-25,-9,-36,-1,-42,2,-41,5,-35,5,-20,-4,-10,-15,-6,-23);poly(c,dark,-42,2,-45,-1,-46,0,-45,4,-50,7,-48,8,-43,6,-46,10,-43,9,-39,5);
 line(c,'#8f8cc0',.95,-1,-48,6,-52,13,-52);line(c,SITE.comment,1.2,-17,-22,-22,-12);line(c,'#6c6ea1',1.1,-11,0,5,-4);c.restore();
}
export function makeAtlas(canvas:HTMLCanvasElement){
 const c=canvas.getContext('2d',{alpha:false})!;let W=0,H=0,w=0,ratio=1,cache=new Map<string,HTMLCanvasElement>(),sky:HTMLCanvasElement,grain:CanvasPattern|null=null;
 let skyPlace:CityName='Copenhagen';
 function resize(cw?:number,ch?:number,dpr?:number,place:CityName=skyPlace){W=cw??canvas.clientWidth;H=ch??canvas.clientHeight;if(!W||!H)return;skyPlace=place;const mood=colorScript(place);const dp=dpr??Math.min(1.55,window.devicePixelRatio);canvas.width=W*dp;canvas.height=H*dp;w=W/H*1000;ratio=canvas.height/1000;cache.clear();sky=document.createElement('canvas');sky.width=canvas.width;sky.height=canvas.height;const g=sky.getContext('2d')!;g.scale(ratio,ratio);
  const bg=g.createLinearGradient(0,0,w*.12,1000);[[0,mood.sky[0]],[.28,mood.sky[1]],[.64,mood.sky[2]],[1,mood.sky[3]]].forEach(([n,s])=>bg.addColorStop(+n,String(s)));g.fillStyle=bg;g.fillRect(0,0,w+1,1000);
  // soft glow of open air around the figure (primary, lifted)
  const glow=g.createRadialGradient(w*.58,270,0,w*.58,270,Math.max(w,1000)*.48);glow.addColorStop(0,mood.warm+'35');glow.addColorStop(.38,mood.warm+'14');glow.addColorStop(1,mood.warm+'00');g.fillStyle=glow;g.fillRect(0,0,w+1,1000);
  // the site's aurora texture (Writing page): pink from the top right, cyan from the top left
  const au1=g.createRadialGradient(w*.86,40,0,w*.86,40,620);au1.addColorStop(0,mood.warm+'14');au1.addColorStop(1,mood.warm+'00');g.fillStyle=au1;g.fillRect(0,0,w+1,1000);
  const au2=g.createRadialGradient(w*.12,120,0,w*.12,120,560);au2.addColorStop(0,mood.rim+'0c');au2.addColorStop(1,mood.rim+'00');g.fillStyle=au2;g.fillRect(0,0,w+1,1000);
  // settle into the site's background at the foot of the frame
  const foot=g.createLinearGradient(0,700,0,1000);foot.addColorStop(0,'rgba(15,17,29,0)');foot.addColorStop(1,'rgba(15,17,29,.42)');g.fillStyle=foot;g.fillRect(0,0,w+1,1000);
  // Gauzy wind-sheared clouds: fine offset fields, not opaque horizontal stripes.
  const r=random(31);for(let j=0;j<35;j++){const x=r()*w,y=200+r()*355,rx=30+r()*160,ry=2+r()*7;g.save();g.translate(x,y);g.rotate(-.065);g.scale(rx,ry);const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,'rgba(232,222,255,.075)');f.addColorStop(1,'rgba(232,222,255,0)');g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();}
  const tile=document.createElement('canvas');tile.width=tile.height=160;const tc=tile.getContext('2d')!,data=tc.createImageData(160,160);for(let i=0;i<data.data.length;i+=4){const n=r()>.5?255:0;data.data[i]=data.data[i+1]=data.data[i+2]=n;data.data[i+3]=r()*17;}tc.putImageData(data,0,0);grain=c.createPattern(tile,'repeat');
 }
 let signBounds=[0,0,0,0]; const hit=(x:number,y:number)=>x>=signBounds[0]&&x<=signBounds[2]&&y>=signBounds[1]&&y<=signBounds[3];
 function render(p:number,t:number,stage:number,bare=false,city?:CityName){if(!sky||!W)return;if(city&&city!==skyPlace)resize(W,H,canvas.width/W,city);const k=Math.max(0,Math.min(PLACES.length-1,Math.round(stage)));const pl=(city||PLACES[k]) as CityName;const off=stage-k;const overscan=112; c.setTransform(1,0,0,1,0,0);c.drawImage(sky,0,0);c.scale(ratio,ratio);
  for(let l=0;l<4;l++){
    const key=`${l}/${k}/${pl}`;
    if(!cache.has(key)){for(const id of Array.from(cache.keys()))if(id.startsWith(`${l}/`))cache.delete(id);cache.set(key,layer(w+2*overscan,460,Math.min(1.4,ratio),l,k,pl));}
    const dx=-overscan-off*(22+19*l)+Math.sin(t*.07+l*.4)*(l+1)*1.25,dy=-11+off*(l*14+6);
    c.save();
    // Registration is a depth cue on the distant silhouettes, not noise on the hero's face.
    c.shadowColor=colorScript(pl).rim;c.shadowOffsetX=l<2?(2-l)*ratio:0;c.shadowBlur=0;
    if(bare&&pl==='Copenhagen'){
      // Converging verticals: a city overhead rather than a postcard flipped over.
      // The close two planes lean inward and extend past the frame; the far planes barely lean.
      const shear=[.035,.07,.15,.24][l],stretch=1+l*.16;
      for(const side of [-1,1]){c.save();c.beginPath();c.rect(side<0?0:w/2,-100,w/2,1200);c.clip();
        c.transform(1,0,-side*shear,stretch,0,dy);c.drawImage(cache.get(key)!,dx,0,w+overscan*2,460);c.restore();}
    }else c.drawImage(cache.get(key)!,dx,dy,w+overscan*2,460);
    c.restore();
  }
  // Flags sit below the parapet on two slender stanchions. Lettering is upright.
  if(!bare){const names=['IN DEFENSE','WRITING','THE SABBATH','CITIES','PLANES!','FAVORITES','GALLERY','PROJECTS','&GO','RÉSUMÉ']; const right=k%2===0,sc=Math.min(1,w/660+.12);c.save();const sx=w*(right?.74:.23)-off*64,sy=133+off*47;c.translate(sx,sy);c.scale(sc,sc);
  const lab=names[k], neon=[SITE.cyan,SITE.pink,SITE.primary][k%3];
  c.font='700 21px Inter, "Arial Narrow", Arial, sans-serif';const sw=Math.max(118,c.measureText(lab).width+34);const sh=50;
  signBounds=[sx-sc*sw/2,sy-6*sc,sx+sc*sw/2,sy+(sh+8)*sc];
  line(c,SITE.line,3,-sw*.34,-76,-sw*.34,4);line(c,SITE.line,3,sw*.34,-76,sw*.34,4);
  c.rotate(right?-.07:.06);
  c.fillStyle='rgba(26,29,46,.94)';c.fillRect(-sw/2,0,sw,sh);c.fillStyle=SITE.bg;c.fillRect(-sw/2+3,sh,sw,3);
  c.shadowColor=neon;c.shadowBlur=14;c.strokeStyle=neon;c.lineWidth=1.4;c.strokeRect(-sw/2+.5,.5,sw-1,sh-1);
  c.textAlign='center';c.fillStyle=neon;c.globalAlpha=.8;c.font='600 9px "IBM Plex Mono", ui-monospace, monospace';c.fillText(`${String(k+1).padStart(2,'0')} / ${names.length}`,0,16);
  c.globalAlpha=1;c.shadowBlur=10+2*Math.sin(t*3+k);c.font='700 21px Inter, "Arial Narrow", Arial, sans-serif';c.fillText(lab,0,39);c.shadowBlur=0;c.restore();
  const fx=w*(.5+.028*Math.sin(p*15)),fy=507+Math.sin(p*22)*22+Math.sin(t*.35)*3;figure(c,fx,fy, .88+.07*Math.sin(p*13),t,-.89+.25*Math.sin(p*14)+.035*Math.sin(t*.5));
  // A pair of loosened bronze scales, suspended independently of the body.
  for(let i=0;i<3;i++){const xx=fx+45+i*12+Math.sin(t*.2+i)*3,yy=fy-37-i*27;c.save();c.translate(xx,yy);c.rotate(t*.25+i*2);poly(c,i===1?'#8c89bd':SITE.comment,-1,-3,2,-1,1,3,-2,2);c.restore();}
  }
  c.setTransform(1,0,0,1,0,0);if(grain&&!bare){c.fillStyle=grain;c.fillRect(0,0,canvas.width,canvas.height);}
 }return {resize,render,hit};
}
