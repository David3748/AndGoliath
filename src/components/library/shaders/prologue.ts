// Painted scene: prologue. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// A raymarched luminous violet-enamel "&" (the mask extruded into a pillowed slab) hangs in a smoky void,
// backlit so its shadow cuts shafts through the smoke. 2.5-8 s the enamel is laid across it,
// 5-8 s a softbox rakes it, 10-13.3 s it burns away on an ember front.

// Shared with epilogue.ts so the two scenes bookend. Palette is the site's: lavender #B39DFF,
// purple #9580FF, indigo recesses, pink #FF79C6 burn edge, navy #0F111D void.
// Camera looks +z at the glyph centred
// on the world origin; with yaw 0 and D = 3.2 the glyph projects exactly onto AMP_RECT.
export const AMP3D = /* glsl */ `
#define AW 2.
#define AT .12
const vec2 AC0 = vec2(0., .02);
const vec3 ALB = vec3(.2408, .5617, .7914);    // back light direction (toward the light)
const vec3 ALK = vec3(-.4706, .5752, -.6690);  // key light, front upper left
const vec3 AVIO = vec3(.6, .46, 1.5);      // #B39DFF after ACES
const vec3 AVIO2 = vec3(.42, .33, 1.4);    // #9580FF after ACES
const vec3 AIND = vec3(.07, .045, .2);     // #2a1f5c recesses after ACES
const vec3 APINK = vec3(1., .19, .56);     // #FF79C6
float aBurn = -9.;   // burn progress: field values below it are gone

float aBurnF(vec2 s){ return .45 * fbm3(s * 4.5 + 7.) + .08 * noise(s * 16.) + .55 * clamp(s.y * 1.25 + .45 - .2 * s.x, 0., 1.); }
float aRevF(vec2 s){ return clamp(.3 * fbm3(s * 7. + 2.) + (s.x * .55 - s.y * .85 + .38) * .78, 0., 1.); }

float aSDF(vec3 q){
  vec2 s = q.xy / AW + AC0;
  float m = mask(s, 2.), mb = mask(s, 4.5);
  float d2 = (.5 - m) * .012 + (.5 - mb) * .03;
  float front = AT * (.3 + .7 * smoothstep(.25, 1., mb));
  float d = max(d2, max(-q.z - front, q.z - AT * .25));
  if (aBurn > -5.) d = max(d, (aBurn - aBurnF(s)) * .5);
  return d;
}
vec3 aNormal(vec3 q){
  const vec2 k = vec2(1., -1.); const float e = .0025;
  return normalize(k.xyy * aSDF(q + k.xyy * e) + k.yyx * aSDF(q + k.yyx * e) + k.yxy * aSDF(q + k.yxy * e) + k.xxx * aSDF(q + k.xxx * e));
}
float aCrack(vec2 x){
  vec2 n = floor(x), f = fract(x);
  float d1 = 8., d2 = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j); vec2 r = g + h22(n + g) - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
// what the enamel reflects: a navy room, a lavender back glow, the key, and the raking softbox
vec3 aEnv(vec3 r, float sweep, float key){
  vec3 c = vec3(.006, .007, .02) * (.5 + .5 * r.y);
  c += vec3(.5, .38, 1.25) * pow(max(dot(r, ALB), 0.), 5.) * 1.2;
  c += vec3(.9, .82, 1.2) * (pow(max(dot(r, ALK), 0.), 24.) * 4.5 + pow(max(dot(r, ALK), 0.), 4.) * .5) * key;
  c += vec3(.03, .12, .2) * smoothstep(.1, -.7, r.y) * smoothstep(-.2, .6, r.x);
  if (sweep > -5.) c += vec3(2.4, 2.2, 3.4) * exp(-pow((r.x / max(-r.z, .2) - sweep) / .1, 2.)) * smoothstep(-.7, .3, r.y);
  return c;
}
float aHG(float c, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) / 12.566; }

// Render the glyph scene. rp = reveal progress, bp = burn progress (-9 none), act = burning amount,
// smoke = smoke density, light = overall light level. Writes gDepth.
vec3 ampScene(vec2 p, float t, float yaw, float D, float sweep, float key, float rp, float bp, float act, float smoke, float light, float wall){
  aBurn = bp;
  vec2 uv = p - AC0;
  vec3 ro = vec3(sin(yaw) * D, .25 * sin(yaw * .7), -cos(yaw) * D);
  vec3 fw = normalize(-ro), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
  vec3 rd = normalize(uv.x * rt + uv.y * up + 1.6 * fw);

  // void: warm umber centre, cool indigo edges, painted streaks
  float rr = length(uv * vec2(.8, 1.));
  vec3 bg = mix(vec3(.065, .07, .13), vec3(.04, .045, .08), smoothstep(.05, .8, rr));   // site navy #0F111D
  bg *= .75 + .5 * fbm3(vec2(p.x * 2.2, p.y * 14.) + t * .01);
  vec3 col = bg * light;

  // a plaster wall behind, a pool of key light on it and the glyph's soft shadow
  float tWall = 1e3;
  if (wall > 0. && rd.z > 0.) {
    float tw = (.5 - ro.z) / rd.z;
    vec3 w = ro + rd * tw;
    vec2 X = w.xy + ALK.xy * (.5 / -ALK.z);
    vec2 Xs = X / AW + AC0;
    // broad and faint: a crisp one read as a stray dark copy of the glyph
    float sh = mask(Xs, 6.5) * .55;
    if (aBurn > -5.) sh *= step(aBurn, aBurnF(Xs));
    // wall: site panel #1A1D2E
    float pool = exp(-dot((w.xy - vec2(.25, -.15)) * vec2(.7, 1.), w.xy - vec2(.25, -.15)) * .9);
    vec3 plaster = vec3(.085, .09, .15) * (.7 + .6 * fbm3(w.xy * vec2(3., 1.4) + fbm3(w.xy * 9.) * .6));
    vec3 wc = plaster * (vec3(1., .97, 1.2) * pool * (1. - .75 * sh) * key + vec3(.5, .52, .6));
    wc += APINK * act * exp(-dot(w.xy, w.xy) * 2.5) * .25 * plaster * 6.;
    col = mix(col, wc * light, wall * smoothstep(1.6, .6, length(w.xy * vec2(.75, 1.))));
    gDepth = tw; tWall = tw;
  }

  // march the slab inside its bounding box
  vec3 bmin = vec3(-.66, -.66, -.14), bmax = vec3(.66, .66, .04);
  vec3 ird = 1. / rd;
  vec3 t0 = (bmin - ro) * ird, t1 = (bmax - ro) * ird;
  vec3 tmn = min(t0, t1), tmx = max(t0, t1);
  float tn = max(max(tmn.x, tmn.y), tmn.z), tf = min(min(tmx.x, tmx.y), tmx.z);
  float th = -1.;
  if (tf > tn && tf > 0.) {
    float tt = max(tn, 0.);
    for (int i = 0; i < 90; i++) {
      float d = aSDF(ro + rd * tt);
      if (d < .0007) { th = tt; break; }
      tt += max(d * .55, .0015);
      if (tt > tf) break;
    }
  }
  float tEnd = th > 0. ? th : min(D + 2., tWall);
  vec3 glyphC = vec3(0);
  if (th > 0.) {
    vec3 pos = ro + rd * th;
    vec2 s = pos.xy / AW + AC0;
    vec3 n = aNormal(pos);
    float face = smoothstep(.45, .85, -n.z);
    // hammered surface and leaf squares
    vec2 hq = s * 26.;
    float h0 = fbm3(hq);
    vec2 gh = vec2(fbm3(hq + vec2(.3, 0.)) - h0, fbm3(hq + vec2(0., .3)) - h0) / .3;
    vec2 lp = s / .075; lp.x += .5 * floor(lp.y);
    vec2 cell = floor(lp), lf = fract(lp);
    float tint = h21(cell);
    float seam = 1. - smoothstep(0., .04, min(min(lf.x, 1. - lf.x), min(lf.y, 1. - lf.y)));
    n = normalize(n + vec3(gh * .16 + (h22(cell) - .5) * .1, 0.) * face);
    vec3 v = -rd, r = reflect(rd, n);
    float ndv = max(dot(n, v), 0.);
    float fres = pow(1. - ndv, 5.);
    vec3 alb = mix(AVIO, AVIO2, tint);
    vec3 F = mix(alb, vec3(1.), fres);
    vec3 enam = F * aEnv(r, sweep, key) * (1. - .2 * seam);
    enam += F * vec3(2.4, 2.2, 3.2) * pow(max(dot(r, ALK), 0.), 70.) * key * 1.5;
    enam += alb * max(dot(n, ALK), 0.) * .25 * key + alb * .12 * key;   // inner glow: luminous enamel
    // cracked leaf shows the red bole
    float cr = aCrack(s * 13. + fbm3(s * 5.) * 1.2);
    float crk = (1. - smoothstep(.0, .08, cr)) * smoothstep(.4, .62, noise(s * 6. + 4.)) * face;
    vec3 bole = AIND * (max(dot(n, ALK), 0.) * 1.4 * key + .4) + vec3(.15, .1, .45) * pow(max(dot(r, ALB), 0.), 4.) * .5;
    enam = mix(enam, bole * .8, crk * .85);
    float rf = aRevF(s);
    float rev = smoothstep(rf - .03, rf + .03, rp);
    glyphC = mix(bole, enam, rev);
    // laying-in front: a hot glint where new leaf meets bare bole
    glyphC += vec3(1., .85, 1.5) * exp(-abs(rf - rp) / .018) * step(rp, .76) * step(.1, rp) * face;
    // burning: ember edge, glowing char just behind it
    if (bp > -5.) {
      float be = aBurnF(s) - bp;
      float flick = .7 + .6 * noise(s * 40. + vec2(0., -t * 7.));
      float ember = exp(-max(be, 0.) / .012);
      float charZ = 1. - smoothstep(.0, .07, be);
      float vein = smoothstep(.5, .72, fbm3(s * 34. + 3.));
      glyphC = mix(glyphC, vec3(.015, .01, .03) + APINK * 1.2 * vein * charZ * flick, charZ * .9);
      glyphC += mix(APINK * 1.8, vec3(3., 2.7, 3.), ember * ember) * ember * flick * act * 1.6;
      glyphC *= mix(vec3(1.), vec3(1.5, .6, 1.1), exp(-max(be, 0.) / .05) * act);
    }
    glyphC *= light;
    col = glyphC;
    gDepth = th;
    gHero = 1.;
  }

  // volumetric smoke lit by the back light, with the glyph's shadow cut through it
  float jit = h21(p * 731. + fract(t) * 17.);
  float t0v = max(D - 1.6, 0.);
  float t1v = min(tEnd, D + 1.4);
  float dt = (t1v - t0v) / 18.;
  vec3 scat = vec3(0); float trans = 1.;
  float ph = aHG(dot(rd, ALB), .6) * 1.6 + .04;
  for (int i = 0; i < 18; i++) {
    float tt = t0v + (float(i) + jit) * dt;
    vec3 x = ro + rd * tt;
    vec2 sp = x.xy * .9 + vec2(x.z * .6, 0.);
    float den = fbm3(sp * 1.6 + vec2(t * .03, -t * .05) + fbm3(sp * .8 - t * .02) * 1.2);
    den = smoothstep(.42, .85, den) * smoke;
    // burn smoke: dark plume rising above the glyph
    float plume = act * smoothstep(-.2, .5, x.y) * exp(-x.x * x.x * 2.) * smoothstep(.35, .7, fbm3(vec2(x.x * 2.5, x.y * 1.6 - t * .5) + x.z));
    // back-light shaft: occluded where the glyph sits between the point and the light
    vec2 X = x.xy - ALB.xy / ALB.z * x.z;
    vec2 Xs = X / AW + AC0;
    float occ = x.z < 0. ? mask(Xs, 2.5) : 0.;
    if (aBurn > -5.) occ *= step(aBurn, aBurnF(Xs));
    float beam = exp(-dot(X, X) * 1.6);
    vec3 Li = vec3(.36, .32, .75) * beam * (1. - occ) * ph * light;
    Li += APINK * act * exp(-dot(x.xy, x.xy) * 5.) * .3;
    scat += trans * (den * Li + plume * Li * .15) * dt * 2.2;
    trans *= exp(-(den * .5 + plume * 3.) * dt * 2.2);
  }
  col = col * trans + scat;

  // soft lavender bloom (screen space)
  vec2 qq = abs(p - AC0) / .3;
  float win = smoothstep(1., .7, max(qq.x, qq.y));
  col += vec3(.5, .38, 1.) * (mask(p, 5.) * .12 + mask(p, 7.) * .2) * win * light * smoothstep(.2, .7, rp) * (1. - .7 * act);
  return col;
}
`;

export const shader = /* glsl */ `
${AMP3D}

vec3 scene(vec2 p){
  float t = uT;
  float light = smoothstep(.0, 4., t) * (1. - smoothstep(12.6, 14., t));
  float rp = mix(.12, .76, smoothstep(2.5, 7.6, t));
  float bp = t < 10. ? -9. : mix(.18, .8, clamp((t - 10.) / 3.3, 0., 1.));
  float act = smoothstep(10., 10.5, t) * (1. - smoothstep(13., 13.8, t));
  float sweep = t > 5. && t < 8.6 ? mix(-.9, .9, smoothstep(5., 8.2, t)) : -9.;
  float key = .35 + .65 * smoothstep(2., 6.5, t);
  float yaw = mix(-.62, -.22, smoothstep(0., 10., t)) - .06 * smoothstep(10., 14., t);
  float D = mix(3.75, 3.3, smoothstep(0., 10., t));
  float smoke = .9 + .6 * smoothstep(10., 12., t);
  return max(ampScene(p, t, yaw, D, sweep, key, rp, bp, act, smoke, light, 1.), 0.);
}
`;
