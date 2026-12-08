import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import * as THREE from 'three';
import { buildGoliath, poseGoliath, inked, toon } from './goliath';
import { makePost } from './post';
import { makeFall, SCROLL_UNITS, blockSpan, sceneAt } from './fallScenes';
import { STORY, SCENES } from './story';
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
// the 2D leap takes over from the 3D ledge here, and runs to the end of the page
const FALL_A = 0.12, FALL_B = 0.94;
const fallP = (p: number) => Math.min(1, Math.max(0, (p - FALL_A) / (FALL_B - FALL_A)));
const TIP_START = 0.022;   // first scroll sways him; past this he goes over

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
  const tip = smooth(TIP_START, P_TIP_END, p);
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
const STAND_POS = new THREE.Vector3(2.2, 3.4, 10.6);
const STAND_LOOK = new THREE.Vector3(0, 1.9, 0);

export default function GoliathFall() {
  const router = useRouter();
  const mountRef = useRef<HTMLDivElement>(null);
  const atlasRef = useRef<HTMLCanvasElement>(null);
  const [knocked, setKnocked] = useState(true);
  const [progress, setProgress] = useState(0);
  const [crack, setCrack] = useState<{ x: number; y: number } | null>(null);
  const [thoom, setThoom] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const stateRef = useRef({ knockT: -1, knocked: true });
  const blockRefs = useRef<(HTMLElement | null)[]>([]);
  const sceneLabelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current!;
    const isMobile = window.matchMedia('(pointer: coarse)').matches;
    const sheet = atlasRef.current!;
    const fall = makeFall(sheet);
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' }); }
    catch {
      // The illustrated route also works when WebGL is unavailable or out of contexts.
      const paint = () => { const p = Math.max(.16, Math.min(.999, window.scrollY / Math.max(1, document.documentElement.scrollHeight-innerHeight))); fall.render(fallP(p),0); setProgress(p); };
      const size = () => {fall.resize(); paint();};sheet.style.opacity='1';setKnocked(true);const requested=Number(new URLSearchParams(location.search).get('p'));if(requested>0)window.scrollTo(0,requested*(document.documentElement.scrollHeight-innerHeight));size();window.addEventListener('resize',size);window.addEventListener('scroll',paint);return ()=>{window.removeEventListener('resize',size);window.removeEventListener('scroll',paint);};
    }
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor('#0F111D');
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
    // the leap: the same 3D Goliath, alone, head-down, filmed by a camera that falls with him
    const leapCam = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    const LEAP_AT = new THREE.Vector3(0, 600, 0);
    let lastLeapStep = -1;
    const post = makePost();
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

    // The rooftop ledge he stands on, and the city around and below it
    const shards: { m: THREE.Mesh; a: number; r: number; spin: THREE.Vector3; drop: number }[] = [];
    const groundGroup = new THREE.Group();
    scene.add(groundGroup);
    const roofMat = toon('#2b2f52'), ledgeMat = toon('#3c416e');
    const roof = inked(new THREE.BoxGeometry(12, 60, 9.4), roofMat, 0.04); roof.position.set(0, -30.5, 4.15); groundGroup.add(roof);
    const ledge = inked(new THREE.BoxGeometry(12, 0.5, 0.85), ledgeMat, 0.03); ledge.position.set(0, -0.25, -0.12); groundGroup.add(ledge);
    const winCv = document.createElement('canvas'); winCv.width = 64; winCv.height = 128;
    { const x = winCv.getContext('2d')!; x.fillStyle = '#1e2140'; x.fillRect(0, 0, 64, 128);
      const neon = ['#FF79C6', '#8BE9FD', '#B39DFF', '#F1FA8C', '#FFB86C'];
      for (let j = 0; j < 32; j++) for (let i = 0; i < 8; i++) { const v = Math.random(); x.fillStyle = v < 0.06 ? neon[Math.floor(Math.random() * 5)] : '#2a2e51'; x.fillRect(i * 8 + 2, j * 4 + 1, 4, 2); } }
    const winTex = new THREE.CanvasTexture(winCv); winTex.colorSpace = THREE.SRGBColorSpace; winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping; winTex.magFilter = THREE.NearestFilter;
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + Math.random() * 0.1, r = 16 + Math.random() * 70;
      const wdt = 5 + Math.random() * 9, top = -3 - Math.random() * 30 + (r > 50 && Math.random() < 0.35 ? 30 : 0), h = top + 90;
      const geo = new THREE.BoxGeometry(wdt, h, wdt);
      const uv = geo.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * wdt / 6, uv.getY(k) * h / 14);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: winTex, fog: true }));
      m.position.set(Math.sin(a) * r, top - h / 2, -Math.cos(a) * r + 2); groundGroup.add(m);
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
    const stone = inked(new THREE.IcosahedronGeometry(0.1, 0), toon('#e8e2ff'), 0.025);
    stone.visible = true;
    const stoneBase = () => (mount.clientWidth / Math.max(1, mount.clientHeight) <= 1.05 ? 1.7 : 1.2);
    stone.scale.setScalar(stoneBase());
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
    scene.fog = new THREE.Fog(HAZE, 30, 120);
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
      camera.aspect = W / H; leapCam.aspect = W / H; leapCam.updateProjectionMatrix();
      camera.updateProjectionMatrix();
      rt.setSize(Math.floor(W * dpr), Math.floor(H * dpr));
      post.mat.uniforms.res.value.set(W * dpr, H * dpr);
      post.mat.uniforms.dpr.value = dpr;
      L = layoutFor(W / H);
      placePanels(); fall.resize();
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
      void e;
    };
    window.addEventListener('wheel', preScroll, { passive: false });
    window.addEventListener('touchmove', preScroll, { passive: false });
    const onKey = (e: KeyboardEvent) => {
      void e;
    };
    window.addEventListener('keydown', onKey);

    // ---------- loop ----------
    let raf = 0;
    let pSmooth = 0, lastStep = -1, lastP = 0, vel = 0;
    let hitAmt = 0.6; // opens just after the hit: head snapped back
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
      const p0 = pSmooth;

      // the stone: it has just struck. It hangs off his brow, then falls beside him
      let preP = 0;
      g.head.getWorldPosition(headW);
      {
        const tipS = smooth(TIP_START, P_TIP_END, p0);
        const bob = Math.sin(t * 1.7) * 0.03;
        stone.position.set(headW.x + 0.32 + tipS * 0.5, headW.y + 0.42 + bob - tipS * 0.4, headW.z + 0.62 - tipS * 0.9);
        if (p0 > P_LAND - 0.004) { stone.position.set(1.3, -F(1) - 0.3, -0.9); stone.rotation.set(0.4, 0.9, 0); stone.scale.setScalar(2.1); }
        else if (p0 > 0.9) { stone.position.set(headW.x + 1.0, headW.y + 0.9, headW.z + 0.3); }
        stone.rotation.x = Math.floor(t * 8) * 0.7; stone.rotation.y = Math.floor(t * 8) * 0.45;
      }
      if (impactSeq.length && now >= impactSeq[0].at) { impactMode = impactSeq[0].mode; impactSeq.shift(); }
      if (impactUntil && now > impactUntil && !impactSeq.length && impactMode === 3 && navigating) impactMode = 0;

      // scroll progress
      const target = window.scrollY / maxScroll() + preP * 0;
      const dtMs = Math.min(250, Math.max(3, now - frameTime));
      pSmooth += (target - pSmooth) * (reduce?1:1-Math.exp(-dtMs/85)); frameTime=now;
      const p = pSmooth;
      const plateAlpha=smooth(.085,.11,p)*(1-smooth(.938,.973,p));
      const leapMode = p >= 0.11 && p <= 0.938;
      renderer.domElement.style.opacity = String(leapMode ? smooth(.11, .135, p) * (1 - smooth(.915, .938, p)) : p < 0.5 ? 1 - smooth(.085, .11, p) : smooth(.938, .973, p));
      sheet.style.opacity=String(plateAlpha);
      const fp = fallP(p);
      if(plateAlpha>0 && (now-lastAtlas>(reduce?1000:30) || Math.abs(p-lastPos)>.0002)){fall.render(fp,reduce?0:t);lastAtlas=now;lastPos=p;}
      // words: each block fades and drifts in, holds, then drifts out
      STORY.forEach((_, bi) => {
        const el = blockRefs.current[bi]; if (!el) return;
        const [a, b] = blockSpan(bi); const fw = Math.min(0.022, (b - a) * 0.3);
        const inn = smooth(a, a + fw, fp), out = smooth(b - fw, b, fp);
        const o = plateAlpha * inn * (1 - out);
        el.style.opacity = o.toFixed(3);
        el.style.transform = `translate(var(--bx), calc(var(--by) + ${((1 - inn) * 16 - out * 16).toFixed(1)}px))`;
        el.style.visibility = o > 0.004 ? 'visible' : 'hidden';
      });
      if (sceneLabelRef.current) { const si = sceneAt(fp); const lab = `${String(si + 1).padStart(2, '0')} · ${SCENES[si].name}`; if (sceneLabelRef.current.dataset.l !== lab) { sceneLabelRef.current.dataset.l = lab; sceneLabelRef.current.textContent = lab; } sceneLabelRef.current.style.opacity = String(plateAlpha); }
      if (leapMode) {
        // held poses: draw him only on threes (8 fps); the canvas keeps the last drawing between
        const ls = Math.floor(t * 8);
        if (ls !== lastLeapStep) {
          lastLeapStep = ls;
          const tS = ls / 8;
          setSil(false);
          sky.visible = false; groundGroup.visible = false; landMesh.visible = false; helmetFly.visible = false; spearFly.visible = false;
          poseGoliath(g, { t: tS * 0.35, hit: 0.45, fall: 0.1, land: 0 });
          g.helmet.visible = true;
          g.root.position.copy(LEAP_AT);
          g.root.rotation.set(0, 0.3 * Math.sin(tS * 0.11) + 0.3 * Math.sin(fp * 7), 0);       // a slow sway about his own length, mostly facing us
          g.body.rotation.set(0.12 * Math.sin(tS * 0.21), 0, Math.PI + 0.13 * Math.sin(tS * 0.17)); // head-down, a gentle sway
          stone.scale.setScalar(1.7);
          stone.position.set(LEAP_AT.x + 0.9 + Math.sin(tS * 0.5) * 0.15, LEAP_AT.y + 1.25 + Math.cos(tS * 0.4) * 0.12, LEAP_AT.z - 0.6);
          stone.rotation.set(tS * 2.3, tS * 1.7, 0);
          const dist = W / H > 1.05 ? 19 : 21;
          leapCam.position.set(LEAP_AT.x + Math.sin(tS * 0.11) * 0.6, LEAP_AT.y - 1.75, LEAP_AT.z + dist);
          leapCam.lookAt(LEAP_AT.x, LEAP_AT.y - 1.75, LEAP_AT.z);
          post.mat.uniforms.transparent.value = 1;
          post.mat.uniforms.misreg.value = 0.55;
          post.mat.uniforms.dotAmt.value = 0.55;
          post.mat.uniforms.impact.value = 0;
          post.mat.uniforms.time.value = tS;
          post.mat.uniforms.focus.value.set(0.5, 0.5);
          renderer.setClearColor(0x000000, 0);
          renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, leapCam);
          renderer.setRenderTarget(null); renderer.clear();
          post.mat.uniforms.tScene.value = rt.texture;
          renderer.render(post.scene, post.cam);
        }
        if(Math.abs(p-progressShown)>.0015){progressShown=p;setProgress(p);}
        return;
      }
      // leaving the leap: put the world back
      if (post.mat.uniforms.transparent.value > 0.5) {
        post.mat.uniforms.transparent.value = 0; renderer.setClearColor('#0F111D', 1);
        sky.visible = true; g.root.rotation.set(0, 0, 0); stone.scale.setScalar(stoneBase()); lastStep = -1;
      }
      vel = lerp(vel, Math.abs(p - lastP) * 60, 0.2);
      lastP = p;

      // --- Goliath transform (on ones, so the fall itself is smooth)
      const tip = smooth(TIP_START, P_TIP_END, p);
      g.root.position.set(0, -F(p), 0);
      const sway = smooth(0.002, 0.012, p) * (1 - tip);
      const idle = Math.sin(t * 1.3) * 0.012 * (1 - tip);
      g.body.rotation.set(-tip * Math.PI / 2 - smooth(0.004, TIP_START, p) * 0.14 + Math.sin(t * 2.4) * 0.05 * sway + idle - Math.sin(t * 0.9) * 0.08 * smooth(0.1, 0.2, p) * (1 - smooth(P_LAND - 0.02, P_LAND, p)), 0, Math.sin(t * 0.7) * 0.1 * smooth(0.1, 0.2, p) * (1 - smooth(P_LAND - 0.02, P_LAND, p)) + Math.sin(t * 1.9) * 0.07 * sway);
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
      groundGroup.visible = p < 0.13;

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
      setSil(false);
      landMesh.visible = p > P_LAND - 0.004;
      (sky.material as THREE.ShaderMaterial).uniforms.leap.value = 1;
      (sky.material as THREE.ShaderMaterial).uniforms.sunAmt.value = 0;
      post.mat.uniforms.dotAmt.value = lerp(.38, 0.18, leap);
      helmetFly.visible = helmetFly.visible && leap < 0.5;
      spearFly.visible = spearFly.visible && leap < 0.5;
      // --- camera
      const camBlend = smooth(0.03, 0.14, p);
      const fc = fallCam(p, L);
      // portrait: step back so he stands under the title, between it and the launch button
      const portrait = W / H <= 1.05;
      const standPos = portrait ? new THREE.Vector3(1.2, 4.2, 19.5) : STAND_POS;
      const aim=STAND_LOOK.clone();if(!portrait) aim.x-=Math.min(2.9,1.6*W/H);else aim.y=2.0;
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
    window.scrollTo(0, 0);
    document.documentElement.classList.add('gf-home');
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
      document.documentElement.classList.remove('gf-home');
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


  return (
    <div className={`gf-root ${styles.root}`}>
      <div ref={mountRef} className="gf-canvas" />
      <canvas ref={atlasRef} className={styles.plate} aria-hidden />
      <div className={styles.frame} aria-hidden />
      <div className="gf-scroll" style={{ height: `${Math.round(SCROLL_UNITS * 190 / (FALL_B - FALL_A))}vh` }} aria-hidden />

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

      {/* title card: he's on the ledge, the stone has just struck */}
      <div className={`gf-title ${progress > 0.012 ? 'gone' : ''}`}>
        <div className={styles.cover}><div className={styles.micro}>FIG. 01　/　THE LEDGE</div>
        <h1><em>&amp;</em>Goliath</h1><p>A personal atlas by David Lieman.</p>
        <small className={styles.scrollCue}>SCROLL ↓</small></div>
      </div>

      {/* the fall's words: edit them in src/components/fall/story.ts */}
      <div ref={sceneLabelRef} className={styles.sceneLabel} aria-hidden />
      {STORY.map((b, bi) => {
        const inner = <>
          {b.kicker && <span className={styles.kick}>{b.kicker}</span>}
          <strong>{b.text}</strong>
          {b.sub && <em>{b.sub}</em>}
          {b.link && <small>{b.link.label}　↗</small>}
        </>;
        const cls = `${styles.block} ${styles['at_' + (b.place || 'below')]}`;
        return b.link
          ? <a key={bi} ref={(el) => { blockRefs.current[bi] = el; }} className={cls} href={b.link.href} data-ui>{inner}</a>
          : <div key={bi} ref={(el) => { blockRefs.current[bi] = el; }} className={cls}>{inner}</div>;
      })}
      <footer className={styles.foot}><span>DL　/　FIELD EDITION</span><span>{progress > 0.02 ? '↓　THE DESCENT' : '1 SAMUEL　17'}</span></footer>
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
