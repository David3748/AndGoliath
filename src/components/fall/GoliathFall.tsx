import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import * as THREE from 'three';
import { inked, toon } from './goliathProcedural';
import { makeFigure } from './goliathFigure';
import type { GoliathClip } from './goliathToon';
import { makePost } from './post';
import { buildSummit } from './summit';
import { makeMusic, MUTE_KEY, DIES_HITS } from './music';
import { makeD20 } from './d20';
import { makeFall, SCROLL_UNITS, blockSpan, sceneAt } from './fallScenes';
import { makeWaveDavid } from './waveDavid';
import { STORY, SCENES } from './story';
import styles from './Plate.module.css';
import { FALL_PANELS, SOCIAL } from './content';
import { drawSign, HAZE, type Sign } from './city';
import { SITE_PAGES } from '../site/pages';
import { directFall, exposureTime, cameraRoll, worldRoll, gazeAt } from './direction';
import { makeShotLighting } from './shotLighting';
import { makeNearArchitecture } from './fallArchitecture';
import { makeSpatialWorld, spatialChapter, spatialReady, spatialVersion } from './spatial/world';
import { makeSpatialFraming, spatialLens } from './spatial/camera';

// clips posed for a specific lens: the generic nod would turn the face or reach off it
const FACE_ON: GoliathClip[] = ['fall_reach', 'reach_antic', 'reach_break', 'reach_over', 'face_break', 'fall_face', 'face_antic', 'look_antic', 'look_take', 'fall_drift', 'fall_wonder', 'fall_brace'];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// ---------- the scroll timeline ----------
const N = FALL_PANELS.length;
const P_TIP_END = 0.07;    // he's over the edge, lying back, by here
const P_FIRST = 0.16;      // first panel's closest pass
const P_LAST = 0.86;       // last panel's closest pass
const P_LAND = 0.955;      // back hits the ground
const panelPeak = (k: number) => P_FIRST + (k / (N - 1)) * (P_LAST - P_FIRST);
// the 2D leap takes over from the 3D ledge here, and runs to the end of the page
const FALL_A = 0.12, FALL_B = 0.94;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const fallP = (p: number) => Math.min(1, Math.max(0, (p - FALL_A) / (FALL_B - FALL_A)));
const TIP_START = 0.02;    // first scroll sways him; past this he goes over
const OVER_A = 0.05, OVER_B = 0.12;   // he rolls head-down and the camera settles into the fall
const BACK_A = 0.90;                  // the fall hands back to the 3D world for the landing

// fall distance as a function of progress: slow near each panel so it can be read
const TABLE = 2048;
const fallTable = new Float32Array(TABLE + 1);
(() => {
  let s = 0;
  for (let i = 0; i <= TABLE; i++) {
    const p = i / TABLE;
    let v = 0;
    if (p < P_LAND) {
      v = smooth(0.04, 0.12, p) * (1 + smooth(P_LAND - 0.07, P_LAND - 0.016, p) * 2.2); // he speeds up into the ground
      const slow = smooth(P_LAND - 0.018, P_LAND - 0.012, p) * (1 - smooth(P_LAND - 0.004, P_LAND - 0.0005, p));
      v *= 1 - 0.9 * slow;                                                                  // ...then a held breath just above it
    }
    else v = 0;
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
// ---------- the landing, as functions of ld = seconds since the impact ----------
// Timed to the Dies irae's hammer blows (DIES_HITS): the first is the impact, he bounces once and comes
// down again on the second, the ground shudders on the third and fourth.
const H2 = DIES_HITS[1];
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : 4 * x * (1 - x));
/** his bounce: one big hop off the ground, down again on the second blow, a little rebound */
const hopAt = (ld: number) => (ld < 0.05 ? 0 : ld < H2 ? 1.05 * bump((ld - 0.05) / (H2 - 0.05)) : 0.14 * bump((ld - H2) / 0.2));
/** squash (+) and stretch (-) */
const squashAt = (ld: number) => {
  if (ld < 0) return 0;
  if (ld < 0.05) return 0.42;                                                     // flattened on the impact frames
  let s = 0.42 * Math.exp(-(ld - 0.05) * 9) * Math.cos((ld - 0.05) * 24);
  if (ld >= H2) s += 0.22 * Math.exp(-(ld - H2) * 9) * Math.cos((ld - H2) * 26);
  return s;
};
/** his arms and legs: whip up on contact, lag on the way up, float at the top, slap down on the second blow */
const flopAt = (ld: number) => {
  if (ld < 0) return 0;
  let f = 0.45 * Math.exp(-ld * 7) * Math.cos(ld * 16);
  if (ld > 0.05 && ld < 0.33) f -= 0.25 * Math.sin(Math.PI * (ld - 0.05) / 0.28);
  if (ld > 0.3 && ld < H2) f += 0.75 * Math.sin(Math.PI * (ld - 0.3) / (H2 - 0.3));
  if (ld >= H2) f += 0.3 * Math.exp(-(ld - H2) * 6) * Math.sin((ld - H2) * 20);
  return f;
};
/** held impact frames: inverted ink, red/black, white flash, then the world (two frames each, on twos) */
const landModeAt = (ld: number) => (ld < 0 ? 0 : ld < 0.084 ? 1 : ld < 0.167 ? 2 : ld < 0.21 ? 3 : 0);
/** camera shake: heavy on the impact, again on each hammer blow */
const shakeAt = (ld: number) => {
  if (ld < 0) return 0;
  let a = 1.1 * Math.exp(-ld * 4.2);
  [0.5, 0.22, 0.18].forEach((amp, i) => { const h = DIES_HITS[i + 1]; if (ld >= h) a += amp * Math.exp(-(ld - h) * 7); });
  return a;
};
// the rigged model hangs lower from his heels than the first figure: the falling camera aims lower
const LEAP_AIM = 2.25;
// flat on his back, his head comes forward off the ground so the overhead camera sees his face
const LANDED_NOD = 0.85;
// ...and from a little lower than it looks, so his face reads under the helmet and crest
const LEAP_EYE = 2.9;
// from the head bone to the brow the stone hits (the head bone sits at the top of the neck)
const HEAD_AIM = new THREE.Vector3(0, 0, 0);
// his key light: from upper front left on the ledge (and on his back, facing the sky); head-down in the
// dive it swings round to the front and a little below, so it falls on his face rather than his soles
const LEDGE_KEY = new THREE.Vector3(-0.45, 0.75, 0.55).normalize();
const FALL_KEY = new THREE.Vector3(-0.35, -0.3, 0.88).normalize();
const STAND_POS = new THREE.Vector3(2.2, 3.4, 10.6);
const STAND_LOOK = new THREE.Vector3(0, 1.9, 0);

// ---------- the fall playing itself (sound turned on at the top): how long each stretch of the scroll takes ----------
// A steady drift between the words, held on each line long enough to read it, a quick roll over the edge, the
// ground coming up (the held breath just above it is already in F), then a slow settle over him on the ground.
const AUTO_AFTER = 1.75;   // seconds after the stone is thrown (it lands at FLY) that the fall starts by itself
const AUTO_N = 1000;
const autoT = (() => {
  const d = new Float64Array(AUTO_N);   // seconds per unit of progress
  for (let i = 0; i < AUTO_N; i++) {
    const p = (i + 0.5) / AUTO_N;
    d[i] = p < OVER_B ? 4.5 / OVER_B
      : p < BACK_A ? 7 / (BACK_A - OVER_B)
      : p < P_LAND ? 3.4 / (P_LAND - BACK_A)
      : (2.2 / (1 - P_LAND)) * (0.4 + 1.6 * (p - P_LAND) / (1 - P_LAND));
  }
  const pOf = (fp: number) => FALL_A + fp * (FALL_B - FALL_A);
  STORY.forEach((b, bi) => {
    const [a, c] = blockSpan(bi); const fw = Math.min(0.007, (c - a) * 0.12);
    const words = [b.text.replace(/\]\([^)]*\)/g, ' '), b.link?.label, b.sub, b.kicker].filter(Boolean).join(' ').split(/\s+/).filter(Boolean).length;
    // (only while the words can show: they fade out as the fall hands back to the 3D world at BACK_A)
    const i0 = Math.floor(pOf(a + fw) * AUTO_N), i1 = Math.max(i0 + 1, Math.min(Math.floor((BACK_A - 0.012) * AUTO_N), Math.ceil(pOf(c - fw) * AUTO_N)));
    for (let i = i0; i < i1 && i < AUTO_N; i++) d[i] += ((1 + words * 0.2) / (i1 - i0)) * AUTO_N;   // each line held at ~220 words a minute
  });
  // soften the changes of pace so the camera eases between drifting and reading
  // (lightly: a wider blur would spend a line's reading time on the drift either side of it)
  for (let pass = 0; pass < 2; pass++) {
    const src = d.slice();
    for (let i = 0; i < AUTO_N; i++) { let sum = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(AUTO_N - 1, i + 3); j++) { sum += src[j]; n++; } d[i] = sum / n; }
  }
  const T = new Float64Array(AUTO_N + 1);
  for (let i = 0; i < AUTO_N; i++) T[i + 1] = T[i] + d[i] / AUTO_N;
  return T;
})();
/** progress reached after `v` seconds of the fall playing itself */
const autoP = (v: number) => {
  if (v >= autoT[AUTO_N]) return 1;
  let lo = 0, hi = AUTO_N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (autoT[m] <= v) lo = m; else hi = m; }
  return (lo + (v - autoT[lo]) / Math.max(1e-6, autoT[lo + 1] - autoT[lo])) / AUTO_N;
};

