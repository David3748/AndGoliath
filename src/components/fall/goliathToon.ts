import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Goliath (goliath.glb): toon materials, ink outlines and held-pose playback.
//
// The GLB carries plain PBR materials named by part (skin, bronze, scale, leather, cloth_red,
// cloth_plum, trousers, hair, crest, wood, iron, eye_glow) and a COLOR_0 per vertex:
//   r = baked ambient occlusion (cavities: between scales, beard curls, under the brow)
//   g = per-piece tint (each bronze scale is hammered a little differently)
//   b = 1 on the cape's lining side
// Here they are swapped for a 4-tone cel shader lit like the site's dusk: a warm key, lavender
// shadows, a pale rim from above, split pink/cyan edge light, hard bronze glints, ink in the
// cavities and an inverted-hull outline of constant pixel width. Every tone sits where the site's
// post pass (halftone dots by luma + colour offset) picks it up.

export type GoliathClip = 'stand' | 'hit' | 'tip' | 'tip_antic' | 'fall_a' | 'fall_b' | 'fall_c' | 'fall_reach' | 'reach_antic' | 'reach_over' | 'fall_face' | 'face_antic' | 'look_antic' | 'look_take' | 'fall_drift' | 'fall_wonder' | 'fall_tumble' | 'fall_brace' | 'fall_smear' | 'reach_break' | 'face_break' | 'tip_break' | 'landed';
export const GOLIATH_CLIPS: GoliathClip[] = ['stand', 'hit', 'tip', 'tip_antic', 'fall_a', 'fall_b', 'fall_c', 'fall_reach', 'reach_antic', 'reach_over', 'fall_face', 'face_antic', 'look_antic', 'look_take', 'fall_drift', 'fall_wonder', 'fall_tumble', 'fall_brace', 'fall_smear', 'reach_break', 'face_break', 'tip_break', 'landed'];

export interface ToonLook {
  key: THREE.Vector3;       // key light direction (world, toward the light)
  rim: THREE.Vector3;       // rim light direction (world, toward the light) -- from above
  keyColor: THREE.Color;    // warm dusk key tint
  shade: THREE.Color;       // lavender shadow
  deep: THREE.Color;        // deep plum shadow
  rimColor: THREE.Color;    // pale lavender rim
  edgeA: THREE.Color;       // split edge light (cyan, from the left)
  edgeB: THREE.Color;       // split edge light (pink, from the right / below)
  ink: THREE.Color;
  haze: THREE.Color;        // the lavender air
  hazeAmt: number;          // 0..1 how much of the haze sits over him (distance)
  inkPx: number;            // outline width in CSS pixels
  dots: number;             // 0..1 in-material halftone in the deepest band
}

export function defaultLook(): ToonLook {
  return {
    key: new THREE.Vector3(-0.45, 0.75, 0.55).normalize(),
    rim: new THREE.Vector3(0.25, 1.0, -0.55).normalize(),
    keyColor: new THREE.Color('#ffe6c4'),
    shade: new THREE.Color('#79617e'),
    deep: new THREE.Color('#27243c'),
    rimColor: new THREE.Color('#fff0d5'),
    edgeA: new THREE.Color('#82c8d4'),
    edgeB: new THREE.Color('#ec6b79'),
    ink: new THREE.Color('#0F111D'),
    haze: new THREE.Color('#a49bd6'),
    hazeAmt: 0.03,
    inkPx: 4.0,
    dots: 0.32,
  };
}

