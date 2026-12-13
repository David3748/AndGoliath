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
  for(let i=0;i<labels.length;i++){
    const y=i*256;
    c.fillStyle=i<2?'#00614e':'#402632';c.fillRect(0,y,1024,256);
    c.strokeStyle=c.fillStyle=i<2?'#fffbea':'#ffd89a';c.lineWidth=i<2?9:4;
    c.strokeRect(13,y+13,998,230);
    c.textAlign='center';c.textBaseline='middle';
    c.font=i<2?'bold 199px sans-serif':'bold 68px serif';
    c.fillText(labels[i],512,y+137,940);
  }
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{atlas:{value:tex},opacity},
    vertexShader:`varying vec2 st;varying float light;void main(){st=uv;light=.79+.18*normal.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D atlas;uniform float opacity;varying vec2 st;varying float light;void main(){gl_FragColor=vec4(texture2D(atlas,st).rgb*light,opacity);}`});
  material.addEventListener('dispose',()=>tex.dispose());
  function sign(i:number,at:XYZ,w:number,h:number,angle:number){
    const geo=new THREE.PlaneGeometry(w,h);
    const {position,uv}=geo.attributes;
    for(let j=0;j<position.count;j++){
      const u=uv.getX(j),v=uv.getY(j);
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