export default function GoliathFall() {
  const router = useRouter();
  // The fall's scene is built once per mount. Next hands out a new router object on every render
  // (and a ?query load re-renders after hydration), so the effect reads it through a ref rather
  // than depending on it, which would tear down and rebuild the whole WebGL scene.
  const routerRef = useRef(router); routerRef.current = router;
  const mountRef = useRef<HTMLDivElement>(null);
  const atlasRef = useRef<HTMLCanvasElement>(null);
  const nearRef = useRef<HTMLCanvasElement>(null);
  const waveRef = useRef<HTMLCanvasElement>(null);   // the little 8-bit David (waveDavid.ts)
  const footRef = useRef<HTMLElement>(null);         // the bottom bar (he isn't put on a ground hidden under it)
  const fxRef = useRef<HTMLCanvasElement>(null);
  const [knocked, setKnocked] = useState(true);
  const [progress, setProgress] = useState(0);
  const [burst, setBurst] = useState<{ x: number; y: number; hold: number | null; n?: number } | null>(null);
  const [cue, setCue] = useState(false);
  const [idleCue, setIdleCue] = useState(false);   // the scroll cue again, after a few seconds with no hand on the controls mid-fall
  const [thoom, setThoom] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [endIn, setEndIn] = useState(false);
  const [nudge, setNudge] = useState(false);   // the "sound on" pointer, for visitors who've never chosen
  const musicRef = useRef<ReturnType<typeof makeMusic> | null>(null);
  const soundOnRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const m = makeMusic(); musicRef.current = m;
    if (localStorage.getItem(MUTE_KEY) === null) setNudge(true);
    // remember the visitor's choice, but browsers only allow sound after a tap: a saved "on" waits for the first one
    if (localStorage.getItem(MUTE_KEY) === 'on') {
      const go = (e: Event) => { if ((e.target as HTMLElement)?.closest?.('[aria-pressed]')) return; if (localStorage.getItem(MUTE_KEY) === 'on' && !m.on) { m.setOn(true); setSoundOn(true); } };
      window.addEventListener('pointerdown', go, { once: true }); window.addEventListener('keydown', go, { once: true });
    }
    return () => m.dispose();
  }, []);
  const toggleSound = () => {
    const m = musicRef.current; if (!m) return;
    const v = !m.on; m.setOn(v); setSoundOn(v); localStorage.setItem(MUTE_KEY, v ? 'on' : 'off');
    setNudge(false);
    if (v) soundOnRef.current?.();
  };
  useEffect(() => { if (progress > 0.012) setNudge(false); }, [progress]);
  const stateRef = useRef({ knockT: -1, knocked: true });
  const blockRefs = useRef<(HTMLElement | null)[]>([]);
  const sceneLabelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current!;
    const isMobile = window.matchMedia('(pointer: coarse)').matches;
    const sheet = atlasRef.current!;
    const fxCv = fxRef.current!; const fx = fxCv.getContext('2d')!; let fxDirty = false;
    const fall = makeFall(sheet);
    const wave = makeWaveDavid(waveRef.current!);
    const nearArchitecture = makeNearArchitecture(nearRef.current!);
    const cpBlock = STORY.findIndex((b) => SCENES[b.scene].city === 'College Park');   // he pops up behind its first line
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' }); }
    catch {
      // The illustrated route also works when WebGL is unavailable or out of contexts.
      const paint = () => { const p = Math.max(.16, Math.min(.999, window.scrollY / Math.max(1, document.documentElement.scrollHeight-innerHeight))); fall.render(fallP(p),0); setProgress(p); };
      const size = () => {fall.resize(); paint();};sheet.style.opacity='1';setKnocked(true);const requested=Number(new URLSearchParams(location.search).get('p'));if(requested>0)window.scrollTo(0,requested*(document.documentElement.scrollHeight-innerHeight));size();window.addEventListener('resize',size);window.addEventListener('scroll',paint);return ()=>{window.removeEventListener('resize',size);window.removeEventListener('scroll',paint);};
    }
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.info.autoReset = false;
    renderer.setClearColor('#0F111D');
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const useSpatial = new URLSearchParams(window.location.search).get('world') !== 'plates';
    const spatial = makeSpatialWorld(); scene.add(spatial.root);
    const spatialFraming = makeSpatialFraming();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
    // the leap: the same 3D Goliath, alone, head-down, filmed by a camera that falls with him
    const leapCam = new THREE.PerspectiveCamera(50, 1, 0.2, 480);
    const LEAP_AT = new THREE.Vector3(0, 600, 0);
    let lastLeapStep = -1, lastPoseP = -1, lastLeapPaintP = -1, leapSmear = 0, posedNow = false;
    const post = makePost();
    // Preserve dark painted values before the final sRGB conversion. Fall back on
    // devices without renderable half-floats rather than failing the whole scene.
    const rt = new THREE.WebGLRenderTarget(2, 2, { samples: Math.min(2, renderer.capabilities.maxSamples), type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType });
    const rtMask = new THREE.WebGLRenderTarget(2, 2, { samples: 0 });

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

    // The summit he stands on: a crag off a mountain peak, a cloud sea and the valley below
    const shards: { m: THREE.Mesh; a: number; r: number; spin: THREE.Vector3; drop: number }[] = [];
    const groundGroup = new THREE.Group();
    scene.add(groundGroup);
    buildSummit(groundGroup);

    // Goliath (the rigged model; the stone waits for him to load)
    const g = makeFigure();
    const lighting = makeShotLighting();
    scene.add(g.root);
    let figureIn = false, firePending = false;

    // The stone: David's d20 (src/components/fall/d20.ts); it lands with the 1 up (a nat 1: Goliath crit-fails)
    const d20 = makeD20(0.1, 0.025);
    const stone = d20.mesh;
    const D20_TOP = 1.4, D20_FALL = 2.6, D20_LAND = 4.6;   // bigger than the old stone, so its faces read at the hit, in the fall, and the 1 on the ground
    const qTumble = new THREE.Quaternion(), qNat = new THREE.Quaternion(), tumbleAxis = new THREE.Vector3(0.62, 0.71, 0.33).normalize();
    const natDir = new THREE.Vector3(), camUp = new THREE.Vector3();
    // the 1 turned to the camera (and a little skyward), its numeral upright on screen
    const natOne = (cam: THREE.Camera) => {
      natDir.copy(cam.position).sub(stone.position).normalize().addScaledVector(THREE.Object3D.DEFAULT_UP, 0.35).normalize();
      camUp.set(0, 1, 0).applyQuaternion(cam.quaternion);
      return d20.faceUp(natDir, camUp, qNat);
    };
    stone.visible = true;
    const stoneBase = () => (mount.clientWidth / Math.max(1, mount.clientHeight) <= 1.05 ? 1.7 : 1.2);
    stone.scale.setScalar(stoneBase());
    scene.add(stone);
    // its smear: a tapered streak behind it in flight and on the ricochet
    const trailGeo = new THREE.CylinderGeometry(0.075, 0.012, 1, 8, 1, true); trailGeo.rotateX(Math.PI / 2); trailGeo.translate(0, 0, -0.5);
    const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: '#FF79C6', transparent: true, opacity: 0.85, fog: false, depthWrite: false }));
    trail.visible = false; scene.add(trail);

    // the big '&' behind him: the site's ampersand, in its primary violet
    const ampCv = document.createElement('canvas'); ampCv.width = 1024; ampCv.height = 1280;
    const ampTex = new THREE.CanvasTexture(ampCv); ampTex.colorSpace = THREE.SRGBColorSpace;
    const drawAmp = () => {
      const x = ampCv.getContext('2d')!; x.clearRect(0, 0, 1024, 1280);
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = 'italic 400 1000px "Crimson Text", Georgia, serif';
      const m0 = x.measureText('&'); const gh = (m0.actualBoundingBoxAscent || 700) + (m0.actualBoundingBoxDescent || 20), gw = (m0.actualBoundingBoxLeft || 0) + (m0.actualBoundingBoxRight || 600);
      x.font = `italic 400 ${Math.floor(1000 * Math.min(1150 / gh, 900 / gw))}px "Crimson Text", Georgia, serif`;
      const m = x.measureText('&'); const asc = m.actualBoundingBoxAscent || 800, desc = m.actualBoundingBoxDescent || 20;
      const bx = 512 + ((m.actualBoundingBoxLeft || 0) - (m.actualBoundingBoxRight || 0)) / 2, by = 640 + (asc - desc) / 2;
      x.fillStyle = '#1A1D2E'; x.fillText('&', bx + 26, by + 26);                       // ink drop
      x.globalAlpha = 0.75; x.fillStyle = '#FF79C6'; x.fillText('&', bx - 9, by + 5);    // misregistered plates
      x.fillStyle = '#8BE9FD'; x.globalAlpha = 0.55; x.fillText('&', bx + 8, by - 6); x.globalAlpha = 1;
      const gr = x.createLinearGradient(0, by - asc, 0, by + desc); gr.addColorStop(0, '#d4c7ff'); gr.addColorStop(0.55, '#B39DFF'); gr.addColorStop(1, '#8a74ee');
      x.fillStyle = gr; x.fillText('&', bx, by);
      x.globalCompositeOperation = 'source-atop';                                          // Ben-Day dots in the shadow side
      for (let yy = 0; yy < 1280; yy += 18) for (let xx = (yy / 18 % 2) * 9; xx < 1024; xx += 18) {
        const k = Math.max(0, (yy - 380) / 900) * 0.9 + Math.max(0, (xx - 560) / 1400);
        if (k > 0.05) { x.fillStyle = 'rgba(98,114,164,.55)'; x.beginPath(); x.arc(xx, yy, Math.min(7, k * 7.5), 0, 7); x.fill(); }
      }
      x.globalCompositeOperation = 'source-over';
      ampTex.needsUpdate = true;
    };
    drawAmp();
    document.fonts.load('italic 400 100px "Crimson Text"').then(drawAmp).catch(() => {});
    const amp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.25), new THREE.MeshBasicMaterial({ map: ampTex, alphaTest: 0.5, fog: false, depthWrite: false }));
    amp.renderOrder = 1; (amp.material as THREE.MeshBasicMaterial).depthTest = false; scene.add(amp);
    g.root.traverse((o) => { o.renderOrder = 2; }); stone.renderOrder = 2; trail.renderOrder = 2;
    const placeAmp = (portrait: boolean) => {
      const h = portrait ? 11 : 12.5;
      amp.scale.set(h / 1.25, h / 1.25, 1);
      amp.position.set(portrait ? 0.2 : -0.6, portrait ? 3.4 : 3.1, -5.5);
    };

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
    // Florence around the piazza he lands in: ochre and stucco blocks, terracotta roofs, and the Duomo
    const florence = new THREE.Group(); scene.add(florence);
    {
      const GY = -F(1) - 0.45;
      const walls = ['#c9a27a', '#b88a6a', '#d8b98f', '#a77b62', '#c4956e'].map((c) => toon(c));
      const roofM = toon('#b2553d'), roofD = toon('#8c3f31');
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2 + Math.random() * 0.08, r = 11 + Math.random() * 20;
        const w = 3 + Math.random() * 4, d = 3 + Math.random() * 4, h = 2 + Math.random() * 4.5;
        const b = inked(new THREE.BoxGeometry(w, h, d), walls[i % 5], 0.03);
        if (Math.sin(a) * r > 1 && Math.abs(Math.cos(a) * r) < 16) continue; // keep the camera's way down clear
        b.position.set(Math.cos(a) * r, GY + h / 2, Math.sin(a) * r - 1.6); b.rotation.y = -a + (Math.random() - 0.5) * 0.3;
        const roof = inked(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 1.2, 4), i % 3 ? roofM : roofD, 0.025);
        roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roof.position.set(0, h / 2 + 0.6, 0);
        b.add(roof); florence.add(b);
      }
      const dome = inked(new THREE.SphereGeometry(5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), roofM, 0.04);
      dome.scale.set(1, 1.3, 1); dome.position.set(-17, GY + 7.5, -22);
      const drum = inked(new THREE.CylinderGeometry(5.2, 5.2, 3, 8), walls[2], 0.04); drum.position.set(-17, GY + 6, -22);
      const base = inked(new THREE.BoxGeometry(12, 4.5, 16), walls[2], 0.04); base.position.set(-17, GY + 2.25, -22);
      const lantern = inked(new THREE.CylinderGeometry(0.6, 0.8, 1.6, 8), walls[2], 0.02); lantern.position.set(-17, GY + 14.8, -22);
      florence.add(base, drum, dome, lantern);
      florence.traverse((o) => { (o as THREE.Mesh).raycast = () => {}; });
    }
    florence.visible = false;
    // ---- the landing's pieces: crater and fractures, flying chunks, shockwave rings, rolling dust ----
    const GROUND = -F(1) - 0.45;                       // top of the piazza he lands on
    const LC = center(1);                              // where his body comes down
    let seed = 1337; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    // crater + radiating fracture lines, inked on a transparent decal
    const crCv = document.createElement('canvas'); crCv.width = crCv.height = 1024;
    {
      const x = crCv.getContext('2d')!; x.translate(512, 512); x.lineJoin = 'round'; x.lineCap = 'round';
      const rim: [number, number][] = [];
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = 150 + rnd() * 40; rim.push([Math.cos(a) * r * 0.8, Math.sin(a) * r]); }
      // fractures first, so the crater sits over their roots
      const crack = (x0: number, y0: number, a: number, len: number, w: number, depth: number) => {
        let px = x0, py = y0; const pts: [number, number][] = [[px, py]];
        const n = 6 + Math.floor(rnd() * 4);
        for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.7; const s = len / n; px += Math.cos(a) * s; py += Math.sin(a) * s; pts.push([px, py]); }
        for (let i = 1; i < pts.length; i++) {
          const k = 1 - i / pts.length;
          x.strokeStyle = 'rgba(190,170,255,.55)'; x.lineWidth = w * k * 0.5 + 1; x.beginPath(); x.moveTo(pts[i - 1][0] + 3, pts[i - 1][1] + 3); x.lineTo(pts[i][0] + 3, pts[i][1] + 3); x.stroke();
          x.strokeStyle = '#05060c'; x.lineWidth = w * k + 1.5; x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke();
          if (depth > 0 && rnd() < 0.3) crack(pts[i][0], pts[i][1], a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), len * 0.45, w * k * 0.7, depth - 1);
        }
      };
      for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2 + rnd() * 0.3; const [rx, ry] = rim[Math.floor((a / (Math.PI * 2)) * 28) % 28]; crack(rx, ry, a, 230 + rnd() * 160, 14, 2); }
      // the crater: dark bowl, lit lip, halftone inside, inked edge
      x.beginPath(); rim.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath();
      const bowl = x.createRadialGradient(0, 0, 10, 0, 0, 190); bowl.addColorStop(0, '#05060c'); bowl.addColorStop(0.7, '#14122a'); bowl.addColorStop(1, '#3a3366');
      x.fillStyle = bowl; x.fill();
      x.save(); x.clip(); x.fillStyle = 'rgba(179,157,255,.35)';
      for (let yy = -200; yy < 200; yy += 13) for (let xx = -200; xx < 200; xx += 13) { const r = Math.max(0, (xx + yy) / 60 + 1.5); if (r > 0.3) { x.beginPath(); x.arc(xx + (yy / 13 % 2) * 6, yy, Math.min(4.5, r), 0, 7); x.fill(); } }
      x.restore();
      x.strokeStyle = '#05060c'; x.lineWidth = 9; x.stroke();
      x.strokeStyle = 'rgba(230,220,255,.85)'; x.lineWidth = 4; x.beginPath(); rim.forEach(([a, b], i) => (i ? x.lineTo(a * 1.06 - 3, b * 1.06 - 3) : x.moveTo(a * 1.06 - 3, b * 1.06 - 3))); x.closePath(); x.stroke();
      // loose slabs tipped up around the lip
      for (let i = 0; i < 16; i++) {
        const a = rnd() * Math.PI * 2, r = 175 + rnd() * 70, s = 14 + rnd() * 22;
        x.save(); x.translate(Math.cos(a) * r * 0.8, Math.sin(a) * r); x.rotate(rnd() * 6);
        x.beginPath(); x.moveTo(-s, -s * 0.6); x.lineTo(s * 0.8, -s * 0.8); x.lineTo(s, s * 0.5); x.lineTo(-s * 0.6, s * 0.7); x.closePath();
        x.fillStyle = i % 3 ? '#3b3f72' : '#5b5aa0'; x.fill(); x.strokeStyle = '#05060c'; x.lineWidth = 4; x.stroke(); x.restore();
      }
    }
    const crTex = new THREE.CanvasTexture(crCv); crTex.colorSpace = THREE.SRGBColorSpace;
    const crater = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crTex, transparent: true, depthWrite: false, fog: false }));
    crater.rotation.x = -Math.PI / 2; crater.position.set(LC.x, GROUND + 0.02, LC.z + 0.2); crater.visible = false; crater.renderOrder = 1;
    crater.raycast = () => {}; scene.add(crater);
    // chunks of the piazza thrown up toward the camera
    const chunkCols = ['#2b2f52', '#3b3f72', '#5b5aa0', '#1A1D2E', '#c9a27a', '#B39DFF'].map((c) => toon(c));
    const chunks: { m: THREE.Mesh; x0: number; z0: number; vx: number; vy: number; vz: number; spin: THREE.Vector3; s: number; at: number }[] = [];
    for (let i = 0; i < 34; i++) {
      const geo = i % 3 ? new THREE.IcosahedronGeometry(0.22, 0) : new THREE.TetrahedronGeometry(0.3, 0);
      const m = inked(geo, chunkCols[i % chunkCols.length], 0.03);
      const second = i >= 26;                          // a few more on the bounce
      const a = rnd() * Math.PI * 2, out = second ? 2 + rnd() * 4 : 3.5 + rnd() * 8.5;
      const s = second ? 0.5 + rnd() * 0.6 : 0.6 + rnd() * 1.3;
      m.scale.set(s * (0.8 + rnd() * 0.6), s * (0.6 + rnd() * 0.5), s);
      m.visible = false; m.raycast = () => {}; scene.add(m);
      chunks.push({ m, x0: LC.x + Math.cos(a) * 1.6, z0: LC.z + Math.sin(a) * 2.4, vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: (second ? 4 : 7) + rnd() * (second ? 4 : 9), spin: new THREE.Vector3(rnd() * 14 - 7, rnd() * 14 - 7, rnd() * 14 - 7), s, at: second ? DIES_HITS[1] : 0.01 });
    }
    // shockwave rings across the piazza
    const ringGeo = new THREE.RingGeometry(0.9, 1, 72); ringGeo.rotateX(-Math.PI / 2);
    const rings = [
      { col: '#F8F8F2', at: 0, spd: 5.5, max: 30, life: 0.75, w: 1 },
      { col: '#FF79C6', at: 0.06, spd: 4.2, max: 24, life: 0.8, w: 0.7 },
      { col: '#F8F8F2', at: DIES_HITS[1], spd: 6, max: 14, life: 0.5, w: 0.6 },
    ].map((r) => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: r.col, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 1; m.raycast = () => {}; scene.add(m); return { ...r, m }; });
    // dust: inked comic puffs that roll outward and hang
    const dustCv = document.createElement('canvas'); dustCv.width = dustCv.height = 256;
    {
      const x = dustCv.getContext('2d')!;
      const blobs: [number, number, number][] = [[128, 140, 70], [80, 150, 48], [176, 148, 52], [110, 98, 50], [158, 104, 44], [128, 176, 46]];
      x.fillStyle = '#05060c'; blobs.forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r + 7, 0, 7); x.fill(); });
      blobs.forEach(([a, b, r]) => { const gr = x.createRadialGradient(a - r * 0.3, b - r * 0.35, r * 0.1, a, b, r); gr.addColorStop(0, '#f4efff'); gr.addColorStop(1, '#bdb0e6'); x.fillStyle = gr; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
      x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(98,84,160,.6)';
      for (let yy = 0; yy < 256; yy += 9) for (let xx = 0; xx < 256; xx += 9) { const r = (xx + yy - 250) / 60; if (r > 0) { x.beginPath(); x.arc(xx + (yy / 9 % 2) * 4.5, yy, Math.min(3.6, r * 1.6), 0, 7); x.fill(); } }
      x.restore();
    }
    const dustTex = new THREE.CanvasTexture(dustCv); dustTex.colorSpace = THREE.SRGBColorSpace;
    const dust: { s: THREE.Sprite; a: number; sp: number; at: number; rise: number; spin: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const second = i >= 17;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0, fog: false }));
      sp.visible = false; sp.renderOrder = 3; scene.add(sp);
      dust.push({ s: sp, a: (i / (second ? 7 : 17)) * Math.PI * 2 + rnd() * 0.3, sp: second ? 0.3 + rnd() * 0.3 : 0.5 + rnd() * 0.6, at: second ? DIES_HITS[1] : 0.03, rise: 0.2 + rnd() * 0.9, spin: (rnd() - 0.5) * 0.6 });
    }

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
      rt.setSize(Math.floor(W * dpr), Math.floor(H * dpr)); g.setResolution(Math.floor(H * dpr)); g.setInk(3.4 * dpr); rtMask.setSize(Math.floor(W * dpr / 2), Math.floor(H * dpr / 2));
      post.mat.uniforms.res.value.set(W * dpr, H * dpr);
      post.mat.uniforms.dpr.value = dpr;
      L = layoutFor(W / H);
      fxCv.width = Math.floor(W * Math.min(dpr, 1.25)); fxCv.height = Math.floor(H * Math.min(dpr, 1.25)); fxDirty = true;
      placeAmp(W / H <= 1.05);
      lastLeapStep = -1; // resizing the framebuffer invalidates a held exposure
      placePanels(); fall.resize(); nearArchitecture.resize();
    };
    // Hide the native scrollbar before measuring. Adding this after resize left a 15px
    // uncovered strip on a phone's first frame (CSS width changed without a resize event).
    document.documentElement.classList.add('gf-home');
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
        setTimeout(() => routerRef.current.push(FALL_PANELS[k].href), 260);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('click', onClick);

    // ---------- the stone: fired on its own a moment after load, or by the first scroll, tap or key ----------
    let impactMode = 0, impactUntil = 0, misregKick = 0;
    let impactSeq: { at: number; mode: number }[] = [];
    const qs = new URLSearchParams(window.location.search);
    const kFix = qs.has('k') ? parseFloat(qs.get('k') || '0') : null;   // QA: ?k=0.4 holds the impact at 0.4 s
    const qp = qs.get('p');
    const qsL = qs.get('l') !== null ? parseFloat(qs.get('l')!) : null;
    // Artist's dailies: inspect one asset clip through the actual shot camera, not a stand-in.
    const poseOverride = qs.get('pose');
    const nodOverride = qs.has('nod') ? Math.max(0, Math.min(.95, Number(qs.get('nod')) || 0)) : null;
    // QA: ?wd=2 holds the little David's clock (and the scene's) at 2 s; window.__wd steps it from there
    const wdFix = qs.has('wd') ? parseFloat(qs.get('wd') || '0') : null;
    const wdPin = () => (wdFix === null ? null : Number((window as any).__wd ?? wdFix));
    let fireT: number | null = null, unlocked = false, hitShown = false, burstPending = false;
    const fire = () => { if (reduce) return; if (!figureIn) { firePending = true; return; } if (fireT === null) fireT = performance.now(); };
    const unlock = () => { if (unlocked) return; unlocked = true; document.body.style.overflow = ''; setCue(true); };
    const preScroll = (e: Event) => { if (!unlocked) { if (e.cancelable) e.preventDefault(); fire(); } };
    window.addEventListener('wheel', preScroll, { passive: false });
    window.addEventListener('touchmove', preScroll, { passive: false });
    const onKey = (e: KeyboardEvent) => {
      if (!unlocked && [' ', 'Enter', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); fire(); }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', fire);
    let autoFire = 0;
    g.ready.then(() => { figureIn = true; lastStep = -1; lastLeapStep = -1; lastPoseP = -1; if (reduce) unlock(); else if (firePending) fire(); else if (kFix === null && !qp) autoFire = window.setTimeout(fire, 1300); }).catch(() => { unlock(); mount.dataset.figure = 'unavailable'; });

    // ---------- loop ----------
    let raf = 0;
    let pSmooth = 0, lastStep = -1, lastP = 0, vel = 0, velSm = 0;
    let thoomDone = false;
    let landT: number | null = null, endShown = false;
    const music = () => musicRef.current;
    const headW = new THREE.Vector3();
    const contact = new THREE.Vector3();
    const ricoV = new THREE.Vector3(1.9, 3.4, 2.6);
    const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
    const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), eul = new THREE.Euler();
    const mtx = new THREE.Matrix4();
    const start = performance.now();
    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const FLY = 0.3, HOLD_END = 0.5;

    // his head-down attitude in the leap, as a quaternion (root unrotated)
    const leapQuat = (tt: number, fpp: number, out: THREE.Quaternion) => {
      const shot = directFall(fpp, W / H <= 1.05);
      // A small breathing overlap survives the held drawing, but the action line is authored.
      qC.setFromEuler(eul.set(0, shot.yaw + Math.sin(tt * 0.7) * 0.025, 0));
      out.setFromEuler(eul.set(shot.pitch, 0, Math.PI + shot.bank));
      return out.premultiply(qC);
    };
    const leapDist = (fpp = 0) => directFall(fpp, W / H <= 1.05).distance;
    // Keep the d20 below the caption safe area, off his reaching shoulder rather than over the words.
    const stoneLeapOff = (tt: number, fpp: number) => {
      const close = 1 - smooth(8, 16, leapDist(fpp));
      const y = lerp(lerp(.2, -1.8, close), -4.6, worldRoll(fpp) / Math.PI);
      return tmpV2.set(1.5 + Math.sin(tt * .5) * .15, y + Math.cos(tt * .4) * .12, -.6);
    };

    // A visible-frame marker for deterministic capture. Model loaded != model drawn.
    const markFrame = (p: number) => {
      mount.dataset.rendered = figureIn ? 'ready' : 'loading';
      mount.dataset.frame = p.toFixed(3);
      mount.dataset.world = spatial.stats().active ?? 'plates';
      const state=(window as any).__gf;
      if(state) state.render={...spatial.stats(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures};
    };
    const render3D = (cam: THREE.Camera, bgFade: number, p: number) => {
      renderer.info.reset();
      renderer.setClearColor('#0F111D', 1);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
      if (bgFade > 0.001) {
        // a second, figure-only pass gives the post pass his outline to keep while the world fades
        const vis = [sky.visible, groundGroup.visible, landMesh.visible, amp.visible];
        sky.visible = groundGroup.visible = landMesh.visible = amp.visible = false;
        // while the world fades he is drawn over it, so no cloud of the fading summit cuts across him
        renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, cam); renderer.autoClear = true;
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(rtMask); renderer.clear(); renderer.render(scene, cam);
        [sky.visible, groundGroup.visible, landMesh.visible, amp.visible] = vis;
      }
      renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0); renderer.clear();
      post.mat.uniforms.tScene.value = rt.texture;
      post.mat.uniforms.tMask.value = rtMask.texture;
      post.mat.uniforms.bgFade.value = bgFade;
      renderer.render(post.scene, post.cam);
      markFrame(p);
    };

    let frameTime=performance.now(), lastAtlas=-100, lastPos=-1, lastCinemaFrame=-100, lastWorldKey='';
    const CINEMA_FRAME = 1000 / 24; // Camera on ones (24 Hz); actor on twos (12 Hz).
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- sound turned on at the top: the stone hits him again, heard this time, then the fall plays itself ----------
    let hitFrom = 0, strikePending = false, autoArmed = false;
    let auto: { from: number; last: number; v: number; y: number } | null = null;
    const stopAuto = () => { autoArmed = false; if (auto) { auto = null; (window as any).__gfAuto = 'stopped'; } };
    soundOnRef.current = () => {
      // mid-fall, after the landing, in QA, or with reduced motion: just the music
      if (reduce || kFix !== null || qp || window.scrollY > 4 || landT !== null) return;
      const now = performance.now();
      if (fireT === null || (now - fireT) / 1000 < FLY - 0.04) strikePending = true;   // the first stone's still on its way: hear that one
      else { fireT = now; hitShown = false; hitFrom = 0.42; strikePending = true; music()?.whoosh(FLY); }
      autoArmed = true; (window as any).__gfAuto = 'armed';
    };
    const startAuto = (now: number) => { autoArmed = false; auto = { from: now, last: now, v: 0, y: 0 }; (window as any).__gfAuto = 'running'; (window as any).__gfAutoLen = autoT[AUTO_N]; };
    const stepAuto = (now: number) => {
      if (!auto) return;
      const dt = Math.min(0.5, (now - auto.last) / 1000); auto.last = now;   // (a long gap is a hidden tab: don't leap ahead)
      const ramp = smooth(0, 1.4, (now - auto.from) / 1000);                   // ease off the ledge
      const pNow = autoP(auto.v);
      // keep the Dies irae's first chord on the impact: wait just above the ground until it's decoded
      const hold = pNow > P_LAND - 0.03 && !(music()?.diesReady ?? true);
      if (!hold) auto.v += dt * ramp;
      (window as any).__gfAutoV = auto.v;
      const pp = autoP(auto.v);
      auto.y = Math.round(pp * maxScroll());
      window.scrollTo({ top: auto.y, behavior: 'instant' as ScrollBehavior });
      if (pp >= 1) { auto = null; (window as any).__gfAuto = 'done'; }
    };
    // any hand on the controls takes it back at once
    const takeBack = () => stopAuto();
    let resizedAt = 0, lastTarget = 0, lastW = window.innerWidth, scrolledAt = -1e9, restoredY = -1;
    const touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const onResizeAuto = () => {
      resizedAt = performance.now();
      // The scroll is sized in vh, so a resize (a rotated phone, a window dragged shorter, even in small
      // steps) would leave the reader at the same pixel, which is a different place in the fall: past the
      // bottom when the viewport gets shorter, landing him at once. Put them back at the same fraction.
      // A touch browser's toolbar showing or hiding (same width, while they're scrolling) is left alone,
      // so momentum scrolling isn't interrupted; a desktop window always keeps its place.
      const W = window.innerWidth, toolbar = touchOnly && W === lastW && resizedAt - scrolledAt < 250;
      lastW = W;
      if (toolbar || !unlocked || auto) return;
      restoredY = Math.round(lastTarget * maxScroll());
      window.scrollTo(0, restoredY);
    };
    const onScrollAuto = () => {
      // our own restore after a resize isn't the reader scrolling
      if (Math.abs(window.scrollY - restoredY) > 2) scrolledAt = performance.now();
      if (auto && performance.now() - resizedAt > 400 && Math.abs(window.scrollY - auto.y) > 2) stopAuto();
    };
    const autoEvents: [string, EventListener][] = [['wheel', takeBack], ['touchstart', takeBack], ['keydown', takeBack], ['pointerdown', takeBack], ['scroll', onScrollAuto], ['resize', onResizeAuto]];
    autoEvents.forEach(([ev, fn]) => window.addEventListener(ev, fn, { passive: true, capture: true }));
    // ---------- the idle cue: "SCROLL ↓" comes back after IDLE_MS without input, until the landing (never while it plays itself) ----------
    const IDLE_MS = 4000;
    let lastInput = performance.now(), idleShown = false;
    const touched = () => { lastInput = performance.now(); if (idleShown) { idleShown = false; setIdleCue(false); } };
    const onScrollIdle = () => { if (!auto) touched(); };
    const idleEvents: [string, EventListener][] = [['wheel', touched], ['touchstart', touched], ['touchmove', touched], ['keydown', touched], ['pointerdown', touched], ['scroll', onScrollIdle]];
    idleEvents.forEach(([ev, fn]) => window.addEventListener(ev, fn, { passive: true, capture: true }));
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      if (document.hidden) { frameTime = now; return; }
      // A film-rate compositor, rather than a 60/120 Hz GPU loop drawing the same exposure.
      // Keep the remainder so a 60 Hz display alternates 2/3 vsyncs instead of falling to 20 Hz.
      if (now - lastCinemaFrame < CINEMA_FRAME - 1) return;
      lastCinemaFrame = now - ((now - lastCinemaFrame) % CINEMA_FRAME);
      const t = reduce ? 0 : wdFix !== null ? 40 + wdPin()! : (now - start) / 1000;
      const dtMs = Math.min(250, Math.max(3, now - frameTime));
      if (autoArmed && unlocked && fireT !== null && (now - fireT) / 1000 > AUTO_AFTER) { if (window.scrollY > 4) stopAuto(); else startAuto(now); }
      stepAuto(now);

      // scroll progress (eased)
      const target = unlocked ? Math.min(1, window.scrollY / maxScroll()) : 0; lastTarget = target;
      pSmooth += (target - pSmooth) * (reduce ? 1 : 1 - Math.exp(-dtMs / 110)); frameTime = now;
      const p = pSmooth;
      const fp = fallP(p);
      const roll = cameraRoll(p, reduce);
      const chapter = spatialChapter(fp);
      // Cut on the ledge smear: once the harbour is in the depth buffer it
      // replaces the summit, not the figure mask in the summit dissolve.
      const spatialOn = useSpatial && !reduce && p > .081 && p <= BACK_A;
      const spatialActive = spatialOn && chapter.available;
      // Which chapters the 3D world draws right now; a city still loading stays on its plate.
      const spatialTest = spatialOn ? spatialReady : undefined;
      // A city arriving (or the 3D world taking over or letting go) redraws plate and world this frame.
      const worldKey = `${spatialVersion()}|${spatialActive ? chapter.name : ''}`;
      const worldChanged = worldKey !== lastWorldKey; lastWorldKey = worldKey;
      const shotLight = lighting(p, fp);
      g.model?.setLook(shotLight);
      // He loses the spear at the ledge. Blending two clips must not resurrect its rest pose.
      g.model?.spear.forEach((part) => { part.visible = p < 0.072; });
      // Velocity is updated even in the figure-only route. Camera and plates remain on ones.
      vel = lerp(vel, Math.abs(p - lastP) * 1000 / dtMs, 1 - Math.exp(-dtMs / 80)); lastP = p;
      // effects driven by speed read a calmer copy: trackpads deliver uneven deltas, and a raw speed made
      // the colour offset and the smear stretch pump frame to frame (seen as flicker on a 120 Hz display)
      velSm = lerp(velSm, vel, 1 - Math.exp(-dtMs / 260));
      const idleNow = unlocked && !auto && !autoArmed && landT === null && p > 0.012 && p < P_LAND && now - lastInput > IDLE_MS;
      if (idleNow !== idleShown) { idleShown = idleNow; setIdleCue(idleNow); }
      (window as any).__gf = { p, k: fireT === null ? -1 : (now - fireT) / 1000, unlocked, mis: post.mat.uniforms.misreg.value, vel, kick: misregKick, imp: impactMode, fig: figureIn, render: (window as any).__gf?.render };

      // ---- the painted fall behind (always under the 3D canvas; shown where the 3D world is faded)
      const plateOn = p > 0.045 && p < 0.975;
      sheet.style.opacity = plateOn ? '1' : '0';
      if (plateOn && (now - lastAtlas > (reduce ? 1000 : 30) || Math.abs(p - lastPos) > .0002 || worldChanged)) { fall.render(fp, reduce ? 0 : t, reduce, roll, spatialTest); lastAtlas = now; lastPos = p; }
      const textAlpha = smooth(0.11, 0.135, p) * (1 - smooth(BACK_A - 0.01, BACK_A + 0.02, p));
      let cpO = 0;
      STORY.forEach((_, bi) => {
        const el = blockRefs.current[bi]; if (!el) return;
        const [a, b] = blockSpan(bi); const fw = Math.min(0.007, (b - a) * 0.12);
        const inn = smooth(a, a + fw, fp), out = smooth(b - fw, b, fp);
        const o = textAlpha * inn * (1 - out);
        if (bi === cpBlock) cpO = o;
        el.style.opacity = o.toFixed(3);
        el.style.transform = `translate(var(--bx), calc(var(--by) + ${((1 - inn) * 16 - out * 16).toFixed(1)}px))`;
        el.style.visibility = o > 0.004 ? 'visible' : 'hidden';
      });
      const updateDavid = (cam: THREE.PerspectiveCamera) => {
        if (cpBlock < 0) return;
        const [ca, cb] = blockSpan(cpBlock);
        const grounds = spatialActive ? spatial.grounds(cam, W, H) : plateOn ? fall.grounds() : [];
        wave.update({ now, pin: wdPin(), caption: blockRefs.current[cpBlock], captionO: cpO, side: fp < ca ? -1 : fp > cb ? 1 : 0, floor: footRef.current ? footRef.current.getBoundingClientRect().top : window.innerHeight, grounds, reduce });
        if (spatialActive) {
          const capture=wave.capture();spatial.placeDavid(capture, cam, W, H);
          // His greeting is a drawing over the caption; once on a 3D street he becomes
          // a depth-tested billboard, so walls and the giant occlude him correctly.
          waveRef.current!.style.opacity=capture?'0':'1';
          waveRef.current!.style.zIndex=capture?'1':'4';
        } else {waveRef.current!.style.opacity='1';waveRef.current!.style.zIndex='1';}
      };
      nearArchitecture.render(!spatialActive && plateOn ? fp : -1, reduce);
      if (sceneLabelRef.current) { const si = sceneAt(fp); const lab = `${String(si + 1).padStart(2, '0')} · ${SCENES[si].name}`; if (sceneLabelRef.current.dataset.l !== lab) { sceneLabelRef.current.dataset.l = lab; sceneLabelRef.current.textContent = lab; } sceneLabelRef.current.style.opacity = String(textAlpha); }
      if (Math.abs(p - progressShown) > .0015) { progressShown = p; setProgress(p); }

      // ---- the leap: actor exposed on twos, selected breakdowns on ones, camera every frame.
      const leapMode = p >= OVER_B && p <= BACK_A;
      if (leapMode) {
        if (qs.has('inspect')) { (window as any).__gfModel = g.model; (window as any).__gfCamera = leapCam; }
        const portrait = W / H <= 1.05;
        const shot = directFall(fp, portrait);
        const projectedPx = H * 4 / (2 * shot.distance * Math.tan(THREE.MathUtils.degToRad(shot.fov / 2)));
        const tS = exposureTime(t, shot.rate, reduce, lastLeapStep, wdFix !== null);
        if (spatialActive) spatial.update(fp, LEAP_AT, shotLight); else { spatial.hide(); if (useSpatial && !reduce) spatial.warm(fp); }
        // A held actor and stopped camera still update the little David on his own clock.
        if (!worldChanged && tS === lastLeapStep && Math.abs(p - lastLeapPaintP) < 0.000002) { updateDavid(leapCam); return; }
        lastLeapPaintP = p;
        sky.visible = false; groundGroup.visible = false; landMesh.visible = false; amp.visible = false; trail.visible = false;
        if (tS !== lastLeapStep || lastPoseP < 0 || ((reduce || wdFix !== null) && Math.abs(p - lastPoseP) > 0.0001)) {
          lastLeapStep = tS; lastPoseP = p;
          leapSmear = reduce ? 0 : Math.min(0.08, velSm * 0.35) * shot.breakdown;
          const inspectPose = poseOverride && g.model && Object.prototype.hasOwnProperty.call(g.model.clips, poseOverride) ? poseOverride as GoliathClip : null;
          g.pose(inspectPose ?? shot.clip, tS * 4, {
            mix: inspectPose ? undefined : [shot.next, shot.mix],
            nod: nodOverride ?? (inspectPose || FACE_ON.includes(shot.clip) || FACE_ON.includes(shot.next) ? 0 : .4 * smooth(180, 380, projectedPx)),
          });
          leapQuat(tS, fp, g.body.quaternion);
          posedNow = true;
          stone.rotation.set(tS * 2.3, tS * 1.7, tS * 0.6);
        }
        g.setKey(shotLight.key);
        const detail = smooth(150, 340, projectedPx);
        g.model?.setDetail(projectedPx > 170);
        g.model?.setLook({ dots: detail * .5 * shot.dots });
        g.setInk((1.3 + detail * 4.2) * dpr * shot.ink);   // close shots carry a brush-weight line, wides a fine pen
        g.root.position.copy(LEAP_AT); g.root.rotation.set(0, 0, 0);
        // A very brief shape stretch through fast breakdowns, never a blurred render.
        g.root.scale.set(1 - leapSmear * 0.35, 1 + leapSmear, 1);
        stone.visible = true; stone.scale.setScalar(1.7 * D20_FALL);
        stone.position.copy(LEAP_AT).add(stoneLeapOff(tS, fp));
        const halfH = shot.distance * Math.tan(THREE.MathUtils.degToRad(shot.fov / 2));
        const sx = -shot.x * 2 * halfH * W / H, sy = shot.y * 2 * halfH;
        const dx = sx * Math.cos(roll) - sy * Math.sin(roll), dy = sx * Math.sin(roll) + sy * Math.cos(roll);
        leapCam.fov = shot.fov; leapCam.updateProjectionMatrix();
        tmpV.set(LEAP_AT.x, LEAP_AT.y - LEAP_AIM, LEAP_AT.z);
        if (shot.face > .001) { g.head.getWorldPosition(headW); tmpV.lerp(headW, shot.face); }
        if (spatialActive) {
          const lens = reduce ? {elevation:0,azimuth:0} : spatialLens(chapter.name!, fp, chapter.local,portrait);
          const view = spatialFraming(tmpV, shot, W/H, roll, lens);
          leapCam.position.copy(view.position); leapCam.quaternion.copy(view.quaternion);
        } else {
          leapCam.position.set(tmpV.x + dx, tmpV.y - (LEAP_EYE - LEAP_AIM) + dy, tmpV.z + shot.distance);
          leapCam.up.set(0, 1, 0); leapCam.lookAt(tmpV.x + dx, tmpV.y + dy, tmpV.z); leapCam.rotateZ(roll);
        }
        leapCam.updateMatrixWorld(); updateDavid(leapCam);
        // the double take looks at the little guy wherever he actually is (he runs on his own clock):
        // a ray through his sprite, met at the depth of Goliath's head, part of the way toward the lens
        if (posedNow) {
          posedNow = false;
          const gaze = poseOverride ? 0 : gazeAt(fp);
          const at = gaze > .01 ? wave.where() : null;
          if (at) {
            g.head.getWorldPosition(headW);
            const ray = tmpV2.set(at.x / W * 2 - 1, 1 - at.y / H * 2, 0.5).unproject(leapCam).sub(leapCam.position).normalize();
            const target = tmpV.copy(leapCam.position).addScaledVector(ray, leapCam.position.distanceTo(headW) * .72);
            g.lookAt(target, gaze);
          }
        }
        post.mat.uniforms.transparent.value = 1;
        post.mat.uniforms.misreg.value = reduce ? 0.12 : (0.2 + Math.min(0.45, velSm * 2)) * shot.offset;
        // Midtown and the figure each have their own in-material dots. A second
        // screen-space print over the skyline would slide as the lens drops.
        post.mat.uniforms.dotAmt.value = spatialActive ? 0 : detail * 0.25 * shot.dots;
        post.mat.uniforms.inkRing.value = (.65 + detail * .5) * dpr;
        post.mat.uniforms.impact.value = 0; post.mat.uniforms.time.value = tS; post.mat.uniforms.zoom.value = 0;
        if (fxDirty) { fx.clearRect(0, 0, fxCv.width, fxCv.height); fxDirty = false; }
        post.mat.uniforms.focus.value.set(0.5, 0.5);
        renderer.info.reset();
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, leapCam);
        renderer.setRenderTarget(null); renderer.clear();
        post.mat.uniforms.tScene.value = rt.texture;
        post.mat.uniforms.bgFade.value = 0;
        renderer.render(post.scene, post.cam);
        markFrame(p);
        return;
      }
      if (qs.has('inspect')) { (window as any).__gfModel = g.model; (window as any).__gfCamera = camera; }
      post.mat.uniforms.transparent.value = 0;
      g.model?.setDetail(true); g.model?.setLook({ dots: .32 }); g.setInk(3.4 * dpr);
      lastLeapStep = -1; lastPoseP = -1; lastLeapPaintP = -1;

      // ---- the stone on the ledge
      const k = !figureIn ? -1 : kFix !== null ? kFix : fireT === null ? -1 : (now - fireT) / 1000;
      if (kFix === null && k > 1.25) unlock();
      const holding = k >= FLY && k < HOLD_END;                       // the hit frames: everything holds
      if (k >= FLY && !hitShown) {
        hitShown = true;
        g.head.getWorldPosition(headW); headW.add(HEAD_AIM); contact.copy(headW).add(tmpV.set(0.02, 0.36, 0.3));
        if (kFix === null) impactSeq = [{ at: now, mode: 1 }, { at: now + 60, mode: 1 }, { at: now + 105, mode: 2 }, { at: now + 150, mode: 3 }, { at: now + 200, mode: 0 }];
        misregKick = 3.2;
        burstPending = true;
        if (strikePending) { strikePending = false; music()?.strike(); }
      }
      if (kFix !== null && k >= FLY) impactMode = k < 0.36 ? 1 : k < 0.42 ? 2 : k < 0.47 ? 3 : 0;
      if (impactSeq.length && now >= impactSeq[0].at) { impactMode = impactSeq[0].mode; impactSeq.shift(); }
      if (impactUntil && now > impactUntil && impactMode === 3) impactMode = 0;

      // head snap: nothing, then a hard snap back with overshoot, then he settles, dazed
      let hitAmt = 0;
      if (k >= HOLD_END) { const d = k - HOLD_END; hitAmt = d < 0.07 ? lerp(hitFrom, 0.8, 1 - Math.pow(1 - d / 0.07, 3)) : 0.42 + 0.38 * Math.exp(-(d - 0.07) * 4.5) * Math.cos((d - 0.07) * 12); }
      else if (k >= 0) hitAmt = hitFrom;   // struck again (sound turned on): he's still dazed from the first
      if (qp) hitAmt = 0.42;

      // ---- Goliath on the ledge, tipping, rolling head-down; then the landing
      const tip = smooth(TIP_START, P_TIP_END, p);
      const over = ease((p - OVER_A) / (OVER_B - OVER_A));
      const back = ease((p - BACK_A) / (P_LAND - BACK_A));
      const ld = landT === null ? -1 : reduce ? 4 : qsL !== null ? qsL : (now - landT) / 1000;   // seconds since he hit the ground (QA: ?l= holds it)
      const sq = squashAt(ld);
      g.root.position.set(0, -F(p) + hopAt(ld), 0); g.root.rotation.set(0, 0, 0);
      g.root.scale.set(1 + sq * 0.55, 1 - sq, 1 + sq * 0.22);
      const sway = smooth(0.002, 0.012, p) * (1 - tip);
      const recoil = k >= HOLD_END ? -0.16 * Math.exp(-(k - HOLD_END) * 4) * Math.sin(Math.min(Math.PI, (k - HOLD_END) * 9)) : 0;
      const idle = Math.sin(t * 1.3) * 0.012 * (1 - tip) + (k > 0.9 ? Math.sin(t * 2.1) * 0.025 * (1 - tip) : 0);
      qA.setFromEuler(eul.set(-tip * Math.PI / 2 - smooth(0.004, TIP_START, p) * 0.14 + Math.sin(t * 2.4) * 0.05 * sway + idle + recoil, 0, Math.sin(t * 1.9) * 0.07 * sway));
      if (over > 0 && back <= 0) qA.slerp(leapQuat(t, fp, qB), over);
      if (back > 0) { leapQuat(t, fp, qB); qC.setFromEuler(eul.set(-Math.PI / 2, 0, 0)); qB.slerp(qC, back); qA.copy(qB); }
      if (!holding || lastStep < 0) g.body.quaternion.copy(qA);
      const step = Math.floor(t * 12);
      if ((step !== lastStep || reduce || wdFix !== null) && (!holding || lastStep < 0)) {
        lastStep = step;
        // the held poses: on the summit, struck, tipping over the edge, the dive, then flat on his back
        // on the ledge the stand, the hit and the tip blend as the old figure's did: struck, he stays half
        // in the hit, dazed; the first scroll carries him the rest of the way into it and over the edge
        const fallK = smooth(0.02, 0.07, p), struck = Math.min(1, hitAmt * 1.25);
        // past half-way the incoming drawing leads, so the mix never nears Figure.pose's .95 clamp
        const lead = (a: GoliathClip, b: GoliathClip, w: number) => w > 0.5 ? { clip: b, mix: [a, 1 - w] as [GoliathClip, number] } : { clip: a, mix: [b, w] as [GoliathClip, number] };
        const ledge = fallK < 0.5 ? lead('stand', 'hit', lerp(struck, 1, fallK * 2))
          // the catch: at the edge he windmills for balance (anticipation) before he goes
          : fallK < 0.78 ? lead('hit', 'tip_antic', (fallK - 0.5) / 0.28) : lead('tip_antic', 'tip', (fallK - 0.78) / 0.22);
        const shot = directFall(fp, W / H <= 1.05);
        // the roll over: a drawn smear across the switch from the tip into the dive, stepping out of it
        // drawing by drawing with the scroll (the speed is drawn, never blurred)
        const smear = !reduce && ld < 0 && back <= 0 && over > 0.3 && over < 0.52;
        const clip: GoliathClip = ld >= 0 ? 'landed' : back > 0 ? shot.clip : smear ? 'fall_smear' : over > 0.4 ? (over < 0.8 ? 'fall_b' : 'fall_a') : ledge.clip;
        // the boil: three drawings on twos; slower while he stands, slower still the instant before the ground
        const boil = smear ? Math.min(2, Math.floor((over - 0.3) / 0.0734))
          : Math.floor(t * 8 * (p < 0.005 && hitAmt === 0 ? 0.5 : 1) * (ld < 0 && p > P_LAND - 0.018 ? 0.3 : 1));
        g.setKey(tmpV.copy(LEDGE_KEY).lerp(shotLight.key, back > 0 ? 1 - back : over).normalize());
        g.pose(clip, boil, { flail: ld >= 0 ? Math.max(0, flopAt(ld)) : 0, mix: clip === ledge.clip ? ledge.mix : back > 0 && ld < 0 ? [shot.next, shot.mix] : undefined, straighten: back, nod: ld >= 0 ? LANDED_NOD : 0 });
      }

      // ---- the stone: flies in, strikes, ricochets away; later it falls with him and lands beside him
      g.head.getWorldPosition(headW); headW.add(HEAD_AIM);
      trail.visible = false;
      const sb = stoneBase() * D20_TOP;
      if (p < OVER_A && k >= 0 && k < FLY) {
        const u = k / FLY;
        tmpV.copy(headW).add(tmpV2.set(0.02, 0.36, 0.3));
        const from = tmpV2.copy(tmpV).add(new THREE.Vector3(-7.5, 1.4, 7));
        stone.visible = true; stone.position.lerpVectors(from, tmpV, u);
        stone.lookAt(tmpV); stone.scale.set(sb, sb, sb * 2.6);
        trail.visible = true; trail.position.copy(stone.position); trail.lookAt(tmpV); trail.scale.set(1, 1, Math.min(2.6, 0.4 + u * 6));
      } else if (p < OVER_A && holding) {
        stone.visible = true; stone.position.copy(contact); stone.scale.setScalar(sb * 1.3);
      } else if (p < OVER_A && k >= HOLD_END && k < HOLD_END + 1.4) {
        const d = k - HOLD_END;
        stone.visible = true; stone.scale.setScalar(sb);
        stone.position.set(contact.x + ricoV.x * d, contact.y + ricoV.y * d - 4.9 * d * d, contact.z + ricoV.z * d);
        stone.rotation.set(Math.floor(k * 24) * 0.9, Math.floor(k * 24) * 0.6, 0);
        if (d < 0.35) { trail.visible = true; tmpV.set(ricoV.x, ricoV.y - 9.8 * d, ricoV.z).normalize(); trail.position.copy(stone.position); trail.lookAt(tmpV.add(stone.position)); trail.scale.set(0.7, 0.7, 0.9 * (1 - d / 0.35)); }
      } else if (over > 0 || back > 0) {
        // back beside him for the fall (grows in as the world fades), and down beside his hand at the landing
        const tt = t;
        tmpV.copy(g.root.position).add(stoneLeapOff(tt, fp));
        if (back > 0) tmpV.lerp(tmpV2.set(1.55, -F(1) - 0.1, -0.5), back);
        stone.visible = true; stone.position.copy(tmpV);
        stone.scale.setScalar(lerp(1.7 * D20_FALL, D20_LAND, back) * Math.max(back, smooth(0.35, 0.9, over)));
        // tumbling end over end on threes, then rolling to a stop with the 1 up as he comes down
        qTumble.setFromAxisAngle(tumbleAxis, Math.floor(tt * 8) * 0.83).multiply(qNat.setFromEuler(eul.set(Math.floor(tt * 8) * 0.29, 0, Math.floor(tt * 8) * 0.13)));
        if (back > 0) { natOne(camera); qTumble.slerp(qNat, smooth(0.25, 1, back)); }
        stone.quaternion.copy(qTumble);
      } else stone.visible = k < 0 ? false : p >= P_LAND - 0.01;
      if (p >= P_LAND) { stone.visible = true; stone.position.set(1.55, -F(1) - 0.1, -0.5); stone.scale.setScalar(D20_LAND); stone.quaternion.copy(natOne(camera)); }   // nat 1

      // ---- the world around him
      sky.visible = !spatialActive;
      groundGroup.visible = p < OVER_B && !spatialActive; amp.visible = groundGroup.visible;
      landMesh.visible = p > BACK_A - 0.005; florence.visible = p > P_LAND - 0.014 || (W / H > 1.05 && p > BACK_A + 0.02);
      (sky.material as THREE.ShaderMaterial).uniforms.leap.value = 1;
      (sky.material as THREE.ShaderMaterial).uniforms.sunAmt.value = 0;
      const ampPunch = k >= FLY ? 1 + 0.06 * Math.exp(-(k - FLY) * 7) : 1;
      amp.scale.x = Math.abs(amp.scale.x) ; amp.scale.setScalar(1); placeAmp(W / H <= 1.05); amp.scale.multiplyScalar(ampPunch);
      // Staging: the emblem frames him while he stands; once he goes over it steps back and up out of
      // his path, so the tumble reads as a clean silhouette against open sky, not tangled in the &.
      { const give = smooth(TIP_START + 0.004, 0.06, p); amp.scale.multiplyScalar(1 - 0.32 * give); amp.position.y += 2.6 * give; amp.position.x += (W / H <= 1.05 ? 0 : -2.2) * give; }

      // ---- camera: on the ledge -> eased down after him into the leap's framing; leap -> overhead for the landing
      const portrait = W / H <= 1.05;
      const standPos = portrait ? tmpV.set(1.4, 3.0, 18) : tmpV.set(2.2, 2.0, 9.6);
      standPos.x += Math.sin(t * 0.4) * 0.12;
      const standLook = new THREE.Vector3(portrait ? -0.3 : -0.6, portrait ? 2.4 : 1.7, 0);
      const cb = ease((p - TIP_START * 0.5) / (OVER_B - TIP_START * 0.5));
      const root = g.root.position;
      const shot = directFall(fp, portrait), halfH = shot.distance * Math.tan(THREE.MathUtils.degToRad(shot.fov / 2));
      const sx = -shot.x * 2 * halfH * W / H, sy = shot.y * 2 * halfH;
      const dx = sx * Math.cos(roll) - sy * Math.sin(roll), dy = sx * Math.sin(roll) + sy * Math.cos(roll);
      const leapPos = new THREE.Vector3(root.x + dx, root.y - LEAP_EYE + dy, root.z + leapDist(fp));
      const leapLook = new THREE.Vector3(root.x + dx, root.y - LEAP_AIM + dy, root.z);
      if (spatialActive) {
        const lens = reduce ? {elevation:0,azimuth:0} : spatialLens(chapter.name!, fp, chapter.local,portrait);
        const view = spatialFraming(tmpV2.set(root.x,root.y-LEAP_AIM,root.z),shot,W/H,roll,lens);
        leapPos.copy(view.position);leapLook.copy(view.look);
      }
      // between the two, keep him in frame: aim follows his chest
      const chest = center(p); chest.y += 0; 
      const camPos = new THREE.Vector3().lerpVectors(standPos, leapPos, cb);
      const look = new THREE.Vector3().lerpVectors(standLook, leapLook, cb);
      look.lerp(chest, Math.sin(Math.PI * cb) * 0.35);
      // the teeter: while he windmills at the edge the camera pushes in on him, a little dutched,
      // and lets go as he goes over, so the catch reads as a held moment rather than a wide.
      const teeter = reduce ? 0 : smooth(0.021, 0.036, p) * (1 - smooth(0.046, 0.06, p));
      if (teeter > 0.001) { camPos.lerp(chest, 0.38 * teeter); look.lerp(chest, 0.55 * teeter); }
      camera.up.set(0, 1, 0); camera.position.copy(camPos); camera.lookAt(look);
      if (teeter > 0.001) camera.rotateZ(-0.09 * teeter);
      if (back > 0) {
        const c = center(p);
        const overPos = new THREE.Vector3(c.x, c.y + (portrait ? 15 : 9.5) + smooth(P_LAND, 1, p) * 2.5, c.z + 0.6);
        mtx.lookAt(overPos, c, tmpV2.set(0, 0, -1)); qB.setFromRotationMatrix(mtx);
        qA.copy(camera.quaternion).slerp(qB, back);
        camera.position.lerp(overPos, back); camera.quaternion.copy(qA);
      }
      // the last instant: everything slows, the camera leans in, the lines close on him
      const pre = ld < 0 ? smooth(P_LAND - 0.02, P_LAND - 0.001, p) : 0;
      // the impact: the camera punches in on him, then a heavy, decaying shake on each hammer blow
      const punch = !reduce && ld >= 0 ? Math.exp(-ld * 6) : 0;
      if (punch > 0.002) { tmpV.copy(LC).sub(camera.position).multiplyScalar(0.22 * punch); camera.position.add(tmpV); }
      // shake: hard on the stone's hit, stepped on twos; at the landing, on ones then twos
      const lShake = shakeAt(ld) + pre * 0.04;
      const shake = (k >= FLY && k < 1.2 ? 0.2 * Math.exp(-(k - FLY) * 4.5) : 0) + lShake;
      if (!reduce && shake > 0.002) {
        const s2 = Math.floor(t * (ld >= 0 && ld < 0.6 ? 24 : 12));
        camera.position.x += (Math.sin(s2 * 12.9898) * 0.5) * shake; camera.position.y += (Math.sin(s2 * 78.233) * 0.5) * shake;
        if (back > 0) { camera.position.z += (Math.sin(s2 * 39.425) * 0.5) * shake; camera.rotateZ(Math.sin(s2 * 7.13) * 0.05 * lShake); }
      }
      const calmV = smooth(BACK_A - 0.03, BACK_A, p);
      camera.fov = lerp(50, shot.fov, over * (1-back)) + Math.min(4, vel * 30) * (1 - calmV) + (k >= FLY && k < 0.7 ? 3 * Math.exp(-(k - FLY) * 6) : 0) - pre * 7 - punch * 13;
      camera.rotateZ(roll);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if (spatialActive) spatial.update(fp, g.root.position, shotLight); else { spatial.hide(); if (useSpatial && !reduce) spatial.warm(fp); }
      updateDavid(camera);

      if (burstPending && lastStep >= 0) {
        burstPending = false;
        const v = contact.clone().project(camera);
        setBurst({ x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100, hold: kFix !== null ? kFix - FLY : null, n: now });
      }
      // landing THOOM
      if (!thoomDone && p > P_LAND && figureIn) {   // (the slam waits for him to be drawn)
        thoomDone = true; landT = now;
        impactSeq = []; misregKick = 0; setThoom(true);
        // QA: ?p=0.99&l=0.8 holds the landing 0.8 s after impact
      }
      if (thoomDone && p < P_LAND - 0.004) { thoomDone = false; landT = null; setThoom(false); if (endShown) { endShown = false; setEndIn(false); } }
      if (ld > 1.9 && !endShown) { endShown = true; setEndIn(true); }
      if (p > BACK_A) impactMode = landModeAt(ld);
      const held = ld >= 0 && ld < 0.21;              // the impact frames
      // the ground breaks: crater and fractures, chunks thrown at the camera, shockwave rings, rolling dust
      const onGround = ld >= 0 && landMesh.visible;
      crater.visible = onGround;
      if (onGround) {
        const cs = (0.55 + 0.45 * (1 - Math.exp(-ld * 28))) * (1 + (ld >= H2 ? 0.12 * (1 - Math.exp(-(ld - H2) * 25)) : 0));
        crater.scale.set(12 * cs, 15 * cs, 1);
      }
      chunks.forEach((c) => {
        const e = ld - c.at;
        c.m.visible = onGround && e >= 0;
        if (!c.m.visible) return;
        const G = 30, tl = (2 * c.vy) / G, te = Math.min(e, tl);        // up toward the camera, then down where they land
        const drag = (1 - Math.exp(-te * 1.6)) / 1.6;
        c.m.position.set(c.x0 + c.vx * drag, GROUND + 0.15 * c.s + Math.max(0, c.vy * te - 0.5 * G * te * te), c.z0 + c.vz * drag);
        c.m.rotation.set(c.spin.x * te, c.spin.y * te, c.spin.z * te);
      });
      rings.forEach((r) => {
        const e = ld - r.at;
        r.m.visible = onGround && e >= 0 && e < r.life;
        if (!r.m.visible) return;
        const rad = 1.5 + r.max * (1 - Math.exp(-e * r.spd));
        r.m.scale.set(rad, 1, rad * 1.15); r.m.position.set(LC.x, GROUND + 0.05, LC.z);
        (r.m.material as THREE.MeshBasicMaterial).opacity = r.w * (1 - e / r.life);
      });
      dust.forEach((d) => {
        const e = ld - d.at;
        const on = onGround && e >= 0 && e < 9;
        d.s.visible = on;
        if (!on) return;
        const r = 2 + 6.5 * d.sp * (1 - Math.exp(-e * 2.6)) + e * 0.16 * d.sp;   // a rush outward, then a slow roll
        d.s.position.set(LC.x + Math.cos(d.a) * r * 0.85, GROUND + 0.15 + d.rise * 0.5 * (1 - Math.exp(-e * 2)), LC.z + Math.sin(d.a) * r + 0.3);
        const sc = (0.75 + 1.6 * d.sp * (1 - Math.exp(-e * 2.2)) + e * 0.07) * (e < 0.05 ? 0.5 : 1);
        d.s.scale.set(sc, sc, 1);
        const mat = d.s.material as THREE.SpriteMaterial;
        mat.rotation = d.a + d.spin * e;
        mat.opacity = Math.min(1, e * 14) * (e < 2.6 ? 0.85 : 0.85 * Math.exp(-(e - 2.6) * 0.55));   // it hangs, then thins
      });

      // the 2D effects layer: speed lines closing on him before the hit, burst lines on the impact frames
      const fxOn = !reduce && (pre > 0.001 || held);
      if (fxOn || fxDirty) {
        const fw = fxCv.width, fh = fxCv.height, sc = fw / Math.max(1, W);
        fx.clearRect(0, 0, fw, fh); fxDirty = false;
        if (fxOn) {
          const cp = LC.clone().project(camera);
          const cx = (cp.x * 0.5 + 0.5) * fw, cy = (-cp.y * 0.5 + 0.5) * fh;
          const far = Math.hypot(fw, fh);
          const st = Math.floor(t * 12);
          let sd = 977 + st * 131; const r2 = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
          if (pre > 0.001) {
            // the frame closes in: a dark vignette, then streaks converging on him
            const vg = fx.createRadialGradient(cx, cy, Math.min(fw, fh) * 0.18, cx, cy, far * 0.6);
            vg.addColorStop(0, 'rgba(5,6,12,0)'); vg.addColorStop(1, `rgba(5,6,12,${(0.55 * pre).toFixed(3)})`);
            fx.fillStyle = vg; fx.fillRect(0, 0, fw, fh);
            const inner = lerp(far * 0.55, Math.min(fw, fh) * 0.2, pre);
            for (let i = 0; i < 90; i++) {
              const a = r2() * Math.PI * 2, r0 = inner * (0.85 + r2() * 0.5), w = (2 + r2() * 7) * sc;
              const col = i % 7 === 0 ? '255,121,198' : i % 11 === 0 ? '139,233,253' : '248,248,242';
              fx.fillStyle = `rgba(${col},${(pre * (0.35 + r2() * 0.55)).toFixed(3)})`;
              const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
              fx.beginPath(); fx.moveTo(cx + ca * r0, cy + sa * r0);
              fx.lineTo(cx + ca * far + px * w, cy + sa * far + py * w); fx.lineTo(cx + ca * far - px * w, cy + sa * far - py * w); fx.closePath(); fx.fill();
            }
          } else {
            // impact frames: thick ink wedges bursting out of the hit
            const mode = landModeAt(ld);
            if (mode === 1 || mode === 2) {
              fx.fillStyle = mode === 1 ? '#05060c' : 'rgba(255,40,80,.9)';
              const r0 = Math.min(fw, fh) * (mode === 1 ? 0.16 : 0.22);
              for (let i = 0; i < 44; i++) {
                const a = (i / 44) * Math.PI * 2 + r2() * 0.1, w = (6 + r2() * 16) * sc, rr = r0 * (0.8 + r2() * 0.6);
                const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
                fx.beginPath(); fx.moveTo(cx + ca * rr, cy + sa * rr);
                fx.lineTo(cx + ca * far + px * w, cy + sa * far + py * w); fx.lineTo(cx + ca * far - px * w, cy + sa * far - py * w); fx.closePath(); fx.fill();
              }
            }
          }
          fxDirty = true;
        }
      }
      // the score, following the scroll: the Largo thins and fades as the ground comes up,
      // silence held through the slow-motion beat, then the Dies irae's first chord on the impact frame
      music()?.update({
        largo: 0.9 * (1 - 0.8 * smooth(0.88, P_LAND - 0.02, p)) * (1 - smooth(P_LAND - 0.022, P_LAND - 0.01, p)),
        largoTone: 1 - smooth(0.86, P_LAND - 0.012, p),
        landed: ld,
      });

      // ---- render
      misregKick *= Math.pow(0.9, dtMs / 16.7);
      const calm = Math.max(over, smooth(BACK_A, P_LAND - 0.01, p));
      // from the hand-back to the 3D world on, the print plates stay in register: no doubled red/cyan Goliath
      const reg = smooth(BACK_A - 0.03, BACK_A, p);
      post.mat.uniforms.misreg.value = lerp(lerp(0.3, 0.12, calm) + Math.min(1.2, velSm * 12) * (1 - calm) + misregKick, 0.03, reg);
      post.mat.uniforms.dotAmt.value = lerp(0.38, 0.55, calm);
      post.mat.uniforms.zoom.value = ld < 0 ? Math.pow(pre, 2) * 0.55 : held ? 1 : 0.6 * Math.max(0, 1 - (ld - 0.21) / 0.12) * (ld < 0.33 ? 1 : 0);
      post.mat.uniforms.time.value = holding || held ? Math.floor(t * 8) / 8 : t;
      post.mat.uniforms.impact.value = reduce ? 0 : impactMode;
      const fv = (k >= FLY && k < 1 ? contact : center(p)).clone().project(camera);
      post.mat.uniforms.focus.value.set(Math.min(1.5, Math.max(-0.5, fv.x * 0.5 + 0.5)), Math.min(1.5, Math.max(-0.5, fv.y * 0.5 + 0.5)));
      const bgFade = Math.max(smooth(OVER_A + 0.015, OVER_B, p) * (p < 0.5 ? 1 : 0), (1 - smooth(BACK_A, P_LAND - 0.015, p)) * (p > 0.5 ? 1 : 0));
      if(spatialActive)post.mat.uniforms.dotAmt.value=0;
      render3D(camera, spatialActive?0:bgFade, p);
    };
    let progressShown = -1;
    window.scrollTo(0, 0);
    // wait for lettering fonts before painting the panels
    Promise.all([document.fonts.load('80px Bangers'), document.fonts.load('30px "Comic Neue"')]).catch(() => {}).then(() => {
      panels.forEach((pp) => { drawSign(pp.canvas, FALL_PANELS[pp.k], pp.k, 0, false); pp.tex.needsUpdate = true; });
    });
    loop();

    // QA: ?p=0.4 jumps to that point of the fall (impact already played); ?k=0.4 holds the impact at 0.4 s
    if (kFix !== null) { window.clearTimeout(autoFire); }
    else document.body.style.overflow = 'hidden';
    if (qp) {
      fireT = performance.now() - 10000; hitShown = true; window.clearTimeout(autoFire);
      unlock();
      requestAnimationFrame(() => { window.scrollTo(0, maxScroll() * parseFloat(qp)); pSmooth = parseFloat(qp); });
    }

    return () => {
      // A remount starts with a fresh closure: never leave its landing overlay set by this one.
      setThoom(false); setEndIn(false);
      window.clearTimeout(autoFire);
      window.removeEventListener('pointerdown', fire);
      document.documentElement.classList.remove('gf-home');
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('wheel', preScroll);
      window.removeEventListener('touchmove', preScroll);
      window.removeEventListener('keydown', onKey);
      autoEvents.forEach(([ev, fn]) => window.removeEventListener(ev, fn, { capture: true }));
      idleEvents.forEach(([ev, fn]) => window.removeEventListener(ev, fn, { capture: true }));
      soundOnRef.current = null; stopAuto();
      if (qs.has('inspect')) { delete (window as any).__gfModel; delete (window as any).__gfCamera; }
      document.body.style.overflow = '';
      spatial.dispose();
      const geos=new Set<THREE.BufferGeometry>();const mats=new Set<THREE.Material>();const tex=new Set<THREE.Texture>();scene.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{mats.add(m);if(m.map)tex.add(m.map);});}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());tex.forEach(t=>t.dispose());post.mat.dispose();
      renderer.dispose();
      rt.dispose(); rtMask.dispose();
      post.scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      mount.removeChild(renderer.domElement);
    };
  }, []);

  // current panel for captions / accessible label


  return (
    <div className={`gf-root ${styles.root}`}>
      <div ref={mountRef} className="gf-canvas" />
      <canvas ref={atlasRef} className={styles.plate} aria-hidden />
      <canvas ref={waveRef} className={styles.waveDavid} aria-hidden />
      <canvas ref={nearRef} className={styles.nearArchitecture} aria-hidden />
      <div className={styles.frame} aria-hidden />
      <canvas ref={fxRef} className="gf-fx" aria-hidden />
      <div className="gf-scroll" style={{ height: `${Math.round(SCROLL_UNITS * 190 / (FALL_B - FALL_A))}vh` }} aria-hidden />

      {/* top bar */}
      <header className="gf-top" data-ui>
        <a href="/" className={styles.brand}><i>&amp;</i> GOLIATH <span>/ DAVID LIEMAN</span></a>
        <div className={styles.topRight}>
          <button className={styles.indexBtn} aria-expanded={indexOpen} onClick={() => setIndexOpen((v) => !v)} data-ui>{indexOpen ? 'Close ×' : 'Pages ☰'}</button>
          <button className={`${styles.soundBtn} ${nudge && !indexOpen && progress < 0.012 ? styles.nudging : ''}`} onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? 'Mute music' : 'Play music'} title={soundOn ? 'Mute music' : 'Play music'} data-ui>
            <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" />
              {soundOn ? <><path d="M15.2 9.2a4 4 0 0 1 0 5.6" /><path d="M17.6 6.8a7.4 7.4 0 0 1 0 10.4" /></> : <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" />}
            </svg>
          </button>
          {nudge && !indexOpen && progress < 0.012 && (
            <span className={styles.nudge} aria-hidden>
              <span>sound on</span>
              <svg viewBox="0 0 34 30"><path d="M2.5 25.5c7.5 1.6 15.6-.4 20.4-7.2 2.3-3.3 3.5-7.4 3.6-12.6" /><path d="M21.4 9.6l5-5.2 3.9 6" /></svg>
            </span>
          )}
        </div>
      </header>
      {indexOpen && (
        <nav className={styles.index} data-ui aria-label="Pages">
          {SITE_PAGES.map((pg) => <a key={pg.href} href={pg.href}>{pg.label}</a>)}
        </nav>
      )}

      {/* title card: he's on the ledge, the stone has just struck */}
      <div className={`gf-title ${progress > 0.012 ? 'gone' : ''}`}>
        {cue && <small className={styles.scrollCue}>SCROLL ↓</small>}
      </div>
      <small className={`${styles.idleCue} ${idleCue ? styles.idleOn : ''}`} aria-hidden><span>SCROLL ↓</span></small>

      {burst && progress < 0.03 && (
        <div key={burst.n} className={styles.burst} style={{ left: `${burst.x}%`, top: `${burst.y}%`, ...(burst.hold !== null ? { animationDelay: `${-burst.hold}s`, animationPlayState: 'paused' } : {}) }} aria-hidden>
          <svg viewBox="-100 -100 200 200">
            {[0, 1].map((L) => <polygon key={L} transform={L ? 'translate(-5 4)' : 'translate(6 -4)'} fill={L ? '#8BE9FD' : '#FF79C6'} opacity={0.7}
              points={Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 34 : 70 + ((i * 37) % 23); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ')} />)}
            <polygon fill="#F1FA8C" stroke="#0F111D" strokeWidth="5" strokeLinejoin="round"
              points={Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 30 : 64 + ((i * 37) % 23); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ')} />
            {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + 0.1; return <line key={i} x1={Math.cos(a) * 78} y1={Math.sin(a) * 78} x2={Math.cos(a) * 99} y2={Math.sin(a) * 99} stroke="#F8F8F2" strokeWidth="3" strokeLinecap="round" />; })}
          </svg>
          <b>KRAK!</b>
        </div>
      )}
      {/* the fall's words: edit them in src/components/fall/story.ts */}
      <div ref={sceneLabelRef} className={styles.sceneLabel} aria-hidden />
      {STORY.map((b, bi) => {
        // Links sit inside the sentence: [words](/page) anywhere in text, and a line's link continues the sentence.
        const linkStyle = { textDecoration: 'underline', textDecorationThickness: '0.06em', textUnderlineOffset: '0.18em', pointerEvents: 'auto' as const };
        const words = (s: string) => s.replace(/(\w)-(\w)/g, "$1\u2011$2");
        const parts: React.ReactNode[] = [];
        const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
        let last = 0, m: RegExpExecArray | null;
        while ((m = re.exec(b.text))) {
          if (m.index > last) parts.push(words(b.text.slice(last, m.index)));
          parts.push(<a key={m.index} href={m[2]} style={linkStyle} data-ui>{words(m[1])}</a>);
          last = m.index + m[0].length;
        }
        if (last < b.text.length) parts.push(words(b.text.slice(last)));
        if (b.link) {
          const needsSpace = b.text.length > 0 && !/\s$/.test(b.text);
          parts.push(needsSpace ? ' ' : '', <a key="link" href={b.link.href} style={linkStyle} data-ui>{words(b.link.label)}</a>);
        }
        const inner = <>
          {b.kicker && <span className={styles.kick}>{b.kicker}</span>}
          <strong>{parts}</strong>
          {b.sub && <em>{b.sub}</em>}
        </>;
        const cls = `${styles.block} ${styles['at_' + (b.place || 'below')]} ${b.size === 'large' ? styles.big : ''} ${b.scene === 0 ? b.size === 'large' ? styles.punchline : styles.coldOpen : ''} ${SCENES[b.scene].city === 'New York' ? styles.skyline : ''}`;
        return <div key={bi} ref={(el) => { blockRefs.current[bi] = el; }} className={cls}>{inner}</div>;
      })}
      <footer ref={footRef} className={styles.foot}><span>DL　/　</span><span>{progress > 0.02 ? '↓　THE DESCENT' : '1 SAMUEL　17'}</span></footer>
      {thoom && (
        <div className="gf-thoom-burst" aria-hidden>
          <svg viewBox="-170 -100 340 200">
            {[0, 1].map((L) => <polygon key={L} transform={L ? 'translate(-9 6)' : 'translate(10 -6)'} fill={L ? '#8BE9FD' : '#FF79C6'} opacity={0.75}
              points={Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * Math.PI * 2, r = i % 2 ? 0.55 : 0.92 + ((i * 37) % 19) / 60; return `${(Math.cos(a) * r * 165).toFixed(1)},${(Math.sin(a) * r * 98).toFixed(1)}`; }).join(' ')} />)}
            <polygon fill="#F8F8F2" stroke="#05060c" strokeWidth="6" strokeLinejoin="round"
              points={Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * Math.PI * 2, r = i % 2 ? 0.5 : 0.86 + ((i * 37) % 19) / 60; return `${(Math.cos(a) * r * 160).toFixed(1)},${(Math.sin(a) * r * 95).toFixed(1)}`; }).join(' ')} />
          </svg>
        </div>
      )}
      {thoom && <div className="gf-sfx gf-thoom">THOOM!</div>}
      {progress > 0.965 && endIn && (
        <div className={`gf-end ${styles.endIn}`} data-ui>
          <div className="gf-caption">THE END?</div>
          <h2>Someone&apos;s gotta stand up for the big guy.</h2>
          <div className="gf-links">
            {SOCIAL.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noreferrer">{s.label}</a>)}
            <button onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>Back to the top ↑</button>
          </div>
          <p className={styles.credit}>Music: Dvořák, <i>New World</i> Largo (Musopen, public domain) · Verdi, <i>Requiem</i>, Dies irae (La voce del padrone, via <a href="https://commons.wikimedia.org/wiki/File:ICBSA_Verdi_-_Messa_da_requiem_parte_03,_Dies_irae.ogg" target="_blank" rel="noreferrer">ICBSA</a>; trimmed, with an added cymbal and drum; <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>)</p>
        </div>
      )}
    </div>
  );
}
