// Painted scene: epilogue. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// David and Goliath in the Valley of Elah at dawn, cut as four shots, then the "&" returns.
//
// Shot list (scene seconds; choreography constants are shared with ELAH in paintSpec.ts):
//  S1 0-3.6   Over the shoulder. Low behind Goliath's left pauldron: scale armour, crimson crest,
//             spear shaft towering; David small on the far bank of the brook, the low sun and its
//             glitter on the water behind him. Slow push and rise. Palette: umber/bronze foreground
//             in near-black, gold sky, violet shadow; accent the backlit crest.
//  S2 3.6-7   The sling. Reverse angle, low behind David's right shoulder: his raised arm and the
//             whirling sling (pouch and smear on twos) against a cool violet western sky; the giant
//             lit gold on the far bank. Slow push. Palette: warm ochre key on David, cool sky.
//  S3 7-8.95  The stone. 7-7.65 tracking behind the stone down the valley; 7.65 cut to a low
//             three-quarter close-up of the giant's face, the key cheated to rake from the far side
//             (half the face in shadow, a hot rim on the near edge). The stone whips in from screen
//             right; the hit at 8.15 (impact frames radiate from ELAH.FS, the forehead); his head
//             snaps back, blood at the brow, the eyes roll up; hold to 8.95.
//  S4 8.95-13.6 The fall. Ground level behind his heels, looking into the sun: he topples away from
//             us onto his face (lands 10.75, second jolt), the spear falls first, backlit dust
//             erupts gold; stillness, David a small silhouette beyond the dust. Fade to navy.
//  S5 13.8-22 The prologue's enamel "&" returns on navy and the overlay writes "Goliath".
// Arc: gold dawn and bronze (S1) -> warm on cool (S2/S3) -> dust-gold silhouette (S4) -> violet.
import { AMP3D } from './prologue';

