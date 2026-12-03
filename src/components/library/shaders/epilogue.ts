// Painted scene: epilogue. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// A raymarched Valley of Elah at dawn. The camera stands behind Goliath's shoulder looking down
// the valley into the low sun; David is small on the stream bank beyond. The screen anchors in
// ELAH (paintSpec.ts) are honoured exactly: the camera is a fixed pinhole with a lens shift, and
// each character is placed by unprojecting his screen anchor at a chosen depth.
// 0-3 s gentle push-in (ends on the anchor pose), sling 3-7, flight 7-8.15, fall 8.3-11,
// fade 11.5-13.5, then the prologue's violet-enamel "&" returns on navy (14-22 s).
import { AMP3D } from './prologue';

export const shader = /* glsl */ `
${AMP3D}

#define EF 1.5
#define ESH .1
#define EHC 1.6
#define EZG 7.3
#define EZD 13.2
const vec3 ESUN = vec3(.0298, .0993, .9946);
const vec3 EFALL = vec3(.9889, 0., .1483);

float eMat;            // material of the last map() hit: 0 ground, 1 Goliath, 2 spear, 3 David, 4 army
vec3 eGF, eDF;         // feet
float eGH, eDH;        // heights
vec3 eHand;            // David's sling hand, world
float eFallA;

float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float sdEll(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }

// screen anchor (scene units) at view depth z -> world point (camera at rest pose)
vec3 eUnproj(vec2 s, float z){ return vec3(0., EHC, 0.) + vec3(s.x, s.y + ESH, EF) * z / EF; }

float eXc(float z){ return .35 * sin(z * .045 + .3) + .25 * sin(z * .13); }
float eTerr(vec2 q){
  float ax = q.x - eXc(q.y);
  float side = abs(ax);
  float hill = 15. * pow(smoothstep(3., 48., side), 1.35) * (.8 + .35 * sin(q.y * .035 + sign(ax) * 2.));
  float h = hill + .55 * smoothstep(1.2, 7., side);
  h += 2.4 * (fbm3(q * .03) - .5) * smoothstep(8., 26., side) + .1 * (noise(q * .5) - .5);
  h -= .3 * exp(-ax * ax / 1.4);                             // dry streambed
  // the ground the two stand on
  vec2 dg = q - eGF.xz, dd = q - eDF.xz;
  h = mix(h, eGF.y - .02 * dot(dg, dg), exp(-dot(dg, dg) / 7.));
  h = mix(h, eDF.y, exp(-dot(dd, dd) / 5.));
  return h;
}

// world -> Goliath's local frame (feet origin, unit height, z = facing), undoing the fall
vec3 eGLocal(vec3 w){
  vec3 v = w - eGF;
  float a = dot(v.xz, EFALL.xz), b = v.y;
  vec3 c = v - EFALL * a - vec3(0., b, 0.);
  float ca = cos(eFallA), sa = sin(eFallA);
  float a2 = a * ca - b * sa, b2 = a * sa + b * ca;
  v = c + EFALL * a2 + vec3(0., b2, 0.);
  vec3 F = vec3(-.773, 0., .634), R = vec3(.634, 0., .773);
  return vec3(dot(v, R), v.y, dot(v, F)) / eGH;
}
float eGoliath(vec3 q, out float spear){
  // legs, planted wide
  float d = sdCap(q, vec3(-.085, .04, .03), vec3(-.08, .25, .03), .04);
  d = smin(d, sdCap(q, vec3(-.08, .25, .03), vec3(-.075, .47, 0.), .055), .03);
  d = min(d, smin(sdCap(q, vec3(.09, .04, -.05), vec3(.085, .25, -.03), .04), sdCap(q, vec3(.085, .25, -.03), vec3(.075, .47, 0.), .055), .03));
  d = smin(d, sdEll(q - vec3(-.085, .02, .06), vec3(.04, .025, .075)), .02);
  d = smin(d, sdEll(q - vec3(.09, .02, -.02), vec3(.04, .025, .075)), .02);
  // armoured kilt, cuirass, pauldrons
  d = smin(d, sdEll(q - vec3(0., .47, 0.), vec3(.155, .1, .12)), .04);
  d = smin(d, sdEll(q - vec3(0., .65, 0.), vec3(.165, .17, .115)), .05);
  d = smin(d, sdEll(q - vec3(0., .72, .02), vec3(.19, .085, .125)), .04);
  d = smin(d, length(q - vec3(-.19, .765, 0.)) - .068, .03);
  d = smin(d, length(q - vec3(.19, .765, 0.)) - .068, .03);
  // neck, helmet, cheek guards, crest arching front to back
  d = smin(d, sdCap(q, vec3(0., .78, 0.), vec3(0., .86, .01), .045), .03);
  d = smin(d, length(q - vec3(0., .895, .012)) - .06, .01);
  d = smin(d, sdEll(q - vec3(0., .865, .05), vec3(.055, .045, .03)), .01);
  vec3 cq = q - vec3(0., .895, .0);
  float crest = max(abs(length(cq.yz) - .09) - .035, abs(cq.x) - .011);
  crest = max(crest, -cq.y - .07 * smoothstep(.0, -.09, cq.z) + .005);
  crest = max(crest, cq.z - .05);
  d = min(d, crest);
  d = smin(d, sdCap(q, vec3(0., .95, -.07), vec3(0., .76, -.13), .016), .03);   // horsehair down the back
  // arms: right holds the spear, left hangs heavy
  d = smin(d, sdCap(q, vec3(.2, .76, 0.), vec3(.25, .61, .05), .038), .03);
  d = smin(d, sdCap(q, vec3(.25, .61, .05), vec3(.235, .53, .15), .038), .02);
  d = smin(d, sdCap(q, vec3(-.2, .76, 0.), vec3(-.25, .6, -.02), .038), .03);
  d = smin(d, sdCap(q, vec3(-.25, .6, -.02), vec3(-.24, .46, .03), .038), .02);
  d = smin(d, length(q - vec3(-.24, .45, .035)) - .035, .02);
  // the spear, a weaver's beam
  spear = sdCap(q, vec3(.235, -.06, .15), vec3(.245, 1.2, .13), .012);
  spear = min(spear, sdEll(q - vec3(.246, 1.27, .128), vec3(.026, .08, .009)));
  return d;
}
float eDavid(vec3 w){
  vec3 v = w - eDF;
  vec3 F = vec3(.773, 0., -.634), R = vec3(-.634, 0., -.773);
  vec3 q = vec3(dot(v, R), v.y, dot(v, F)) / eDH;
  vec3 hq = vec3(dot(eHand - eDF, R), eHand.y - eDF.y, dot(eHand - eDF, F)) / eDH;
  float d = length(q - vec3(0., .9, 0.)) - .075;
  d = smin(d, length(q - vec3(0., .94, -.02)) - .07, .03);
  d = smin(d, sdCap(q, vec3(0., .52, 0.), vec3(0., .8, 0.), .085), .05);
  d = smin(d, sdEll(q - vec3(0., .45, 0.), vec3(.13, .14, .1)), .05);              // tunic
  d = smin(d, sdCap(q, vec3(-.045, .36, 0.), vec3(-.07, .03, .02), .04), .03);
  d = smin(d, sdCap(q, vec3(.045, .36, 0.), vec3(.09, .03, -.04), .04), .03);
  d = smin(d, sdCap(q, vec3(-.09, .76, 0.), vec3(-.14, .47, .04), .035), .03);
  d = smin(d, sdCap(q, vec3(.08, .78, 0.), hq, .033), .03);                         // sling arm
  return d * eDH;
}
float eArmy(vec3 w, float zr, float x0, float x1, float seed){
  float dz = w.z - zr;
  if (abs(dz) > 3.) return abs(dz) - 2.;
  float ox = max(x0 - w.x, w.x - x1);
  if (ox > 1.) return ox;
  float cw = 1.15;
  float ci = floor(w.x / cw);
  float cx = (ci + .5) * cw;
  vec3 q = vec3(w.x - cx, w.y - eTerr(vec2(cx, zr)), dz - (h11(ci + seed) - .5) * 2.);
  float d = sdCap(q, vec3(0., .2, 0.), vec3(0., 1.45, 0.), .33);
  if (h11(ci * 1.3 + seed) > .35) d = min(d, sdCap(q, vec3(.3, .7, 0.), vec3(.38, 3.6, 0.), .11));
  return d;
}

float eMap(vec3 w){
  float d = (w.y - eTerr(w.xz)) * .55;
  eMat = 0.;
  vec3 q = eGLocal(w);
  float bg = length(q - vec3(0., .55, 0.));
  if (bg < 1.) {
    float sp;
    float g = eGoliath(q, sp) * eGH;
    sp *= eGH;
    if (g < d) { d = g; eMat = 1.; }
    if (sp < d) { d = sp; eMat = 2.; }
  } else d = min(d, (bg - .9) * eGH);
  float bd = length(w - eDF - vec3(0., .8, 0.));
  if (bd < 1.6) {
    float dv = eDavid(w);
    if (dv < d) { d = dv; eMat = 3.; }
  } else d = min(d, bd - 1.4);
  float a = min(eArmy(w, 72., -42., -11., 3.), eArmy(w, 88., 12., 50., 9.));
  if (a < d) { d = a; eMat = 4.; }
  return d;
}
vec3 eNormal(vec3 w, float t){
  float e = .0015 * t + .002;
  const vec2 k = vec2(1., -1.);
  return normalize(k.xyy * eMap(w + k.xyy * e) + k.yyx * eMap(w + k.yyx * e) + k.yxy * eMap(w + k.yxy * e) + k.xxx * eMap(w + k.xxx * e));
}
float eShadow(vec3 ro, vec3 rd){
  float res = 1., t = .05;
  for (int i = 0; i < 22; i++) {
    float h = eMap(ro + rd * t);
    res = min(res, 10. * h / t);
    t += clamp(h, .05, 3.);
    if (res < .001 || t > 40.) break;
  }
  return clamp(res, 0., 1.);
}
float eAO(vec3 w, vec3 n){
  float o = 0., s = 1.;
  for (int i = 1; i <= 5; i++) {
    float h = .06 + .25 * float(i);
    o += (h - eMap(w + n * h)) * s; s *= .7;
  }
  return clamp(1. - .5 * o, 0., 1.);
}
vec3 eSky(vec3 rd, float t){
  float y = rd.y;
  vec3 c = mix(vec3(1.25, .78, .38), vec3(.9, .6, .42), smoothstep(-.02, .08, y));
  c = mix(c, vec3(.22, .34, .55), smoothstep(.05, .22, y));
  c = mix(c, vec3(.05, .055, .2), smoothstep(.18, .5, y));
  float sd = max(dot(rd, ESUN), 0.);
  c += vec3(1.5, .9, .4) * pow(sd, 16.) * .7 + vec3(2., 1.5, .9) * pow(sd, 120.) + vec3(6., 5., 3.6) * smoothstep(.99965, .99985, sd);
  // painted cloud bands, silver-lined toward the sun
  if (y > 0.) {
    vec2 cu = rd.xz / (y + .06) * vec2(.9, .45) + vec2(t * .01, 0.);
    vec2 wq = vec2(fbm3(cu * .5), fbm3(cu * .5 + 7.));
    float cl = fbm(cu * .9 + wq * 1.4);
    float cl2 = fbm3(cu * .9 + wq * 1.4 + ESUN.xz * .3 - vec2(0., .25));
    float cm = smoothstep(.58, .78, cl) * smoothstep(.02, .07, y) * (1. - smoothstep(.3, .5, y));
    float lit = clamp((cl - cl2) * 3. + .3, 0., 1.);
    vec3 cc = mix(vec3(.13, .11, .3), vec3(1.8, 1.0, .5) * (.4 + 1.6 * pow(sd, 6.)), lit);
    c = mix(c, cc, cm * .8);
  }
  return c;
}

vec3 eValley(vec2 p, float t){
  float sx = uV1.z > 0. ? uV1.z : 1.;
  eFallA = uV1.x * 1.45;
  eGF = eUnproj(vec2(.48 * sx, -.3), EZG); eGH = .66 * EZG / EF;
  eDF = eUnproj(vec2(-.55 * sx, -.3), EZD); eDH = .17 * EZD / EF;
  vec2 handS = vec2(-.55 * sx + .035, -.3 + .17 * .98);
  float follow = smoothstep(7., 7.35, t);
  vec2 hs = mix(handS, handS + vec2(.05, -.06), follow);
  if (t < 3.) hs = mix(vec2(-.55 * sx + .03, -.3 + .08), handS, smoothstep(2.2, 3., t));
  eHand = eUnproj(hs, EZD - .3);

  // camera: a short push-in that lands on the anchor pose at 3 s
  float push = 1. - smoothstep(0., 3., t);
  vec3 ro = vec3(.4 * push, EHC + .15 * push, -3.2 * push * push);
  vec3 rd = normalize(vec3(p.x, p.y + ESH, EF));

  float tt = .1, th = -1.;
  for (int i = 0; i < 88; i++) {
    vec3 w = ro + rd * tt;
    float d = eMap(w);
    if (abs(d) < .0012 * tt) { th = tt; break; }
    tt += d;
    if (tt > 260. || (w.y > 24. && rd.y > 0.)) break;
  }
  vec3 col;
  vec3 skyC = eSky(rd, t);
  float sunAmt = max(dot(rd, ESUN), 0.);
  vec3 fogC = mix(vec3(.3, .31, .56), vec3(1.25, .8, .45), pow(sunAmt, 9.));
  if (th < 0.) {
    col = skyC;
    gDepth = 50.;
  } else {
    vec3 w = ro + rd * th;
    float m = eMat;
    vec3 n = eNormal(w, th);
    vec3 sunC = vec3(2.4, 1.7, 1.05) * 1.6;
    float sh = eShadow(w + n * .02, ESUN);
    float ao = eAO(w, n);
    float dif = clamp(dot(n, ESUN), 0., 1.);
    float sky = clamp(.5 + .5 * n.y, 0., 1.);
    float bnc = clamp(.5 - .5 * n.y, 0., 1.) * clamp(dot(n, normalize(vec3(-ESUN.x, 0., -ESUN.z))) * .5 + .5, 0., 1.);
    float fres = pow(clamp(1. + dot(n, rd), 0., 1.), 3.);
    vec3 alb;
    float spec = 0.;
    if (m < .5) {
      // dry grass and ochre earth, rockier on steep ground, pale stones in the streambed
      float ax = w.x - eXc(w.z);
      float g = fbm3(w.xz * vec2(.6, .3));
      alb = mix(vec3(.36, .24, .12), vec3(.62, .45, .22), g);
      alb = mix(alb, vec3(.3, .3, .16), smoothstep(.55, .75, fbm3(w.xz * .08 + 3.)) * .6);
      alb = mix(alb, vec3(.28, .25, .22), smoothstep(.75, .55, n.y));
      float bed = exp(-ax * ax / 1.2);
      alb = mix(alb, vec3(.62, .57, .5) * (.75 + .5 * noise(w.xz * 6.)), bed * .85);
      alb *= .75 + .5 * noise(w.xz * vec2(3., 1.2));
      alb += vec3(.25, .17, .06) * smoothstep(.62, .8, noise(w.xz * vec2(9., 2.5))) * (1. - bed);
    } else if (m < 1.5) {
      // bronze scale armour: dark, cool in shadow, hot where the sun grazes it
      vec3 q = eGLocal(w);
      float row = fract(q.y / .018 + .15 * sin(atan(q.x, q.z) * 14.));
      float scale = smoothstep(.0, .5, row) * (1. - smoothstep(.85, 1., row));
      float onArm = step(.38, q.y) * step(q.y, .8);
      alb = mix(vec3(.07, .06, .06), mix(vec3(.13, .09, .06), vec3(.24, .15, .08), row), onArm);
      n = normalize(n + onArm * .18 * vec3(0., row - .5, 0.));
      spec = .5 + .9 * onArm * scale;
      n = normalize(n + .15 * vec3(noise(q.xy * 60.) - .5, 0., noise(q.zy * 60.) - .5));
    } else if (m < 2.5) {
      alb = vec3(.16, .11, .07); spec = 1.2;
    } else if (m < 3.5) {
      vec3 v = w - eDF;
      alb = mix(vec3(.38, .25, .16), vec3(.62, .55, .42), step(.36, v.y / eDH) * step(v.y / eDH, .62));
      alb = mix(alb, vec3(.12, .07, .05), step(.86, v.y / eDH));
    } else {
      alb = vec3(.1, .09, .1);
    }
    // cloud shadow: the foreground lies in shade, a pool of dawn light falls on the valley around David
    float cloudSh = smoothstep(9., 12., w.z) * (.35 + .65 * smoothstep(.38, .55, fbm3(w.xz * .03 + vec2(t * .03, 0.))));
    cloudSh = max(cloudSh, exp(-dot(w.xz - eDF.xz, w.xz - eDF.xz) / 30.));
    col = alb * sunC * dif * sh * cloudSh;
    col += alb * vec3(.16, .17, .46) * sky * ao * .6;
    col += alb * vec3(.5, .32, .16) * bnc * ao * .2;
    // rim: the dawn wraps the silhouettes from behind
    float back = smoothstep(.2, .9, dot(rd, ESUN));
    col += (m > .5 ? 1. : 0.) * vec3(2.6, 1.8, 1.) * fres * clamp(dot(n, ESUN) + .4, 0., 1.) * (.25 + .75 * sh) * (.3 + back);
    vec3 r = reflect(rd, n);
    col += spec * vec3(2.4, 1.7, 1.) * pow(clamp(dot(r, ESUN), 0., 1.), 24.) * sh;
    col += spec * vec3(.12, .17, .26) * smoothstep(-.1, .6, r.y) * .3 * ao;
    // aerial perspective: blue haze, warm toward the sun
    float fa = 1. - exp(-th * .007);
    col = mix(col, fogC, fa);
    gDepth = th * rd.z;
  }

  // volumetric dawn: shafts cut by Goliath, dust kicked up where he lands
  float jit = h21(p * 513. + fract(t) * 11.);
  float tEnd = th > 0. ? min(th, 45.) : 45.;
  float dt = tEnd / 10.;
  vec3 scat = vec3(0.); float trans = 1.;
  float ph = .08 + 2. * pow(sunAmt, 10.);
  float land = smoothstep(10.4, 11.2, t) * (1. - smoothstep(12.5, 14., t));
  for (int i = 0; i < 10; i++) {
    float s = (float(i) + jit) * dt;
    vec3 x = ro + rd * s;
    float den = .0012 * exp(-max(x.y - .3, 0.) * .35) * (.6 + .8 * fbm3(x.xz * .15 + vec2(t * .05, 0.)));
    float occ = 0.;
    if (x.z < eGF.z) {
      vec3 xp = x + ESUN * ((eGF.z - x.z) / ESUN.z);
      vec3 lq = eGLocal(xp);
      if (length(lq - vec3(0., .6, 0.)) < .75) {
        float sp; float g = min(eGoliath(lq, sp), sp) * eGH;
        occ = 1. - smoothstep(-.05, .25, g);
      }
    }
    vec3 Li = vec3(1.8, 1.3, .8) * ph * (1. - occ);
    scat += trans * den * Li * 1.4 * dt;
    trans *= exp(-den * dt);
  }
  col = col * trans + scat;

  // the dust cloud where Goliath lands: a short march through its bounding sphere
  if (land > 0.) {
    float k = t - 10.6;
    vec3 dc0 = eGF + EFALL * 1.1 + vec3(0., .3 + .35 * k, 0.);
    float R = 2.2 + .9 * k;
    vec3 oc = ro - dc0;
    float bb = dot(oc, rd), cc = dot(oc, oc) - R * R, disc = bb * bb - cc;
    if (disc > 0.) {
      float s0 = max(-bb - sqrt(disc), 0.), s1 = -bb + sqrt(disc);
      if (th > 0.) s1 = min(s1, th);
      float ddt = (s1 - s0) / 10.;
      vec3 dsc = vec3(0.); float dtr = 1.;
      for (int i = 0; i < 10; i++) {
        vec3 x = ro + rd * (s0 + (float(i) + jit) * ddt);
        vec3 dq = (x - dc0) / R;
        float env = smoothstep(1., .15, length(dq * vec3(1., 1.5, 1.)));
        float n = fbm3(x.xy * 1.4 + vec2(x.z * .7, -t * .5) + fbm3(x.zy * .8 + t * .2));
        float den = land * env * smoothstep(.45, .8, n) * smoothstep(eGF.y - .3, eGF.y + .2, x.y) * 3.5;
        vec3 lc = mix(vec3(.5, .4, .32), vec3(2.4, 1.6, .9), smoothstep(.35, .9, n) * (.5 + .5 * pow(sunAmt, 4.)));
        dsc += dtr * den * lc * ddt;
        dtr *= exp(-den * ddt * 1.2);
      }
      col = col * dtr + dsc;
    }
  }

  // the sling: a cord from his hand to the stone, the stone a dark pebble catching light
  if (uV0.z > .5) {
    vec2 st = uV0.xy;
    if (t < 7.) {
      vec2 pa = p - hs, ba = st - hs;
      float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
      col = mix(col, vec3(.08, .06, .05), smoothstep(.0022, .0008, length(pa - ba * hh)));
    }
    float sr = length(p - st);
    vec2 toSun = normalize(vec2(.045, .05) - st);
    vec3 stoneC = vec3(.06, .05, .05) + vec3(2.2, 1.5, .8) * smoothstep(.001, .006, dot(p - st, toSun));
    col = mix(col, stoneC, smoothstep(.0068, .0048, sr));
  } else if (t > 7.) {
    vec2 pa = p - hs, ba = vec2(.01, -.045);
    float hh = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
    col = mix(col, vec3(.08, .06, .05), smoothstep(.0022, .0008, length(pa - ba * hh)));
  }
  // impact flash at the forehead
  float fl = uV1.y;
  if (fl > .001) {
    vec2 fd = p - vec2(.48 * sx - .01, -.3 + .66 * .9);
    float fr = length(fd);
    float star = exp(-abs(fd.x) / .004) * exp(-abs(fd.y) / .07) + exp(-abs(fd.y) / .004) * exp(-abs(fd.x) / .07);
    col += (vec3(4., 3.4, 2.6) * exp(-fr / .012) + vec3(1.6, 1., .5) * exp(-fr / .1) * .7 + vec3(2., 1.6, 1.1) * star * .6) * fl;
  }
  return col;
}

vec3 scene(vec2 p){
  float t = uT;
  vec3 col = vec3(0.);
  if (t < 13.6) col = eValley(p, t) * (1. - smoothstep(11.5, 13.5, t));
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
