// Painted scene: prologue. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// A cloisonné "&" (the site's Crimson Text italic ampersand from the mask: gilt cloison walls and chamfers,
// violet enamel over an engine-turned ground) hangs in a black room. One window, off frame upper right,
// throws a hard-edged shaft through layered smoke; the & cuts its shadow streaks through the shaft.
// A warm softbox and a cold rim strip are what the gilt reflects.
//  0-3.5    the room comes up out of black: the shaft first, then the softbox finds the gilt
//  4-8.5    a strip light sweeps across the bevels; slow push and orbit
//  9.6-13.6 it burns: a ragged char front climbs from the bottom edge, the gilt tempers and the enamel
//           blisters ahead of it, a thin incandescent line, the burnt skin lifts and rolls back over itself
//           showing its copper underside, crumbles to grey ash; embers and flakes lift (scenes.ts)
// Choreography (camera, burn front) lives in AMP in ../paintSpec.ts and reaches here through uV0/uV1.

// Shared with epilogue.ts so the two scenes bookend: ampScene(..., wall = 0) is the epilogue's &,
// which rises with the low sun on navy and settles. With yaw 0 and D = 3.2 the glyph projects exactly onto AMP_RECT.
export const AMP3D = /* glsl */ `
#define AW 2.
#define AT .1
const vec2 AC0 = vec2(0., .02);
const vec3 ALB = vec3(.7926, .5284, .3040);    // the window, high on the right and a little behind (toward the light)
const vec3 ALK = vec3(-.4706, .5752, -.6690);  // key softbox, front upper left
const vec3 ALR = vec3(.8321, .1387, .5369);    // cold rim strip, behind right
const vec3 ASUN = vec3(-.8137, .2034, -.5442); // epilogue: the low sun, front left
const vec2 ABN = vec2(.4472, -.8944);          // the burn climbs from the bottom: this points at the burnt side
const vec3 AGOLD = vec3(1., .72, .34);
float aFp = 9.;     // burn front along ABN (world); 9 = nothing burns
float aMode = 1.;   // 1 prologue room, 0 epilogue sun
float aT = 0.;

// ── the glyph ──
float aD2(vec2 s){ return (.5 - mask(s, 1.)) * .01 + (.5 - mask(s, 4.)) * .03; }
// front-face height: outer chamfer, gilt rim, a step down into the enamel field, the enamel pillowed
float aFront(vec2 s){
  float k2 = mask(s, 2.), k35 = mask(s, 3.5), k5 = mask(s, 4.5);
  return AT * (.42 + .4 * smoothstep(.5, .97, k2) + .18 * smoothstep(.6, .9, k35)
    - .17 * smoothstep(.72, .76, k5) + .3 * smoothstep(.72, 1., mask(s, 6.)) * smoothstep(.74, .8, k5));
}
float aSlab(vec3 q){
  vec2 s = q.xy / AW + AC0;
  float d2 = aD2(s);
  if (d2 > .002) return max(d2, max(-q.z - AT, q.z - AT * .3));
  return max(d2, max(-q.z - aFront(s), q.z - AT * .3));
}
// signed distance past the burn front (world, + = burnt)
float aW(vec2 x){
  float b = dot(x, vec2(-ABN.y, ABN.x));
  float jag = .12 * (fbm3(vec2(b * 3., 3.1)) - .44) + .03 * (noise(vec2(b * 16., 7.3)) - .5) + .045 * (fbm3(x * 8. + 1.3) - .44);
  return dot(x, ABN) - aFp - jag;
}
// how much burnt skin is still on the roll; it crumbles away at the very end
float aCurlL(vec2 x){
  float b = dot(x, vec2(-ABN.y, ABN.x));
  return (.11 + .05 * noise(vec2(b * 4., 1.))) * clamp((aFp + .8) / .25, 0., 1.);
}
#define AR .048
#define AHT .006
// the roll: burnt skin lifts toward the camera and rolls back over itself about the front line.
// x = (along ABN past the front, toward camera above the skin's mid plane)
vec4 aRoll(vec3 q){   // xy: unrolled world xy, z: sheet distance, w: arc length
  float w = aW(q.xy);
  float L = aCurlL(q.xy);
  vec2 rel = vec2(w, -q.z - AT * .82 - AR);
  float th = atan(rel.x, -rel.y);
  float thm = L / AR;
  if (th < 0. || L < .002) return vec4(q.xy, 1., -1.);
  if (th <= thm) {
    float sg = AR * th;
    return vec4(q.xy + ABN * (sg - w), abs(length(rel) - AR) - AHT, sg);
  }
  vec2 e = AR * vec2(sin(thm), -cos(thm));
  return vec4(q.xy + ABN * (L - w), length(rel - e) - AHT, L);
}
float aSDF(vec3 q){
  float d = aSlab(q);
  if (aFp > 5.) return d;
  d = max(d, aW(q.xy) * .8);
  if (abs(q.x) < .75 && abs(q.y) < .75) {
    vec4 r = aRoll(q);
    if (r.w >= 0.) d = min(d, max(r.z, aD2(r.xy / AW + AC0)));
  }
  return d;
}
vec3 aNormal(vec3 q){
  const vec2 k = vec2(1., -1.); const float e = .0018;
  return normalize(k.xyy * aSDF(q + k.xyy * e) + k.yyx * aSDF(q + k.yyx * e) + k.yxy * aSDF(q + k.yxy * e) + k.xxx * aSDF(q + k.xxx * e));
}
float aVor(vec2 x){
  vec2 n = floor(x), f = fract(x);
  float d1 = 8., d2 = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j); vec2 r = g + h22(n + g) - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}

// ── what the gilt and the glaze reflect ──
vec3 aEnv(vec3 r, float sweep, float key){
  vec3 c;
  if (aMode > .5) {
    c = vec3(.003, .003, .008) + vec3(.028, .02, .014) * smoothstep(-.1, -.8, r.y) * key;   // warm floor bounce
    c += vec3(.3, .25, .19) * smoothstep(.75, .97, -r.z) * smoothstep(-.5, .4, r.x - r.y * .3) * key;   // a big dim card beside the camera
    float k = dot(r, ALK);
    if (k > 0.) {   // the softbox: a hard-edged warm rectangle, hotter at one end
      vec3 u = normalize(vec3(ALK.z, 0., -ALK.x)), v = cross(ALK, u);
      vec2 pr = vec2(dot(r, u), dot(r, v)) / k;
      float box = smoothstep(.42, .39, abs(pr.x)) * smoothstep(.27, .24, abs(pr.y));
      c += vec3(2.3, 1.95, 1.5) * box * (.7 + .3 * pr.y / .27) * key;
      c += vec3(.12, .1, .075) * exp(-dot(pr, pr) * 1.5) * key;
    }
    k = dot(r, ALR);
    if (k > 0.) {   // the rim strip: tall, narrow, cold
      vec3 u = normalize(vec3(ALR.z, 0., -ALR.x));
      vec2 pr = vec2(dot(r, u), r.y) / k;
      c += vec3(.9, 1., 2.) * 1.5 * smoothstep(.07, .05, abs(pr.x)) * smoothstep(1.3, 1., abs(pr.y));
    }
    c += vec3(1., .92, 1.5) * pow(max(dot(r, ALB), 0.), 300.) * 8.;   // the window itself
    if (sweep > -5.) c += vec3(2.4, 2.1, 1.7) * smoothstep(.07, .03, abs(r.x / max(-r.z, .2) - sweep)) * smoothstep(-.6, .2, r.y);
  } else {
    // epilogue: navy sky, a dawn-gold horizon toward the low sun, the sun itself
    float sa = max(dot(r, ASUN), 0.);
    c = mix(vec3(.05, .035, .03), vec3(.008, .01, .03), smoothstep(-.1, .5, r.y));
    c += vec3(1.3, .7, .3) * pow(sa, 6.) * .9 + vec3(.5, .25, .1) * exp(-abs(r.y - .1) * 7.) * (.4 + .6 * sa);
    c += vec3(7., 4.8, 2.4) * smoothstep(.993, .997, sa);
    c += vec3(.25, .3, .6) * smoothstep(.3, .9, r.y) * .3;
    if (sweep > -5.) c += vec3(2.6, 1.8, .9) * smoothstep(.16, .05, abs(r.x / max(-r.z, .2) - sweep)) * smoothstep(-.4, .3, r.y);
  }
  return c;
}

// ── light through the room ──
float aBeam(vec3 x){   // the window's shaft: a hard-edged aperture with a mullion cross, projected along ALB
  vec2 X = x.xy - ALB.xy / ALB.z * x.z - vec2(.1, .02);
  float ap = smoothstep(.015, 0., max(abs(X.x) - .2, abs(X.y) - .42));
  float mul = smoothstep(.012, .02, abs(X.y + .1));
  return ap * mul;
}
float aOcc(vec3 x){    // the glyph's shadow in the shaft (points in front of it)
  if (x.z > 0.) return 0.;
  vec2 X = x.xy - ALB.xy / ALB.z * x.z;
  float o = mask(X / AW + AC0, 2.);
  if (aFp < 5.) o *= step(aW(X), 0.);
  return o;
}
float aWisp(vec2 x, float sd, float t){
  vec2 q = x * vec2(1.3, 1.9) + sd + vec2(t * .04, -t * .025);
  vec2 wq = vec2(fbm3(q * .6 + t * .015), fbm3(q * .6 + 5.2 - t * .015));
  float f = fbm3(q + wq * 2.2);
  float ridge = 1. - abs(f * 2. - .9);
  return smoothstep(.86, .91, ridge) * .7;
}

// Render the glyph scene. Signature kept for epilogue.ts:
// yaw, D camera; sweep strip light (-9 none); key level; rp unused (kept); bp burn front (-9 none, else AMP front);
// act burning amount; smoke density; light overall; wall: 1 = prologue room, 0 = epilogue (rises with the sun).
vec3 ampScene(vec2 p, float t, float yaw, float D, float sweep, float key, float rp, float bp, float act, float smoke, float light, float wall){
  aMode = wall > .5 ? 1. : 0.;
  aFp = bp > -5. ? bp : 9.;
  aT = t;
  float tq = floor(t * 12.) / 12.;
  vec2 uv = p - AC0;
  vec3 ro = vec3(sin(yaw) * D, .22 * sin(yaw * .7), -cos(yaw) * D);
  vec3 fw = normalize(-ro), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
  vec3 rd = normalize(uv.x * rt + uv.y * up + 1.6 * fw);

  // epilogue: the & rises out of the sun's glare and settles, its face tilting down through the sun's reflection
  float rise = 0., pitch = 0.;
  if (aMode < .5) {
    float u = clamp((t - 13.9) / 2.6, 0., 1.);
    float e = 1. - pow(1. - u, 3.);
    rise = -.32 * (1. - e) + .018 * sin(u * 3.1416) * (1. - u);
    pitch = .55 * (1. - e) * (1. - e) - .04 * sin(u * 3.1416);
  }
  float cp = cos(pitch), sp = sin(pitch);
  mat3 Ro = mat3(1., 0., 0., 0., cp, sp, 0., -sp, cp);   // object -> world
  vec3 roO = transpose(Ro) * (ro - vec3(0., rise, 0.)), rdO = transpose(Ro) * rd;

  // heat shimmer above the front, on twos
  if (aFp < 5. && act > .01) {
    float tz = -roO.z / rdO.z;
    vec2 x0 = roO.xy + rdO.xy * tz;
    float w0 = aW(x0);
    float sh = act * smoothstep(-.45, -.02, w0) * smoothstep(.05, -.02, w0);
    rdO.xy += (vec2(noise(x0 * 22. + vec2(0., -tq * 6.)), noise(x0 * 22. + vec2(7.1, -tq * 6.))) - .5) * .006 * sh;
    rdO = normalize(rdO);
  }

  // the room: near-black, a little lift in the shaft's direction
  vec3 col;
  if (aMode > .5) {
    col = vec3(.006, .006, .013) * (.7 + .6 * fbm3(vec2(p.x * 1.5, p.y * 9.)));
    col += vec3(.05, .045, .1) * pow(max(dot(rd, ALB), 0.), 8.) * .6;
  } else {
    float rr = length(uv * vec2(.8, 1.));
    col = mix(vec3(.05, .055, .1), vec3(.02, .024, .045), smoothstep(.05, .8, rr));   // site navy
    col += vec3(.22, .11, .04) * pow(max(dot(rd, ASUN) * .5 + .5, 0.), 6.) * .5;
    col *= .8 + .4 * fbm3(vec2(p.x * 2.2, p.y * 12.));
  }
  col *= light;

  // far smoke layers (behind the glyph)
  float ph = .22 + .9 * pow(max(dot(rd, ALB), 0.), 4.);
  vec3 beamC = vec3(.55, .52, .9);
  for (int l = 0; l < 2; l++) {
    if (aMode > .5) break;   // the room's haze is the shaft itself
    float zl = l == 0 ? 1.5 : .45;
    if (rd.z <= 0.) break;
    float tl = (zl - ro.z) / rd.z;
    vec3 x = ro + rd * tl;
    float den = aWisp(x.xy, float(l) * 7.3, t) * smoke;
    vec3 Li = aMode > .5 ? beamC * aBeam(x) * ph * 1.4 + vec3(.01, .01, .02) : vec3(.5, .28, .12) * (.3 + .7 * pow(max(dot(rd, ASUN) * .5 + .5, 0.), 3.)) * .25;
    col = mix(col, Li * light, den * .6);
  }

  // march the glyph inside its bounding box (object space)
  vec3 bmin = vec3(-.68, -.68, -.3), bmax = vec3(.68, .68, .04);
  vec3 ird = 1. / rdO;
  vec3 t0 = (bmin - roO) * ird, t1 = (bmax - roO) * ird;
  vec3 tmn = min(t0, t1), tmx = max(t0, t1);
  float tn = max(max(tmn.x, tmn.y), tmn.z), tf = min(min(tmx.x, tmx.y), tmx.z);
  float th = -1.;
  if (tf > tn && tf > 0.) {
    float tt = max(tn, 0.);
    for (int i = 0; i < 100; i++) {
      float d = aSDF(roO + rdO * tt);
      if (d < .0006) { th = tt; break; }
      tt += max(d * .6, .0012);
      if (tt > tf) break;
    }
  }
  float tEnd = th > 0. ? th : D + 3.;
  if (th > 0.) {
    vec3 pos = roO + rdO * th;
    vec2 s = pos.xy / AW + AC0;
    vec3 n = aNormal(pos);
    vec3 nW = Ro * n;
    vec3 v = -rdO;
    vec3 r = Ro * reflect(rdO, n);
    float ndv = max(dot(n, v), 0.);
    float fres = pow(1. - ndv, 5.);
    float face = smoothstep(.5, .9, -n.z);
    vec3 E = aEnv(r, sweep, key);
    vec3 Lk = aMode > .5 ? ALK : ASUN;
    float dif = max(dot(nW, Lk), 0.);

    // gilt: polished, with fine wear scratches and a dark patina where the chamfer meets the ground
    vec2 sr = mat2(.8, .6, -.6, .8) * s;
    float scr = smoothstep(.78, .95, noise(sr * vec2(1300., 16.))) * smoothstep(.4, .7, noise(s * 30.));
    vec3 gold = mix(AGOLD, vec3(1.), fres * .5) * E * (1. - .35 * scr);
    if (aMode < .5) gold += AGOLD * vec3(1., .85, .6) * pow(max(dot(nW, ASUN), 0.), 2.) * .9 * light;   // the low sun rakes the bevels
    gold += AGOLD * (.16 + .16 * dif + .75 * pow(max(dot(r, Lk), 0.), 3.)) * key + AGOLD * .06 * scr * key;
    if (aMode > .5) gold += mix(AGOLD, vec3(.8, .85, 1.3), .5) * pow(max(dot(r, ALB), 0.), 6.) * .8 * light;   // the window's rim
    float fr = -pos.z / AT;
    gold *= mix(.45, 1., smoothstep(.42, .6, fr));

    // enamel: a glassy skin over an engine-turned ground, seen through violet glass with parallax
    vec3 rf = refract(rdO, n, .667);
    float pl = .028 / max(rf.z, .25);
    vec2 sg = s + rf.xy / max(rf.z, .25) * .028 / AW;
    vec2 gq = sg - vec2(.03, -.04);
    float ga = atan(gq.y, gq.x), gr = length(gq);
    float gw = ga * 150. + sin(gr * 260.) * 2.4;
    float g = .5 + .5 * sin(gw);
    g = .75 + .25 * g;
    vec3 tg = normalize(vec3(-gq.y, gq.x, 0.) / max(gr, .001));
    vec3 nu = normalize(vec3(0., 0., -1.) + tg * cos(gw) * .2);
    vec3 under = vec3(1., .92, .82) * (aEnv(Ro * reflect(rf, nu), sweep, key) * .55 + (.04 + .1 * max(dot(Ro * nu, Lk), 0.)) * key) * (.55 + .45 * g);
    vec3 Tr = exp(-vec3(.6, 1., .02) * pl / .028);
    vec3 enam = (.04 + .96 * fres) * E + (1. - fres) * (under * 1.3 + vec3(.15, .1, .28) * (.2 + 1.2 * dif) * key) * Tr;
    float ena = smoothstep(.74, .755, mask(s, 4.5)) * face;
    ena *= 1. - step(.993, h21(floor(s * 130.))) * step(.5, ena);   // a few chips in the glaze
    vec3 glyphC = mix(gold, enam, ena);

    // the burn
    if (aFp < 5.) {
      float w = aW(pos.xy);
      float L = aCurlL(pos.xy);
      float wU = w, under2 = 0., ash = 0.;
      if (w > -.003) {
        vec4 rl = aRoll(pos);
        if (rl.w >= 0. && rl.z < .004) {
          wU = rl.w;
          vec2 rel = vec2(w, -pos.z - AT * .82 - AR);
          under2 = step(AR, length(rel));
          ash = smoothstep(.5, 1., rl.w / max(L, .001)) * step(.35, noise(s * 90.));
          s = rl.xy / AW + AC0;
        }
      }
      float fl = .75 + .5 * noise(s * 30. + tq * 7.3);
      float wF = wU + .012 * (fbm3(s * 60.) - .44) + .004 * (noise(s * 230.) - .5);
      vec3 charC = vec3(.013, .011, .01) + .2 * fres * E + vec3(.02, .018, .016) * dif * key;
      if (wF < 0.) {
        float heat = smoothstep(-.1, 0., wF);
        // tempering: straw, bronze, a bruised blue, then black; the glaze blisters and goes muddy
        vec3 h1 = glyphC * vec3(.9, .62, .4) * .7;
        vec3 h2 = (.35 * E + vec3(.01)) * vec3(.25, .3, .75);
        vec3 c = mix(glyphC, h1, smoothstep(.1, .4, heat));
        c = mix(c, h2, smoothstep(.45, .7, heat) * (1. - .6 * ena));
        float bl = aVor(s * 70.);
        c *= 1. - .55 * smoothstep(.12, .02, bl) * smoothstep(.35, .7, heat) * ena;
        c = mix(c, charC, smoothstep(.72, .97, heat));
        float cr = (1. - smoothstep(.0, .05, aVor(s * 26.))) * smoothstep(.8, .97, heat);
        c += vec3(1.5, .4, .07) * cr * fl * act;
        c += vec3(1., .35, .08) * exp(wF / .02) * .15 * act * fl;   // the fire's light on what it is about to take
        glyphC = c;
      } else {
        float vein = smoothstep(.6, .72, fbm3(s * 42. + 3.)) * exp(-wF / .022);
        vec3 c = charC + vec3(1.5, .38, .06) * vein * fl * act;
        if (under2 > .5) c = vec3(.3, .14, .07) * (.15 + dif * key) + .5 * fres * E * vec3(1., .7, .5) + vec3(1., .3, .06) * exp(-wF / .05) * .55 * act * fl;
        c = mix(c, vec3(.16, .155, .15) * (.25 + .9 * dif * key) + vec3(.05) * E, ash);
        glyphC = c;
      }
      // the incandescent line
      glyphC += (vec3(3.6, 2.3, 1.) * exp(-abs(wF) / .0045) + vec3(1.7, .45, .08) * exp(-abs(wF) / .016) * .8) * fl * act;
    }
    col = glyphC * light;
    gDepth = length(pos - roO);
    gHero = 1.;
  }

  // the shaft: a uniform haze inside the window's beam, the glyph's shadow streaming toward camera
  if (aMode > .5) {
    float jit = h21(p * 731.);
    float t0v = max(D - 1.8, 0.), t1v = min(tEnd, D + 1.5);
    float dt = (t1v - t0v) / 12.;
    vec3 scat = vec3(0.);
    for (int i = 0; i < 12; i++) {
      float tt = t0v + (float(i) + jit) * dt;
      vec3 x = ro + rd * tt;
      float hz = .2 + .8 * smoothstep(.3, .75, noise(vec2(dot(x.xy, vec2(.55, -.83)) * 9., x.z * 1.5 - t * .05)));
      scat += beamC * aBeam(x) * (1. - aOcc(x)) * hz * dt;
    }
    col += scat * ph * smoke * 3.2 * light;
  }

  // smoke off the burn: rising from the front, dark, its belly lit by the fire
  if (aFp < 5. && act > .01 && rd.z > 0.) {
    float tl = (-.14 - ro.z) / rd.z;
    vec3 x = ro + rd * tl;
    float hgt = (aFp - dot(x.xy, ABN)) / -ABN.y;   // height above the straight front
    vec2 src = x.xy - vec2(0., max(hgt, 0.));
    float on = mask(src / AW + AC0, 4.);
    float f = fbm3(vec2(x.x * 3.5 + sin(x.y * 4. - tq) * .4, x.y * 2.6 - tq * .9));
    float den = smoothstep(.45, .6, f) * on * smoothstep(0., .05, hgt) * exp(-max(hgt, 0.) * 2.6) * act;
    vec3 sc = vec3(.03, .028, .027) + vec3(1., .4, .1) * exp(-max(hgt, 0.) * 14.) * .18;
    col = mix(col, sc * light, clamp(den, 0., .75));
  }

  // near smoke layer, in front of the glyph
  if (aMode > .5 && rd.z > 0.) {
    float tl = (-.85 - ro.z) / rd.z;
    if (tl > 0.) {
      vec3 x = ro + rd * tl;
      float den = aWisp(x.xy * 1.2, 13.1, t) * smoke;
      vec3 Li = beamC * aBeam(x) * (1. - aOcc(x)) * ph * 1.4 + vec3(.008, .008, .016);
      col = mix(col, Li * light, den * .45);
    }
  } else if (aMode < .5) {
    // epilogue: warm dust drifting in the sun's level light
    float tl = (-.6 - ro.z) / max(rd.z, .1);
    vec3 x = ro + rd * tl;
    float den = aWisp(x.xy * .9 + vec2(-t * .05, 0.), 3.7, t) * smoke;
    col += vec3(.5, .3, .14) * den * .12 * light * smoothstep(.6, -.4, x.x);
  }

  // under glass: a faint hard-edged reflection of a window across the whole pane
  if (aMode > .5) {
    float b = p.x * .55 + p.y - .32;
    col += vec3(.018, .02, .03) * smoothstep(0., .01, b) * smoothstep(.16, .15, b) * (.6 + .4 * fbm3(p * 4.)) * light;
  }
  return col;
}
`;

export const shader = /* glsl */ `
${AMP3D}

// uV0 = (yaw, D, burn front, burning), uV1 = (light, key, sweep, smoke): see AMP in paintSpec.ts
vec3 scene(vec2 p){
  float t = uT;
  return max(ampScene(p, t, uV0.x, uV0.y, uV1.z, uV1.y, 1., uV0.z, uV0.w, uV1.w, uV1.x, 1.), 0.);
}
`;
