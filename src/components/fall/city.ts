import * as THREE from 'three';
import type { FallPanel } from './content';

// The leap-of-faith city: his cities' skylines, which hang upside-down once the camera flips.
// Unlit materials + fog, so towers fade into the lavender haze like the film.

export const HAZE = new THREE.Color('#a29dcf');
const NEON = ['#ff3fa4', '#38f0e0', '#5fd4ff', '#ffd36b', '#c86bff'];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function windowTexture(seed: number, density: number) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#1b1c45'; x.fillRect(0, 0, 64, 128);
  const r = rng(seed);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 8; i++) {
    const v = r();
    if (v < density) {
      x.fillStyle = NEON[Math.floor(r() * NEON.length)];
      x.globalAlpha = 0.55 + r() * 0.45;
    } else { x.fillStyle = '#262961'; x.globalAlpha = 0.6; }
    x.fillRect(i * 8 + 2, j * 4 + 1, 4, 2);
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  return t;
}

function towerMaterials(seed: number) {
  const tex = [0.05, 0.1, 0.18].map((d, i) => windowTexture(seed + i * 17, d));
  return tex.map((t) => new THREE.MeshBasicMaterial({ map: t, color: '#ffffff', fog: true }));
}

function boxTower(w: number, h: number, d: number, mat: THREE.MeshBasicMaterial) {
  const g = new THREE.BoxGeometry(w, h, d);
  // scale UVs so windows stay window-sized
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, w / 6), uv.getY(i) * Math.max(1, h / 14));
  return new THREE.Mesh(g, mat);
}

export interface Sign { mesh: THREE.Mesh; canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; k: number; lastBoil: number; hover: boolean }

