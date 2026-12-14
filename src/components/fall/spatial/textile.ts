import * as THREE from 'three';
import type {CityKit, XYZ} from './types';
import {uptownPoint} from './newYork';

/** Small pieces of actual street typography. One atlas shared by the enamel blades,
 * and the bronze fascia. No external fonts or imagery. */
export function dressCorner(kit:CityKit, opacity:{value:number}) {
  if(typeof document==='undefined')return;
  const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;
  const c=cv.getContext('2d')!;
  const labels=['E 31 ST','5 AV','T E X T I L E   B U I L D I N G'];
  const rnd=(a:number,b:number)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
  /** Hand lettering: every glyph set on its own, a hair off the baseline and the square, in four passes
   * (cyan and magenta plates slipped out of register, the ink, the fill) like a screen-printed poster. */
  function letters(text:string,cx:number,cy:number,maxW:number,font:string,fill:string,ink:string,seed:number,track:number,plate:number,inkW:number){
    c.font=font;c.textBaseline='middle';c.textAlign='left';
    const chars=Array.from(text),ws=chars.map(ch=>c.measureText(ch).width+track);
    let total=ws.reduce((a,b)=>a+b,0)-track;const k=Math.min(1,maxW/total);total*=k;
    const pass=(color:string,dx:number,dy:number,stroke:number)=>{
      let x=cx-total/2;
      c.fillStyle=color;c.strokeStyle=color;c.lineJoin='round';c.lineWidth=stroke;
      chars.forEach((ch,i)=>{
        const j=rnd(seed,i),jy=(j-.5)*5,rot=(rnd(seed+1,i)-.5)*.045;
        c.save();c.translate(x+dx,cy+jy+dy);c.rotate(rot);c.scale(k,1);
        if(stroke>0)c.strokeText(ch,0,0);else c.fillText(ch,0,0);
        c.restore();x+=ws[i]*k;
      });
    };
    pass('rgba(40,200,220,.75)',-plate,plate*.5,0);
    pass('rgba(230,60,150,.7)',plate,-plate*.4,0);
    pass(ink,inkW*.9,inkW*1.1,inkW*2.2);pass(ink,0,0,inkW*2.2);
    pass(fill,0,0,0);
  }
  /** Brush weather: horizontal strokes of a slightly different value, a few chips worn to the ground colour. */
  function brush(y:number,h:number,light:string,dark:string,seed:number){
    for(let i=0;i<46;i++){
      const w=120+rnd(seed,i)*420,x=rnd(seed+2,i)*1024-80,yy=y+8+rnd(seed+3,i)*(h-16);
      c.fillStyle=rnd(seed+4,i)<.5?light:dark;c.globalAlpha=.07+.1*rnd(seed+5,i);
      c.fillRect(x,yy,w,2+rnd(seed+6,i)*5);
    }
    c.globalAlpha=1;
  }
  /** Ben-Day dots across the lower-right shade of a plate. */
  function dots(x0:number,y0:number,w:number,h:number,color:string){
    c.fillStyle=color;
    for(let r=0,yy=y0;yy<y0+h;yy+=9,r++)for(let xx=x0+(r%2)*4.5;xx<x0+w;xx+=9){
      const f=Math.min(1,((xx-x0)/w)*.55+((yy-y0)/h)*.6);
      const rad=Math.max(0,f*f*3.6-.4);if(rad<.3)continue;
      c.beginPath();c.arc(xx,yy,rad,0,6.283);c.fill();
    }
  }
  for(let i=0;i<labels.length;i++){
    const y=i*256;
    if(i<2){
      // porcelain-enamel blade: deep green, a cream rule drawn with a wobble, heavy condensed capitals
      c.fillStyle='#0d5f4c';c.fillRect(0,y,1024,256);
      brush(y,256,'#2c8a6c','#06382d',i*9+1);
      dots(512,y+30,500,220,'rgba(5,30,35,.55)');
      c.lineJoin='round';
      for(const [lw,col] of [[15,'#06251f'],[8,'#fff1c9']] as [number,string][]){
        c.strokeStyle=col;c.lineWidth=lw;c.beginPath();
        const m=lw>10?0:1.5;
        c.moveTo(24+m,y+24+m);
        for(let k=1;k<=20;k++)c.lineTo(24+(k/20)*976+rnd(i,k)*2,y+24+m+rnd(i,k+40)*2);
        for(let k=1;k<=6;k++)c.lineTo(1000-m+rnd(i,k+80)*2,y+24+(k/6)*208+rnd(i,k+90)*2);
        for(let k=1;k<=20;k++)c.lineTo(1000-(k/20)*976+rnd(i,k+100)*2,y+232-m+rnd(i,k+120)*2);
        for(let k=1;k<=6;k++)c.lineTo(24+m+rnd(i,k+130)*2,y+232-(k/6)*208+rnd(i,k+140)*2);
        c.closePath();c.stroke();
      }
      letters(labels[i],512,y+132,900,'900 196px "Arial Narrow","Helvetica Neue",Impact,sans-serif','#fff3d0','#06251f',i*7+3,6,3.5,3.5);
      c.fillStyle='rgba(255,236,190,.55)';c.fillRect(30,y+30,300,5); // the sun's catch along the top rule
    } else {
      // bronze fascia: plum-brown field, gold-leaf capitals with a black-brown line and a warm glow under them
      c.fillStyle='#3a2230';c.fillRect(0,y,1024,256);
      brush(y,256,'#6b4a3c','#1d1019',31);
      const g=c.createLinearGradient(0,y,0,y+256);g.addColorStop(0,'rgba(255,170,90,.0)');g.addColorStop(.55,'rgba(255,170,90,.22)');g.addColorStop(1,'rgba(255,170,90,0)');
      c.fillStyle=g;c.fillRect(0,y,1024,256);
      dots(0,y+10,1024,236,'rgba(12,6,16,.6)');
      c.strokeStyle='#d9a45c';c.lineWidth=5;c.strokeRect(16,y+16,992,224);
      c.strokeStyle='#1b0f18';c.lineWidth=3;c.strokeRect(26,y+26,972,204);
      for(let k=0;k<14;k++){const x=60+k*70.5;c.fillStyle='#d9a45c';c.beginPath();c.moveTo(x,y+34);c.lineTo(x+7,y+43);c.lineTo(x,y+52);c.lineTo(x-7,y+43);c.fill();c.beginPath();c.moveTo(x,y+222);c.lineTo(x+7,y+213);c.lineTo(x,y+204);c.lineTo(x-7,y+213);c.fill();}
      letters(labels[i],512,y+128,900,'bold 92px "Georgia","Times New Roman",serif','#ffd88f','#140a12',29,2,3,2.6);
    }
  }
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{atlas:{value:tex},opacity},
    vertexShader:`varying vec2 st;varying float light;void main(){st=uv;light=.82+.2*normal.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D atlas;uniform float opacity;varying vec2 st;varying float light;void main(){vec3 c=texture2D(atlas,st).rgb*light;float gl=abs(fract(st.x*2.3-st.y*1.1)-.5);c+=vec3(.2,.1,.05)*(1.-smoothstep(.03,.05,gl))*(.4+.6*light);gl_FragColor=vec4(c,opacity);}`});
  material.addEventListener('dispose',()=>tex.dispose());
  function sign(i:number,at:XYZ,w:number,h:number,angle:number){
    // Rolled enamel on a folded steel blade. Re-use the painted trim
    // around the perimeter instead of stretching the lettering onto the bevel.
    const a=w/2,b=h/2,r=i===2?.027:.084,s=new THREE.Shape();
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);
    s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    const geo=new THREE.ExtrudeGeometry(s,{depth:i===2?.143:.054,bevelSegments:2,bevelSize:.019,bevelThickness:.021,curveSegments:5});
    geo.translate(0,0,i===2?-.143:-.054);
    const {position,uv}=geo.attributes;
    for(let j=0;j<position.count;j++){
      const u=Math.max(0,Math.min(1,.5+position.getX(j)/w)),v=Math.max(0,Math.min(1,.5+position.getY(j)/h));
      uv.setXY(j,.006+.988*u,(3-i+.012+.976*v)/4);
    }
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);mesh.name=labels[i];mesh.position.fromArray(at);mesh.rotation.y=angle;kit.add(mesh);
  }
  // The blades hang on the signal mast at the far (north-east) corner of 31st, faces toward the
  // uptown lens. The building's name moves onto the Fifth Avenue frieze over the central doors,
  // since its 31st Street front now faces away. Positions as authored, then turned with the set.
  sign(0,uptownPoint([-12.8,5.05,-37.61]),3.5,.82,-.05);
  sign(1,uptownPoint([-14.35,5.94,-38.82]),2.9,.76,-1.27);
  sign(2,[19.08,9.2,-3],11,.95,-Math.PI/2);
}