export const shader = /* glsl */ `
${AMP3D}

const vec3 SUN = vec3(-.3492, .1297, .928);
const vec3 EG = vec3(0.);                 // Goliath's feet
const vec3 EDV = vec3(-2.6, 0., 21.);      // David's feet (faces -z)
const vec3 EF = vec3(0., 2.775, .178);     // the forehead, where the stone lands
const vec2 EFS = vec2(-.12, .06);          // where it sits on screen in S3
const float ECU = 7.65;                    // S3 cuts from the stone's flight to the close-up
const vec3 EH0 = vec3(-2.82, 1.78, 20.55); // the stone at release

float eMat;      // 0 ground, 1 water, 2 rock, 3 bank stone, 10 scale, 11 bronze, 12 leather, 13 skin, 14 crest, 16 beard, 17 spear, 18 eye, 20 tunic, 21 David skin, 22 David hair, 23 sling, 24 David leather
float eFall, eSpear, eTc, eHT, eRoll;
vec3 eHand, ePouch, eWN, eElb;
float eWA, eWR;

float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float sdEll(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / max(k1, 1e-5); }
float sdRB(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float ease(float x){ x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }

// ── terrain: a dry valley floor, the brook of Elah across it ──
float eZs(float x){ return 17.3 + 2. * sin(x * .13 + .5) + sin(x * .31); }
float eH(vec2 xz){
  float hills = (fbm3(xz * .09) - .5) * 1.1 + .16 * noise(xz * .7);
  float fl = smoothstep(1.2, 5., length(xz)) * smoothstep(1., 4., length(xz - EDV.xz));
  float h = hills * fl;
  float dz = xz.y - eZs(xz.x);
  dz += sign(dz) * (.9 * (noise(xz * vec2(.45, .9)) - .5) + .25 * (noise(xz * 2.3) - .5));   // a broken, uneven bank
  h -= .55 * smoothstep(2.3, .7, abs(dz));
  h += .1 * smoothstep(3.5, 2.3, abs(dz)) * smoothstep(1.2, 2.4, abs(dz));
  float sx = max(abs(xz.x) - 9., 0.); h += .006 * sx * sx;
  float sb = max(-xz.y - 7., 0.); h += .012 * sb * sb;
  return h;
}

// Goliath's head, his local frame (face toward +z): a heavy, broken face under a dented bronze helmet
vec2 eHeadG(vec3 q){
  vec3 h = q - vec3(0., 2.68, .05);
  vec3 m = vec3(abs(h.x), h.yz);
  // skull, jaw, cheekbones; the brow ridge heavier and lower on his left (-x), an old break
  float d = sdEll(h - vec3(0., .06, -.01), vec3(.12, .15, .14));
  d = smin(d, sdEll(h - vec3(0., -.075, .035), vec3(.112, .108, .108)), .05);
  d = smin(d, sdEll(m - vec3(.072, -.02, .095), vec3(.04, .026, .032)), .03);
  d = smin(d, sdEll(m - vec3(.07, -.12, .06), vec3(.045, .04, .05)), .04);   // the jaw's corners
  float brow = min(sdCap(h, vec3(-.004, .05, .124), vec3(-.08, .036, .108), .029), sdCap(h, vec3(.004, .052, .124), vec3(.078, .05, .106), .024));
  d = smin(d, brow, .022);
  // deep sockets and the eyes in them
  float so = sdEll(m - vec3(.043, .013, .128), vec3(.031, .02, .03));
  d = -smin(-d, so, .012);
  d = smin(d, sdEll(m - vec3(.043, .022, .113), vec3(.027, .011, .02)), .006);   // heavy lids, a glower
  // the nose, broken: bridge kinks left, tip back right
  float ns = min(sdCap(h, vec3(0., .03, .136), vec3(-.01, -.012, .162), .017), sdCap(h, vec3(-.01, -.012, .162), vec3(.01, -.055, .172), .021));
  ns = min(ns, sdEll(h - vec3(.004, -.064, .152), vec3(.034, .018, .022)));
  d = smin(d, ns, .016);
  // sneer: the lip lifts on his right
  float mo = sdRB(h - vec3(.004, -.094 + .012 * h.x / .04, .14), vec3(.034, .0035, .03), .002);
  float mat = 13.;
  // beard: coarse vertical strands, moustache drooping into it
  float ba = atan(h.x, h.z);
  float bd = sdEll(h - vec3(0., -.13, .07), vec3(.118, .12, .095)) - .014 * noise(vec2(ba * 14., h.y * 7.)) - .006 * noise(vec2(ba * 40., h.y * 3.));
  bd = min(bd, sdCap(m, vec3(.0, -.082, .147), vec3(.05, -.1, .13), .013));
  bd = max(bd, h.y + .07 - .45 * abs(h.x));
  bd = max(bd, -mo);
  if (bd < d) { d = bd; mat = 16.; }
  // eyes
  float ey = length(m - vec3(.043, .011, .106)) - .015;
  if (ey < d) { d = ey; mat = 18.; }
  // helmet: a bronze bowl open over the forehead, cheek guards, nape flare, brow band, dents
  vec3 hh = h - vec3(0., .09, -.005);
  float hm = sdEll(hh, vec3(.142, .165, .158));
  float rim = .115 - .07 * smoothstep(.03, .125, abs(h.x)) + .01 * h.x;
  hm = max(hm, -max(h.y - rim, -h.z - .03));
  hm = max(hm, -sdEll(hh, vec3(.122, .145, .138)));
  vec3 cgq = m - vec3(.118, -.04, .045); cgq.xz = mat2(.9, .44, -.44, .9) * cgq.xz;
  float cg = sdEll(cgq, vec3(.016, .095, .07)) - .003;
  hm = min(hm, cg);
  hm = min(hm, sdEll(h - vec3(0., -.02, -.12), vec3(.16, .055, .1)));
  float bandR = length(vec2(length(hh.xz * vec2(1., .93)) - .148, h.y - rim - .012 + .045 * smoothstep(.0, .14, -h.z))) - .011;
  hm = min(hm, bandR);
  hm += .009 * (smoothstep(.045, 0., length(h - vec3(.09, .17, .06))) + smoothstep(.035, 0., length(h - vec3(-.06, .2, -.04))) + .7 * smoothstep(.03, 0., length(h - vec3(.12, .05, -.06))));
  if (hm < d) { d = hm; mat = 11.; }
  // crest: horsehair on a curved ridge, its tail streaming back in the wind (on twos)
  vec3 cq = q - vec3(0., 2.72, -.02);
  float th = atan(cq.z, cq.y);
  float rr = length(cq.yz);
  float wv = .03 * sin(th * 4. + eTc * 7.) * smoothstep(.2, -1.8, th);
  float tap = smoothstep(.95, .45, th) * smoothstep(-2.25, -1.6, th);
  float cr = max(max(abs(rr - .25 + .03 * (1. - tap)) - .058 * (.3 + .7 * tap) - .014 * noise(vec2(th * 30., 2.)), abs(cq.x - wv) - .028 * (.5 + .5 * tap) - .008 * noise(vec2(th * 60., 5.))), max(th - .98, -2.3 - th) * .25);
  if (cr < d) { d = cr; mat = 14.; }
  return vec2(d, mat);
}

// ── Goliath, local frame: feet at origin, facing +z, his right hand at +x, 3 m tall ──
vec2 eGol(vec3 q){
  vec3 m = vec3(abs(q.x), q.yz);
  // legs, greaves, feet
  float d = sdCap(m, vec3(.2, 1.45, 0.), vec3(.25, .9, .05), .135);
  float gr = sdCap(m, vec3(.25, .87, .06), vec3(.28, .14, .01), .108);
  gr = min(gr, sdEll(m - vec3(.25, .88, .08), vec3(.1, .08, .08)));
  float ft = sdRB(m - vec3(.28, .05, .08), vec3(.055, .03, .13), .03);
  float mat = 12.; float dm = min(d, ft);
  if (gr < dm) { dm = gr; mat = 11.; }
  // kilt of leather strips
  float ang = atan(q.x, q.z);
  float sn = floor(ang * 3.82 + 12.);
  float yk = clamp((1.62 - q.y) / .5, 0., 1.);
  float rk = length(q.xz * vec2(1., 1.25)) - (.33 + .12 * yk);
  float sk = max(abs(rk) - .022, abs(q.y - 1.37 + .03 * h21(vec2(sn, 3.))) - .25 + .03 * h21(vec2(sn, 3.)));
  sk += .012 * smoothstep(.3, .5, abs(fract(ang * 3.82) - .5));
  if (sk < dm) { dm = sk; mat = 12.; }
  // torso in scale armour
  float ch = sdEll(q - vec3(0., 2.06, -.01), vec3(.45, .43, .28));
  float bl = sdEll(q - vec3(0., 1.74, 0.), vec3(.35, .3, .245));
  float to = smin(ch, bl, .12);
  float rf = q.y / .052 + .25 * sin(ang * 3.);
  float cf = fract(ang * 8. + .5 * floor(rf)) - .5;
  float e = fract(rf - .7 * cf * cf * 4.);
  to -= .011 * (1. - e) * step(1.45, q.y);
  if (to < dm) { dm = to; mat = 10.; }
  // belt
  float be = max(abs(length(q.xz * vec2(1., 1.28)) - .35) - .035, abs(q.y - 1.58) - .055);
  if (be < dm) { dm = be; mat = 11.; }
  // pauldrons, three lames each
  float pa = 9.;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec3 pq = m - vec3(.43 + fi * .04, 2.44 - fi * .075, -.01);
    pq.xy = mat2(.92, .39, -.39, .92) * pq.xy;
    pa = min(pa, sdEll(pq, vec3(.19 - fi * .008, .052, .225 - fi * .01)) - .004);
  }
  if (pa < dm) { dm = pa; mat = 11.; }
  // arms: right holds the spear, left rests on the sword
  float ar = sdCap(q, vec3(.5, 2.3, 0.), vec3(.6, 1.9, .1), .105);
  ar = min(ar, sdCap(q, vec3(.6, 1.9, .1), vec3(.63, 1.62, .42), .09));
  ar = min(ar, sdCap(q, vec3(-.5, 2.3, 0.), vec3(-.6, 1.88, -.04), .105));
  ar = min(ar, sdCap(q, vec3(-.6, 1.88, -.04), vec3(-.54, 1.5, .13), .09));
  float hd = min(sdEll(q - vec3(.63, 1.6, .47), vec3(.08, .1, .085)), sdEll(q - vec3(-.53, 1.46, .15), vec3(.075, .09, .08)));
  if (ar < dm) { dm = ar; mat = 13.; }
  float brc = min(sdCap(q, vec3(.61, 1.84, .16), vec3(.63, 1.66, .38), .1), sdCap(q, vec3(-.59, 1.83, -.02), vec3(-.55, 1.58, .1), .1));
  if (brc < dm) { dm = brc; mat = 11.; }
  if (hd < dm) { dm = hd; mat = 12.; }
  float sw = sdCap(q, vec3(-.4, 1.56, .08), vec3(-.48, .95, -.25), .035);
  if (sw < dm) { dm = sw; mat = 12.; }
  // neck, then the head (snapped back by the stone)
  float nk = sdCap(q, vec3(0., 2.34, -.02), vec3(0., 2.56, .02), .13);
  nk = smin(nk, sdCap(vec3(abs(q.x), q.yz), vec3(.06, 2.5, -.04), vec3(.3, 2.38, -.02), .07), .06);   // trapezius
  if (nk < dm) { dm = nk; mat = 13.; }
  vec3 hq = q - vec3(0., 2.5, 0.);
  float hc = cos(eHT), hs = sin(eHT);
  hq = vec3(hq.x, hc * hq.y - hs * hq.z, hs * hq.y + hc * hq.z) + vec3(0., 2.5, 0.);
  if (length(hq - vec3(0., 2.74, 0.)) < .42) { vec2 h = eHeadG(hq); if (h.x < dm) { dm = h.x; mat = h.y; } }
  else dm = min(dm, length(hq - vec3(0., 2.74, 0.)) - .32);
  return vec2(dm, mat);
}
vec3 eGLoc(vec3 w){
  vec3 v = w - EG - vec3(0., 0., .25);
  float c = cos(eFall), s = sin(eFall);
  return vec3(v.x, v.y * c + v.z * s, -v.y * s + v.z * c) + vec3(0., 0., .25);
}
vec3 eHQ(vec3 q){   // Goliath-local point into the head's own frame (undoing the snap back)
  vec3 hq = q - vec3(0., 2.5, 0.);
  float hc = cos(eHT), hs = sin(eHT);
  return vec3(hq.x, hc * hq.y - hs * hq.z, hs * hq.y + hc * hq.z) + vec3(0., 2.5, 0.);
}
float eSpearD(vec3 w){
  vec3 v = w - vec3(.64, 0., .47);
  float c = cos(eSpear), s = sin(eSpear);
  v = vec3(v.x * c + v.y * s, -v.x * s + v.y * c, v.z);   // topples toward +x
  float d = sdCap(v, vec3(0., .05, 0.), vec3(0., 4., 0.), .042);
  vec3 hq = v - vec3(0., 4.25, 0.);
  d = min(d, sdEll(hq, vec3(.07, .32, .025)));
  return d;
}
// ── David, local frame: feet at origin, facing -z, his sling hand (right) at -x, 1.5 m, a throwing stance ──
float eLimb(vec3 q, vec3 a, vec3 b, vec3 c, float r0, float r1, float r2){
  return smin(sdCap(q, a, b, mix(r0, r1, .5)), sdCap(q, b, c, mix(r1, r2, .5)), .02);
}
vec2 eDav(vec3 q){
  vec3 m = vec3(abs(q.x), q.yz);
  // legs: left forward and bent, right back and straight on the ball of the foot
  float lg = eLimb(q, vec3(.075, .78, 0.), vec3(.105, .44, -.14), vec3(.1, .08, -.2), .07, .05, .036);
  lg = min(lg, eLimb(q, vec3(-.075, .78, 0.), vec3(-.09, .43, .07), vec3(-.1, .09, .17), .07, .05, .036));
  lg = smin(lg, min(sdEll(q - vec3(.104, .33, -.13), vec3(.045, .075, .048)), sdEll(q - vec3(-.093, .33, .1), vec3(.045, .075, .048))), .03);   // calves
  float ft = min(sdRB(q - vec3(.1, .03, -.25), vec3(.032, .018, .075), .018), sdRB(q - vec3(-.1, .05, .12) , vec3(.032, .018, .075), .018));
  float mat = 21., dm = smin(lg, ft, .02);
  if (ft < .004) mat = 24.;
  // torso under the tunic
  float to = smin(sdEll(q - vec3(0., 1.08, 0.), vec3(.15, .17, .095)), sdEll(q - vec3(0., .86, 0.), vec3(.13, .14, .09)), .06);
  // tunic: undyed wool, belted, skirt flaring to the knee with folds that swing on twos
  float ta = atan(q.x, -q.z);
  float y = q.y;
  float rad = y > .92 ? mix(.15, .17, smoothstep(.92, 1.12, y)) : mix(.15, .205, smoothstep(.92, .6, y));
  rad += .012 * sin(ta * 9. + 1.3 + .8 * sin(eTc * 3.)) * smoothstep(.9, .62, y) + .006 * sin(ta * 6. + y * 18.) * step(.94, y);
  float tu = (length(q.xz * vec2(1., 1.45)) - rad) * .75;
  float hem = .6 + .035 * noise(vec2(ta * 2.5, eTc * 1.7)) + .04 * smoothstep(.5, -.5, cos(ta));
  tu = max(tu, max(hem - y, y - 1.23));
  tu = smin(tu, sdEll(m - vec3(.17, 1.17, 0.), vec3(.07, .07, .068)), .04);   // short sleeves
  tu = min(tu, to + .03);
  float bt = max(abs(length(q.xz * vec2(1., 1.45)) - .148) - .016, abs(y - .92) - .028);   // belt
  float strap = max(abs(tu - .006) - .005, abs(dot(q - vec3(0., 1.04, 0.), vec3(.6, .8, 0.))) - .022);
  float bag = sdEll(q - vec3(.17, .86, .04), vec3(.045, .065, .075));
  if (tu < dm) { dm = tu; mat = 20.; }
  float lb = min(min(bt, strap), bag);
  if (lb < dm) { dm = lb; mat = 24.; }
  // arms: the sling arm solved to the hand, the other reaching toward the giant
  vec3 sh = vec3(-.18, 1.19, 0.), hd = eHand - EDV;
  float ar = eLimb(q, sh, eElb, hd, .045, .035, .027);
  ar = smin(ar, sdEll(q - mix(sh, eElb, .4), vec3(.05)), .03);
  ar = min(ar, eLimb(q, vec3(.18, 1.19, 0.), vec3(.25, 1.13, -.24), vec3(.29, 1.2, -.47), .045, .035, .027));
  ar = min(ar, min(length(q - hd) - .038, sdEll(q - vec3(.3, 1.21, -.5), vec3(.03, .04, .04))));
  // neck and head
  ar = min(ar, sdCap(q, vec3(0., 1.22, 0.), vec3(0., 1.33, -.012), .045));
  ar = smin(ar, sdEll(q - vec3(0., 1.4, -.012), vec3(.078, .098, .09)), .02);
  ar = smin(ar, sdEll(q - vec3(0., 1.33, -.05), vec3(.06, .05, .06)), .03);
  if (ar < dm) { dm = ar; mat = 21.; }
  // hair: a mop of tight curls, ruddy
  vec3 hq = q - vec3(0., 1.435, .02);
  float hr = length(hq * vec3(1., 1.05, .95)) - .097 - .011 * sin(hq.x * 110.) * sin(hq.y * 105.) * sin(hq.z * 95.) - .01 * noise(vec2(atan(hq.x, hq.z) * 4., hq.y * 30.));
  hr = max(hr, -(q.z + .055 - (q.y - 1.38) * .5));
  hr = max(hr, 1.33 - q.y + .05 * smoothstep(-.02, .08, -q.z));
  if (hr < dm) { dm = hr; mat = 22.; }
  return vec2(dm, mat);
}
float eSling(vec3 w){
  vec3 sd = normalize(cross(ePouch - eHand, eWN)) * .022;
  float d = min(sdCap(w, eHand, ePouch + sd, .005), sdCap(w, eHand, ePouch - sd, .005));
  d = min(d, length(w - ePouch) - .034);
  return d;
}

float eMap(vec3 w){
  float hg = eH(w.xz);
  float d = (w.y - hg) * .7; eMat = 0.;
  float wa = w.y + .3;
  if (wa < d) { d = wa; eMat = 1.; }
  // rocks and brook stones
  vec2 c = floor(w.xz / 1.6), f = w.xz - (c + .5) * 1.6;
  float r = h21(c);
  float nearB = smoothstep(3., 1.5, abs(w.z - eZs(w.x)));
  if (r > .7 - .25 * nearB && length(c * 1.6 - EDV.xz) > 2. && length(c * 1.6) > 2.) {
    vec2 j = (h22(c) - .5) * .7;
    float rad = .1 + .4 * fract(r * 7.3) * (1. - .6 * nearB);
    float rk = sdEll(vec3(f.x - j.x, w.y - hg + rad * .25, f.y - j.y), vec3(rad, rad * .55, rad * .8)) - .02 * noise(w.xz * 9.);
    if (rk < d) { d = rk; eMat = 2.; }
  }
  // the brook's bed and banks: rounded, stacked stones, half sunk, smaller toward the water
  float bz = w.z - eZs(w.x);
  if (abs(bz) < 3.4 && w.y < hg + .4) {
    vec2 bc = floor(w.xz / .5), bf = w.xz - (bc + .5) * .5;
    float rb = h21(bc + 31.);
    if (rb > .3) {
      vec2 bj = (h22(bc + 5.) - .5) * .1;
      float br0 = .06 + .1 * fract(rb * 13.7);
      float bq = sdEll(vec3(bf.x - bj.x, w.y - hg - br0 * .05, bf.y - bj.y), vec3(br0 * (1.1 + .3 * fract(rb * 5.1)), br0 * .55, br0)) - .01 * noise(w.xz * 14.);
      bq = max(bq, dot(vec3(bf.x - bj.x, w.y - hg, bf.y - bj.y), normalize(vec3(h22(bc + 9.) - .5, 1.6).xzy)) - br0 * .3);   // a fractured face
      if (bq < d) { d = bq; eMat = 3.; }
    }
  }
  // Goliath and his spear
  vec3 q = eGLoc(w);
  float gb = sdRB(q - vec3(0., 1.6, -.02), vec3(.72, 1.6, .5), 0.);
  if (gb < d) { if (gb > .25) d = gb; else { vec2 g = eGol(q); if (g.x < d) { d = g.x; eMat = g.y; } } }
  float sp = eSpearD(w);
  if (sp < d) { d = sp; eMat = 17.; }
  // David and the sling
  vec3 dq = w - EDV;
  float db = length(dq - vec3(0., .95, 0.)) - 1.25;
  if (db < d) { if (db > .25) d = db; else { vec2 g = eDav(dq); if (g.x < d) { d = g.x; eMat = g.y; } float sl = eSling(w); if (sl < d) { d = sl; eMat = 23.; } } }
  return d;
}
vec3 eNorm(vec3 w, float e){
  const vec2 k = vec2(1., -1.);
  return normalize(k.xyy * eMap(w + k.xyy * e) + k.yyx * eMap(w + k.yyx * e) + k.yxy * eMap(w + k.yxy * e) + k.xxx * eMap(w + k.xxx * e));
}
float eShadow(vec3 ro, vec3 rd){
  float res = 1., t = .03;
  for (int i = 0; i < 24; i++) {
    float h = eMap(ro + rd * t);
    res = min(res, 9. * h / t);
    t += clamp(h, .03, .5);
    if (res < .02 || t > 10.) break;
  }
  return clamp(res, 0., 1.);
}

// ── sky: dawn gold at the sun, violet overhead and to the west, strata clouds, far ridges with the armies ──
vec3 eSky(vec3 rd, float t){
  float sa = max(dot(rd, SUN), 0.), el = rd.y;
  vec3 c = mix(vec3(.95, .6, .42), vec3(.13, .13, .3), smoothstep(-.02, .45, el));
  c = mix(c, vec3(.34, .3, .5), (1. - pow(sa, 2.)) * .55 * smoothstep(.3, -.1, el));
  c = mix(c, vec3(1.7, 1.05, .5), pow(sa, 6.) * smoothstep(.45, -.05, el));
  c += vec3(2.6, 1.8, 1.) * pow(sa, 80.) + vec3(9., 7., 4.) * smoothstep(.9993, .9997, sa);
  // clouds: long brushed strata, gold-edged toward the sun, violet bellies
  vec2 cu = rd.xz / (max(el, 0.) + .08);
  float cl = fbm(vec2(cu.x * .35 + t * .01, cu.y * 1.6));
  float cm = smoothstep(.5, .72, cl) * smoothstep(-.01, .06, el) * smoothstep(.6, .15, el);
  vec3 cc = mix(vec3(.2, .16, .3), vec3(1.9, 1.05, .5), pow(sa, 3.) * smoothstep(.55, .75, cl + .1 * pow(sa, 2.)));
  c = mix(c, cc, cm * .9);
  // ridges: far hills in haze, the near ridge with the armies drawn on it as lines of men and spears
  float az = atan(rd.x, rd.z);
  float h1 = .04 + .035 * fbm3(vec2(az * 2.2, 1.)) + .008 * noise(vec2(az * 22., 0.));
  float h2 = .012 + .03 * fbm3(vec2(az * 3.1 + 5., 2.)) + .004 * noise(vec2(az * 40., 0.));
  vec3 hz = mix(vec3(.3, .25, .4), vec3(1.3, .8, .5), pow(sa, 4.));
  if (el < h1) c = mix(hz, c, .25 * smoothstep(h1 - .02, h1, el));
  float ak = az * 420.; float ai = floor(ak), af = fract(ak);
  float army = step(.3, h21(vec2(ai, 4.))) * step(af, .55) * step(el, h2 + .006 + .004 * h21(vec2(ai, 9.)));
  army = max(army, step(.82, h21(vec2(ai, 7.))) * step(abs(af - .3), .1) * step(el, h2 + .017));
  float aband = smoothstep(.55, .35, abs(az)) + smoothstep(2.6, 2.85, abs(az));
  army *= aband * step(h2 - .002, el);
  vec3 rc = mix(vec3(.12, .09, .14), vec3(.7, .42, .26), pow(sa, 6.));
  if (el < h2) c = mix(rc, c, .15 * smoothstep(h2 - .01, h2, el));
  c = mix(c, rc * .5, army);
  return c;
}

// world-space dry brush: strokes stretched along the surface
float eBrush(vec3 w, vec3 n){
  vec3 a = n * n;
  return (fbm3(w.zy * vec2(3., 16.)) * a.x + fbm3(w.xz * vec2(14., 3.)) * a.y + fbm3(w.xy * vec2(3., 16.)) * a.z) / (a.x + a.y + a.z);
}

// occlusion of the sun's shafts by the giant (a capsule proxy in his fall frame) and David
float eOcc(vec3 x){
  float c = cos(eFall), s = sin(eFall);
  vec3 a = EG + vec3(0., .4, 0.), b = EG + vec3(0., .25, .25) + vec3(0., 2.6 * c, 2.6 * s - .25 * c * 0.);
  float o = 0.;
  for (int i = 0; i < 3; i++) {
    vec3 cpt = mix(a, b, float(i) * .5);
    vec3 v = cpt - x; float k = dot(v, SUN);
    if (k > 0.) o = max(o, smoothstep(.55, .25, length(v - SUN * k)));
  }
  vec3 v = EDV + vec3(0., .9, 0.) - x; float k = dot(v, SUN);
  if (k > 0.) o = max(o, smoothstep(.3, .12, length(v - SUN * k)));
  return o;
}

vec3 eValley(vec2 p, float t){
  eTc = floor(t * 12.) / 12.;
  eFall = uV1.x; eSpear = uV1.w;
  float hk = max(eTc - 8.15, 0.);
  eHT = step(8.15, eTc) * (.3 * (1. - exp(-hk * 16.)) - .1 * smoothstep(.15, .5, hk));   // the head snaps back
  eRoll = smoothstep(8.25, 8.5, eTc);                                                   // the eyes roll up
  // the sling: hangs, winds up from 3.4 s, whirls overhead (on twos)
  float tc = eTc;
  eHand = EDV + vec3(-.2, 1.66, -.02) + vec3(-.02, -.28, .05) * (1. - smoothstep(1.2, 2.6, tc));
  float spin = pow(max(0., tc - 3.4), 2.) * 2.4;
  eWN = normalize(vec3(-.3, .85, .8));
  vec3 e1 = normalize(cross(eWN, vec3(0., 0., 1.))), e2 = cross(eWN, e1);
  eWA = spin; eWR = .52 * smoothstep(3.4, 4.3, tc);
  eHand += (e1 * cos(spin) + e2 * sin(spin)) * .04 * smoothstep(3.4, 4.3, tc);
  vec3 hang = eHand + vec3(.04 * sin(tc * 2.), -.5, .05 * cos(tc * 1.7));
  ePouch = mix(hang, eHand + vec3(0., .1, 0.) + (e1 * cos(spin) + e2 * sin(spin)) * .52, smoothstep(3.4, 4.3, tc));
  // the release: the arm whips through toward the giant and the empty pouch follows
  float rel = smoothstep(6.55, 6.9, tc);
  eHand = mix(eHand, EDV + vec3(-.13, 1.4, -.5), rel);
  ePouch = mix(ePouch, eHand + vec3(.06, -.38, -.22), rel);
  {
    vec3 S = EDV + vec3(-.18, 1.19, 0.), dd = eHand - S;
    float L = clamp(length(dd), .05, .52), a = .27, b = .255;
    vec3 dir = dd / max(length(dd), 1e-4);
    float x = (a * a - b * b + L * L) / (2. * L), hh = sqrt(max(a * a - x * x, 0.));
    vec3 pole = vec3(-.9, -.25, .35);
    vec3 pp = normalize(pole - dir * dot(pole, dir));
    eElb = S + dir * x + pp * hh - EDV;
  }

  // cameras: hard cuts, each move eased
  vec3 ro, ta; vec2 ps; float fl;
  if (t < 3.6) {
    float k = ease(t / 3.6);
    ro = mix(vec3(-1.5, 1.72, -3.7), vec3(-1.3, 1.84, -2.95), k); ta = EDV + vec3(0., .9, 0.); ps = vec2(-.32, -.17); fl = 1.3;
  } else if (t < 7.) {
    float k = ease((t - 3.6) / 3.4);
    ro = EDV + mix(vec3(-.9, .5, 2.6), vec3(-.78, .58, 2.05), k); ta = EG + vec3(0., 1.7, 0.); ps = vec2(.24, -.1); fl = 1.25;
  } else if (t < ECU) {
    float u = clamp((t - 7.) / 1.15, 0., 1.);
    ro = mix(EH0, EF, u) + vec3(0., 1.1 * u * (1. - u), 0.) + mix(vec3(-.45, .3, 1.7), vec3(-.45, -.45, 2.4), u); ta = EF; ps = EFS; fl = 1.6;
  } else if (t < 8.95) {
    // the close-up: low, three-quarter from his right, pushing in; the stone comes in from screen right
    float k = ease((t - ECU) / 1.3);
    ro = EF + mix(vec3(.6, -.4, .74), vec3(.52, -.37, .63), k); ta = EF; ps = EFS; fl = 1.6;
  } else {
    float k = ease((t - 8.95) / 4.65);
    ro = mix(vec3(4.6, .28, -1.25), vec3(4.2, .36, -.85), k); ta = vec3(-.3, 1.05, 1.6); ps = vec2(.12, -.08); fl = 1.15;
  }
  vec3 fw = normalize(ta - ro), rt = normalize(cross(vec3(0., 1., 0.), fw)), up = cross(fw, rt);
  vec3 rd = normalize(fl * fw + (p.x - ps.x) * rt + (p.y - ps.y) * up);

  float tt = .05, th = -1.;
  for (int i = 0; i < 110; i++) {
    vec3 w = ro + rd * tt;
    float d = eMap(w);
    if (abs(d) < .0007 * tt + .0004) { th = tt; break; }
    tt += d;
    if (tt > 140. || (w.y > 9. && rd.y > 0.)) break;
  }
  float sa = max(dot(rd, SUN), 0.);
  vec3 sky = eSky(rd, t);
  vec3 fogC = mix(vec3(.3, .26, .42), vec3(1.25, .78, .42), pow(sa, 6.));
  vec3 col;
  if (th < 0.) { col = sky; gDepth = 50.; }
  else {
    vec3 w = ro + rd * th;
    float m = eMat;
    vec3 n = eNorm(w, max(.0015, .0008 * th));
    float br = eBrush(w, n);
    vec3 alb; float spec = 0., rough = 24.;
    vec3 gq = eGLoc(w);
    if (m < .5) {
      float g = fbm3(w.xz * vec2(.35, .18));
      alb = mix(vec3(.17, .11, .06), vec3(.36, .25, .12), g);
      alb = mix(alb, vec3(.36, .33, .29), smoothstep(2.6, 1.2, abs(w.z - eZs(w.x))) * .7);
      float gs = noise(w.xz * vec2(1.1, 9.) + br * 1.5);
      alb *= .75 + .5 * gs;
      alb += vec3(.12, .08, .03) * smoothstep(.62, .85, noise(w.xz * vec2(2.5, 22.)));
    } else if (m < 1.5) {
      alb = vec3(.05); spec = 3.;
      n = normalize(vec3(.02 * (noise(w.xz * vec2(3., 9.) + t * .3) - .5), 1., .1 * (noise(w.xz * vec2(2., 12.) - t * .4) - .5)));
    } else if (m < 2.5) {
      alb = vec3(.2, .17, .14) * (.6 + .6 * br);
      alb *= .75 + .5 * h21(floor(w.xz * 1.6 / 1.6 + .5) * 3.1);
    } else if (m < 3.5) {
      vec2 bc = floor(w.xz / .5);
      alb = mix(vec3(.25, .22, .18), vec3(.4, .3, .2), h21(bc)) * (.55 + .6 * br) * (.7 + .5 * h21(bc + 7.));
      alb *= mix(.45, 1., smoothstep(-.28, -.1, w.y));   // wet where the water touches
      spec = 1.4 * smoothstep(-.1, -.26, w.y); rough = 60.;
    } else if (m < 10.5) {
      float ang = atan(gq.x, gq.z), rf = gq.y / .052 + .25 * sin(ang * 3.);
      float cf = fract(ang * 8. + .5 * floor(rf)) - .5;
      float e = fract(rf - .7 * cf * cf * 4.);
      alb = mix(vec3(.07, .05, .035), vec3(.3, .19, .08), smoothstep(.1, .9, 1. - e)) * (.7 + .5 * h21(vec2(floor(rf), floor(ang * 8. + .5 * floor(rf)))));
      alb *= 1. - .6 * smoothstep(.92, 1., e);
      alb *= .6; spec = 2.2 * (1. - e); rough = 22.;
    } else if (m < 11.5) {
      alb = vec3(.26, .15, .065) * (.6 + .6 * br) * (.75 + .5 * noise(gq.xz * 70. + gq.y * 30.)); spec = 1.7; rough = 90.;
      alb *= 1. - .45 * smoothstep(.6, .8, noise(gq.xy * 40.));
      alb = mix(alb, vec3(.05, .08, .065), .6 * smoothstep(.55, .8, noise(gq.xz * 25. + gq.y * 9.)));   // verdigris and grime
      alb += vec3(.12, .08, .04) * smoothstep(.985, 1., noise(vec2(gq.x * 300., gq.y * 30.)));          // scratches
    } else if (m < 12.5) { alb = vec3(.2, .12, .07) * (.7 + .5 * br); spec = .2; }
    else if (m < 13.5) {
      alb = vec3(.36, .2, .13) * (.8 + .3 * br) * (.8 + .3 * noise(gq.xy * 70.));
      spec = 1.6 * smoothstep(.45, .8, noise(gq.xy * 110. + 3.)); rough = 70.;   // sweat
      vec3 hq = eHQ(gq);
      float wd = length(hq - EF);
      if (t > 8.15 && wd < .045) {
        float cr = smoothstep(.006, 0., abs(noise(vec2(atan(hq.y - EF.y, hq.x) * 3., wd * 40.)) - .5) * wd * 8.);
        float bl = smoothstep(.022, .01, wd + .01 * noise(hq.xy * 200.)) + smoothstep(.04, .01, wd) * smoothstep(.004, 0., hq.x * .2 - (hq.y - EF.y) * .02) * .0;
        alb = mix(alb, vec3(.16, .01, .01), max(bl, cr * .8 * smoothstep(.045, .02, wd)) * smoothstep(8.15, 8.25, t));
        spec = mix(spec, 3., bl); rough = mix(rough, 90., bl);
      }
    }
    else if (m < 14.5) { alb = vec3(.4, .04, .025) * (.45 + .9 * br) * (.6 + .6 * noise(vec2(atan(gq.z + .02, gq.y - 2.72) * 90., 1.))); }
    else if (m < 15.5) { alb = vec3(.17, .07, .05) * (.7 + .6 * br); }
    else if (m < 16.5) { alb = vec3(.075, .045, .03) * (.5 + .9 * br) * (.6 + .7 * noise(vec2(atan(gq.x, gq.z) * 60., gq.y * 6.))); }
    else if (m < 17.5) { alb = vec3(.14, .1, .07); spec = 1.; }
    else if (m < 18.5) {
      vec3 hq = eHQ(gq);
      vec3 ec = vec3(sign(hq.x) * .043, 2.692, .162);
      vec3 gz = normalize(mix(vec3(-.12, -.1, 1.), vec3(0., 1., .25), eRoll));
      alb = mix(vec3(.42, .37, .3), vec3(.04, .025, .02), smoothstep(.92, .95, dot(normalize(hq - ec), gz)));
      spec = 3.; rough = 140.;
    }
    else if (m < 20.5) { alb = vec3(.46, .38, .26) * (.72 + .42 * br); }
    else if (m < 21.5) { alb = vec3(.38, .21, .12) * (.85 + .3 * br); spec = .3; rough = 8.; }
    else if (m < 22.5) { alb = vec3(.16, .06, .025) * (.7 + .6 * br); spec = .5; rough = 20.; }
    else if (m < 23.5) { alb = vec3(.25, .16, .08); }
    else { alb = vec3(.13, .07, .035) * (.7 + .5 * br); spec = .4; }
    // S3's close-up cheats the key round to rake across the face from the far side
    float cu = step(ECU, t) * step(t, 8.95);
    vec3 KL = cu > .5 ? normalize(vec3(-.62, .32, .72)) : SUN;
    float sh = eShadow(w + n * .02, KL);
    float ndl = dot(n, KL);
    // banded key: light / half tone / shadow, terminator broken by the brush
    float k2 = clamp(ndl, 0., 1.) * sh + (br - .5) * .3;
    float band = smoothstep(.02, .1, k2) * .55 + smoothstep(.32, .42, k2) * .45;
    float s2 = step(3.6, t) * step(t, 7.) * step(19.5, m);   // S2: the boy stands in cloud shadow, edged by the sun
    band *= 1. - .88 * s2;
    float ao = clamp(.5 + .5 * eMap(w + n * .25) / .25, 0., 1.);
    vec3 sunC = vec3(2.4, 1.6, .88);
    if (m < 2.5) sunC *= .35 + .65 * max(smoothstep(.42, .62, fbm3(w.xz * .06 + vec2(t * .02, 0.))), exp(-dot(w.xz - EDV.xz, w.xz - EDV.xz) / 40.)) * (1. - .75 * smoothstep(-2., -6., w.z));   // cloud shadow, a pool of light on David
    col = alb * sunC * band;
    float grime = step(9.5, m) * step(m, 18.5);
    col *= 1. - .35 * grime * (1. - ao);
    col += alb * vec3(.17, .16, .36) * (.55 + .45 * n.y) * ao * (1. - .45 * cu);    // violet sky fill in the shadows
    col += alb * vec3(.45, .26, .12) * clamp(-n.y * .5 + .3, 0., 1.) * ao * .5;     // warm bounce off the earth
    float fres = 1. - max(dot(n, -rd), 0.);
    float back = smoothstep(-.3, .5, dot(rd, SUN));
    float isChar = step(9.5, m);
    col += isChar * vec3(3., 1.9, .9) * smoothstep(.72, .86, fres) * smoothstep(-.35, .15, ndl) * (.3 + .7 * sh) * (.25 + back + 1.4 * s2);   // hard gold rim
    col += isChar * vec3(.22, .25, .55) * smoothstep(.6, .85, fres) * smoothstep(.1, -.4, ndl) * .8;                              // cool counter-rim
    col += cu * isChar * vec3(3.2, 1.2, .4) * smoothstep(.74, .86, fres) * smoothstep(0., .2, dot(n, normalize(vec3(.75, .15, -.65))));   // close-up: hot back rim on the near edge
    if (m > 13.5 && m < 14.5) col += vec3(1.8, .25, .1) * pow(sa, 3.) * back * .9;                                                 // crest glows when backlit
    vec3 r = reflect(rd, n);
    col += spec * sunC * pow(max(dot(r, KL), 0.), rough) * sh * (.6 + .6 * br);
    if (m > .5 && m < 1.5) col = mix(eSky(r, t) * (.45 + .25 * noise(w.xz * vec2(2., 10.))), col, .2);
    float fa = 1. - exp(-th * .007);
    col = mix(col, fogC, fa);
    gDepth = th * dot(rd, fw);
    gHero = step(19.5, eMat) * step(eMat, 24.5);   // David (the & sets its own in ampScene)
  }

  // shafts of dawn through the haze, cut by the giant and the boy (jitter on twos)
  float jit = h21(p * 513. + eTc * 7.);
  float tEnd = th > 0. ? min(th, 40.) : 40.;
  float dt = tEnd / 12.;
  vec3 scat = vec3(0.); float tr = 1.;
  float ph = .1 + 1.7 * pow(sa, 10.);
  for (int i = 0; i < 12; i++) {
    vec3 x = ro + rd * (float(i) + jit) * dt;
    float den = .004 * exp(-max(x.y, 0.) * .4) * (.5 + fbm3(x.xz * .2 + vec2(t * .08, 0.)));
    scat += tr * den * vec3(1.5, 1., .58) * ph * (1. - eOcc(x)) * dt * 3.;
    tr *= exp(-den * dt);
  }
  col = col * tr + scat;

  // the dust where he lands: backlit, lifting and rolling outward
  if (t > 10.65 && t < 13.7) {
    float k = eTc - 10.7;
    vec3 dc = EG + vec3(-.3, .35 + .3 * k, 2.7);
    vec3 R = vec3(1.8 + .9 * k, .7 + .45 * k, 2.2 + .6 * k);
    float s0 = 0., s1 = tEnd; vec3 ds = vec3(0.); float dtr = 1.;
    vec3 oc = (ro - dc) / R, dr = rd / R;
    float b2 = dot(oc, dr), a2 = dot(dr, dr), c2 = dot(oc, oc) - 1., disc = b2 * b2 - a2 * c2;
    if (disc > 0.) {
      s0 = max((-b2 - sqrt(disc)) / a2, 0.); s1 = min((-b2 + sqrt(disc)) / a2, th > 0. ? th : 1e3);
      float ddt = (s1 - s0) / 10.;
      for (int i = 0; i < 10; i++) {
        vec3 x = ro + rd * (s0 + (float(i) + jit) * ddt);
        vec3 dq = (x - dc) / R;
        float env = smoothstep(1., .2, length(dq)) * smoothstep(-.4, .1, x.y);
        float nn = fbm3(x.xy * 1.3 + vec2(x.z * .6, -eTc * .4) + fbm3(x.zy * .7 + eTc * .15));
        float den = env * smoothstep(.45, .8, nn) * 1.9 * (1. - smoothstep(11.8, 13.6, t)) * smoothstep(10.65, 10.9, t);
        vec3 lc = mix(vec3(.16, .12, .14), vec3(2.4, 1.5, .75), smoothstep(.55, .85, nn) * (.3 + .7 * pow(sa, 3.)) * (1. - eOcc(x) * .8));
        ds += dtr * den * lc * ddt; dtr *= exp(-den * ddt * 1.3);
      }
      col = col * dtr + ds;
    }
  }

  // S2: the sling's smear, a translucent arc trailing the pouch in the whirl plane
  if (t > 3.6 && t < 7. && eWR > .1) {
    vec3 wc = eHand + vec3(0., .1, 0.);
    float den = dot(rd, eWN);
    if (abs(den) > 1e-3) {
      float s = dot(wc - ro, eWN) / den;
      if (s > 0. && (th < 0. || s < th)) {
        vec3 x = ro + rd * s - wc;
        float rr = length(x);
        float a = atan(dot(x, e2), dot(x, e1));
        float lag = mod(eWA - a, 6.2832);
        float trail = (1. - smoothstep(0., 1.7, lag)) * step(.02, lag);
        float ring = smoothstep(.07, .0, abs(rr - eWR)) * trail * .85 + smoothstep(eWR, .0, rr) * trail * .18 * step(rr, eWR);
        col = mix(col, vec3(.12, .07, .05) + vec3(1.6, 1., .5) * smoothstep(.02, .0, abs(rr - eWR - .025)) * trail, clamp(ring, 0., .8));
      }
    }
  }
  // S3: the stone in flight, a dark pebble with a hot edge and a short streak
  if (uV0.z > .5) {
    vec2 st = uV0.xy, dir = vec2(cos(uV0.w), sin(uV0.w));
    vec2 dpp = p - st;
    float al = dot(dpp, dir), pr = dot(dpp, vec2(-dir.y, dir.x));
    float streak = smoothstep(.006, .0, abs(pr)) * smoothstep(-.12, 0., al) * step(al, 0.);
    col += vec3(1.6, 1.1, .6) * streak * .35;
    float sr = length(dpp);
    vec3 sc = vec3(.05, .04, .04) + vec3(2.6, 1.8, 1.) * smoothstep(.0, .013 * max(1., uV0.z), dot(dpp, normalize(vec2(-.4, .3))));
    float srr = .013 * max(1., uV0.z);
    col = mix(col, sc, smoothstep(srr, srr * .77, sr));
    if (sr < srr) gDepth = 1.5;
  }
  // the hit: a hard star at the brow
  float fl2 = uV1.y;
  if (fl2 > .001 && t < 8.95) {
    vec2 fd = p - EFS; float fr = length(fd);
    float star = exp(-abs(fd.x) / .005) * exp(-abs(fd.y) / .12) + exp(-abs(fd.y) / .005) * exp(-abs(fd.x) / .12);
    col += (vec3(4., 3.4, 2.6) * exp(-fr / .02) + vec3(1.6, 1., .5) * exp(-fr / .15) * .6 + vec3(2., 1.6, 1.1) * star * .7) * fl2;
  }
  return col;
}

vec3 scene(vec2 p){
  float t = uT;
  vec3 col = vec3(0.);
  if (t < 13.6) col = eValley(p, t) * (1. - smoothstep(12.4, 13.6, t));
  if (t > 13.8) {
    float breath = .5 + .5 * sin((t - 14.) * 1.3);
    float on = smoothstep(14., 15.6, t);
    float sweep = t > 15. && t < 19.5 ? mix(-.9, .9, (t - 15.) / 4.5) : -9.;
    gDepth = 50.;
    col += ampScene(p, t, 0., 3.2, sweep, .8 + .2 * breath, .76, -9., 0., .35, on, 0.);
  }
  return max(col, 0.);
}
`;