interface PartLook { spec: number; metal: number; rim: number; lining?: string; cavity: number; ink: number; sat: number; bias?: number }
const PARTS: Record<string, PartLook> = {
  skin: { spec: 0, metal: 0, rim: 1, cavity: 0.9, ink: 1, sat: 1.0, bias: 0.1 },
  bronze: { spec: 1, metal: 1, rim: 0.8, cavity: 1, ink: 1, sat: 1.2, bias: 0.08 },
  // Many small scales must read as one chest mass, not a hundred bright rim lights.
  scale: { spec: 0.12, metal: 1, rim: 0.08, cavity: 0.85, ink: 0.65, sat: 1.0, bias: -0.02 },
  leather: { spec: 0.2, metal: 0, rim: 0.7, cavity: 0.8, ink: 1, sat: 1.0 },
  cloth_red: { spec: 0, metal: 0, rim: 0.35, lining: '#a51d45', cavity: 0.7, ink: 1, sat: 1.0 },
  cloth_plum: { spec: 0, metal: 0, rim: 0.4, lining: '#3d1538', cavity: 0.8, ink: 1, sat: 1.0 },
  trousers: { spec: 0.1, metal: 0, rim: 0.55, cavity: 0.8, ink: 1, sat: 1.1 },
  hair: { spec: 0.2, metal: 0, rim: 0.9, cavity: 1.1, ink: 1, sat: 1.1 },
  crest: { spec: 0, metal: 0, rim: 0.8, cavity: 0.9, ink: 0.9, sat: 1.2 },
  wood: { spec: 0.2, metal: 0, rim: 0.7, cavity: 0.8, ink: 1, sat: 1.0 },
  iron: { spec: 1, metal: 1, rim: 1, cavity: 0.6, ink: 1, sat: 1.0 },
  mouth: { spec: 0, metal: 0, rim: 0, cavity: 0, ink: 0, sat: 1.0 },
};

// A production palette, not the GLB's unlit placeholder swatches. Three converts these
// sRGB inks to linear values once; lighting and the compositor don't tint them twice.
const INKS: Record<string, string> = { skin: '#ce936d', bronze: '#c59258', scale: '#ad774f', crest: '#bf435e', cloth_red: '#9b3f5d', cloth_plum: '#59324f' };

const VS_COMMON = /* glsl */ `
  #include <common>
  #include <color_pars_vertex>
  #include <skinning_pars_vertex>
  varying vec3 vWN;
  varying vec3 vWP;
  varying float vDepth;
  #ifdef USE_PAINT_MASK
    attribute vec4 color_1;
    varying vec3 vPaint;
  #endif
  void main() {
    #ifdef USE_PAINT_MASK
      vPaint = color_1.rgb;
    #endif
    #include <color_vertex>
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    // Normals require the inverse transpose under non-uniform node scales, including
    // quantization transforms and pose cheats. Convert the correctly skinned view normal
    // back to world space rather than multiplying it by modelMatrix.
    vWN = inverseTransformDirection(transformedNormal, viewMatrix);
    vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vDepth = -mvPosition.z;
  }`;

