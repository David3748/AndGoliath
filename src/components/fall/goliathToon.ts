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
//
// The paint pass (docs/art-direction/ny-style-bible.md) draws him the way the city is drawn:
//   - COLOR_1 (scripts/blender/goliath_paint.py) is read as three inks, r cool underpainting, g warm
//     broken glaze, b dry-brush light. Each is a soft glaze under a crisp stroke whose edge is broken by
//     a rest-space brush field, so the strokes stay on the body (no swimming) and fade by screen
//     derivative, not by a distance guess.
//   - Ben Day: a dot ramp grows across the shadow terminator, then a printed plate in the shade; hatching
//     (30 degrees, drawn on the form) in the deepest planes. Lit planes stay clean and flat.
//   - Restrained off-register: the terminator is printed as three plates (cyan, magenta, key) a pixel or
//     two apart, so one thin sliver of each escapes. Never across a lit face.
//   - Ink with weight: heavy where the form turns from the light, a warm plum line on the lit side that
//     tapers and breaks (close shots only), a thin interior line where shade drops into deep.
//   - Skin glows at the terminator; bronze takes a banded sky/ground reflection; cloth keeps saturated shadows.
// Phones (coarse pointer, small screen) build the same shader without the brush field, hatching,
// reflection bands and interior line: same look, fewer ALU where the pixels are too small to show them.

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
  paint: number;            // 0..1.5 strength of the COLOR_1 strokes and brush breakup (1 = as authored)
  register: number;         // px of plate misregistration at the shadow terminator (0 = off)
  lite?: boolean;           // force (or refuse) the cheap phone variant; unset = detect at build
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
    paint: 1,
    register: 1.4,
  };
}

// brush: how much the rest-space brush field breaks this part's edges and dry-brush; sss: warm terminator
// glow; line: interior ink where shade drops into deep; env: sky/ground reflection bands on metal;
// shMul: the shadow's pigment multiplier (saturated crimson in cloth, coral-plum in skin).
interface PartLook { spec: number; metal: number; rim: number; lining?: string; cavity: number; ink: number; sat: number; bias?: number; brush?: number; sss?: number; line?: number; env?: number; shMul?: [number, number, number] }
const PARTS: Record<string, PartLook> = {
  skin: { spec: 0, metal: 0, rim: 1, cavity: 0.9, ink: 1, sat: 1.0, bias: 0.1, brush: .25, sss: .75, line: .6, shMul: [.66, .38, .5] },
  bronze: { spec: 1, metal: 1, rim: 0.8, cavity: 1, ink: 1, sat: 1.2, bias: 0.08, brush: .5, line: .5, env: .8 },
  // Many small scales must read as one chest mass, not a hundred bright rim lights.
  scale: { spec: 0.12, metal: 1, rim: 0.08, cavity: 0.85, ink: 0.65, sat: 1.0, bias: -0.02, brush: .2, env: .12 },
  leather: { spec: 0.2, metal: 0, rim: 0.7, cavity: 0.8, ink: 1, sat: 1.0, brush: .5, line: .5, shMul: [.58, .4, .5] },
  cloth_red: { spec: 0, metal: 0, rim: 0.35, lining: '#a51d45', cavity: 0.7, ink: 1, sat: 1.0, brush: .9, sss: .2, line: .6, shMul: [.5, .2, .36] },
  cloth_plum: { spec: 0, metal: 0, rim: 0.4, lining: '#3d1538', cavity: 0.8, ink: 1, sat: 1.0, brush: .9, line: .6, shMul: [.62, .34, .62] },
  trousers: { spec: 0.1, metal: 0, rim: 0.55, cavity: 0.8, ink: 1, sat: 1.1, brush: .8, line: .5, shMul: [.58, .36, .6] },
  hair: { spec: 0.2, metal: 0, rim: 0.9, cavity: 1.1, ink: 1, sat: 1.1, brush: 1 },
  crest: { spec: 0, metal: 0, rim: 0.8, cavity: 0.9, ink: 0.9, sat: 1.2, brush: .6, line: .3, shMul: [.55, .24, .4] },
  wood: { spec: 0.2, metal: 0, rim: 0.7, cavity: 0.8, ink: 1, sat: 1.0, brush: 1, line: .4 },
  iron: { spec: 1, metal: 1, rim: 1, cavity: 0.6, ink: 1, sat: 1.0, brush: .3, line: .5, env: .7 },
  mouth: { spec: 0, metal: 0, rim: 0, cavity: 0, ink: 0, sat: 1.0 },
};