export function drawSign(canvas: HTMLCanvasElement, p: FallPanel, k: number, flicker: number, hover: boolean) {
  const x = canvas.getContext('2d')!;
  const W = canvas.width, H = canvas.height;
  x.clearRect(0, 0, W, H);
  x.fillStyle = '#120f2e'; x.fillRect(0, 0, W, H);
  const col = NEON[k % NEON.length];
  x.strokeStyle = col; x.lineWidth = 8; x.globalAlpha = 0.9; x.strokeRect(14, 14, W - 28, H - 28);
  x.globalAlpha = 1;
  x.font = `${Math.floor(H * 0.42)}px Bangers, Impact, sans-serif`;
  let fs = Math.floor(H * 0.42);
  while (x.measureText(p.title.toUpperCase()).width > W - 70 && fs > 30) { fs -= 4; x.font = `${fs}px Bangers, Impact, sans-serif`; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = col; x.shadowBlur = hover ? 40 : 24;
  x.fillStyle = flicker === 1 && k % 3 === 0 ? '#5a4a7a' : (hover ? '#ffffff' : col);
  x.fillText(p.title.toUpperCase(), W / 2, H * 0.46);
  x.shadowBlur = 0;
  x.font = `${Math.floor(H * 0.12)}px "Comic Neue", sans-serif`;
  x.fillStyle = '#ffd36b';
  x.fillText(String(k + 1).padStart(2, '0') + ' · ' + p.href, W / 2, H * 0.8);
}

export function buildCity(groundY: number, fallTop: number, panels: FallPanel[], signY: (k: number) => number) {
  const group = new THREE.Group();
  const mats = towerMaterials(7);
  const dark = new THREE.MeshBasicMaterial({ color: '#1b1c45', fog: true });
  const r = rng(42);

  // Field of towers away from his fall line (he falls at x≈0, z≈-1.6; camera sits at +z)
  for (let i = 0; i < 150; i++) {
    let x = (r() - 0.5) * 320, z = -20 - r() * 260;
    if (r() < 0.35) { x = (r() < 0.5 ? -1 : 1) * (14 + r() * 40); z = -8 - r() * 40; }
    const w = 6 + r() * 12, d = 6 + r() * 12;
    const top = groundY + 30 + Math.pow(r(), 1.6) * (fallTop - groundY - 30) * 0.8;
    const h = top - groundY;
    const m = boxTower(w, h, d, mats[Math.floor(r() * 3)]);
    m.position.set(x, groundY + h / 2, z);
    group.add(m);
    // setbacks / crowns
    if (r() < 0.4) {
      const c = boxTower(w * 0.6, 10 + r() * 20, d * 0.6, mats[Math.floor(r() * 3)]);
      c.position.set(x, top + c.geometry.parameters.height / 2, z);
      group.add(c);
    }
  }

  const landmark = (obj: THREE.Object3D, x: number, z: number, top: number) => {
    obj.position.set(x, top, z);
    group.add(obj);
  };
  const mid = groundY + (fallTop - groundY) * 0.45;
  // NYC: an Empire State stepped tower with spire
  {
    const g = new THREE.Group();
    const steps = [[22, 120], [16, 30], [11, 18], [7, 12], [4, 10]];
    let y = 0;
    steps.forEach(([w, h]) => { const b = boxTower(w, h, w, mats[1]); b.position.y = y + h / 2; g.add(b); y += h; });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 30, 6), dark); spire.position.y = y + 15; g.add(spire);
    landmark(g, -46, -70, mid - 140);
  }
  // DC: Washington Monument + Capitol dome
  {
    const g = new THREE.Group();
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 150, 4), new THREE.MeshBasicMaterial({ color: '#3a3a72', fog: true }));
    ob.rotation.y = Math.PI / 4; ob.position.y = 75; g.add(ob);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(3.3, 12, 4), ob.material); tip.rotation.y = Math.PI / 4; tip.position.y = 156; g.add(tip);
    const blink = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3fa4', fog: true })); blink.position.y = 162; g.add(blink);
    landmark(g, 52, -60, groundY);
    const cap = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 14, 24), mats[0]); drum.position.y = 7; cap.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dark); dome.position.y = 14; cap.add(dome);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 8, 10), dark); lantern.position.y = 30; cap.add(lantern);
    const base = boxTower(60, 70, 30, mats[0]); base.position.y = -35; cap.add(base);
    landmark(cap, 95, -120, groundY + 70);
  }
  // Florence: the Duomo, a ribbed brick-red dome; Rome: a broad dome
  {
    const g = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 18, 8), mats[0]); drum.position.y = 9; g.add(drum);
    const domeG = new THREE.SphereGeometry(16, 8, 10, 0, Math.PI * 2, 0, Math.PI / 2); domeG.scale(1, 1.35, 1);
    const dome = new THREE.Mesh(domeG, new THREE.MeshBasicMaterial({ color: '#6a2c4e', fog: true })); dome.position.y = 18; g.add(dome);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 9, 8), dark); lantern.position.y = 43; g.add(lantern);
    const base = boxTower(40, 90, 40, mats[0]); base.position.y = -45; g.add(base);
    landmark(g, -105, -140, groundY + 90);
    const rome = g.clone(); rome.scale.set(1.3, 0.8, 1.3);
    landmark(rome, 150, -200, groundY + 70);
  }
  // Baltimore: the Domino Sugars neon on a factory block
  const sugarC = document.createElement('canvas'); sugarC.width = 512; sugarC.height = 128;
  {
    const x = sugarC.getContext('2d')!;
    x.fillStyle = '#120f2e'; x.fillRect(0, 0, 512, 128);
    x.font = '84px Bangers, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#ff3b3b'; x.shadowBlur = 20; x.fillStyle = '#ff5a5a'; x.fillText('DOMINO SUGARS', 256, 68);
  }
  const sugarTex = new THREE.CanvasTexture(sugarC); sugarTex.colorSpace = THREE.SRGBColorSpace;
  {
    const g = new THREE.Group();
    const block = boxTower(50, 80, 26, mats[2]); block.position.y = -40; g.add(block);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(44, 11), new THREE.MeshBasicMaterial({ map: sugarTex, fog: true }));
    s.position.set(0, 7, 13.2); g.add(s);
    landmark(g, -20, -110, groundY + 110);
  }

  // Page signs: lit billboards on towers right beside his fall, one per section
  const signs: Sign[] = panels.map((p, k) => {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 200;
    drawSign(canvas, p, k, 0, false);
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const side = k % 2 ? -1 : 1;
    const y = signY(k);
    const x = side * (11 + (k % 3) * 2.5), z = -9 - (k % 2) * 4;
    const tw = 9, top = y + 6 + (k % 3) * 4;
    const tower = boxTower(tw, top - groundY, 8, mats[k % 3]);
    tower.position.set(x + side * 3, groundY + (top - groundY) / 2, z - 4.2);
    group.add(tower);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 3.6), new THREE.MeshBasicMaterial({ map: tex, fog: false, transparent: true }));
    mesh.position.set(x, y, z);
    mesh.userData.k = k;
    group.add(mesh);
    return { mesh, canvas, tex, k, lastBoil: -1, hover: false };
  });

  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.Mesh).userData.k && (o as THREE.Mesh).userData.k !== 0) (o as THREE.Mesh).raycast = () => {}; });
  return { group, signs };
}