const FS_TOON = /* glsl */ `
  #include <common>
  #include <color_pars_fragment>
  uniform vec3 uBase, uLining, uKeyCol, uShade, uDeep, uRimCol, uEdgeA, uEdgeB, uInk, uHaze;
  uniform vec3 uKey, uRim;
  uniform float uSpec, uMetal, uRimAmt, uCavity, uInkAmt, uHazeAmt, uDots, uHasLining, uFlash, uSat, uBias;
  varying vec3 vWN;
  varying vec3 vWP;
  varying float vDepth;
  #ifdef USE_PAINT_MASK
    varying vec3 vPaint;
  #endif
  float dots(vec2 px, float pitch, float cover) {
    float c = 0.7071;
    vec2 p = mat2(c, -c, c, c) * px / pitch;
    vec2 f = fract(p) - 0.5;
    return 1.0 - smoothstep(cover * 0.62 - 0.08, cover * 0.62 + 0.08, length(f));
  }
  void main() {
    vec3 N = normalize(vWN);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWP);
    vec4 vc = vec4(1.0);
    #if defined( USE_COLOR_ALPHA )
      vc = vColor;
    #elif defined( USE_COLOR )
      vc = vec4(vColor, 1.0);
    #endif
    float ao = vc.r;
    vec3 base = uBase * mix(1.0, vc.g, 0.9);
    if (uHasLining > 0.5 && vc.b > 0.5) base = uLining;
    // Authored surface pigment: broad glazes and dry-brush marks are skinned with the
    // face, muscles and cloth. They are not a texture sliding over the finished frame.
    #ifdef USE_PAINT_MASK
      base = mix(base, mix(base, uShade, .3) * .87, vPaint.r * .65);
      base = mix(base, base * vec3(1.06,.94,.86), vPaint.g * .55);
      base = mix(base, mix(base, uKeyCol, .2), vPaint.b * .22);
    #endif
    // saturate a touch so the halftone doesn't grey it out
    float l = dot(base, vec3(0.299, 0.587, 0.114));
    base = mix(vec3(l), base, uSat);

    float ndl = dot(N, uKey);
    // fine cavity detail (scale gaps, curls) fades with distance so far shots stay graphic
    float near = clamp(4.0 / max(vDepth, 0.1), 0.1, 1.0);
    ao = mix(1.0, ao, near);
    // Baked AO shades only real creases on soft parts. Its mid-grey wash broke skin into
    // camouflage islands once the hard bands cut across it; metal keeps the full term.
    float crease = (1.0 - ao) * (uMetal > 0.5 ? 1.0 : 1.0 - smoothstep(.25, .5, ao));
    float s = ndl - crease * uCavity + uBias;
    float w = fwidth(s) * 0.75;
    // Tint the key without losing its VALUE. Multiplying by a warm/dim RGB key made
    // the old 'lit' skin band darker than the mid band, flattening the anatomy.
    vec3 keyTint = uKeyCol / max(dot(uKeyCol, vec3(.299,.587,.114)), .001);
    vec3 hi = base * mix(vec3(1.0), keyTint, .35) * 1.22;
    vec3 mid = base * 0.86;
    vec3 sh = mix(base * vec3(0.62, 0.46, 0.56), uShade * 0.75, 0.38);
    vec3 dp = mix(base * 0.2, uDeep, 0.7);
    if (uMetal > 0.5) {               // bronze: hot tops, ochre mids, magenta-plum cores
      hi = mix(base, vec3(1.0, .88, .6), .12) * mix(vec3(1.0), keyTint, .28) * 1.16;
      mid = base * vec3(0.92, 0.78, 0.6);
      sh = mix(base * vec3(.55, .32, .4), uShade * .55, .4);
      dp = mix(base * 0.12, uDeep, 0.7);
    }
    vec3 col = dp;
    col = mix(col, sh, smoothstep(-0.3 - w, -0.3 + w, s));
    col = mix(col, mid, smoothstep(0.12 - w, 0.12 + w, s));
    col = mix(col, hi, smoothstep(0.58 - w, 0.58 + w, s));
    // halftone screen in the deepest band (the site's dot language, in-material)
    float shadeK = 1.0 - smoothstep(-.25, .35, s);
    float coverage = clamp((.5 - s) * .75, .05, .8);
    col = mix(col, uDeep * .7, dots(gl_FragCoord.xy, 5.0, coverage) * shadeK * .4 * uDots);

    // hard glint on metal / hair
    vec3 H = normalize(uKey + V);
    float sp = dot(N, H);
    // Broad designed highlights only. Small distant parts lose the glint before they alias.
    float detail = smoothstep(0.18, 0.65, near);
    vec3 glintInk = mix(base, uKeyCol, .6) * 1.15;
    col = mix(col, glintInk, smoothstep(0.98, 0.992, sp) * uSpec * detail * step(0.4, ao) * .55);
    float sp2 = dot(N, normalize(uRim + V));
    col = mix(col, uRimCol, smoothstep(0.988, 0.996, sp2) * uSpec * detail * 0.3);

    // rim light from above: a pale lavender edge on everything that faces up/out
    float fr = 1.0 - max(dot(N, V), 0.0);
    float up = smoothstep(-0.05, 0.35, dot(N, uRim));
    float rim = smoothstep(0.62, 0.66, fr) * up * step(0.35, ao);
    rim *= 1.0 - .22 * dots(gl_FragCoord.xy, 4.0, .3) * uDots;
    col = mix(col, uRimCol * (0.8 + 0.2 * base), rim * 0.42 * uRimAmt);
    // split edge light (Spider-Verse): cyan off the left, pink off the right / underside
    float edge = smoothstep(0.74, 0.78, fr) * (1.0 - up) * step(0.35, ao);
    vec3 ec = N.x < 0.0 ? uEdgeA : uEdgeB;
    if (N.y < -0.4) ec = uEdgeB;
    col = mix(col, ec, edge * 0.38 * uRimAmt);

    // ink in the cavities (scale edges, curls, the eye sockets)
    float cav = 1.0 - smoothstep(0.22, 0.42, ao);
    col = mix(col, uInk, cav * uInkAmt * 0.9);

    col = mix(col, uHaze, uHazeAmt);
    col += uFlash;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const FS_INK = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uHaze;
  uniform float uHazeAmt;
  void main() { gl_FragColor = vec4(mix(uInk, uHaze, uHazeAmt * 0.6), 1.0);
    #include <colorspace_fragment>
  }`;

