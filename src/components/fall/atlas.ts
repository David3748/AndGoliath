// The suspended atlas: four offset ink plates, drawn once at the current screen size.
// All coordinates are printer's units (1000 per frame height); nothing is downloaded.
type Pen = CanvasRenderingContext2D;
const tau = 2*Math.PI;
// The site's own tokens (tailwind.config.js, globals.css, the Writing page's reading-room):
// background #0F111D, current-line #1A1D2E, comment #6272A4, primary #B39DFF, pink #FF79C6,
// cyan #8BE9FD, yellow #F1FA8C, green #50FA7B, orange #FFB86C, red #FF5555, foreground #F8F8F2.
export const SITE = { bg:'#0F111D', line:'#1A1D2E', comment:'#6272A4', primary:'#B39DFF', pink:'#FF79C6', cyan:'#8BE9FD', yellow:'#F1FA8C', green:'#50FA7B', orange:'#FFB86C', red:'#FF5555', fg:'#F8F8F2', muted:'#9185ba', rule:'#3b2f5d' };
function random(seed:number){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function poly(c:Pen, fill:string,...pts:number[]){c.fillStyle=fill; c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();}
function line(c:Pen,col:string,width:number,...pts:number[]){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.strokeStyle=col;c.lineWidth=width;c.stroke();}
export const PLACES = ['New York','Washington','Florence','Baltimore','Rome','New York','Florence','Baltimore','Washington','Rome'];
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
function landmark(c:Pen,x:number,y:number,s:number,place:string){
 c.save();c.translate(x,y);c.scale(s,s);const a='#2b2f52',b=SITE.line,hi=SITE.comment,lit=SITE.pink;
 const rect=(x:number,y:number,w:number,h:number,col=a)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 if(place==='Washington'){
   poly(c,a,-37,-250,37,-250,17,195,0,231,-17,195);poly(c,hi,-37,-250,-2,-250,0,231,-17,195);poly(c,b,0,231,17,195,0,199);rect(7,187,4,2,SITE.red);
 }else if(place==='Florence'){
   rect(-70,-200,140,270);rect(-82,58,164,18,b);poly(c,'#7f4a72',-79,76,79,76,66,111,42,150,9,182,-9,182,-42,150,-66,111);
   for(const n of [-1,-.58,0,.58,1]){line(c,'#c48ab4',2.8,n*76,77,n*61,117,n*33,155,n*7,182);}
   rect(-9,180,18,18,hi);poly(c,b,-10,198,10,198,0,211);line(c,b,2,0,209,0,221);line(c,b,2,-4,216,4,216);
   for(let i=-55;i<60;i+=27){c.fillStyle=b;c.beginPath();c.arc(i,48,7,0,tau);c.fill();}
 }else if(place==='Rome'){
   rect(-100,-160,200,207);poly(c,hi,-111,46,111,46,101,69,-101,69);c.fillStyle=a;c.beginPath();c.ellipse(0,68,97,48,0,0,Math.PI);c.fill();
   for(let j=0;j<5;j++){const w=91-j*7;rect(-w,70+j*5,w*2,1.5,hi);}rect(-12,114,24,3,b);for(let i=-92;i<100;i+=23){rect(i,-60,5,103,hi);}
 }else if(place==='Baltimore'){
   rect(-88,-170,176,239,b);for(let i=-75;i<80;i+=17){rect(i,-35,8,94,a);}
   for(let i=0;i<3;i++){rect(-74+i*56,67,10,25+i*8);rect(-76+i*56,91+i*8,14,3,lit);}
   for(let i=-58;i<62;i+=23){line(c,hi,2,i,60,i+16,118);line(c,hi,2,i,118,i+16,60);}
   c.save();c.translate(0,108);c.font='italic 700 25px "Crimson Text", Georgia';c.fillStyle=SITE.red;c.shadowColor=SITE.red;c.shadowBlur=9;c.textAlign='center';c.fillText('Domino Sugars',0,0);c.shadowBlur=0;c.restore();
 }else{
   const blocks=[[-64,-170,128,190],[-49,20,98,34],[-34,54,68,65],[-23,119,46,27],[-13,146,26,24],[-7,170,14,26]];
   blocks.forEach(([x,y,w,h])=>{rect(x,y,w,h);rect(x+w*.7,y,w*.3,h,b);for(let i=x+4;i<x+w*.67;i+=6)rect(i,y+1,1.8,h-2,hi);rect(x,y+h-2,w,2,lit);});line(c,b,3,0,196,0,229);line(c,lit,1,0,225,0,242);
 }
 c.restore();
}
function layer(w:number,h:number,dpr:number,level:number,k:number){
 const cv=document.createElement('canvas');cv.width=Math.ceil(w*dpr);cv.height=Math.ceil(h*dpr);const c=cv.getContext('2d')!;c.scale(dpr,dpr);const r=random(301+k*1207+level*2077);
 for(let x=-40,i=0;x<w+80;i++){
   const width=(14+level*4+r()*(15+level*15)); const edge=Math.min(1,Math.abs((x-w*.48)/(w*.52)));
   const ht=level===0?215+80*r():level===1?136+r()*96:level===2?90+r()*106+40*edge:35+95*r()+edge*edge*(60+130*r());
   tower(c,x,width,ht,level,Math.floor(r()*1e8));x+=width*(.72+r()*.38);
 }
 if(level===2){const landX=w*(k%2?.65:.34);landmark(c,landX,127, .77,PLACES[k]);}
 c.globalCompositeOperation='source-atop';
 const wash=c.createLinearGradient(0,60,0,330);wash.addColorStop(0,'rgba(165,151,201,0)');wash.addColorStop(1,`rgba(169,156,208,${[.55,.4,.26,.12][level]})`);c.fillStyle=wash;c.fillRect(0,0,w,h);
 c.fillStyle=level<2?'#c9bdec':'#9d93c9';
 for(let yy=110;yy<330;yy+=4.2){c.globalAlpha=(yy-110)/220*[.34,.3,.22,.1][level];for(let x=(Math.round(yy/4.2)%2)*2.1;x<w;x+=4.2)c.fillRect(x,yy,.95,.95);}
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
 function resize(cw?:number,ch?:number,dpr?:number){W=cw??canvas.clientWidth;H=ch??canvas.clientHeight;if(!W||!H)return;const dp=dpr??Math.min(1.55,window.devicePixelRatio);canvas.width=W*dp;canvas.height=H*dp;w=W/H*1000;ratio=canvas.height/1000;cache.clear();sky=document.createElement('canvas');sky.width=canvas.width;sky.height=canvas.height;const g=sky.getContext('2d')!;g.scale(ratio,ratio);
  const bg=g.createLinearGradient(0,0,w*.12,1000);[[0,'#7c75a6'],[.24,'#a597c9'],[.40,'#a99cd0'],[.62,'#7173a7'],[.84,'#454c80'],[1,'#2a2e52']].forEach(([n,s])=>bg.addColorStop(+n,String(s)));g.fillStyle=bg;g.fillRect(0,0,w+1,1000);
  // soft glow of open air around the figure (primary, lifted)
  const glow=g.createRadialGradient(w*.48,360,0,w*.48,360,Math.max(w,1000)*.55);glow.addColorStop(0,'rgba(212,198,246,.62)');glow.addColorStop(.38,'rgba(179,157,255,.20)');glow.addColorStop(1,'rgba(179,157,255,0)');g.fillStyle=glow;g.fillRect(0,0,w+1,1000);
  // the site's aurora texture (Writing page): pink from the top right, cyan from the top left
  const au1=g.createRadialGradient(w*.86,40,0,w*.86,40,620);au1.addColorStop(0,'rgba(255,121,198,.20)');au1.addColorStop(1,'rgba(255,121,198,0)');g.fillStyle=au1;g.fillRect(0,0,w+1,1000);
  const au2=g.createRadialGradient(w*.12,120,0,w*.12,120,560);au2.addColorStop(0,'rgba(139,233,253,.12)');au2.addColorStop(1,'rgba(139,233,253,0)');g.fillStyle=au2;g.fillRect(0,0,w+1,1000);
  // settle into the site's background at the foot of the frame
  const foot=g.createLinearGradient(0,700,0,1000);foot.addColorStop(0,'rgba(15,17,29,0)');foot.addColorStop(1,'rgba(15,17,29,.42)');g.fillStyle=foot;g.fillRect(0,0,w+1,1000);
  // Gauzy wind-sheared clouds: fine offset fields, not opaque horizontal stripes.
  const r=random(31);for(let j=0;j<35;j++){const x=r()*w,y=200+r()*355,rx=30+r()*160,ry=2+r()*7;g.save();g.translate(x,y);g.rotate(-.065);g.scale(rx,ry);const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,'rgba(232,222,255,.075)');f.addColorStop(1,'rgba(232,222,255,0)');g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();}
  const tile=document.createElement('canvas');tile.width=tile.height=160;const tc=tile.getContext('2d')!,data=tc.createImageData(160,160);for(let i=0;i<data.data.length;i+=4){const n=r()>.5?255:0;data.data[i]=data.data[i+1]=data.data[i+2]=n;data.data[i+3]=r()*17;}tc.putImageData(data,0,0);grain=c.createPattern(tile,'repeat');
 }
 let signBounds=[0,0,0,0]; const hit=(x:number,y:number)=>x>=signBounds[0]&&x<=signBounds[2]&&y>=signBounds[1]&&y<=signBounds[3];
 function render(p:number,t:number,stage:number,bare=false){if(!sky||!W)return;const k=Math.max(0,Math.min(PLACES.length-1,Math.round(stage)));const off=stage-k;const overscan=112; c.setTransform(1,0,0,1,0,0);c.drawImage(sky,0,0);c.scale(ratio,ratio);
  for(let l=0;l<4;l++){const key=`${l}/${k}`;if(!cache.has(key)){for(const id of Array.from(cache.keys()))if(id.startsWith(`${l}/`))cache.delete(id);cache.set(key,layer(w+2*overscan,460,Math.min(1.4,ratio),l,k));}const dx=-overscan-off*(22+19*l)+Math.sin(t*.07+l*.4)*(l+1)*1.25,dy=-11+off*(l*14+6);c.drawImage(cache.get(key)!,dx,dy,w+overscan*2,460);}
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
