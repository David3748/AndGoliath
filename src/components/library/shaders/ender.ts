// Painted scene: ender. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// The Battle Room: a 24-unit zero-g cube of relief panels with glowing seams, bevelled stars,
// a frozen formation of armoured boys, and the enemy's gate, a burning square in the far wall.
//
// Shot list (scene seconds)
//  S1  0.0- 5.0  Establishing, low from the floor wall: the room towers, a star frames top-left,
//                the formation hangs as silhouettes against the gate. Slow push. Title corner dark.
//  S2  5.0- 9.0  Hero: Ender close, low and frontal, helmet and cuirass fill the right half,
//                the gate burning in his visor. Crane in.
//  S3  9.0-13.0  The roll: behind the formation, the gate high in frame; the camera rolls 180
//                degrees (lands 12.6 with the caption) so the enemy's gate is down. Motion arcs.
//  S4 13.0-22.0  The fall, over Ender's shoulder, legs first, knees tucked as a shield, dropping
//                through the formation and into the gate, then into light.
// Colour script: indigo-black room, lavender haze, cyan seams (the one accent), white gate.
// S1 cold and deep; S2 the key turns warm-lavender on Ender's plates against blue-black; S3
// desaturates into motion; S4 the values climb toward the gate's white until it swallows all.
export const shader = /* glsl */ `
const float EG_R = 12.;
const vec3 EG_G = vec3(0., 0., 12.);
const float EG_GH = 1.8;
const vec3 EG_FC = vec3(0., .5, 4.);
const vec3 EG_KEY = vec3(1.05, .97, 1.2);
const vec3 EG_CY = vec3(.25, .9, 1.05);
const vec4 EG_ST[6] = vec4[6](
  vec4(-5.5, -6.3, -5., 1.3),
  vec4(6.5, -4., 1.5, 1.5),
  vec4(4.2, 5.2, 8.5, 1.4),
  vec4(-6.5, 1.2, 6.5, 1.8),
  vec4(-2.9, -.7, -1.2, .7),
  vec4(3.8, 1.8, -8., 1.5)
);

float egSM, egM, egMS;
float egTS;
vec3 egEP; int egEMode; float egEYaw, egELean; vec4 egEPose;

float egRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float egCone(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(r1, r2, h); }

// armoured boy in a flash suit, local frame: pelvis at origin, y to the head, z the way he faces
// pose: x hip flex, y knee bend, z arm raise, w asymmetry
float egSoldier(vec3 p, vec4 ps){
  egMS = 0.;
  float sg = p.x > 0. ? 1. : -1.;
  vec3 q = vec3(abs(p.x), p.yz);
  float d = egRBox(p - vec3(0., .02, 0.), vec3(.13, .08, .09), .06);
  d = smin(d, egRBox(p - vec3(0., .2, -.005), vec3(.115, .1, .08), .06), .06);
  float ar = ps.z + .18 * sg * ps.w;
  vec3 sh = vec3(.2, .43, -.01);
  vec3 el = sh + vec3(.05, -.25 * cos(ar), .25 * sin(ar));
  vec3 hd = el + vec3(-.05, -.22 * cos(ar + 1.1), .22 * sin(ar + 1.1));
  float hf = ps.x + .12 * sg * ps.w, kb = ps.y - .1 * sg * ps.w;
  vec3 hp = vec3(.1, -.05, 0.);
  vec3 td = vec3(0., -cos(hf), sin(hf));
  vec3 kn = hp + .38 * td + vec3(.02, 0., 0.);
  vec3 sd = vec3(0., -cos(hf - kb), sin(hf - kb));
  vec3 an = kn + .37 * sd;
  vec3 fd = vec3(0., sd.z, -sd.y);
  vec3 tf = vec3(0., td.z, -td.y);
  d = smin(d, egCone(q, sh, el, .058, .048), .04);
  d = smin(d, egCone(q, el, hd, .048, .04), .02);
  d = smin(d, egCone(q, hp, kn, .078, .06), .05);
  d = smin(d, egCone(q, kn, an, .058, .044), .02);
  d = smin(d, length(q - vec3(0., .53, 0.)) - .055, .04);
  float e;
  // plates: cuirass, back plate, pauldrons, thigh and shin guards, knee cops, bracers
  e = egRBox(p - vec3(0., .37, .015), vec3(.175, .115, .105), .05);
  e = min(e, egRBox(p - vec3(0., .35, -.135), vec3(.13, .12, .04), .02));
  e = min(e, egRBox(q - vec3(.24, .465, -.005), vec3(.07, .045, .085), .035));
  e = min(e, max(egCone(q, hp + td * .07, kn - td * .05, .088, .07), -dot(q - kn, tf) - .005));
  e = min(e, max(egCone(q, kn + sd * .06, an - sd * .05, .07, .056), -dot(q - kn, fd) - .006));
  e = min(e, egRBox(q - kn - vec3(0., 0., .0) - tf * .012, vec3(.06, .055, .06), .04));
  e = min(e, egCone(q, mix(el, hd, .25), mix(el, hd, .8), .058, .05));
  if (e < d) { d = e; egMS = 1.; }
  // gloves and boots
  e = length(q - hd) - .052;
  e = min(e, egCone(q, an - sd * .02, an + fd * .12, .062, .052));
  if (e < d) { d = e; egMS = 3.; }
  // helmet shell with a crest ridge, visor bulging out of the front
  vec3 hc = p - vec3(0., .67, .02);
  hc.yz = rot(ps.w * .25) * hc.yz;
  e = length(hc * vec3(1., .94, .97)) - .15;
  e = min(e, egRBox(hc - vec3(0., .115, -.02), vec3(.016, .05, .12), .014));
  e = min(e, egRBox(hc - vec3(0., -.13, .02), vec3(.1, .03, .1), .03));
  if (e < d) { d = e; egMS = 1.; }
  e = max(length(hc - vec3(0., -.01, .045)) - .14, max(.01 - hc.z, max(hc.y - .078, -hc.y - .1)));
  if (e < d) { d = e; egMS = 2.; }
  return d;
}

vec3 egEnderQ(vec3 p){
  vec3 d = p - egEP;
  if (egEMode == 1) d = vec3(d.x, -d.z, d.y);
  d.xz = rot(egEYaw) * d.xz;
  d.yz = rot(egELean) * d.yz;
  return d;
}

// formation cell: soldier position and local point
vec3 egFormQ(vec3 p, out vec2 c){
  c = clamp(floor((p.xy - EG_FC.xy) / 2.4 + .5), vec2(-2., -1.), vec2(2., 1.));
  vec3 P = EG_FC + vec3(c * 2.4, 0.) + (vec3(h21(c + 3.1), h21(c + 7.7), h21(c + 1.3)) - .5) * vec3(.4, .4, 1.4);
  vec3 d = p - P;
  vec3 q = vec3(d.x, -d.z, d.y);
  float k = h21(c + 5.);
  q.xy = rot((k - .5) * .7 + .04 * sin(egTS * .5 + k * 6.)) * q.xy;
  q.yz = rot((h21(c + 9.) - .5) * .6) * q.yz;
  return q;
}

float egWallUV(vec3 p, out vec2 uv, out vec3 n){
  vec3 a = abs(p);
  if (a.z >= a.x && a.z >= a.y) { uv = p.xy; n = vec3(0., 0., -sign(p.z)); return EG_R - a.z; }
  if (a.x >= a.y) { uv = p.zy; n = vec3(-sign(p.x), 0., 0.); return EG_R - a.x; }
  uv = p.xz; n = vec3(0., -sign(p.y), 0.); return EG_R - a.y;
}

// egM: 0 wall, 1 star, 2 formation, 3 Ender, 4 gate frame
float egMap(vec3 p){
  vec3 a = abs(p);
  float hole = EG_GH - max(abs(p.x), abs(p.y));
  float d = min(min(EG_R - a.x, EG_R - a.y), min(EG_R + p.z, max(EG_R - p.z, hole)));
  egM = 0.;
  if (d < .2) {
    vec2 uv; vec3 n; egWallUV(p, uv, n);
    vec2 c = floor(uv * .5), f = fract(uv * .5) - .5;
    float ed = max(abs(f.x), abs(f.y));
    d += .03 * smoothstep(.46, .485, ed);
    float hb = sdBox(f - vec2(0., .3), vec2(.15, .02));
    if (h21(c) > .55) d -= .06 * (1. - smoothstep(0., .02, hb));
  }
  // gate frame
  vec2 gq = abs(p.xy);
  float ring = max(max(gq.x, gq.y) - EG_GH - .5, EG_GH - max(gq.x, gq.y));
  float fr = max(ring, abs(p.z - EG_R + .2) - .22) - .02;
  if (fr < d) { d = fr; egM = 4.; }
  for (int i = 0; i < 6; i++) {
    vec4 s = EG_ST[i];
    float ds = egRBox(p - s.xyz, vec3(s.w), s.w * .1);
    if (ds < d) { d = ds; egM = 1.; }
  }
  vec2 c;
  vec3 q = egFormQ(p, c);
  if (length(q - vec3(0., .25, .1)) - 1. < d) {
    float e = egSoldier(q, vec4(1.35, 2.05, 1.05, h21(c) - .5));
    if (e < d) { d = e; egM = 2.; egSM = egMS; }
  }
  q = egEnderQ(p);
  if (length(q - vec3(0., .25, .1)) - 1. < d) {
    float e = egSoldier(q, egEPose);
    if (e < d) { d = e; egM = 3.; egSM = egMS; }
  }
  return d;
}

vec3 egNormal(vec3 p, float e){
  vec2 k = vec2(1., -1.) * e;
  return normalize(k.xyy * egMap(p + k.xyy) + k.yyx * egMap(p + k.yyx) + k.yxy * egMap(p + k.yxy) + k.xxx * egMap(p + k.xxx));
}

float egShadow(vec3 ro, vec3 rd, float tmax){
  float res = 1., t = .05;
  for (int i = 0; i < 22; i++) {
    float h = egMap(ro + rd * t);
    res = min(res, 7. * h / t);
    t += clamp(h, .04, 1.6);
    if (res < .02 || t > tmax) break;
  }
  return clamp(res, 0., 1.);
}

float egVis(vec3 p){
  vec3 d = EG_G - p; float L = length(d); d /= L;
  vec3 inv = 1. / d;
  for (int i = 0; i < 6; i++) {
    vec4 s = EG_ST[i];
    vec3 t0 = (s.xyz - s.w - p) * inv, t1 = (s.xyz + s.w - p) * inv;
    vec3 tn = min(t0, t1), tf = max(t0, t1);
    float a = max(max(tn.x, tn.y), tn.z), b = min(min(tf.x, tf.y), tf.z);
    if (a < b && b > 0. && a < L) return 0.;
  }
  return 1.;
}

vec3 egSky(vec3 rd, vec2 p){
  float r = length(p);
  float rays = fbm3(vec2(atan(p.y, p.x) * 5., egTS * .3));
  return mix(vec3(2.6, 2.5, 2.8), vec3(1.7, 1.55, 2.3), smoothstep(0., .9, r)) * (.9 + .18 * rays);
}

// the room seen in the visor: analytic box, gate square burning
vec3 egEnv(vec3 h, vec3 r){
  vec3 tt = (sign(r) * EG_R - h) / r;
  float t = min(tt.x, min(tt.y, tt.z));
  vec3 q = h + r * t;
  if (tt.z <= t + .001 && r.z > 0. && max(abs(q.x), abs(q.y)) < EG_GH) return EG_KEY * 3.;
  vec2 uv; vec3 n; egWallUV(q * .999, uv, n);
  vec2 f = fract(uv * .5) - .5;
  float s = 1. - smoothstep(.44, .48, max(abs(f.x), abs(f.y)));
  float gl = exp(-length(q - EG_G) / 5.);
  return vec3(.03, .04, .09) + EG_CY * (1. - s) * .35 + EG_KEY * gl * .5;
}

vec3 scene(vec2 p){
  egTS = floor(uT * 12.) / 12.;
  vec3 ro, ta; float F = 1.15, roll = 0., fallV = 0., rollV = 0.;
  egEP = vec3(0., 0., -300.); egEMode = 0; egEYaw = 0.; egELean = 0.; egEPose = vec4(1.35, 2.05, 1., 0.);
  if (uT < 5.) {
    float e = smoothstep(-1., 6., uT);
    ro = mix(vec3(-4.4, -10.6, -10.6), vec3(-3.5, -10., -8.3), e);
    ta = vec3(.4, -1.6, 12.);
    F = 1.05;
    egEP = vec3(-1.5, -8.7, -5.1) + vec3(.1, .05, .2) * uT;
    egEYaw = 2.5 + .03 * egTS; egELean = .25;
    egEPose = vec4(.7, 1.2, .6 + .06 * sin(egTS), -.4);
  } else if (uT < 9.) {
    float e = smoothstep(4.5, 9.5, uT);
    egEP = vec3(1.5, -1., -3.);
    egEYaw = -.35 + .08 * e; egELean = -.12 + .03 * sin(egTS * .9);
    egEPose = vec4(.6 + .05 * sin(egTS * .7), 1.05, .32 + .05 * sin(egTS * .8 + 1.), .5);
    ro = egEP + mix(vec3(-.66, -.78, 1.5), vec3(-.54, -.62, 1.22), e);
    ta = egEP + vec3(-.08, .5, 0.);
    F = 1.25;
  } else if (uT < 13.) {
    float e = smoothstep(8.5, 13.5, uT);
    ro = mix(vec3(-1.8, -3.5, -4.8), vec3(-.4, -2.8, -3.), e);
    ta = vec3(.3, -4.2, 12.);
    float u = clamp((uT - 9.4) / 3.2, 0., 1.);
    roll = PI * u * u * u * (u * (u * 6. - 15.) + 10.);
    rollV = 30. * u * u * (1. - u) * (1. - u);
    F = 1.;
  } else {
    float s = (uT - 13.) / 7.4;
    float z = -5. + .6 * (uT - 13.) + 12.6 * pow(s, 2.4);
    fallV = (.6 + 12.6 * 2.4 * pow(s, 1.4) / 7.4) / 9.;
    ro = vec3(-.9 + .05 * sin(uT * .7), -1.0, z);
    egEP = ro + vec3(.85, .72, 2.);
    egEMode = 1; egEYaw = .1; egELean = -.25;
    egEPose = vec4(1.45, 2.15, .85 + .04 * sin(egTS * 2.), .3);
    ta = ro + vec3(.62, .7, 6.);
    roll = PI;
    F = 1.05;
  }
  vec2 pr = rot(roll) * p;
  vec3 fwd = normalize(ta - ro);
  vec3 rgt = normalize(cross(vec3(0., 1., 0.), fwd));
  vec3 up = cross(fwd, rgt);
  vec3 rd = normalize(rgt * pr.x + up * pr.y + fwd * F);
  float through = smoothstep(11.7, 12.6, ro.z);
  vec3 col;

  if (ro.z > EG_R + .3) {
    gDepth = 50.;
    col = egSky(rd, pr);
  } else {
    float t = .02;
    bool gate = false;
    for (int i = 0; i < 110; i++) {
      vec3 q = ro + rd * t;
      if (q.z > EG_R + .02) { gate = max(abs(q.x), abs(q.y)) < EG_GH + .05; break; }
      float d = egMap(q);
      if (d < .0007 * t + .0004) break;
      t += d * .85;
      if (t > 40.) break;
    }
    vec3 h = ro + rd * t;
    float sm = egSM;
    egMap(h); float mat = egM; if (mat > 1.5) egMap(h);
    sm = egSM;
    if (gate) {
      col = egSky(rd, pr) * 1.1;
      // the gate's iris: blades drawn back into the frame, their edges catching
      vec2 gq = abs(h.xy) / EG_GH;
      float bl = smoothstep(.035, .0, abs(gq.x - gq.y)) * smoothstep(.15, .5, max(gq.x, gq.y));
      float rg = smoothstep(.03, .0, abs(max(gq.x, gq.y) - .86));
      col = mix(col, vec3(.35, .4, .7), max(bl, rg) * .55);
      gDepth = 50.;
    } else {
      vec3 n = egNormal(h, .0008 + .0006 * t);
      vec3 Lv = EG_G - h; float Ld = length(Lv); Lv /= Ld;
      float att = 5.5 / (1. + Ld * Ld * .03);
      float sh = egShadow(h + n * .01, Lv, Ld - 1.);
      float ao = clamp(.4 + egMap(h + n * .25) * 2.4, 0., 1.) * clamp(.6 + egMap(h + n * .8) * .6, 0., 1.);
      float fres = 1. - max(dot(n, -rd), 0.);
      // world-space brush: stretched strokes on the dominant plane
      vec3 an = abs(n);
      vec2 bp = an.x > an.y && an.x > an.z ? h.yz : (an.y > an.z ? h.xz : h.xy);
      float br = fbm3(bp * vec2(2.5, 11.) + n.xy * 3.);
      float br2 = noise(bp * 7. + 3.);
      float ndl = dot(n, Lv) + (br - .5) * .35;
      float band = .62 * smoothstep(-.04, .06, ndl) + .38 * smoothstep(.45, .55, ndl);
      vec3 shadowHue = vec3(.028, .036, .07);
      vec3 alb; vec3 emit = vec3(0.);
      float rimK = .5;
      if (mat < .5) {
        vec2 uv; vec3 wn; egWallUV(h, uv, wn);
        vec2 c = floor(uv * .5), f = fract(uv * .5) - .5;
        float ed = max(abs(f.x), abs(f.y));
        float pv = h21(c + 2.);
        alb = vec3(.03, .034, .06) * (.4 + 1.2 * pv) * (.7 + .6 * br);
        float sdw = (.5 - ed) * 2.;
        float seam = 1. - smoothstep(.012, .016 + .002 * t, sdw);
        vec2 C = floor(uv * .125);
        float major = step(.5, h21(C)) * (1. - step(.08, min(abs(fract(uv.x * .125 + .5) - .5), abs(fract(uv.y * .125 + .5) - .5))));
        float gw = exp(-length(h - EG_G) / 7.);
        emit += mix(EG_CY, vec3(.75, .6, 1.1), major * .6) * (seam + .25 * exp(-sdw / .06)) * (.3 + .35 * major + .5 * gw) * (.5 + .6 * br2);
        float hb = sdBox(f - vec2(0., .3), vec2(.15, .02));
        if (h21(c) > .55 && hb < .01) { alb = vec3(.16, .17, .2); rimK = 1.; }
        float gd = max(abs(h.x), abs(h.y)) - EG_GH;
        if (wn.z < -.5) emit += EG_KEY * (exp(-max(gd, 0.) / .5) * .3 + exp(-max(gd, 0.) / 2.5) * .08);
        att *= .45;
        // grime streaks down the panels
        alb *= .8 + .4 * smoothstep(.3, .7, fbm3(vec2(uv.x * 3., uv.y * .4)));
        vec2 m4 = abs(fract(uv * .125) - .5) * 8.;
        float beam = step(3.82, max(m4.x, m4.y));
        alb = mix(alb, vec3(.012, .014, .025), beam);
        vec2 lq = fract(uv * .5 + .5) - .5;
        emit += mix(EG_CY, vec3(1.), .4) * beam * (1. - smoothstep(.02, .035, length(lq) * 2.)) * (.6 + 1.2 * gw);
      } else if (mat < 1.5) {
        alb = vec3(.07, .075, .11) * (.75 + .5 * br);
        vec3 lp = h; float s = 1.;
        for (int i = 0; i < 6; i++) { vec4 st = EG_ST[i]; vec3 dd = abs(h - st.xyz) - st.w; if (max(dd.x, max(dd.y, dd.z)) < .05) { lp = (h - st.xyz) / st.w; s = st.w; } }
        vec3 al = abs(lp);
        float ed = 1. - smoothstep(.82, .9, max(min(al.x, al.y), max(min(al.x, al.z), min(al.y, al.z))));
        float edge = 1. - max(max(an.x, an.y), an.z);
        float wear = smoothstep(.02, .2, edge) * (.5 + .8 * br2);
        alb = mix(alb, vec3(.42, .45, .52), wear * .6);
        // a cross seam on each face glowing cyan
        vec3 cs = smoothstep(.035, .0, abs(lp));
        float cross_ = max(max(cs.x * (1. - an.x), cs.y * (1. - an.y)), cs.z * (1. - an.z));
        emit += EG_CY * cross_ * .7 + EG_CY * (1. - ed) * .25;
        rimK = 1.2;
      } else if (mat < 4.5 && mat > 3.5) {
        alb = vec3(.25, .25, .3);
        float gd = EG_GH - max(abs(h.x), abs(h.y));
        emit += EG_KEY * 2.2 * exp(-max(-gd, 0.) * 6.) + EG_CY * .3 * step(abs(h.z - EG_R + .42), .05);
      } else {
        // flash suits: charcoal undersuit, pale worn plates, visor
        if (sm < .5) alb = vec3(.035, .04, .06) * (.8 + .4 * br);
        else if (sm < 1.5) alb = mix(vec3(.32, .34, .4), vec3(.55, .56, .62), br) * (.85 + .3 * br2);
        else if (sm < 2.5) alb = vec3(.01, .012, .02);
        else alb = vec3(.06, .06, .075);
        rimK = 1.6;
        emit += alb * vec3(.16, .17, .24) * ao * (.6 + .4 * br);
        // cyan piping where plates meet the suit
        if (sm < .5) emit += EG_CY * .5 * smoothstep(.7, .95, br2) * smoothstep(.3, .0, abs(fract(h.x * 9. + h.y * 3.) - .5));
      }
      col = alb * (EG_KEY * band * sh * att + shadowHue * (1. + 1.5 * ao) * ao);
      col += alb * vec3(.15, .2, .45) * max(-n.z, 0.) * .4 * ao;
      // hard cyan rim from the seam-lit room
      float rim = smoothstep(.62, .72, fres + (br - .5) * .15) * (1. - band * .6);
      col += EG_CY * rim * rimK * .35 * ao;
      // warm rim where the gate is behind the object
      float isS = step(1.5, mat) * step(mat, 3.5);
      col += EG_KEY * smoothstep(.6, .68, fres + (br - .5) * .1) * pow(max(dot(rd, Lv), 0.), 2.) * att * mix(.25 * sh, .7, isS);
      if (mat > 1.5 && mat < 3.5 && sm > 1.5 && sm < 2.5) {
        vec3 rr = reflect(rd, n);
        col = alb + egEnv(h, rr) * (.25 + .75 * pow(fres, 2.)) * .9;
      }
      if (mat > 1.5 && mat < 2.5 && sm > 1.5 && sm < 2.5) emit += EG_CY * .5;
      col += emit;
      float fogK = 1. - exp(-t * .075);
      vec3 fogC = vec3(.045, .052, .12) + EG_KEY * .1 * pow(max(dot(rd, normalize(EG_G - ro)), 0.), 6.);
      col = mix(col, fogC, fogK);
      gDepth = t * dot(rd, fwd);
      if (mat > 2.5 && mat < 3.5) gHero = step(egSoldier(egEnderQ(h), egEPose), .02);
    }

    // light pouring from the gate, cut by the stars
    float tEnd = min(t, 30.);
    float dt = tEnd / 10.;
    float tt = dt * h21(p * 317. + egTS);
    float acc = 0.;
    for (int i = 0; i < 10; i++) {
      vec3 q = ro + rd * tt;
      vec3 d = EG_G - q;
      float rad = EG_GH * 1.02 + max(d.z, 0.) * .11;
      float cone = smoothstep(0., .5, d.z) * smoothstep(1.1, .7, max(abs(d.x), abs(d.y)) / rad);
      cone *= .45 + .9 * smoothstep(.35, .7, fbm3(vec2(atan(d.y, d.x) * 3., d.z * .25 - egTS * .15)));
      acc += cone * egVis(q) * exp(-d.z * .09);
      tt += dt;
    }
    col += EG_KEY * acc * dt * .03 + vec3(.012, .014, .03);
  }

  // motion: arcs around the roll, streaks in the fall (hand-drawn, on twos)
  float r = length(p), a = atan(p.y, p.x);
  if (rollV > .01) {
    float arc = noise(vec2(r * 46., a * 1.2 - egTS * 3.)) ;
    col += EG_CY * smoothstep(.82, .9, arc) * smoothstep(.18, .55, r) * min(rollV, 1.) * .5;
  }
  if (fallV > .01) {
    vec2 pc = pr - vec2(-.05, -.06);
    float sr = length(pc), sa = atan(pc.y, pc.x);
    float st = noise(vec2(sa * 38., log(sr) * 1.2 - egTS * 4. * fallV));
    col += mix(EG_CY, vec3(1.), .5) * smoothstep(.84, .9, st) * smoothstep(.12, .7, sr) * min(fallV, 1.) * (.25 + .6 * through);
  }
  col = mix(col, egSky(rd, pr), through * .9);
  col = clamp(col, 0., 12.);
  if (any(isnan(col))) col = vec3(0.);
  return col;
}
`;