// A production palette, not the GLB's unlit placeholder swatches. Three converts these
// sRGB inks to linear values once; lighting and the compositor don't tint them twice.
const INKS: Record<string, string> = { skin: '#ce936d', bronze: '#c59258', scale: '#ad774f', crest: '#bf435e', cloth_red: '#9b3f5d', cloth_plum: '#59324f' };

const VS_COMMON = /* glsl */ `
  #include <common>
  #include <color_pars_vertex>
  #include <skinning_pars_vertex>
  uniform float uRestScale;
  varying vec3 vWN;
  varying vec3 vWP;
  varying vec3 vRest;
  varying float vDepth;
  #ifdef USE_PAINT_MASK
    attribute vec4 color_1;
    varying vec3 vPaint;
  #endif
  void main() {
    #ifdef USE_PAINT_MASK
      vPaint = color_1.rgb;
    #endif
    // The bind-pose position in metres: brush strokes and hatching are drawn on the body in this space,
    // so they ride the pose instead of swimming across it. (position is quantised; uRestScale undoes it.)
    vRest = position * uRestScale;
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
  uniform vec3 uBase, uLining, uKeyCol, uShade, uDeep, uRimCol, uEdgeA, uEdgeB, uInk, uHaze, uShMul;
  uniform vec3 uKey, uRim;
  uniform float uSpec, uMetal, uRimAmt, uCavity, uInkAmt, uHazeAmt, uDots, uHasLining, uFlash, uSat, uBias;
  uniform float uBrush, uSss, uLine, uEnv, uArt, uReg, uPxS;
  varying vec3 vWN;
  varying vec3 vWP;
  varying vec3 vRest;
  varying float vDepth;
  #ifdef USE_PAINT_MASK
    varying vec3 vPaint;
  #endif
  const vec3 LUM = vec3(0.299, 0.587, 0.114);
  const vec2 A45 = vec2(0.7071, 0.7071);
  const vec2 A75 = vec2(0.2588, 0.9659);
  // keep a colour's value, borrow another's hue: ink plates change colour, not lightness
  vec3 tintTo(vec3 c, vec3 t, float k) { return mix(c, t * (dot(c, LUM) / max(dot(t, LUM), 0.03)), k); }
  float aaStep(float x, float t) { float w = max(fwidth(x) * 0.75, 0.0015); return smoothstep(t - w, t + w, x); }
  float dots(vec2 px, float pitch, float cover, vec2 cs) {
    vec2 p = vec2(cs.x * px.x - cs.y * px.y, cs.y * px.x + cs.x * px.y) / pitch;
    vec2 f = fract(p) - 0.5;
    return 1.0 - smoothstep(cover * 0.62 - 0.08, cover * 0.62 + 0.08, length(f));
  }
  // a brush stroke from an authored mask: a soft glaze under a crisp core, the core's edge dry-brushed
  vec2 stroke(float m, float lo, float hi, float j) {
    return vec2(smoothstep(lo * 0.5, hi, m), aaStep(m + j, hi));
  }
  float hatchLine(float ph, float cov) {
    float h = 0.5 + 0.5 * sin(ph);
    float fw = max(fwidth(h) * 0.75, 0.02);
    return smoothstep(1.0 - cov - fw, 1.0 - cov + fw, h);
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
    // Authored surface pigment, first as a soft glaze under the lighting (the crisp strokes come after).
    #ifdef USE_PAINT_MASK
      base = mix(base, mix(base, uShade, .3) * .87, vPaint.r * .65);
      base = mix(base, base * vec3(1.06,.94,.86), vPaint.g * .55);
      base = mix(base, mix(base, uKeyCol, .2), vPaint.b * .22);
    #endif
    // saturate a touch so the halftone doesn't grey it out
    float l = dot(base, LUM);
    base = mix(vec3(l), base, uSat);

    #ifdef TOON_LITE
      float brushJ = 0.0, tooth = 1.0, bfade = 0.0;
    #else
    // Brush field in bind-pose metres: strokes run along the form, broken by a second slower wave.
    // Every term fades by its own screen derivative, so far shots lose it without a distance guess.
    float ph = (vRest.x * 0.9 + vRest.z * 0.6 + vRest.y * 0.1) * 64.0 + sin(vRest.y * 6.0 + vRest.x * 4.0) * 1.6;
    float bfade = 1.0 - smoothstep(0.55, 1.5, fwidth(ph));
    float streak = 0.5 + 0.5 * sin(ph);
    float tooth = mix(streak, streak * (0.5 + 0.5 * sin(vRest.y * 29.0 + vRest.z * 11.0 + ph * 0.21)), 0.5);
    float brushJ = (tooth - 0.35) * bfade * uBrush * uArt;
      float hp1 = (vRest.x * 0.5 + vRest.y * 0.866) * 70.0 + vRest.z * 14.0;   // 30 degrees
      float hp2 = (vRest.x * 0.5 - vRest.y * 0.866) * 62.0 + vRest.z * 9.0;    // the bounce, crossed
      float hf1 = 1.0 - smoothstep(0.8, 1.9, fwidth(hp1));
      float hf2 = 1.0 - smoothstep(0.8, 1.9, fwidth(hp2));
      vec3 Rf = reflect(-V, N);
      float rfw = fwidth(Rf.y);
    #endif

    float ndl = dot(N, uKey);
    // fine cavity detail (scale gaps, curls) fades with distance so far shots stay graphic
    float near = clamp(4.0 / max(vDepth, 0.1), 0.1, 1.0);
    ao = mix(1.0, ao, near);
    // Baked AO shades only real creases on soft parts. Its mid-grey wash broke skin into
    // camouflage islands once the hard bands cut across it; metal keeps the full term.
    float crease = (1.0 - ao) * (uMetal > 0.5 ? 1.0 : 1.0 - smoothstep(.25, .5, ao));
    // the brush nudges where the bands break, so terminators are drawn edges, not mesh isolines
    float s = ndl - crease * uCavity + uBias + brushJ * 0.07;
    // A floor on the band softness (about 1.5 degrees): a flat plate (the cuirass, a crest facet) has a
    // near-zero derivative, so its whole face would otherwise flip band between two frames.
    float w = max(fwidth(s) * 0.75, 0.025);
    float lightK = smoothstep(-0.3, 0.58, s);
    // Tint the key without losing its VALUE. Multiplying by a warm/dim RGB key made
    // the old 'lit' skin band darker than the mid band, flattening the anatomy.
    vec3 keyTint = uKeyCol / max(dot(uKeyCol, LUM), .001);
    vec3 hi = base * mix(vec3(1.0), keyTint, .35) * 1.22;
    vec3 mid = base * 0.86;
    vec3 sh = mix(base * uShMul, uShade * 0.75, 0.38);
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

    // Skin glows where light turns into shadow: a coral band just inside the terminator.
    float sssB = smoothstep(-0.36, -0.08, s) * (1.0 - smoothstep(0.02, 0.3, s));
    col = mix(col, mix(base * vec3(0.92, 0.36, 0.4), uEdgeB * 0.62, 0.3), sssB * uSss * 0.6);

    // Off-register plates: the terminator is printed cyan, magenta, key, a pixel or two apart.
    // A sliver's width is the same in pixels on every surface (the shift is taken along the gradient).
    vec2 gs = vec2(dFdx(s), dFdy(s));
    float d = clamp(dot(gs, vec2(1.0, -0.55) * uReg * uPxS), -0.25, 0.25);
    float t0 = smoothstep(0.12 - w, 0.12 + w, s);
    float tC = abs(smoothstep(0.12 - w, 0.12 + w, s + d) - t0);
    float tM = abs(smoothstep(0.12 - w, 0.12 + w, s - d) - t0);
    // (no derivatives below this line, so the early-outs are safe)
    if (tC + tM > 0.002) {
      col = mix(col, tintTo(col, uEdgeA, 1.0), tC * 0.62);
      col = mix(col, tintTo(col, uEdgeB, 1.0), tM * 0.62);
    }
    #ifndef TOON_LITE
      float uC = abs(smoothstep(-0.3 - w, -0.3 + w, s + d) - smoothstep(-0.3 - w, -0.3 + w, s));
      if (uC > 0.002) col = mix(col, tintTo(col, uEdgeA, 1.0), uC * 0.3);
    #endif

    // Painted strokes from COLOR_1, over the bands. Cool shows through as plum and cyan, warm as coral and
    // gold, dry brush catches the key on lit planes and the reflected sky in shadow.
    #ifdef USE_PAINT_MASK
      float jt = brushJ * 0.10;
      // thresholds measured on the rebuilt goliath-performance.glb: r (cool planes) is 0..0.75 and above 0.18
      // on 70% of vertices, g (warm) tops out at 0.5-0.7, b (light) is 0..0.92 and sparse. A crisp core must
      // pick the strong shapes, not blanket the garment.
      vec2 pc = stroke(vPaint.r, 0.2, 0.42, jt) * uArt;
      vec2 pw = stroke(vPaint.g, 0.12, 0.24, jt) * uArt;
      vec2 pl = stroke(vPaint.b, 0.05, 0.12, jt) * uArt;
      vec3 coolT = mix(uShade * 1.6, uEdgeA, lightK * 0.65);
      col = tintTo(col, coolT, pc.x * 0.14 + pc.y * 0.42);
      col *= 1.0 - pc.y * 0.10 * (1.0 - lightK);
      vec3 warmT = mix(uEdgeB, uKeyCol, lightK * 0.8);
      col = tintTo(col, warmT, pw.x * 0.12 + pw.y * 0.40);
      float lw = dot(col, LUM);
      col = mix(vec3(lw), col, 1.0 + pw.y * 0.28);
      float stripe = mix(0.7, tooth, bfade * max(uBrush, 0.4));
      float dry = pl.x * 0.25 + pl.y * (0.35 + 0.65 * stripe);
      vec3 hl = mix(tintTo(col, uEdgeA, 0.75) * 1.7 + uEdgeA * 0.04, mix(col, uKeyCol, 0.35) * 1.3 + 0.03, lightK);
      col = mix(col, hl, dry * 0.6);
    #endif

    // Ben Day. A dot ramp grows across the terminator (plum-magenta plate on the lit side), a second
    // plate prints the shade, and the deepest band keeps the original dot screen.
    float pitch = 5.0 * uPxS;
    float dk = clamp(uDots * 2.2, 0.0, 1.0);
    float rampZ = smoothstep(0.12 - w, 0.12 + w, s) * (1.0 - smoothstep(0.5, 0.58, s));
    float cRamp = clamp((0.5 - s) / 0.38, 0.0, 1.0);
    if (rampZ * dk > 0.01) col = mix(col, tintTo(sh, uEdgeB, 0.4), dots(gl_FragCoord.xy, pitch, cRamp * 1.1, A45) * rampZ * dk * 0.75);
    #ifndef TOON_LITE
      float shBand = smoothstep(-0.3 - w, -0.3 + w, s) * (1.0 - smoothstep(0.12 - w, 0.12 + w, s));
      float cSh = mix(0.15, 1.0, 1.0 - smoothstep(-0.3, 0.12, s));
      if (shBand * dk > 0.01) col = mix(col, dp * 1.15, dots(gl_FragCoord.xy, pitch * 1.15, cSh, A75) * shBand * dk * 0.55);
    #endif
    // halftone screen in the deepest band (the site's dot language, in-material)
    float shadeK = 1.0 - smoothstep(-.25, .35, s);
    float coverage = clamp((.5 - s) * .75, .05, .8);
    if (shadeK * uDots > 0.01) col = mix(col, uDeep * .7, dots(gl_FragCoord.xy, pitch, coverage, A45) * shadeK * .4 * uDots);

    #ifndef TOON_LITE
      // Hatching, drawn on the form: ink strokes through the lower shade, crossed by cool bounce in the deep.
      float hz1 = (1.0 - smoothstep(-0.16, 0.0, s)) * hf1;
      col = mix(col, mix(col, uInk, 0.7), hatchLine(hp1, 0.2 + 0.22 * (1.0 - smoothstep(-0.5, -0.1, s))) * hz1 * 0.5 * uInkAmt);
      float hz2 = (1.0 - smoothstep(-0.42, -0.28, s)) * hf2;
      col = mix(col, uDeep + uEdgeA * 0.16, hatchLine(hp2, 0.24) * hz2 * 0.5);
    #endif

    // hard glint on metal / hair
    vec3 H = normalize(uKey + V);
    float sp = dot(N, H);
    // Broad designed highlights only. Small distant parts lose the glint before they alias.
    float detail = smoothstep(0.18, 0.65, near);
    vec3 glintInk = mix(base, uKeyCol, .6) * 1.15;
    col = mix(col, glintInk, smoothstep(0.98, 0.992, sp) * uSpec * detail * step(0.4, ao) * .55);
    float sp2 = dot(N, normalize(uRim + V));
    col = mix(col, uRimCol, smoothstep(0.988, 0.996, sp2) * uSpec * detail * 0.3);

    #ifndef TOON_LITE
      // Metal reflects the dusk: cool sky above a hard horizon, warm street below, one bright line between.
      // the horizon is a drawn edge, but never harder than ~5 degrees: a flat plate crossing it must sweep, not flip
      float rfs = max(rfw, 0.09);
      float envK = uEnv * smoothstep(0.06, 0.2, near) * step(0.4, ao);
      float skyM = smoothstep(0.05 - rfs, 0.05 + rfs, Rf.y);
      vec3 envC = mix(tintTo(col, uEdgeB, 1.0), tintTo(col, uEdgeA, 1.0), skyM);
      col = mix(col, envC, envK * (0.18 + 0.2 * lightK));
      float hz = 1.0 - smoothstep(0.0, 0.03 + rfs, abs(Rf.y - 0.05));
      col = mix(col, glintInk, hz * envK * 0.3 * lightK);
    #endif

    // rim light from above: a pale lavender edge on everything that faces up/out
    float fr = 1.0 - max(dot(N, V), 0.0);
    float up = smoothstep(-0.05, 0.35, dot(N, uRim));
    float rim = smoothstep(0.62, 0.66, fr) * up * step(0.35, ao);
    if (rim * uDots > 0.005) rim *= 1.0 - .22 * dots(gl_FragCoord.xy, 4.0 * uPxS, .3, A45) * uDots;
    col = mix(col, uRimCol * (0.8 + 0.2 * base), rim * 0.42 * uRimAmt);
    // split edge light (Spider-Verse): cyan off the left, pink off the right / underside
    float edge = smoothstep(0.74, 0.78, fr) * (1.0 - up) * step(0.35, ao);
    vec3 ec = N.x < 0.0 ? uEdgeA : uEdgeB;
    if (N.y < -0.4) ec = uEdgeB;
    col = mix(col, ec, edge * 0.38 * uRimAmt);

    #ifndef TOON_LITE
      // Interior ink: one thin line where shade drops into deep, so planes read drawn, not shaded.
      // Needs a real gradient: on a flat facet fwidth(s) ~ 0 and the 'line' would paint the whole face.
      float gw = fwidth(s);
      float dpx = abs(s + 0.3) / max(gw, 0.02);
      float seam = (1.0 - smoothstep(0.35, 0.35 + 1.1 * uPxS, dpx)) * smoothstep(0.004, 0.012, gw) * uLine * smoothstep(0.06, 0.2, near);
      col = mix(col, uInk, seam * 0.55);
    #endif

    // ink in the cavities (scale edges, curls, the eye sockets)
    float cav = 1.0 - smoothstep(0.22, 0.42, ao);
    col = mix(col, uInk, cav * uInkAmt * 0.9);

    col = mix(col, uHaze, uHazeAmt);
    col += uFlash;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Eye whites and teeth ride the 'eye_glow' material: illustrated, not emissive. Ivory enamel in two cel
// tones lit by the key, a cool shadow, a plum limb where the form rolls under the lid or lip, a thin
// cyan edge light. Pupils (material 'ink') sit on top as flat graphic ink.
const FS_ENAMEL = /* glsl */ `
  #include <common>
  uniform vec3 uKeyCol, uShade, uDeep, uEdgeA, uEdgeB, uInk, uHaze, uKey;
  uniform float uHazeAmt, uFlash;
  varying vec3 vWN;
  varying vec3 vWP;
  varying vec3 vRest;
  varying float vDepth;
  void main() {
    vec3 N = normalize(vWN);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWP);
    vec3 ivory = vec3(0.98, 0.93, 0.80);
    float s = dot(N, uKey);
    float w = max(fwidth(s) * 0.75, 0.025);
    vec3 keyTint = uKeyCol / max(dot(uKeyCol, vec3(.299,.587,.114)), .001);
    vec3 lit = ivory * mix(vec3(1.0), keyTint, 0.3);
    vec3 shd = mix(ivory * vec3(0.78, 0.64, 0.7), uShade, 0.4);
    vec3 col = mix(shd, lit, smoothstep(-0.05 - w, -0.05 + w, s));
    float fr = 1.0 - max(dot(N, V), 0.0);
    // the limb darkens like an illustrated eyeball under its lid; hard-edged, no gradient
    // A few pixels across (wide shots) the ring would only shimmer, so it fades out by its own derivative
    // and leaves a clean ivory dot; the softness floor keeps its edge from stepping on a small sphere.
    float fw = max(fwidth(fr) * 0.75, 0.02);
    float ringOn = 1.0 - smoothstep(0.18, 0.45, fwidth(fr));
    float limb = smoothstep(0.68 - fw, 0.68 + fw, fr);
    col = mix(col, mix(uDeep, uInk, 0.5) * 1.6, limb * 0.8 * ringOn);
    col = mix(col, N.x < 0.0 ? uEdgeA : uEdgeB, smoothstep(0.6 - fw, 0.6 + fw, fr) * (1.0 - limb) * 0.35 * ringOn);
    col = mix(col, uHaze, uHazeAmt);
    col += uFlash;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const FS_INK = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uHaze;
  uniform vec3 uDeep;
  uniform vec3 uKeyCol;
  uniform float uHazeAmt;
  varying float vLit;
  void main() {
    // heavy and blue-black in shadow, a warm plum where the line crosses the light
    vec3 c = mix(uInk, mix(uDeep * 0.5, uKeyCol * 0.12, 0.5), vLit * 0.65);
    gl_FragColor = vec4(mix(c, uHaze, uHazeAmt * 0.6), 1.0);
    #include <colorspace_fragment>
  }`;

const VS_INK = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  uniform float uPx;
  uniform float uResY;
  uniform float uMaxW;
  uniform float uRestScale;
  uniform vec3 uKey;
  uniform float uBoil;
  uniform float uBreak;
  varying float vLit;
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
    // The pen lifts on the lit side, close shots only: the line tapers to a hair and swells back, per vertex,
    // so there is no discard (no aliased gap edge, no lost early-z on tile GPUs) and the break field lives in
    // the rest pose, so a gap stays where it is on the body instead of crawling as he moves.
    float lift = smoothstep(0.55, 0.95, lit) * 0.34 * uBreak;
    float gap = (1.0 - smoothstep(lift, lift + 0.12, vnoise(position * uRestScale * 2.4 + vec3(4.3)))) * smoothstep(0.0, 0.02, lift);
    w = min(w * mix(1.6, 0.5, lit) * pressure * mix(1.0, 0.12, gap), uMaxW);
    vLit = lit;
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

// KHR_mesh_quantization uses a uniform decode scale in the inverse bind matrices.
// Measure it once at bind, before playing any action.
function restUnit(mesh: THREE.Mesh): number {
  if (!(mesh instanceof THREE.SkinnedMesh)) return mesh.matrixWorld.getMaxScaleOnAxis();
  const { bones, boneInverses } = mesh.skeleton;
  return new THREE.Matrix4().multiplyMatrices(bones[0].matrixWorld, boneInverses[0]).getMaxScaleOnAxis();
}

export function buildGoliath(scene: THREE.Object3D, animations: THREE.AnimationClip[], look: ToonLook = defaultLook()): GoliathModel {
  const toon: THREE.ShaderMaterial[] = [];
  const ink: THREE.ShaderMaterial[] = [];
  const shared = {
    uKeyCol: { value: look.keyColor }, uShade: { value: look.shade }, uDeep: { value: look.deep },
    uRimCol: { value: look.rimColor }, uEdgeA: { value: look.edgeA }, uEdgeB: { value: look.edgeB },
    uInk: { value: look.ink }, uHaze: { value: look.haze }, uHazeAmt: { value: look.hazeAmt },
    uKey: { value: look.key }, uRim: { value: look.rim }, uDots: { value: look.dots }, uFlash: { value: 0 },
    // paint strength, plate misregistration (px) and the pixel scale the dot screen and hatch widths follow
    uArt: { value: look.paint }, uReg: { value: look.register }, uPxS: { value: 1 },
  };
  const boil = { value: 0 };
  // Pen breaks are for close shots, where the line is a brush weight; a fine wide-shot pen stays whole.
  const brk = { value: THREE.MathUtils.smoothstep(look.inkPx, 2.4, 5) };
  const inkShared = { uPx: { value: look.inkPx }, uResY: { value: 800 }, uInk: shared.uInk, uHaze: shared.uHaze, uHazeAmt: shared.uHazeAmt, uKey: shared.uKey, uBoil: boil, uDeep: shared.uDeep, uKeyCol: shared.uKeyCol, uBreak: brk };
  const inkByWidth = new Map<string, THREE.ShaderMaterial>();
  const inkMat = (scale: number, maxW: number, unit: number) => {
    const key = scale + ':' + maxW + ':' + unit.toPrecision(2);
    let m = inkByWidth.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { ...inkShared, uPx: { value: look.inkPx * scale }, uMaxW: { value: maxW }, uRestScale: { value: unit } },
        vertexShader: VS_INK, fragmentShader: FS_INK, side: THREE.BackSide,
      });
      m.userData.inkScale = scale;
      inkByWidth.set(key, m);
      ink.push(m);
    }
    return m;
  };
  // Phones skip the brush field, hatching, reflection bands and interior line (see the header).
  const lite = look.lite ?? (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 700);
  scene.updateMatrixWorld(true);
  // Eye whites and teeth (material 'eye_glow'): one illustrated enamel, no hull. Its own uniforms
  // share the rig's colour objects, so the shot lighting reaches it with the rest.
  const eyeMat = new THREE.ShaderMaterial({
    uniforms: {
      uKeyCol: shared.uKeyCol, uShade: shared.uShade, uDeep: shared.uDeep, uEdgeA: shared.uEdgeA, uEdgeB: shared.uEdgeB,
      uInk: shared.uInk, uHaze: shared.uHaze, uHazeAmt: shared.uHazeAmt, uKey: shared.uKey, uFlash: shared.uFlash, uRestScale: { value: 1 },
    },
    vertexShader: VS_COMMON, fragmentShader: FS_ENAMEL,
  });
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
    if (name === 'ink') {
      m.material = new THREE.MeshBasicMaterial({ color: look.ink, side: THREE.DoubleSide });
      continue;
    }
    // Inlay (cloth_red): the tongue and the red enamel on the chest. Enamel is glazed, not cloth.
    const inlay = /^Inlay/.test(m.name);
    const base0 = PARTS[name] ?? PARTS.skin;
    const p = inlay ? { ...base0, spec: .55, rim: .5, brush: .4, sss: 0, line: .45, shMul: [.46, .16, .34] as [number, number, number] } : base0;
    const unit = restUnit(m);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        uBase: { value: INKS[name] ? new THREE.Color(INKS[name]) : src.color.clone() },
        uLining: { value: new THREE.Color(p.lining ?? '#000000') },
        uHasLining: { value: p.lining ? 1 : 0 },
        // A thresholded specular on a smooth dome makes a floating white coin. Reserve
        // strong glints for edges/planes, not helmet crowns, shoulder domes or brooches.
        uSpec: { value: /^(Helmet|Pauldron|Brooches)/.test(m.name) ? p.spec * .12 : /^Cuirass/.test(m.name) ? p.spec * .25 : p.spec }, uMetal: { value: p.metal }, uRimAmt: { value: p.rim },
        uCavity: { value: p.cavity }, uInkAmt: { value: p.ink }, uSat: { value: p.sat }, uBias: { value: p.bias ?? 0 },
        uBrush: { value: p.brush ?? 0 }, uSss: { value: p.sss ?? 0 }, uLine: { value: p.line ?? 0 }, uEnv: { value: (p.env ?? 0) * (/^Cuirass/.test(m.name) ? .5 : 1) },
        uShMul: { value: new THREE.Vector3(...(p.shMul ?? [.62, .46, .56])) }, uRestScale: { value: unit },
      },
      vertexShader: VS_COMMON, fragmentShader: FS_TOON,
      defines: { ...(m.geometry.hasAttribute('color_1') ? { USE_PAINT_MASK: 1 } : {}), ...(lite ? { TOON_LITE: 1 } : {}) },
      vertexColors: !!m.geometry.attributes.color,
      // the mouth is one flat patch: seen from either side
      side: p.lining || name === 'mouth' ? THREE.DoubleSide : THREE.FrontSide,
    });
    m.material = mat;
    toon.push(mat);
    if (m.name === 'Coat') { coat = mat; coatBase = mat.uniforms.uBase.value.clone(); }
    if (/^(Scales|Studs)/.test(m.name)) fineParts.push(m);
    // The mouth is a flat single-sided patch: a hull would show as a ring around it. No outline.
    if (name === 'mouth' || inlay) continue;
    // ink hull: same geometry (and skeleton), pushed out along normals, back faces only
    const thin = /^(Scales|Studs|Eyes|Brooches)/.test(m.name);
    const scale = thin ? 0.15 : /^(Hand|Beard|Hair|Crest)/.test(m.name) ? 0.6 : 1;
    // thin shells (armour plates, cloth slabs ~1.6-2 cm thick): keep the hull inside their thickness
    const shellW = /^(Greave|Bracer|Cape|Kilt|Pteruges|Helmet|Pauldron|Cuirass|Belt|Coat|Sandal)/.test(m.name) ? 0.0075 : 0.06;
    let hull: THREE.Mesh;
    if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
      const sm = m as THREE.SkinnedMesh;
      const h = new THREE.SkinnedMesh(sm.geometry, inkMat(scale, shellW, unit));
      h.bind(sm.skeleton, sm.bindMatrix);
      skeleton = sm.skeleton;
      hull = h;
    } else {
      hull = new THREE.Mesh(m.geometry, inkMat(scale, shellW, unit));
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
      if (l.paint !== undefined) shared.uArt.value = l.paint;
      if (l.register !== undefined) shared.uReg.value = l.register;
      if (l.inkPx !== undefined) {
        for (const m of ink) m.uniforms.uPx.value = l.inkPx * (m.userData.inkScale ?? 1);
        brk.value = THREE.MathUtils.smoothstep(l.inkPx, 2.4, 5);
      }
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
    // device pixels of height; the dot screen and hatch widths keep their CSS size on retina and phones
    setResolution(h) { for (const m of ink) m.uniforms.uResY.value = h; shared.uPxS.value = THREE.MathUtils.clamp(h / 800, 0.8, 2.2); },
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