const VS_INK = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  uniform float uPx;
  uniform float uResY;
  uniform float uMaxW;
  uniform vec3 uKey;
  uniform float uBoil;
  float vnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    float n = dot(i, vec3(1.0, 57.0, 113.0));
    vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453);
    vec4 b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453);
    vec4 m = mix(a, b, f.z); vec2 m2 = mix(m.xy, m.zw, f.y); return mix(m2.x, m2.y, f.x);
  }
  void main() {
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    // NOT transformedNormal: the hull is BackSide, so three defines FLIP_SIDED and
    // defaultnormal_vertex flips it, which pushed every hull INTO its mesh. Only thin armour
    // shells (pushed through their own back face) ever showed a line; skin and cloth had none.
    vec3 n = normalize(normalMatrix * objectNormal);
    // constant pixel width: view-space offset grows with depth
    float w = uPx * 2.0 * (-mvPosition.z) / (projectionMatrix[1][1] * uResY);
    // An inker's line, not a constant offset: heavy where the form turns away from the light,
    // thin on the lit side, and a pen pressure that drifts along the form and changes with each
    // drawing (on twos, with the pose), so the line boils like redrawn ink rather than crawling.
    vec3 wn = normalize(inverseTransformDirection(n, viewMatrix));
    float lit = smoothstep(-0.25, 0.75, dot(wn, uKey));
    // The pen pressure belongs to the form: it varies along the line but holds between drawings,
    // with only a whisper of boil. Redrawing it at full strength every drawing strobed the outline
    // (several pixels of width jumping 8-12 times a second reads as flicker, not as line boil).
    float pressure = 0.8 + 0.4 * vnoise(transformed * 2.6) + 0.05 * (vnoise(transformed * 4.1 + vec3(mod(uBoil, 3.0) * 7.31)) - 0.5);
    w = min(w * mix(1.6, 0.5, lit) * pressure, uMaxW);
    mvPosition.xyz += n * w;
    gl_Position = projectionMatrix * mvPosition;
  }`;

export interface GoliathModel {
  root: THREE.Object3D;
  skeleton: THREE.Skeleton | null;
  bones: Record<string, THREE.Bone>;
  clips: Record<string, THREE.AnimationClip>;
  mixer: THREE.AnimationMixer;
  toon: THREE.ShaderMaterial[];
  ink: THREE.ShaderMaterial[];
  helmet: THREE.Object3D[];   // helmet + crest meshes (hide when a flying double takes over)
  spear: THREE.Object3D[];    // spear meshes
  setLook(l: Partial<ToonLook>): void;
  setPose(clip: GoliathClip, drawing?: number): void;   // drawing 0..2: the boil, step on twos
  setResolution(heightPx: number): void;
  setFlash(v: number): void;
  setDetail(fine: boolean): void; // wide-shot armor is one painted mass, not subpixel scales
  inkBoil: { value: number };     // the drawing number: the line's pen pressure is redrawn with it
}

export async function loadGoliath(url: string, look: ToonLook = defaultLook()): Promise<GoliathModel> {
  const gltf = await new GLTFLoader().loadAsync(url);
  return buildGoliath(gltf.scene, gltf.animations, look);
}

export function buildGoliath(scene: THREE.Object3D, animations: THREE.AnimationClip[], look: ToonLook = defaultLook()): GoliathModel {
  const toon: THREE.ShaderMaterial[] = [];
  const ink: THREE.ShaderMaterial[] = [];
  const shared = {
    uKeyCol: { value: look.keyColor }, uShade: { value: look.shade }, uDeep: { value: look.deep },
    uRimCol: { value: look.rimColor }, uEdgeA: { value: look.edgeA }, uEdgeB: { value: look.edgeB },
    uInk: { value: look.ink }, uHaze: { value: look.haze }, uHazeAmt: { value: look.hazeAmt },
    uKey: { value: look.key }, uRim: { value: look.rim }, uDots: { value: look.dots }, uFlash: { value: 0 },
  };
  const boil = { value: 0 };
  const inkShared = { uPx: { value: look.inkPx }, uResY: { value: 800 }, uInk: shared.uInk, uHaze: shared.uHaze, uHazeAmt: shared.uHazeAmt, uKey: shared.uKey, uBoil: boil };
  const inkByWidth = new Map<string, THREE.ShaderMaterial>();
  const inkMat = (scale: number, maxW: number) => {
    const key = scale + ':' + maxW;
    let m = inkByWidth.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { ...inkShared, uPx: { value: look.inkPx * scale }, uMaxW: { value: maxW } },
        vertexShader: VS_INK, fragmentShader: FS_INK, side: THREE.BackSide,
      });
      m.userData.inkScale = scale;
      inkByWidth.set(key, m);
      ink.push(m);
    }
    return m;
  };
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fff3a8', toneMapped: false });
  const bones: Record<string, THREE.Bone> = {};
  const helmet: THREE.Object3D[] = [];
  const spear: THREE.Object3D[] = [];
  const fineParts: THREE.Object3D[] = [];
  let coat: THREE.ShaderMaterial | null = null, coatBase: THREE.Color | null = null, fineShown = true;
  const armorBase = new THREE.Color(INKS.scale);
  let skeleton: THREE.Skeleton | null = null;
  const meshes: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  for (const m of meshes) {
    m.frustumCulled = false;
    const src = m.material as THREE.MeshStandardMaterial;
    const name = src.name;
    if (/^Helmet|^Crest/.test(m.name)) helmet.push(m);
    if (/^Spear/.test(m.name)) spear.push(m);
    if (name === 'eye_glow') { m.material = eyeMat; continue; }
    // Authored, bone-attached strokes from scripts/blender: don't outline an ink line again.
    if (name === 'ink') { m.material = new THREE.MeshBasicMaterial({ color: look.ink, side: THREE.DoubleSide }); continue; }
    const p = PARTS[name] ?? PARTS.skin;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        uBase: { value: INKS[name] ? new THREE.Color(INKS[name]) : src.color.clone() },
        uLining: { value: new THREE.Color(p.lining ?? '#000000') },
        uHasLining: { value: p.lining ? 1 : 0 },
        // A thresholded specular on a smooth dome makes a floating white coin. Reserve
        // strong glints for edges/planes, not helmet crowns, shoulder domes or brooches.
        uSpec: { value: /^(Helmet|Pauldron|Brooches)/.test(m.name) ? p.spec * .12 : p.spec }, uMetal: { value: p.metal }, uRimAmt: { value: p.rim },
        uCavity: { value: p.cavity }, uInkAmt: { value: p.ink }, uSat: { value: p.sat }, uBias: { value: p.bias ?? 0 },
      },
      vertexShader: VS_COMMON, fragmentShader: FS_TOON,
      defines: m.geometry.hasAttribute('color_1') ? { USE_PAINT_MASK: 1 } : {},
      vertexColors: !!m.geometry.attributes.color,
      side: p.lining ? THREE.DoubleSide : THREE.FrontSide,
    });
    m.material = mat;
    toon.push(mat);
    if (m.name === 'Coat') { coat = mat; coatBase = mat.uniforms.uBase.value.clone(); }
    if (/^(Scales|Studs)/.test(m.name)) fineParts.push(m);
    // ink hull: same geometry (and skeleton), pushed out along normals, back faces only
    const thin = /^(Scales|Studs|Eyes|Brooches)/.test(m.name);
    const scale = thin ? 0.15 : /^(Hand|Beard|Hair|Crest)/.test(m.name) ? 0.6 : 1;
    // thin shells (armour plates, cloth slabs ~1.6-2 cm thick): keep the hull inside their thickness
    const shellW = /^(Greave|Bracer|Cape|Kilt|Pteruges|Helmet|Pauldron|Belt|Coat|Sandal)/.test(m.name) ? 0.0075 : 0.06;
    let hull: THREE.Mesh;
    if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
      const sm = m as THREE.SkinnedMesh;
      const h = new THREE.SkinnedMesh(sm.geometry, inkMat(scale, shellW));
      h.bind(sm.skeleton, sm.bindMatrix);
      skeleton = sm.skeleton;
      hull = h;
    } else {
      hull = new THREE.Mesh(m.geometry, inkMat(scale, shellW));
    }
    hull.frustumCulled = false;
    hull.raycast = () => {};
    hull.name = m.name + '_ink';
    // hull sits in the same space as the mesh
    m.parent!.add(hull);
    hull.position.copy(m.position); hull.quaternion.copy(m.quaternion); hull.scale.copy(m.scale);
    if (/^Helmet|^Crest/.test(m.name)) helmet.push(hull);
    if (/^Spear/.test(m.name)) spear.push(hull);
    if (/^(Scales|Studs)/.test(m.name)) fineParts.push(hull);
  }

  const clips: Record<string, THREE.AnimationClip> = {};
  for (const c of animations) clips[c.name] = c;
  const mixer = new THREE.AnimationMixer(scene);
  let current: THREE.AnimationAction | null = null;

  return {
    inkBoil: boil,
    root: scene, skeleton, bones, clips, mixer, toon, ink, helmet, spear,
    setLook(l) {
      if (l.key) shared.uKey.value.copy(l.key);
      if (l.rim) shared.uRim.value.copy(l.rim);
      if (l.keyColor) shared.uKeyCol.value.copy(l.keyColor);
      if (l.shade) shared.uShade.value.copy(l.shade);
      if (l.deep) shared.uDeep.value.copy(l.deep);
      if (l.rimColor) shared.uRimCol.value.copy(l.rimColor);
      if (l.edgeA) shared.uEdgeA.value.copy(l.edgeA);
      if (l.edgeB) shared.uEdgeB.value.copy(l.edgeB);
      if (l.haze) shared.uHaze.value.copy(l.haze);
      if (l.hazeAmt !== undefined) shared.uHazeAmt.value = l.hazeAmt;
      if (l.dots !== undefined) shared.uDots.value = l.dots;
      if (l.inkPx !== undefined) for (const m of ink) m.uniforms.uPx.value = l.inkPx * (m.userData.inkScale ?? 1);
    },
    setPose(clip, drawing = 0) {
      const c = clips[clip];
      if (!c) return;
      const a = mixer.clipAction(c);
      if (current !== a) { mixer.stopAllAction(); a.play(); current = a; }
      // the clip holds 3 drawings on twos at 8 fps: 0, 1/8, 2/8 s
      mixer.setTime((((drawing % 3) + 3) % 3) * 0.125 + 0.001);
      boil.value = drawing;
    },
    setResolution(h) { for (const m of ink) m.uniforms.uResY.value = h; },
    setFlash(v) { shared.uFlash.value = v; },
    setDetail(fine) {
      if (fine === fineShown) return;
      fineShown = fine; fineParts.forEach(p => { p.visible = fine; });
      if (coat && coatBase) {
        coat.uniforms.uBase.value.copy(fine ? coatBase : armorBase);
        coat.uniforms.uMetal.value = fine ? 0 : 1;
        coat.uniforms.uBias.value = fine ? 0 : .12;
      }
    },
  };
}
