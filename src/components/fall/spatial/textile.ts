import * as THREE from 'three';
import type {CityKit, XYZ} from './types';

/** Small pieces of actual street typography. One atlas shared by the enamel blades,
 * bronze fascia and the folded building banner. No external fonts or imagery. */
export function dressCorner(kit:CityKit, opacity:{value:number}) {
  if(typeof document==='undefined')return;
  const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;
  const c=cv.getContext('2d')!;
  const labels=['E 31 ST','5 AV','T E X T I L E   B U I L D I N G','295'];
  for(let i=0;i<4;i++){
    const y=i*256;
    c.fillStyle=i<2?'#00614e':i===2?'#402632':'#722138';c.fillRect(0,y,1024,256);
    c.strokeStyle=c.fillStyle=i<2?'#fffbea':'#ffd89a';c.lineWidth=i<2?9:4;
    c.strokeRect(13,y+13,998,230);
    c.textAlign='center';c.textBaseline='middle';
    c.font=i<2?'bold 199px sans-serif':i===2?'bold 68px serif':'bold 226px serif';
    if(i<3)c.fillText(labels[i],512,y+137,940);
    else {
      c.save();c.translate(512,y+128);c.scale(8.8,1);
      c.font='bold 83px serif';
      for(let k=0;k<3;k++)c.fillText(labels[i][k],0,(k-1)*70+5);
      c.restore();
    }
  }
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{atlas:{value:tex},opacity},
    vertexShader:`varying vec2 st;varying float light;void main(){st=uv;light=.79+.18*normal.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D atlas;uniform float opacity;varying vec2 st;varying float light;void main(){gl_FragColor=vec4(texture2D(atlas,st).rgb*light,opacity);}`});
  material.addEventListener('dispose',()=>tex.dispose());
  function sign(i:number,at:XYZ,w:number,h:number,angle:number){
    const geo=new THREE.PlaneGeometry(w,h,i===3?24:1,i===3?12:1);
    const {position,uv}=geo.attributes;
    for(let j=0;j<position.count;j++){
      const u=uv.getX(j),v=uv.getY(j);
      if(i===3){
        const drop=1-v;
        position.setZ(j,drop*(.21*Math.sin(11*u-3*v)+.11*Math.sin(6*u+2*v)));
        position.setX(j,position.getX(j)+drop*.32);
        position.setY(j,position.getY(j)+drop*.12*Math.sin(10*u));
      }
      uv.setXY(j,.006+.988*u,(3-i+.012+.976*v)/4);
    }
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);mesh.name=labels[i];mesh.position.fromArray(at);mesh.rotation.y=angle;kit.add(mesh);
  }
  sign(0,[-12.8,5.05,-52.39],3.5,.82,-.05);
  sign(1,[-14.35,5.94,-51.18],2.9,.76,1.27);
  sign(2,[-26.5,4.12,-51.76],11,.95,0);
  for(const y of [25,35.4])kit.box({at:[-17.4,y,-57.1],size:[5.8,.14,.14],color:'#191524',surface:'metal'});
  sign(3,[-17.3,30.13,-57.1],4.35,10.4,0);
}
