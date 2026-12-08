import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import * as THREE from 'three';
import { buildGoliath, poseGoliath, inked, toon } from './goliath';
import { makePost } from './post';
import { makeAtlas, PLACES } from './atlas';
import styles from './Plate.module.css';
import { FALL_PANELS, SOCIAL } from './content';
import { drawSign, HAZE, type Sign } from './city';

// ---------- the scroll timeline ----------
const N = FALL_PANELS.length;
const P_TIP_END = 0.1;     // he's horizontal and falling by here
const P_FIRST = 0.16;      // first panel's closest pass
const P_LAST = 0.86;       // last panel's closest pass
const P_LAND = 0.955;      // back hits the ground
const panelPeak = (k: number) => P_FIRST + (k / (N - 1)) * (P_LAST - P_FIRST);

// fall distance as a function of progress: slow near each panel so it can be read
const TABLE = 2048;
const fallTable = new Float32Array(TABLE + 1);
(() => {
  let s = 0;
  for (let i = 0; i <= TABLE; i++) {
    const p = i / TABLE;
    let v = 0;
    if (p < 0.05) v = 0;
    else if (p < P_TIP_END + 0.02) v = ((p - 0.05) / 0.07) * 1.0;
    else if (p < P_LAND) {
      v = 1.0;
      for (let k = 0; k < N; k++) v -= 0.78 * Math.exp(-((p - panelPeak(k)) ** 2) / (2 * 0.016 ** 2));
      v = Math.max(0.12, v);
      // ease into the landing
      if (p > P_LAND - 0.04) v *= 1.0 + (p - (P_LAND - 0.04)) * 30;
    } else v = 0;
    s += v / TABLE;
    fallTable[i] = s;
  }
  const scale = 230 / fallTable[TABLE];
  for (let i = 0; i <= TABLE; i++) fallTable[i] *= scale;
})();
function F(p: number) {
  const x = Math.min(1, Math.max(0, p)) * TABLE;
  const i = Math.floor(x), f = x - i;
  return fallTable[i] + (fallTable[Math.min(TABLE, i + 1)] - fallTable[i]) * f;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Goliath's body center while lying back (root at heels, head toward -Z)
function center(p: number) {
  const tip = smooth(0.0, P_TIP_END, p);
  const ang = tip * Math.PI / 2;
  // chest point (1.9 up the body) rotated backwards around the heels
  return new THREE.Vector3(0, Math.cos(ang) * 1.9 - F(p), -Math.sin(ang) * 1.9);
}
const ROLL = (p: number) => smooth(P_TIP_END, P_LAND, p) * Math.PI * 1.25 + Math.sin(p * 18) * 0.06;

interface Layout { dist: number; ox: number; oy: number; camLift: number; landscape: boolean }
function layoutFor(aspect: number): Layout {
  const landscape = aspect > 1.05;
  const tanH = Math.tan(THREE.MathUtils.degToRad(25));
  if (landscape) {
    const dist = 5.8;
    const halfW = dist * tanH * aspect;
    return { dist, ox: Math.min(halfW * 0.46, halfW - 1.8), oy: 0, camLift: 10, landscape };
  }
  // portrait: panel fits the width and passes in the lower half, Goliath rides high
  const dist = Math.max(4.2, 3.3 / (2 * tanH * aspect) / 0.95);
  return { dist, ox: 0, oy: -dist * tanH * 0.3, camLift: 13, landscape };
}

// Camera on the fall: above his chest, looking down, rolling (the world turning over)
function fallCam(p: number, L: Layout) {
  // leap of faith: camera off to the side, upside-down, looking slightly down toward the city,
  // so the towers hang from the top of the frame and the sky fills the bottom
  const c = center(p);
  const dist = L.landscape ? 34 : 44;
  const land = smooth(P_LAND - 0.03, 1.0, p);
  const pos = new THREE.Vector3(c.x + Math.sin(p * 7) * 2, c.y + 1 + land * 4, c.z + dist - land * 14);
  const look = c.clone().add(new THREE.Vector3(0, (L.landscape ? -4 : -6) * (1 - land), 0));
  const m = new THREE.Matrix4().lookAt(pos, look, new THREE.Vector3(Math.sin(p * 5) * 0.05, -1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  // the landing: rise overhead and look straight down at him on his back (head toward -Z = top of frame)
  const lb = smooth(0.925, 0.952, p);
  if (lb > 0) {
    const over = new THREE.Vector3(c.x, c.y + (L.landscape ? 9.5 : 15) + smooth(P_LAND, 1, p) * 2.5, c.z + 0.6);
    const mo = new THREE.Matrix4().lookAt(over, c, new THREE.Vector3(0, 0, -1));
    const qo = new THREE.Quaternion().setFromRotationMatrix(mo);
    pos.lerp(over, lb); q.slerp(qo, lb);
  }
  return { pos, q };
}
const STAND_POS = new THREE.Vector3(1.4, 0.7, 8.4);
const STAND_LOOK = new THREE.Vector3(0, 2.7, 0);

export default function GoliathFall() {
  const router = useRouter();
  const mountRef = useRef<HTMLDivElement>(null);
  const atlasRef = useRef<HTMLCanvasElement>(null);
  const [knocked, setKnocked] = useState(false);
  const [progress, setProgress] = useState(0);
  const [crack, setCrack] = useState<{ x: number; y: number } | null>(null);
  const [thoom, setThoom] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const stateRef = useRef({ knockT: -1, knocked: false });

  useEffect(() => {
    const mount = mountRef.current!;
    const isMobile = window.matchMedia('(pointer: coarse)').matches;
    const sheet = atlasRef.current!;
    const atlas = makeAtlas(sheet);
    const stageAt = (p: number) => (p - P_FIRST) * (N - 1) / (P_LAST - P_FIRST);
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); }
    catch {
      // The illustrated route also works when WebGL is unavailable or out of contexts.
      const paint = () => { const p = Math.max(.16, Math.min(.999, window.scrollY / Math.max(1, document.documentElement.scrollHeight-innerHeight))); atlas.render(p,0,stageAt(p)); setProgress(p); };
      const size = () => {atlas.resize(); paint();};sheet.style.opacity='1';setKnocked(true);const requested=Number(new URLSearchParams(location.search).get('p'));if(requested>0)window.scrollTo(0,requested*(document.documentElement.scrollHeight-innerHeight));size();window.addEventListener('resize',size);window.addEventListener('scroll',paint);return ()=>{window.removeEventListener('resize',size);window.removeEventListener('scroll',paint);};
    }
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor('#0F111D');
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
    const post = makePost();
    (window as any).__dbg = { scene, camera, THREE, post, get rt() { return rt; }, get renderer() { return renderer; } };
    let rt = new THREE.WebGLRenderTarget(2, 2, { samples: 0 });

    // Lights: warm key, cyan/magenta rims (the Spider-Verse split)
    scene.add(new THREE.AmbientLight('#5b4a8a', 0.9));
    const key = new THREE.DirectionalLight('#ffd6a0', 2.6); key.position.set(4, 8, 6); scene.add(key);
    const rimC = new THREE.DirectionalLight('#00e5ff', 2.0); rimC.position.set(-6, 3, -5); scene.add(rimC);
    const rimM = new THREE.DirectionalLight('#ff2e88', 2.2); rimM.position.set(6, -4, -6); scene.add(rimM);

    // Sky / void dome
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(300, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: { sun: { value: new THREE.Vector3(-0.25, 0.18, -1).normalize() }, leap: { value: 0 }, sunAmt: { value: 1 } },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.9999; }`,
        fragmentShader: `varying vec3 vDir; uniform vec3 sun; uniform float leap; uniform float sunAmt;
          void main(){
            vec3 d = normalize(vDir);
            vec3 hor = vec3(0.32, 0.22, 0.36), top = vec3(0.018,0.026,0.08), deep = vec3(0.015,0.018,0.06), pit = vec3(.30,.17,.25);
            vec3 c = d.y > 0.0 ? mix(hor, top, pow(d.y, 0.6)) : mix(hor * 0.7, deep, pow(-d.y, 0.35));
            // glow at the bottom of the fall
            c = mix(c, pit, smoothstep(0.93, 1.0, -d.y) * 0.8);
            c = mix(c, vec3(1.0, 0.95, 0.6), smoothstep(0.980, 0.981, dot(d, sun)) * sunAmt);
            // god-rays around the sun
            float a = atan(d.x - sun.x, d.y - sun.y);
            c += vec3(1.0, 0.6, 0.4) * 0.012 * step(0.5, fract(a * 6.0)) * smoothstep(0.75, 0.98, dot(d, sun));
            // leap of faith: muted violet-blue sky, lavender haze at the horizon
            vec3 haze = vec3(0.64, 0.62, 0.82);
            vec3 lz = d.y > 0.0 ? mix(haze, vec3(0.33, 0.33, 0.60), pow(clamp(d.y * 2.2, 0.0, 1.0), 0.6)) : mix(haze, vec3(0.58, 0.56, 0.78), pow(-d.y, 0.5));
            c = mix(c, lz, leap);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    sky.raycast = () => {};
    scene.add(sky);

    // Ground: a cracked disc of shards that breaks when he falls through
    const shards: { m: THREE.Mesh; a: number; r: number; spin: THREE.Vector3; drop: number }[] = [];
    const groundGroup = new THREE.Group();
    scene.add(groundGroup);
    const groundMat = toon('#222840');
    const groundMat2 = toon('#33344d');
    const rings = [0, 2.2, 5, 9, 16, 40];
    for (let ri = 0; ri < rings.length - 1; ri++) {
      const segs = 6 + ri * 3;
      for (let si = 0; si < segs; si++) {
        const a0 = (si / segs) * Math.PI * 2 + ri * 0.4, a1 = ((si + 1) / segs) * Math.PI * 2 + ri * 0.4;
        const shape = new THREE.Shape();
        const r0 = rings[ri], r1 = rings[ri + 1];
        shape.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
        shape.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1);
        shape.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        shape.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0);
        const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, -0.35, -1.2);
        const m = inked(geo, (si + ri) % 2 ? groundMat : groundMat2, 0.03);
        groundGroup.add(m);
        shards.push({ m, a: (a0 + a1) / 2, r: (r0 + r1) / 2, spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), drop: 0.4 + Math.random() * 0.8 });
      }
    }
    // a few standing stones on the horizon of the Valley of Elah
    const stoneMat = toon('#53445c');
    for (let i = 0; i < 9; i++) {
      const g = new THREE.BoxGeometry(2 + Math.random() * 3, 4 + Math.random() * 6, 2);
      const m = inked(g, stoneMat, 0.05);
      const a = -2.2 + i * 0.5 + Math.random() * 0.2;
      m.position.set(Math.sin(a) * 30, 1.5, -Math.cos(a) * 30 - 6);
      m.rotation.set(0, a, (Math.random() - 0.5) * 0.2);
      groundGroup.add(m);
    }

    // Goliath
    const g = buildGoliath();
    scene.add(g.root);
    // flying helmet + spear doubles for the fall
    const helmetFly = g.helmet.clone(true);
    helmetFly.visible = false;
    scene.add(helmetFly);
    const spearFly = g.spear.clone(true);
    spearFly.visible = false;
    scene.add(spearFly);

    // The stone
    const stone = inked(new THREE.IcosahedronGeometry(0.16, 1), toon('#f8f8f2'), 0.03);
    stone.visible = false;
    scene.add(stone);

    // Speed lines around the shaft (they read as radial streaks from above)
    const speedGroup = new THREE.Group();
    scene.add(speedGroup);
    const speedLines: { m: THREE.Mesh; y0: number }[] = [];
    const lineCols = ['#F8F8F2', '#8BE9FD', '#FF79C6', '#F1FA8C'];
    for (let i = 0; i < 0; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), new THREE.MeshBasicMaterial({ color: lineCols[i % 4], transparent: true, opacity: 0.85 }));
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 22;
      m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 1.6);
      m.raycast = () => {};
      speedGroup.add(m);
      speedLines.push({ m, y0: Math.random() * 60 });
    }
    // Comic-page debris
    const debris: { m: THREE.Mesh; y0: number; spin: number }[] = [];
    const debCols = ['#F8F8F2', '#F1FA8C', '#FF79C6', '#8BE9FD', '#9580FF'];
    for (let i = 0; i < 0; i++) {
      const m = inked(new THREE.PlaneGeometry(0.7 + Math.random() * 0.8, 0.9 + Math.random()), new THREE.MeshBasicMaterial({ color: debCols[i % 5], side: THREE.DoubleSide }), 0.02);
      const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 12;
      m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 1.6);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      scene.add(m);
      debris.push({ m, y0: Math.random() * 80, spin: (Math.random() - 0.5) * 3 });
    }

    // The inverted city (his cities) with a lit sign per page
    // The city is the painted atlas plate (atlas.ts); no 3D signs to pick.
    const panels: Sign[] = [];
    scene.fog = new THREE.Fog(HAZE, 400, 900);
    // silhouette materials for the leap
    const silMat = new THREE.MeshBasicMaterial({ color: '#17153a' });
    const capeSil = new THREE.MeshBasicMaterial({ color: '#e3253f', side: THREE.DoubleSide });
    const origMats = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    g.root.traverse((o) => { const m = o as THREE.Mesh; const um = m.material as THREE.ShaderMaterial; if (m.isMesh && !(um && um.uniforms && um.uniforms.thickness)) origMats.set(m, m.material); });
    let silOn = false;
    const setSil = (on: boolean) => {
      if (on === silOn) return; silOn = on;
      origMats.forEach((mat, m) => { m.material = on ? (m === g.cape ? capeSil : silMat) : mat; });
    };

    // Landing panel: the ground he lands on is the last page
    const landCanvas = document.createElement('canvas');
    landCanvas.width = 1024; landCanvas.height = 1024;
    const landTex = new THREE.CanvasTexture(landCanvas);
    landTex.colorSpace = THREE.SRGBColorSpace;
    const drawLand = () => {
      const c = landCanvas.getContext('2d')!;
      const g0 = c.createRadialGradient(512, 512, 0, 512, 512, 720); g0.addColorStop(0, '#2b2f52'); g0.addColorStop(1, '#1A1D2E');
      c.fillStyle = g0; c.fillRect(0, 0, 1024, 1024);
      c.save(); c.translate(512, 512);
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 800, Math.sin(a) * 800); c.lineTo(Math.cos(a + 0.05) * 800, Math.sin(a + 0.05) * 800); c.fillStyle = i % 3 === 0 ? 'rgba(255,121,198,.16)' : 'rgba(179,157,255,.12)'; c.fill(); }
      c.strokeStyle = 'rgba(179,157,255,.5)'; c.lineWidth = 3;
      for (const r of [150, 245, 360]) { c.beginPath(); for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.2) { const rr = r + Math.sin(a * 7 + r) * 14; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.restore();
      c.fillStyle = 'rgba(98,114,164,.55)';
      for (let y = 0; y < 1024; y += 18) for (let x = 0; x < 1024; x += 18) { const r = Math.hypot(x - 512, y - 512) / 512 * 5; c.beginPath(); c.arc(x + (y / 18 % 2) * 9, y, Math.max(0, r - 1.2), 0, 7); c.fill(); }
      c.lineWidth = 10; c.strokeStyle = '#0F111D'; c.strokeRect(5, 5, 1014, 1014);
    };
    drawLand();
    const landMesh = inked(new THREE.BoxGeometry(60, 0.6, 60), [toon('#0F111D'), toon('#0F111D'), new THREE.MeshBasicMaterial({ map: landTex }), toon('#0F111D'), toon('#0F111D'), toon('#0F111D')] as unknown as THREE.Material, 0.05);
    landMesh.position.set(0, -F(1) - 0.75, -1.6);
    scene.add(landMesh);

    // ---------- sizing ----------
    let W = 1, H = 1;
    let L = layoutFor(1);
    const placePanels = () => {};
    const resize = () => {
      W = mount.clientWidth; H = mount.clientHeight;
      renderer.setSize(W, H, false);
      renderer.domElement.style.width = W + 'px';
      renderer.domElement.style.height = H + 'px';
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      rt.setSize(Math.floor(W * dpr), Math.floor(H * dpr));
      post.mat.uniforms.res.value.set(W * dpr, H * dpr);
      post.mat.uniforms.dpr.value = dpr;
      L = layoutFor(W / H);
      placePanels(); atlas.resize();
    };
    resize();
    window.addEventListener('resize', resize);

    // ---------- input ----------
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2(-9, -9);
    let hovered = -1;
    const onMove = (e: PointerEvent) => {
      ndc.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
    };
    const pickPanel = (): number => {
      if (!stateRef.current.knocked) return -1;
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(panels.map((p) => p.mesh), false);
      return hits.length ? (hits[0].object.userData.k as number) : -1;
    };
    let navigating = false;
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('[data-ui]')) return;
      ndc.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
      if (!stateRef.current.knocked) { knock(); return; }
      if (pSmooth > .14 && pSmooth < P_LAND) {
        const sk=Math.max(0,Math.min(N-1,Math.round(stageAt(pSmooth))));
        const px=(e.clientX/W)*(W/H)*1000,py=e.clientY/H*1000;
        if(atlas.hit(px,py)) router.push(FALL_PANELS[sk].href);
        return;
      }
      const k = pickPanel();
      if (k >= 0 && !navigating) {
        navigating = true;
        misregKick = 2.5;
        impactUntil = performance.now() + 120; impactMode = 3;
        setTimeout(() => router.push(FALL_PANELS[k].href), 260);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('click', onClick);

    // ---------- knock ----------
    let impactMode = 0, impactUntil = 0, misregKick = 0;
    let impactSeq: { at: number; mode: number }[] = [];
    const knock = () => {
      if (stateRef.current.knockT >= 0) return;
      stateRef.current.knockT = performance.now();
    };
    // Scrolling or keys before the knock also fire the sling
    const preScroll = (e: Event) => {
      if (!stateRef.current.knocked) { e.preventDefault(); knock(); }
    };
    window.addEventListener('wheel', preScroll, { passive: false });
    window.addEventListener('touchmove', preScroll, { passive: false });
    const onKey = (e: KeyboardEvent) => {
      if (!(e.target as HTMLElement).closest('[data-ui]') && !stateRef.current.knocked && [' ', 'Enter', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); knock(); }
    };
    window.addEventListener('keydown', onKey);

    // ---------- loop ----------
    let raf = 0;
    let pSmooth = 0, lastStep = -1, lastP = 0, vel = 0;
    let hitAmt = 0;
    let thoomDone = false;
    let lastPeak = -99;
    const headW = new THREE.Vector3();
    const tmpV = new THREE.Vector3();
    const start = performance.now();
    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    let frameTime=performance.now(), lastAtlas=-100, lastPos=-1;
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      (window as any).__gf = { frames: ((window as any).__gf?.frames || 0) + 1, p: pSmooth, cam: camera.position.toArray(), knocked: stateRef.current.knocked };
      const now = performance.now();
      const t = (now - start) / 1000;
      const st = stateRef.current;

      // stone flight + impact sequencing
      let preP = 0;
      if (st.knockT >= 0) {
        const k = (now - st.knockT) / 1000;
        g.head.getWorldPosition(headW); headW.y += 0.3; headW.z += 0.2;
        if (k < 0.32) {
          stone.visible = true;
          const from = camera.position.clone().add(new THREE.Vector3(-1.2, -1.0, -0.5));
          stone.position.lerpVectors(from, headW, k / 0.32);
          stone.rotation.x += 0.4;
          misregKick = Math.max(misregKick, 0.8);
        } else {
          if (stone.visible) {
            stone.visible = false;
            impactSeq = [{ at: now, mode: 1 }, { at: now + 70, mode: 2 }, { at: now + 140, mode: 3 }, { at: now + 210, mode: 0 }];
            misregKick = 3;
            const v = headW.clone().project(camera);
            setCrack({ x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100 });
          }
          hitAmt = Math.min(1, (k - 0.32) / 0.25);
          preP = Math.min(0.022, (k - 0.32) * 0.04);
          if (!st.knocked && k > 0.9) {
            st.knocked = true;
            setKnocked(true);
            document.body.style.overflow = '';
            window.scrollTo({ top: maxScroll() * 0.022, behavior: 'auto' });
          }
        }
      }
      if (impactSeq.length && now >= impactSeq[0].at) { impactMode = impactSeq[0].mode; impactSeq.shift(); }
      if (impactUntil && now > impactUntil && !impactSeq.length && impactMode === 3 && navigating) impactMode = 0;

      // scroll progress
      const target = st.knocked ? window.scrollY / maxScroll() : preP;
      const dtMs = Math.min(250, Math.max(3, now - frameTime));
      pSmooth += (target - pSmooth) * (reduce?1:1-Math.exp(-dtMs/85)); frameTime=now;
      const p = pSmooth;
      const plateAlpha=smooth(.084,.148,p)*(1-smooth(.938,.973,p));
      sheet.style.opacity=String(plateAlpha);
      if(plateAlpha>0 && (now-lastAtlas>(reduce?1000:41) || Math.abs(p-lastPos)>.0003)){atlas.render(p,reduce?0:t,stageAt(p));lastAtlas=now;lastPos=p;}
      if(plateAlpha>=1){
        if(Math.abs(p-progressShown)>.0015){progressShown=p;setProgress(p);}
        return;
      }
      vel = lerp(vel, Math.abs(p - lastP) * 60, 0.2);
      lastP = p;

      // --- Goliath transform (on ones, so the fall itself is smooth)
      const tip = smooth(0, P_TIP_END, p);
      g.root.position.set(0, -F(p), 0);
      g.body.rotation.set(-tip * Math.PI / 2 - Math.sin(t * 0.9) * 0.08 * smooth(0.1, 0.2, p) * (1 - smooth(P_LAND - 0.02, P_LAND, p)), 0, Math.sin(t * 0.7) * 0.1 * smooth(0.1, 0.2, p) * (1 - smooth(P_LAND - 0.02, P_LAND, p)));
      // pose on twos (12 fps)
      const step = Math.floor(t * 12);
      if (step !== lastStep) {
        lastStep = step;
        const fall = smooth(0.02, 0.09, p);
        const land = smooth(P_LAND - 0.005, P_LAND + 0.01, p);
        poseGoliath(g, { t: step / 12 * (p > 0.12 && p < P_LAND ? 0.35 : 1), hit: hitAmt * (1 - fall * 0.5), fall, land });
        g.helmet.visible = fall < 0.4;
        // panel line boil (only the near ones)
        panels.forEach((pp) => {
          const d = Math.abs(p - panelPeak(pp.k));
          const boil = Math.floor(t * 6) % 3;
          if (d < 0.06 && (boil !== pp.lastBoil || pp.hover !== (hovered === pp.k))) {
            pp.lastBoil = boil; pp.hover = hovered === pp.k;
            drawSign(pp.canvas, FALL_PANELS[pp.k], pp.k, boil, pp.hover);
            pp.tex.needsUpdate = true;
          }
        });
      }
      const c = center(p);
      // helmet + spear tumble alongside him once he's falling
      const flyK = smooth(0.06, 0.12, p) * (1 - smooth(P_LAND - 0.01, P_LAND, p));
      helmetFly.visible = !g.helmet.visible && p < 0.93;
      helmetFly.position.set(c.x + 2.2 * flyK + Math.sin(t * 1.3) * 0.4, c.y + 1.5 + Math.sin(t) * 0.3, c.z - 2.4 * flyK);
      helmetFly.rotation.set(t * 2.1, t * 1.3, t * 0.7);
      spearFly.visible = p > 0.03 && p < 0.93;
      spearFly.position.set(c.x - 3.0 * flyK - 0.5, c.y + 0.8, c.z + 1.2);
      spearFly.rotation.set(t * 0.8 + 1, t * 0.4, 0.5);

      // ground shards break away
      const brk = smooth(0.035, 0.12, p);
      shards.forEach((s) => {
        const near = Math.max(0, 1 - s.r / 12);
        const d = brk * near;
        const out = d * (2 + 10 * brk * s.drop);
        s.m.position.set(Math.cos(s.a) * out, -d * (F(p) * 0.55 * s.drop + 3 * near), Math.sin(s.a) * out);
        s.m.rotation.set(s.spin.x * d * 3, s.spin.y * d * 3, s.spin.z * d * 3);
        // never let a shard fill the lens
        tmpV.set(s.m.position.x + Math.cos(s.a) * s.r, s.m.position.y - 0.2, s.m.position.z - Math.sin(s.a) * s.r - 1.2);
        s.m.visible = brk < 0.02 || tmpV.distanceTo(camera.position) > 6 + s.r * 0.35;
      });
      groundGroup.visible = p < 0.088;

      // speed lines + debris wrap around the camera
      const camY = camera.position.y;
      const stretch = 1 + Math.min(18, vel * 140);
      speedLines.forEach((s) => {
        const span = 60;
        const y = camY - 8 - (((s.y0 + F(p) * 0.6) % span) + span) % span;
        s.m.position.y = y;
        s.m.scale.y = stretch * (0.5 + (s.y0 % 1));
        s.m.visible = p > 0.08 && p < P_LAND;
      });
      debris.forEach((d) => {
        const span = 80;
        d.m.position.y = camY - 4 - (((d.y0 + F(p) * 0.8) % span) + span) % span;
        d.m.rotation.x += d.spin * 0.01; d.m.rotation.y += d.spin * 0.013;
        d.m.visible = p > 0.07 && p < P_LAND;
      });

      // --- leap-of-faith mood
      const leap = smooth(0.1, 0.16, p) * (1 - smooth(0.925, 0.945, p));
      setSil(leap > 0.5);
      if (scene.fog) { (scene.fog as THREE.Fog).near = lerp(400, 70, leap); (scene.fog as THREE.Fog).far = lerp(900, 460, leap); landMesh.visible = p > P_LAND - 0.004; }
      (sky.material as THREE.ShaderMaterial).uniforms.leap.value = leap;
      (sky.material as THREE.ShaderMaterial).uniforms.sunAmt.value = 1 - smooth(0.035, 0.075, p);
      post.mat.uniforms.dotAmt.value = lerp(.38, 0.18, leap);
      helmetFly.visible = helmetFly.visible && leap < 0.5;
      spearFly.visible = spearFly.visible && leap < 0.5;
      // --- camera
      const camBlend = smooth(0.03, 0.14, p);
      const fc = fallCam(p, L);
      // portrait: step back so he stands under the title, between it and the launch button
      const portrait = W / H <= 1.05;
      const standPos = portrait ? new THREE.Vector3(1.0, 1.0, 12.6) : STAND_POS;
      const aim=STAND_LOOK.clone();if(!portrait) aim.x-=Math.min(2.9,1.6*W/H);else aim.y=2.75;
      const standM = new THREE.Matrix4().lookAt(standPos.clone().add(new THREE.Vector3(Math.sin(t * 0.4) * 0.15, 0, 0)), aim, new THREE.Vector3(0, 1, 0));
      const standQ = new THREE.Quaternion().setFromRotationMatrix(standM);
      // swing via an arc: rise up and over him
      const mid = new THREE.Vector3(10, 8, 22).add(new THREE.Vector3(0, -F(p), 0));
      const a = standPos.clone().lerp(mid, camBlend);
      const b = mid.clone().lerp(fc.pos, camBlend);
      camera.position.copy(a.lerp(b, camBlend));
      camera.quaternion.copy(standQ).slerp(fc.q, smooth(0.0, 1.0, camBlend));
      // camera shake on impact & landing
      if (impactMode || misregKick > 1.5) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, 0));
      camera.fov = 50 + Math.min(6, vel * 40) * (1 - leap * 0.7);
      camera.updateProjectionMatrix();

      // landing THOOM
      if (!thoomDone && p > P_LAND) {
        thoomDone = true;
        impactSeq = [{ at: now, mode: 2 }, { at: now + 80, mode: 1 }, { at: now + 160, mode: 0 }];
        misregKick = 3;
        setThoom(true);
      }
      if (thoomDone && p < P_LAND - 0.02) { thoomDone = false; setThoom(false); }

      // a print-slip pulse as each panel snaps past
      const pk = Math.floor((p - P_FIRST) / ((P_LAST - P_FIRST) / (N - 1)) + 0.5);
      if (pk !== lastPeak) { if (lastPeak !== -99 && p > P_FIRST - 0.02 && p < P_LAND) misregKick = Math.max(misregKick, 1.1); lastPeak = pk; }
      // hover
      const hk = pickPanel();
      if (hk !== hovered) { hovered = hk; renderer.domElement.style.cursor = hk >= 0 ? 'pointer' : 'default'; }
      panels.forEach((pp) => {
        const s = pp.k === hovered ? 1.06 : 1.0;
        pp.mesh.scale.lerp(new THREE.Vector3(s, s, s), 0.2);
      });

      // --- render
      misregKick *= Math.pow(0.9, dtMs / 16.7);
      post.mat.uniforms.misreg.value = lerp(0.3, 0.1, leap) + Math.min(1.4, vel * 14) * (1 - leap * 0.8) + misregKick * (1 - leap * 0.6);
      post.mat.uniforms.time.value = t;
      post.mat.uniforms.impact.value = impactMode;
      const fv = c.clone().project(camera);
      post.mat.uniforms.focus.value.set(fv.x * 0.5 + 0.5, fv.y * 0.5 + 0.5);
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      post.mat.uniforms.tScene.value = rt.texture;
      renderer.render(post.scene, post.cam);

      if (Math.abs(p - progressShown) > 0.004) { progressShown = p; setProgress(p); }
    };
    let progressShown = -1;
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    // wait for lettering fonts before painting the panels
    Promise.all([document.fonts.load('80px Bangers'), document.fonts.load('30px "Comic Neue"')]).catch(() => {}).then(() => {
      panels.forEach((pp) => { drawSign(pp.canvas, FALL_PANELS[pp.k], pp.k, 0, false); pp.tex.needsUpdate = true; });
    });
    loop();

    // debug/QA hook: ?p=0.4 jumps to that point of the fall
    const qp = new URLSearchParams(window.location.search).get('p');
    if (qp) {
      stateRef.current.knockT = performance.now() - 5000;
      stateRef.current.knocked = true;
      hitAmt = 1;
      setKnocked(true);
      document.body.style.overflow = '';
      requestAnimationFrame(() => { window.scrollTo(0, maxScroll() * parseFloat(qp)); pSmooth = parseFloat(qp); });
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('wheel', preScroll);
      window.removeEventListener('touchmove', preScroll);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      const geos=new Set<THREE.BufferGeometry>();const mats=new Set<THREE.Material>();const tex=new Set<THREE.Texture>();scene.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{mats.add(m);if(m.map)tex.add(m.map);});}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());tex.forEach(t=>t.dispose());post.mat.dispose();
      renderer.dispose();
      rt.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [router]);

  // current panel for captions / accessible label
  let nearest = -1, nd = 1;
  FALL_PANELS.forEach((_, k) => { const d = Math.abs(progress - panelPeak(k)); if (d < nd) { nd = d; nearest = k; } });

  return (
    <div className={`gf-root ${styles.root}`}>
      <div ref={mountRef} className="gf-canvas" />
      <canvas ref={atlasRef} className={styles.plate} aria-hidden />
      <div className={styles.frame} aria-hidden />
      <div className="gf-scroll" style={{ height: '1400vh' }} aria-hidden />

      {/* top bar */}
      <header className="gf-top" data-ui>
        <a href="/" className={styles.brand}><i>&amp;</i> GOLIATH <span>/ DAVID LIEMAN</span></a>
        <button className={styles.indexBtn} aria-expanded={indexOpen} onClick={() => setIndexOpen((v) => !v)} data-ui>{indexOpen ? 'Close ×' : 'Page index ☰'}</button>
      </header>
      {indexOpen && (
        <nav className="gf-index" data-ui aria-label="Pages">
          {FALL_PANELS.map((p) => (
            <a key={p.id} href={p.href}><b>{p.title}</b><span>{p.summary}</span></a>
          ))}
        </nav>
      )}

      {/* title card before the knock */}
      <div className={`gf-title ${knocked ? 'gone' : ''}`}>
        <div className={styles.cover}><div className={styles.micro}>FIG. 01　/　THE VALLEY OF ELAH</div>
        <h1><em>&amp;</em>Goliath</h1><p>A personal atlas by David Lieman.</p>
        <div className={styles.launch}>Loose the stone <b>↗</b></div><small>TAP ANYWHERE OR SCROLL</small></div>
      </div>
      <svg className={`gf-sling ${knocked ? 'fired' : ''}`} viewBox="0 0 100 100" aria-hidden>
        <path d="M50 96 L50 62 L30 34 L22 14 M50 62 L70 34 L78 14" stroke="#05060c" strokeWidth="13" strokeLinecap="round" fill="none" />
        <path d="M50 96 L50 62 L30 34 L22 14 M50 62 L70 34 L78 14" stroke="#B39DFF" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path className="gf-band" d="M22 14 Q50 52 78 14" stroke="#FF79C6" strokeWidth="3.5" fill="none" />
        <circle className="gf-pouch" cx="50" cy="40" r="8" fill="#F8F8F2" stroke="#05060c" strokeWidth="3" />
      </svg>

      {crack && progress < 0.07 && (
        <div className="gf-sfx gf-crack" style={{ left: `${crack.x}%`, top: `${crack.y}%` }}>KRAK!</div>
      )}
      {knocked && progress > 0.05 && progress < 0.1 && <div className="gf-sfx gf-krsh">KRRSSH!</div>}
      {knocked && progress < 0.09 && <div className="gf-hint">SCROLL TO TOPPLE HIM ↓</div>}
      {knocked && progress > .14 && progress < .938 && nearest >= 0 && <>
        <div className={styles.locator}>PLATE　{String(nearest+1).padStart(2,'0')}<span>{PLACES[nearest]}</span></div>
        <a key={nearest} className={styles.legend} data-ui href={FALL_PANELS[nearest].href}>
          <span>FOLIO {String(nearest+1).padStart(2,'0')} <i/> {FALL_PANELS[nearest].title}</span>
          <strong>{FALL_PANELS[nearest].caption}</strong><small>Enter page　↗</small>
        </a>
      </>}
      <footer className={styles.foot}><span>DL　/　FIELD EDITION</span><span>{knocked ? '↓　THE DESCENT' : '1 SAMUEL　17'}</span></footer>
      {thoom && <div className="gf-sfx gf-thoom">THOOM!</div>}
      {progress > 0.965 && (
        <div className="gf-end" data-ui>
          <div className="gf-caption">THE END?</div>
          <h2>Someone&apos;s gotta stand up for the big guy.</h2>
          <div className="gf-links">
            {SOCIAL.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noreferrer">{s.label}</a>)}
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>GET UP, GOLIATH ↑</button>
          </div>
        </div>
      )}
    </div>
  );
}
