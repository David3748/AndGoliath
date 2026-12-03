// Painted scene: eden. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// East of Eden, raymarched. The Salinas Valley at golden hour, looking down the
// valley: the dark Santa Lucias to the west (left), the sunlit Gabilans to the east
// (right), crop rows running to the vanishing point, the river, a great valley oak,
// a fence line, and Cal and Aron facing each other across the water, their shadows
// long on the field. Dusk falls; TIMSHEL is written in the sky, and its light (a
// real light source placed where the letters hang) gilds the brothers.
//
// Shots (hard cuts on uT):
//  1  0.0-6.5   the valley from a foothill crest, sun high over the far end; crane down.
//               Colour: honey gold and dusty ochre, cool blue-violet in the Santa Lucias.
//  2  6.5-12.5  ground level in the wild oats, the valley oak a black mass against the
//               sinking sun; track left so the sun slides out from behind the trunk.
//               Colour: burnt orange backlight, near-black umber foreground, gold rims.
//  3  12.5-18   Cal and Aron in profile on either bank, long lens down the river, the sun
//               setting between them, shadows running at camera. Colour: red-gold band,
//               the river a molten stripe, figures umber-black with hot rims.
//  4  18-28     dusk behind the brothers; timshel is written over the valley and its
//               light gilds hats, shoulders, water and grain. Colour: indigo and slate,
//               one accent: the leaf gold of the word.
export const shader = /* glsl */ `
float sst(float a, float b, float x){ float u = clamp((x - a) / (b - a), 0., 1.); return u * u * (3. - 2. * u); }

const vec2 TS = vec2(0.0, 0.17);   // centre of the word on screen
float gFL = 1.5;                   // focal length (per shot)
int gShot = 1;
const float W0 = 2000.;            // valley half-width where the ranges begin (m)
const float ZEND = 26000.;         // the valley's far end closes with low hills
const vec3 CAL = vec3(-1.46, 0., 21.07);
const vec3 ARON = vec3(3.54, 0., 20.93);
const vec3 OAK = vec3(-26., 0., 70.);
const float FENCEX = 12.5;

// globals set once per pixel
vec3 gSun; float gSunI; float gWK = 1.; vec3 gRo, gFw, gRt, gUp; vec3 gTP; float gWL;

// ── noise with derivatives (for eroded terrain) ──
vec3 noised(vec2 x){
  vec2 i = floor(x), f = fract(x);
  vec2 u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
  float a = h21(i), b = h21(i + vec2(1, 0)), c = h21(i + vec2(0, 1)), d = h21(i + vec2(1, 1));
  return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y,
              du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
}

// mountain height (m); zero on the valley floor
float mtnBase(vec2 xz){
  float sl = max(-xz.x - W0, 0.), ga = max(xz.x - W0, 0.), fe = max(xz.y - ZEND, 0.);
  return 1250. * (1. - exp(-sl / 1500.)) + 1050. * (1. - exp(-ga / 1700.)) + 420. * (1. - exp(-fe / 3000.));
}
float mtn(vec2 xz, int oct){
  float base = mtnBase(xz);
  if (base < .01) return 0.;
  vec2 q = xz / 1700. + vec2(3.1, 1.7);
  float a = 0., b = .55; vec2 d = vec2(0);
  mat2 m = mat2(.8, -.6, .6, .8);
  for (int i = 0; i < 7; i++) {
    if (i >= oct) break;
    vec3 n = noised(q);
    d += n.yz;
    a += b * n.x / (1. + dot(d, d));
    b *= .5; q = m * q * 2.03;
  }
  // foothills fade in so the slopes rise out of the flat floor
  float rise = sst(0., 600., base);
  return base * (.25 + 1.25 * a) * rise;
}
// lower bound on distance to the ranges from inside the valley
float valleyBound(vec3 p){ return min(W0 - abs(p.x), ZEND - p.z); }

// ── 3D sdf helpers ──
float sdCapT(vec3 p, vec3 a, vec3 b, float ra, float rb){
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float sdBox3(vec3 p, vec3 b){ vec3 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.); }

float sdEll(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }

// A man in profile, feet at the origin, facing +x, about 1.8 m. cal = 1: Cal, dark,
// hat pulled low, long coat, hands jammed in its pockets, shoulders forward.
// cal = 0: Aron, bareheaded, shirt and braces, upright, one hand half raised.
float figure(vec3 p, float cal){
  float tq = floor(uT * 12.) / 12.;                  // cloth on twos
  p.x -= (cal > .5 ? .07 : -.015) * max(p.y - .95, 0.);   // Cal leans in, Aron stands back
  // legs in a stance: front leg forward, back leg behind, a bend at the knee
  float d = sdCapT(p, vec3(.05, .93, .08), vec3(.12, .5, .085), .088, .064);
  d = min(d, sdCapT(p, vec3(.12, .5, .085), vec3(.12, .08, .09), .062, .05));
  d = min(d, sdCapT(p, vec3(-.04, .93, -.08), vec3(-.11, .5, -.085), .088, .064));
  d = min(d, sdCapT(p, vec3(-.11, .5, -.085), vec3(-.19, .08, -.09), .062, .05));
  // boots: heel, toe, a bevelled sole
  d = min(d, sdBox3(p - vec3(.18, .05, .09), vec3(.12, .045, .048)) - .012);
  d = min(d, sdBox3(p - vec3(-.13, .05, -.09), vec3(.12, .045, .048)) - .012);
  // pelvis, chest, the shoulder yoke
  d = smin(d, sdEll(p - vec3(0., .98, 0.), vec3(.12, .14, .18)), .06);
  float chest = sdEll(p - vec3(.01, 1.3, 0.), vec3(.125, .25, .2));
  d = smin(d, chest, .07);
  d = smin(d, sdCapT(p, vec3(-.01, 1.47, -.19), vec3(-.01, 1.47, .19), .065, .065), .06);
  // neck, skull, jaw, nose, brow
  d = smin(d, sdCapT(p, vec3(0., 1.5, 0.), vec3(.03, 1.6, 0.), .055, .05), .02);
  vec3 h = p - vec3(.035, 1.7, 0.);
  float hd = sdEll(h, vec3(.1, .118, .088));
  hd = smin(hd, sdEll(h - vec3(.065, -.06, 0.), vec3(.045, .05, .055)), .03);
  hd = min(hd, sdCapT(h, vec3(.088, .02, 0.), vec3(.118, -.012, 0.), .02, .009));
  hd = smin(hd, sdEll(h - vec3(.082, .045, 0.), vec3(.02, .015, .06)), .015);
  d = min(d, hd);
  // arms: shoulder, elbow, hand
  vec3 s = vec3(p.x, p.y, abs(p.z));
  if (cal > .5) {
    // hands in the coat pockets, elbows out and back
    d = smin(d, sdCapT(s, vec3(-.01, 1.45, .2), vec3(-.07, 1.16, .24), .064, .05), .04);
    d = smin(d, sdCapT(s, vec3(-.07, 1.16, .24), vec3(.06, .93, .21), .05, .045), .03);
    // the coat: a flared skirt to the knee, its back hem working in the wind
    vec3 c = p;
    float lo = clamp((1.25 - c.y) / .75, 0., 1.);
    c.x += lo * lo * (.05 + .035 * sin(tq * 5.3 + c.y * 7. + c.z * 4.));
    float coat = sdCapT(c * vec3(1.25, 1., 1.), vec3(0., 1.4, 0.), vec3(-.03, .52, 0.), .19, .27) / 1.25;
    coat = max(coat, .5 - c.y);
    d = smin(d, coat, .04);
    // collar turned up
    d = smin(d, sdCapT(p, vec3(-.05, 1.47, 0.), vec3(-.02, 1.6, 0.), .1, .075), .03);
    // hat: a crown with a pinch and a snap brim tipped down at the front
    vec3 hb = h - vec3(-.005, .085, 0.);
    hb.y += .07 * hb.x;
    float brim = max(length(hb.xz * vec2(.92, 1.)) - .19, abs(hb.y) - .009) - .004;
    float crown = sdCapT(hb, vec3(0.), vec3(-.01, .1, 0.), .105, .088);
    crown = max(crown, -(length(hb.yz - vec2(.13, 0.)) - .035));
    d = min(d, min(brim, crown));
  } else {
    // near arm hangs easy, far arm comes forward, hand open toward his brother
    d = smin(d, sdCapT(p, vec3(-.01, 1.45, .2), vec3(.0, 1.15, .23), .06, .048), .04);
    d = smin(d, sdCapT(p, vec3(.0, 1.15, .23), vec3(.05, .9, .22), .046, .04), .02);
    d = min(d, sdEll(p - vec3(.07, .84, .22), vec3(.035, .06, .025)));
    d = smin(d, sdCapT(p, vec3(-.01, 1.45, -.2), vec3(.06, 1.17, -.24), .06, .048), .04);
    d = smin(d, sdCapT(p, vec3(.06, 1.17, -.24), vec3(.3, 1.07, -.2), .046, .04), .02);
    d = min(d, sdEll(p - vec3(.37, 1.06, -.2), vec3(.06, .025, .04)));
    // shirt blousing at the belt, a lock of hair lifting in the wind
    d = smin(d, sdEll(p - vec3(.0, 1.08, 0.), vec3(.135, .06, .19)), .03);
    vec3 hr = h - vec3(-.02, .05, 0.);
    float hair = sdEll(hr, vec3(.108, .095, .095));
    hair += .012 * sin(hr.z * 60. + hr.x * 40.) + .01 * sin(tq * 4. + hr.z * 20.) * sst(0., .08, hr.y);
    d = smin(d, hair, .02);
  }
  return d;
}
float bros(vec3 p){
  vec3 c = p - CAL, a = p - ARON; a.x = -a.x;
  float bc = length(c.xz) - .9, ba = length(a.xz) - .9;
  return min(bc > .4 ? bc : figure(c, 1.), ba > .4 ? ba : figure(a, 0.));
}

// the valley oak: a massive flared bole, five great limbs spreading low and drooping
// at their ends, and a broad crown built of leaf clumps with ragged, see-through edges
float limb(vec3 q, vec3 a, vec3 b, vec3 c, float r0, float r1, float r2){
  return min(sdCapT(q, a, b, r0, r1), sdCapT(q, b, c, r1, r2));
}
float crownEnv(vec3 q){
  vec3 f = q * vec3(1., 1.3, 1.);
  float l = length(f - vec3(-10.4, 7.6, 2.5)) - 3.;
  l = smin(l, length(f - vec3(-6.2, 10.4, .8)) - 3.6, 1.6);
  l = smin(l, length(f - vec3(-2.2, 13.6, 3.6)) - 3.8, 1.6);
  l = smin(l, length(f - vec3(2.5, 14.8, -2.5)) - 4.2, 1.6);
  l = smin(l, length(f - vec3(6.6, 11.2, -1.)) - 3.6, 1.6);
  l = smin(l, length(f - vec3(11., 7.4, -1.6)) - 2.9, 1.6);
  l = smin(l, length(f - vec3(7.2, 11.4, 4.6)) - 3.2, 1.6);
  l = smin(l, length(f - vec3(-4.2, 11.4, -3.)) - 3.4, 1.6);
  l = smin(l, length(f - vec3(0., 16.8, 0.)) - 3.8, 1.6);
  l = smin(l, length(f - vec3(-7.8, 9., -2.8)) - 2.8, 1.6);
  l = smin(l, length(f - vec3(3.8, 9.4, 2.)) - 3., 1.6);
  return l / 1.3;
}
vec2 oak(vec3 q){
  // knots and bends: a low-frequency wobble so no limb is a straight tube
  vec3 w = q + vec3(noise(q.yz * .35), 0., noise(q.xy * .35 + 4.)) * 1.1 - .55;
  float tr = sdCapT(w, vec3(0., -.5, 0.), vec3(.3, 3.2, .1), 1.25, .78);
  tr -= .35 * exp(-max(q.y, 0.) * 1.8) * (.6 + .4 * sin(atan(q.z, q.x) * 5.));   // root flare
  tr += .05 * sin(q.y * 9. + sin(atan(q.z, q.x) * 13.) * 2.);                      // ridged bark
  tr = min(tr, limb(w, vec3(.3, 2.9, .1), vec3(-5., 5.6, 1.4), vec3(-10.5, 5.2, 2.4), .6, .36, .14));
  tr = min(tr, limb(w, vec3(.3, 2.9, .1), vec3(5.4, 5.1, -1.), vec3(11.2, 4.3, -1.6), .6, .36, .14));
  tr = min(tr, limb(w, vec3(.3, 3.2, .1), vec3(1.6, 7.6, -2.4), vec3(3., 11.2, -4.), .52, .3, .12));
  tr = min(tr, limb(w, vec3(.3, 3.2, .1), vec3(-2.1, 7.1, 3.4), vec3(-4.2, 10.4, 5.), .5, .28, .12));
  tr = min(tr, limb(w, vec3(.3, 3.1, .1), vec3(3.1, 6.1, 3.), vec3(7.4, 7.6, 5.2), .48, .28, .11));
  tr = min(tr, limb(w, vec3(-5., 5.6, 1.4), vec3(-6.6, 8.2, -1.8), vec3(-7.8, 9.4, -3.), .3, .16, .08));
  tr = min(tr, limb(w, vec3(5.4, 5.1, -1.), vec3(7.6, 8.4, 1.), vec3(8.4, 9.6, 2.), .3, .16, .08));
  float bb = length((q - vec3(0., 8.5, 0.)) * vec3(1., 1.6, 1.)) / 1.6 - 14.5;
  float l = 1e5;
  if (bb < 1.) {
    // the crown: great leaf masses hung off the limbs, lumpy at two scales (masses and
    // clumps), no twig-scale fizz, so it paints as shapes with a lit and a shadow side
    l = crownEnv(q);
    if (l < 2.5) {
      l += (noise(q.xz * .3 + q.y * .21) - .5) * 2.4
         + (noise(vec2(q.y * .75 + q.z * .4, q.x * .75 - q.z * .3)) - .5) * 1.3
         + (noise(vec2(q.x * 1.6 + q.y * .9, q.z * 1.6 - q.y)) - .5) * .5;
      l *= .6;
    }
  } else l = bb;
  return tr < l ? vec2(tr, 3.) : vec2(l, 4.);
}

// objects: x = distance, y = material (1 Cal, 2 Aron, 3 bark, 4 leaves, 5 fence)
vec2 objects(vec3 p){
  vec2 r = vec2(1e5, 0.);
  {
    vec3 c = p - CAL;
    float b = length(c.xz) - .9;
    float d = b > .4 ? b : figure(c, 1.);
    if (d < r.x) r = vec2(d, 1.);
    vec3 a = p - ARON; a.x = -a.x;
    b = length(a.xz) - .9;
    d = b > .4 ? b : figure(a, 0.);
    if (d < r.x) r = vec2(d, 2.);
  }
  {
    vec3 q = p - OAK;
    float bb = length((q - vec3(0., 8., 0.)) * vec3(1., 1.5, 1.)) / 1.5 - 16.;
    vec2 o = bb > 1. ? vec2(bb, 4.) : oak(q);
    if (o.x < r.x) r = o;
  }
  // fence posts and two wires along the east side of the field
  {
    float k = clamp(floor((p.z - 4.) / 3.6 + .5), 0., 40.);
    vec3 q = p - vec3(FENCEX, .6, 4. + k * 3.6);
    q.xy += vec2(sin(k * 7.1), cos(k * 3.3)) * .03 * q.y;
    float d = sdBox3(q, vec3(.065, .6, .065));
    vec2 w1 = p.xy - vec2(FENCEX, 1.05), w2 = p.xy - vec2(FENCEX, .7);
    float zin = max(4. - p.z, p.z - 148.);
    d = min(d, max(min(length(w1), length(w2)) - .03, zin));
    if (d < r.x) r = vec2(d, 5.);
  }
  return r;
}

// slab test against the box holding all the near objects
vec2 objBox(vec3 ro, vec3 rd){
  vec3 lo = vec3(-42., -.5, -20.), hi = vec3(16., 20., 150.);
  vec3 inv = 1. / rd;
  vec3 a = (lo - ro) * inv, b = (hi - ro) * inv;
  vec3 mn = min(a, b), mx = max(a, b);
  return vec2(max(max(mn.x, mn.y), mn.z), min(min(mx.x, mx.y), mx.z));
}

vec3 objNormal(vec3 p){
  vec2 e = vec2(.01, 0.);
  return normalize(vec3(objects(p + e.xyy).x - objects(p - e.xyy).x,
                        objects(p + e.yxy).x - objects(p - e.yxy).x,
                        objects(p + e.yyx).x - objects(p - e.yyx).x));
}

float objShadow(vec3 ro, vec3 rd, float k){
  vec2 bx = objBox(ro, rd);
  if (bx.y < max(bx.x, 0.)) return 1.;
  float res = 1., t = max(bx.x, .06);
  for (int i = 0; i < 30; i++) {
    float h = objects(ro + rd * t).x;
    res = min(res, k * h / t);
    t += clamp(h, .08, 5.);
    if (res < .01 || t > bx.y) break;
  }
  return clamp(res, 0., 1.);
}

float objAO(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 5; i++) {
    float h = .05 + .35 * float(i);
    o += (h - objects(p + n * h).x) * s; s *= .7;
  }
  return clamp(1. - .9 * o, 0., 1.);
}

// soft shadow from the ranges (iq penumbra over the heightfield)
float terrShadow(vec3 ro){
  float res = 1., t = 20.;
  for (int i = 0; i < 26; i++) {
    vec3 p = ro + gSun * t;
    float h = p.y - mtn(p.xz, 3);
    res = min(res, 70. * h / t);
    float vb = valleyBound(p);
    t += max(max(h * .5, vb), 40. + t * .02);
    if (res < .01 || t > 30000. || p.y > 2200.) break;
  }
  return clamp(res, 0., 1.);
}

// ── sky ──
float kGold(){ return 1. - sst(11., 16.5, uT); }
float kDusk(){ return sst(13.5, 19.5, uT); }
float kNight(){ return sst(19., 26., uT); }
float kWord(){ return sst(18.4, 21.6, uT); }
float breath(){ return .92 + .08 * sin(uT * 1.15) + .04 * sin(uT * 2.7 + 1.); }

vec3 skyCol(vec3 rd){
  float dusk = kDusk(), night = kNight();
  float y = max(rd.y, 0.);
  float mu = dot(rd, gSun);
  float toward = pow(clamp(.5 + .5 * dot(normalize(rd.xz), normalize(gSun.xz)), 0., 1.), 3.);
  // day: Rayleigh blue overhead, a hot horizon, Mie glow around the sun
  vec3 zen = mix(vec3(.07, .2, .42), vec3(.2, .4, .6), kGold() * (1. - kDusk())), horA = mix(vec3(.6, .66, .74), vec3(1.0, .45, .32), 1. - kGold()), horS = vec3(2.2, .95, .3);
  vec3 hor = mix(horA, horS, toward);
  vec3 c = mix(hor, zen, 1. - exp(-y * mix(7., 4.6, kGold())));
  c += vec3(1.6, .8, .3) * pow(max(mu, 0.), 10.) * .6;
  // dusk: indigo with a burning western band and the pink belt of Venus in the east
  float west = pow(clamp(.5 + .5 * dot(normalize(rd.xz), normalize(gSun.xz)), 0., 1.), 14.);
  vec3 dz = vec3(.075, .08, .14), dh = mix(vec3(.36, .22, .4), vec3(1.1, .36, .12), west);
  vec3 dc = mix(dz, dh, exp(-y * mix(9., 5., west)));
  dc += vec3(.18, .06, .14) * exp(-abs(y - .08) * 25.) * (1. - west);
  // night leans into the site palette: #0F111D overhead, #1A1D2E toward the horizon
  vec3 nz = vec3(.071, .077, .119), nh = mix(vec3(.107, .119, .167), vec3(.2, .11, .17), west);
  vec3 nc = mix(nz, nh, exp(-y * 9.));
  dc = mix(dc, nc, night);
  c = mix(c, dc, dusk);
  // the sun disc
  c += vec3(4., 3., 1.8) * sst(.99965, .99985, mu) * gSunI;
  c += vec3(1.5, .7, .25) * pow(max(mu, 0.), 120.) * gSunI;
  return c;
}

// painted clouds on a plane high over the valley
vec4 clouds(vec3 ro, vec3 rd){
  if (rd.y < .005) return vec4(0.);
  float tc = (2600. - ro.y) / rd.y;
  vec3 cp = ro + rd * tc;
  vec2 q = cp.xz / 2600. + vec2(uT * .004, 0.);
  float n = fbm(q * vec2(1., 2.2) + vec2(4., 1.));
  float dens = sst(.54, .7, n) * sst(.005, .06, rd.y) * (1. - sst(.4, .8, rd.y));
  float nl = fbm3(q * vec2(1., 2.2) + vec2(4., 1.) - normalize(gSun.xz) * .08);
  float lit = clamp((n - nl) * 4. + .45, 0., 1.);
  float mu = max(dot(rd, gSun), 0.);
  float dusk = kDusk(), night = kNight();
  float g1 = gShot == 1 ? 1. : 0.;
  vec3 body = mix(mix(vec3(.22, .16, .36), vec3(.42, .46, .6), g1), vec3(.8, .36, .3), pow(mu, 4.));
  vec3 edge = mix(mix(vec3(1.7, .55, .42), vec3(1.5, 1.3, 1.), g1), vec3(2.8, 1.3, .45), pow(mu, 3.));
  vec3 cd = mix(body, edge, lit);
  cd += vec3(2., 1.1, .5) * pow(mu, 8.) * dens * (1. - dens) * 3.;
  vec3 ce = mix(vec3(.06, .035, .1), mix(vec3(.85, .25, .25), vec3(.07, .05, .13), sst(14., 18.5, uT)), lit * (1. - sst(.1, .4, rd.y)));
  ce = mix(ce, mix(vec3(.085, .093, .14), vec3(.31, .37, .65) * .8, lit * .45), night);   // slate #6272A4 on night cloud edges
  return vec4(mix(cd, ce, dusk), dens * .95);
}

// big cloud shadows sliding over the valley: the value structure of shot 1
float cloudSh(vec3 pos){
  if (gShot > 2) return 1.;
  float tc = (2600. - pos.y) / max(gSun.y, .05);
  vec2 q = (pos.xz + gSun.xz * tc) / 2600. + vec2(uT * .004, 0.);
  float n = fbm3(q * vec2(1., 2.2) + vec2(4., 1.));
  return 1. - .78 * sst(.47, .56, n);
}

// screen position for any world direction
vec2 toScreen(vec3 v){ vec3 c = vec3(dot(v, gRt), dot(v, gUp), dot(v, gFw)); return c.xy / max(c.z, 1e-3) * gFL; }

float rays(vec2 p){
  vec2 S = TS + vec2(0., .02);
  float k0 = clamp((0.04 - p.y) / max(S.y - p.y, 1e-3), 0., .9);
  float j = h21(p * 731. + fract(uT) * 3.);
  float a = 0.;
  for (int i = 0; i < 9; i++) {
    float k = mix(k0, .98, (float(i) + j) / 9.);
    a += mask(mix(p, S, k), 3.5);
  }
  a /= 9.;
  float ang = atan(p.x - S.x, S.y - p.y);
  float sn = noise(vec2(ang * 22., uT * .12)) * noise(vec2(ang * 7. + 3., 1.));
  return a * (.15 + 2.6 * sn * sn);
}

float riverX(float z){ return .8 * sin(z * .045) + 7. * sin(z * .006 - .13) + 18. * sin(z * .0011); }

vec3 lighting(vec3 pos, vec3 n, vec3 alb, vec3 rd, float sha, float ao, float rimK){
  float dusk = kDusk(), night = kNight();
  vec3 sunC = gShot == 1 ? vec3(1.9, 1.4, .85) * 2. : vec3(1.9, 1.05, .5) * 2.2;
  // banded key: light, half-tone, shadow, with a brushy world-space terminator
  float ndl = dot(n, gSun) + (noise(pos.xz * 4.1 + pos.y * 3.3) - .5) * .35;
  float dif = sst(-.02, .06, ndl) * .5 + sst(.3, .4, ndl) * .5;
  if (rimK < 0.) dif = clamp(.3 + 3. * dot(n, gSun), 0., 1.5);   // flat ground: painterly wrap so the low sun still floods the field
  vec3 skyFill = mix(vec3(.38, .46, .75), mix(vec3(.16, .17, .3), vec3(.2, .22, .38), night), dusk);
  vec3 bounce = mix(vec3(.5, .32, .16), vec3(.04, .03, .05), dusk);
  vec3 c = alb * sunC * dif * sha * gSunI;
  c += alb * skyFill * (.55 + .45 * n.y) * ao * (rimK > .5 ? .55 : 1.);
  c += alb * bounce * clamp(.5 - .5 * n.y, 0., 1.) * ao * .5;
  // the word's light: a warm source hanging where the letters are
  vec3 lv = gTP - pos; float ld = length(lv); lv /= ld;
  float att = gWL * gWK * 11000. / (ld * ld + 3000.);
  float wd = max(dot(n, lv), 0.);
  vec3 wc = vec3(1.8, 1.0, .38);
  c += alb * wc * wd * att * (.4 + .6 * ao);
  float fres = pow(1. - max(dot(n, -rd), 0.), 2.5);
  c += wc * fres * pow(wd, .35) * att * max(rimK, 0.) * 6.;
  c += wc * att * pow(max(n.y, 0.), 2.) * max(rimK, 0.) * 1.6 * sst(1.2, 1.5, pos.y);   // gilded hair and shoulders
  // sun rim on silhouettes
  c += vec3(2.2, 1.2, .5) * fres * max(dot(n, gSun), 0.) * sha * gSunI * max(rimK, 0.) * .8;
  return c;
}

// ── matte cards of wild oats and grass: vertical planes z = zc in the world, so a
// moving camera gets real parallax. Stalks bend in the wind on twos; ears glow where
// the low sun shines through them. Below the crest line a card is solid ground.
// rgb + coverage; tc = hit distance.
vec4 grassCard(vec3 ro, vec3 rd, float zc, float y0, float hmax, float gap, float seed, out float tc, out float solid){
  solid = 0.;
  tc = (zc - ro.z) / rd.z;
  if (tc <= .05 || rd.z <= 0.) return vec4(0.);
  vec3 hp = ro + rd * tc;
  float x = hp.x, pw = tc * 1.6 / (uRes.y * gFL);
  float crest = y0 + (fbm(vec2(x * .35, seed * 7.)) - .5) * hmax * (gShot == 1 ? 1.4 : .25) - (gShot == 1 ? 0. : .12) + gap + (gShot == 1 ? .045 * (x - ro.x) * (x - ro.x) / max(tc, 1.) : 0.);
  float y = hp.y - crest;
  if (y > hmax * 1.25) return vec4(0.);
  float tw = floor(uT * 12.) / 12.;
  float d = y, ear = 1e5;   // ground below the crest is solid
  int nl = 3;
  if (gShot == 2) {
    // shot 2: no stalks, a near rise whose edge is cut into grass blades, two scales of
    // them, swaying on twos: one solid shape the paint can carry
    nl = 0;
    for (int b = 0; b < 2; b++) {
      float bw = b == 0 ? .07 : .031;
      float k = x / bw + float(b) * .37;
      float hk = h11(floor(k) + seed * 17. + float(b) * 51.);
      float sway = .5 * sin(tw * 2.1 - x * 1.3 + hk * 3.);
      float lean = (h11(floor(k) + 7.) - .5) * 1.6 + sway;
      float fk = fract(k - lean * y / bw * .12) - .5;
      float bh = (b == 0 ? .1 + .5 * hk * hk * hk : .04 + .12 * hk);
      float top = bh * pow(max(1. - 2. * abs(fk), 0.), .8);
      d = min(d, (y - top) * bw / max(bh * 2.2, bw));
    }
  }
  for (int l = 0; l < 3; l++) {
    if (l >= nl) break;
    float cw = (.045 + .035 * float(l)) * max(1., tc * .3);   // far cards thin out so stalks never mush
    float cx = floor(x / cw);
    for (int k = -1; k <= 1; k++) {
      float id = cx + float(k) + seed * 37. + float(l) * 113.;
      float r1 = h11(id), r2 = h11(id + 5.3), r3 = h11(id + 9.1);
      float bx = (cx + float(k) + .5 + (r1 - .5) * .9) * cw;
      if (gShot == 2 && r2 < .55) continue;   // shot 2: a few tall oats, each one a drawn shape
      float H = hmax * (.35 + .65 * r2) * (.55 + .45 * noise(vec2(bx * .6, seed)));
      float gust = .6 * sin(tw * 1.9 - bx * .8 + r3 * 2.) + .4 * sin(tw * 3.3 - bx * 1.7);
      vec2 top = vec2(bx + H * (.16 + .1 * gust + .16 * (r3 - .5)), H);
      vec2 mid = vec2(mix(bx, top.x, .25), H * .55);
      float w = mix(.004, .009, r1) * (.7 + .3 * tc) * (gShot == 2 ? 2.2 : 1.);
      vec2 q = vec2(x, y);
      d = min(d, min(sdSeg(q, vec2(bx, -.1), mid, w), sdSeg(q, mid, top, w * .7)));
      if (r3 > .3) {
        vec2 dir = normalize(top - mid);
        vec2 e = q - top - dir * .04;
        e = vec2(dot(e, dir), dot(e, vec2(-dir.y, dir.x)));
        // a drooping ear made of three spikelets
        float sp = min(length(e / vec2(.05, .014)), min(length((e - vec2(-.035, .013)) / vec2(.03, .01)), length((e - vec2(-.035, -.013)) / vec2(.03, .01))));
        ear = min(ear, (sp - 1.) * .012);
      }
    }
  }
  float m = min(d, ear);
  float a = clamp(.5 - m / pw, 0., 1.);
  solid = clamp(.5 - y / pw, 0., 1.);
  if (a <= 0.) return vec4(0.);
  float back = pow(max(dot(rd, gSun), 0.), 16.) * gSunI;
  float wl = gWL * sst(-.3, .2, rd.y) * .8;
  vec3 dark = mix(gShot == 1 ? vec3(.075, .08, .06) : vec3(.045, .03, .02), vec3(.035, .035, .06), kDusk()) * (.8 + .4 * noise(vec2(x * 3., y * 9.)));
  float rim = gShot == 2 ? sst(pw * 2.5, 0., abs(m * max(hmax, 1.) * 4. + pw)) : sst(pw * 3., 0., abs(m + pw * 1.2));
  float isEar = sst(pw, -pw, ear - d * .5);
  vec3 g = vec3(1.5, .8, .3) * (back * 2.4 + .12 * gSunI) + vec3(1.6, .95, .4) * wl;
  vec3 c = dark + g * (rim * .5 + isEar * .4 * (.5 + .5 * noise(vec2(x * 40., y * 40.))));
  // shot 1: the crest we stand on is dry summer grass in the side light, not a black band
  if (gShot == 1) {
    float dry = fbm3(vec2(x * 1.3, y * 4.));
    vec3 gr = mix(vec3(.2, .17, .08), vec3(.36, .3, .13), dry) * (.55 + .45 * sst(-1.2, 0., y));
    gr = mix(gr * vec3(.55, .65, .9), gr, sst(.35, .65, noise(vec2(x * .5, y * .8 + seed))));   // blue shadow pools
    c = mix(c, gr, solid * (1. - sst(0., -pw * 3., d - y)));
    c += vec3(1.6, 1.1, .5) * rim * .25 * gSunI;
  }
  return vec4(c, a);
}
// all the cards for this shot, composited far to near over col; returns nearest hit
float cards(vec3 ro, vec3 rd, inout vec3 col, float tHit, inout float aSum){
  float tN = 1e9, tc, sol;
  vec4 g;
  for (int i = 0; i < 4; i++) {
    float zc, y0, hm, gap = 0.;
    if (gShot == 1) { zc = -24.5 - 2.2 * float(i); float dz = zc + 38.; y0 = 32. - dz * .39 + .3; hm = 1.; }
    else if (gShot == 2) {   // a far band of oats on the horizon, then one near rise we look over
      if (i > 0) break;
      zc = ro.z + 2.6; y0 = 0.; hm = .85; gap = .24;
    }
    else if (gShot == 3) { zc = 14.5 - 1.3 * float(i); y0 = 0.; hm = .55; gap = -.2; }
    else { zc = 19.4 - .9 * float(i); y0 = 0.; hm = .5; }
    g = grassCard(ro, rd, zc, y0, hm, gap, float(i) + float(gShot) * 5., tc, sol);
    if (g.a > 0. && tc < tHit) {
      // shots 3 and 4 keep the middle clear: grass only toward the banks and corners
      if (gShot >= 3) g.a *= sst(1.6, 3.2, abs((ro + rd * tc).x - ro.x));
      col = mix(col, g.rgb, g.a);
      aSum = max(aSum, g.a);
      // only the solid crest writes depth: stalks are texture, so the ink never rings them
      if (sol > .5) tN = min(tN, tc);
    }
  }
  return tN;
}

vec3 scene(vec2 p){
  float t = uT;
  float gold = kGold(), word = kWord(), br = breath();
  gWL = word * br;

  // sun: low in the west, sinking down the far end of the valley
  // ── shots: hard cuts, each camera eased over its own range ──
  gShot = t < 6.5 ? 1 : t < 12.5 ? 2 : t < 18. ? 3 : 4;
  float el = mix(.19, -.045, clamp(t / 16.5, 0., 1.));
  const float SAZ = .03;
  // shot 1 cheats the sun round to the west, off frame left: the Santa Lucias go dark
  // against it, the Gabilans and the valley take the raking light
  float saz = SAZ;
  if (gShot == 1) { saz = -.78; el = .25 - .03 * t / 6.5; }
  gSun = normalize(vec3(sin(saz) * cos(el), sin(el), cos(saz) * cos(el)));
  gSunI = sst(-.025, .02, el);
  vec2 sxz = vec2(sin(SAZ), cos(SAZ)), sr = vec2(sxz.y, -sxz.x);
  float s0 = gShot == 1 ? 0. : gShot == 2 ? 6.5 : gShot == 3 ? 12.5 : 18.;
  float s1 = gShot == 1 ? 6.5 : gShot == 2 ? 12.5 : gShot == 3 ? 18. : 28.;
  float u = clamp((t - s0) / (s1 - s0), 0., 1.), ue = u * u * (3. - 2. * u);
  float az = SAZ, pitch = 0.;
  if (gShot == 1) {          // crane down off the foothill crest
    gRo = vec3(-5. + 1.5 * ue, 31.6 + 1.6 * ue, -38. + .6 * ue);
    pitch = -.1 - .01 * ue; gFL = 1.5; az = SAZ - .03;
  } else if (gShot == 2) {   // in the oats; track so the sun comes out from behind the bole
    vec2 c = OAK.xz - sxz * 31.5 + sr * mix(-3.2, -.6, ue);
    gRo = vec3(c.x, .42 + .05 * ue, c.y + .3 * ue);
    pitch = .2; gFL = 1.45; az = SAZ + .07;
  } else if (gShot == 3) {   // long lens down the river, a slow dolly in
    vec2 m = (CAL.xz + ARON.xz) * .5 - sxz * mix(12.4, 11.4, ue);
    gRo = vec3(m.x, .55 + .04 * ue, m.y);
    pitch = .05; gFL = 3.; az = SAZ;
  } else {                   // behind the brothers, a crane up as the word is written
    vec2 m = (CAL.xz + ARON.xz) * .5 - sxz * mix(8.6, 7.8, ue);
    gRo = vec3(m.x, 1.05 + .35 * ue, m.y);
    pitch = .05 - .02 * ue; gFL = 1.6; az = SAZ;
  }
  gFw = normalize(vec3(sin(az) * cos(pitch), sin(pitch), cos(az) * cos(pitch)));
  gRt = normalize(cross(vec3(0., 1., 0.), gFw));
  gUp = cross(gFw, gRt);
  vec3 rd = normalize(p.x * gRt + p.y * gUp + gFL * gFw);
  vec3 ro = gRo;
  gTP = ro + normalize(TS.x * gRt + TS.y * gUp + gFL * gFw) * 60.;

  // ── trace ──
  float tPlane = rd.y < 0. ? -ro.y / rd.y : 1e9;
  float tHit = 1e9; float mat = 0.;   // 0 sky, 6 mountains, 7 floor, else object id
  vec2 bx = objBox(ro, rd);
  if (bx.y > max(bx.x, 0.)) {
    float tt = max(bx.x, .1), tEnd = min(bx.y, tPlane + .5);
    for (int i = 0; i < 90; i++) {
      vec2 h = objects(ro + rd * tt);
      if (h.x < .0015 * tt) { tHit = tt; mat = h.y; break; }
      tt += h.x;
      if (tt > tEnd) break;
    }
  }
  if (tHit > 1e8 && tPlane > 300.) {
    float tt = 300., tEnd = min(tPlane, 60000.);
    for (int i = 0; i < 110; i++) {
      vec3 q = ro + rd * tt;
      float h = q.y - mtn(q.xz, 5);
      if (h < .0015 * tt) { tHit = tt; mat = 6.; break; }
      tt += max(max(.45 * h, valleyBound(q)), .002 * tt);
      if (tt > tEnd || q.y > 2600.) break;
    }
  }
  if (tHit > 1e8 && tPlane < 1e8) { tHit = tPlane; mat = 7.; }

  vec3 col;
  float mu = max(dot(rd, gSun), 0.);
  vec3 hazeC = skyCol(normalize(vec3(rd.x, .02, rd.z))) + vec3(1.4, .75, .3) * pow(mu, 6.) * gSunI * .8;
  if (gShot == 1) hazeC = mix(vec3(.5, .6, .74), vec3(1.25, .95, .6), pow(mu, 3.));   // blue air, warm toward the sun

  if (mat < .5) {
    col = skyCol(rd);
    vec4 cl = clouds(ro, rd);
    float wg = exp(-length((p - TS) * vec2(.75, 1.5)) * 4.5);
    cl.rgb += vec3(1.3, .55, .16) * wg * gWL * 1.2;
    col = mix(col, cl.rgb, cl.a);
    if (p.y > .1) {
      vec2 g = p * 30.; vec2 id = floor(g); vec2 r = h22(id);
      float on = step(.84, h21(id + 7.));
      float sd = length(fract(g) - .5 - (r - .5) * .6);
      float tw = .6 + .4 * sin(t * (1.5 + r.x * 2.) + r.y * 6.);
      col += vec3(.8, .85, 1.) * on * sst(.1, .0, sd) * tw * sst(19., 23., t) * sst(.12, .3, p.y) * (1. - cl.a) * 1.3;
    }
    gDepth = 50.;
  } else {
    vec3 pos = ro + rd * tHit;
    vec3 n = vec3(0., 1., 0.), alb = vec3(.5); float rimK = 0., ao = 1., sha = 1.;
    if (mat > 6.5) {
      // the valley floor: fields, crop rows, the river
      float fw = tHit * .0018;
      vec2 c = vec2(pos.x / 34. + floor(pos.z / 58.) * .37, pos.z / 58.);
      vec2 id = floor(c); float hf = h21(id), hr = h21(id + 9.);
      vec3 soil = vec3(.36, .22, .13);
      // Steinbeck's valley: green lettuce and alfalfa, green-gold oats, straw stubble, plowed earth
      vec3 crop = hf < .24 ? vec3(.16, .3, .1) : hf < .46 ? vec3(.42, .45, .17) : hf < .6 ? vec3(.36, .23, .15) : hf < .78 ? vec3(.68, .54, .26) : hf < .9 ? vec3(.24, .36, .13) : vec3(.1, .17, .07);
      float across = step(.82, hr);
      float ph = (across > .5 ? pos.z : pos.x) * TAU / .95;
      float amp = sst(.55, .18, fw / .95) * (.55 + .45 * noise(pos.xz * vec2(.08, .02)));
      float row = sin(ph);
      float rowM = sst(-.2, .5, row) * amp;
      alb = mix(crop, soil * .8, (1. - rowM) * amp * .6);
      alb *= .85 + .3 * noise(vec2(ph * .16, (across > .5 ? pos.x : pos.z) * 2.5));   // plants along each row
      alb *= .8 + .4 * fbm3(pos.xz * .03);
      alb = mix(alb, vec3(.38, .36, .17), .3);   // knit the quilt together
      vec2 fe = abs(fract(c) - .5) * 2.;
      float hedge = sst(.94, .99, max(fe.x, fe.y)) * sst(.25, .05, fw);
      alb = mix(alb, vec3(.12, .14, .06), hedge * .8);
      n = normalize(vec3(across > .5 ? 0. : cos(ph) * .35 * amp, 1., across > .5 ? cos(ph) * .35 * amp : 0.));
      float rx = pos.x - riverX(pos.z);
      // banks that wander: undercuts, gravel bars, a wider pool here and there
      float rd0 = abs(rx) - 1.6 - .7 * (noise(vec2(pos.z * .35, sign(rx) * 3.)) - .5) - .25 * noise(vec2(pos.z * 1.7, sign(rx) * 7.)) - .9 * sst(.6, .9, noise(vec2(pos.z * .05, 1.)));
      float wcov = clamp(.5 - rd0 / max(fw * 1.5, .05), 0., 1.);
      float bank = clamp(.5 - (rd0 - 1.2) / max(fw * 1.5, .05), 0., 1.) * (1. - wcov);
      alb = mix(alb, vec3(.18, .2, .08), bank);
      // the river's sycamores and willows: a ragged dark-green line seen from the crest
      float bw = 5. + 9. * noise(vec2(pos.z * .015, 3.));
      float clump = sst(.38, .55, noise(pos.xz * vec2(.12, .05)) + .3 * noise(pos.xz * .5));
      float ripar = clamp(.5 - (rd0 - bw) / max(fw * 1.5, .05), 0., 1.) * (1. - wcov) * sst(60., 200., tHit) * clump;
      alb = mix(alb, vec3(.06, .1, .045), ripar);
      sha = gSunI > 0. ? min(terrShadow(pos + vec3(0., .5, 0.)), objShadow(pos + vec3(0., .02, 0.), gSun, 10.)) * cloudSh(pos) : 1.;
      ao = (pos.z < 160. && objects(pos).x < 2.5) ? objAO(pos + vec3(0., .02, 0.), vec3(0., 1., 0.)) : 1.;
      vec2 pq = (pos.xz - vec2(0., 24.)) / vec2(14., 30.);
      gWK = .3 + 1.2 * exp(-dot(pq, pq));
      col = lighting(pos, n, alb, rd, sha, ao, -1.) * (gShot == 1 ? .72 : 1.);
      gWK = 1.;
      if (gWL > .01 && tHit < 120.) {
        float ws = objShadow(pos + vec3(0., .05, 0.), normalize(gTP - pos), 14.);
        col *= mix(1., .55 + .45 * ws, gWL);
      }
      if (wcov > 0.) {
        float tq = floor(t * 12.) / 12.;
        vec3 wn = normalize(vec3((noise(pos.xz * vec2(1.6, 5.) + tq * .6) - .5) * .12, 1., (noise(pos.xz * vec2(5., 1.6) - tq * .5) - .5) * .12));
        vec3 rr = reflect(rd, wn);
        float fres = .04 + .96 * pow(1. - max(-rd.y, 0.), 5.);
        vec3 wcol = vec3(.02, .035, .05) + skyCol(rr) * (.25 + .9 * fres);
        if (tHit < 60.) {
          // the brothers stand in the water upside down
          float tr = .05, hit = 0.;
          for (int i = 0; i < 40; i++) {
            float h = bros(pos + rr * tr);
            if (h < .01) { hit = 1.; break; }
            tr += max(h, .02);
            if (tr > 30.) break;
          }
          wcol = mix(wcol, vec3(.035, .022, .02) + vec3(1.2, .6, .2) * gWL * .15, hit * .85);
        }
        float spark = pow(noise(pos.xz * vec2(3., 9.) + vec2(tq * 1.3, -tq)), 7.) * 9.;
        wcol += vec3(2.4, 1.4, .6) * spark * pow(max(dot(rr, gSun), 0.), 3.) * gSunI;
        vec2 rs = toScreen(rr);
        wcol += vec3(1.7, .9, .3) * (mask(rs, 3.5) * .6 + mask(rs, 5.) * 1.1) * gWL * sst(20.8, 22.2, t);
        wcol *= .35 + .65 * sha;
        col = mix(col, wcol, wcov);
      }
    } else {
      if (mat > 5.5) {
        // mountains: eroded slopes, gold grass on the Gabilans, dark chaparral on the Santa Lucias
        vec2 e = vec2(2. + tHit * .002, 0.);
        float h0 = mtn(pos.xz, 7);
        n = normalize(vec3(h0 - mtn(pos.xz + e.xy, 7), e.x, h0 - mtn(pos.xz + e.yx, 7)));
        float west = sst(200., -200., pos.x);
        vec3 grass = vec3(.62, .4, .18), scrub = vec3(.18, .17, .1), rock = vec3(.32, .26, .22);
        float steep = sst(.75, .55, n.y);
        float sc = sst(.45, .65, noise(pos.xz / 260.) + .3 * west - steep * .2);
        alb = mix(grass, scrub, clamp(sc + west * .5, 0., 1.));
        alb = mix(alb, rock, steep * .6);
        alb *= .8 + .4 * noise(pos.xz / 90.);
        sha = gSunI > 0. ? terrShadow(pos + n * 5.) * cloudSh(pos) : 1.;
        ao = clamp(.4 + .6 * sst(0., 900., pos.y) + .3 * n.y, 0., 1.);
      } else {
        n = objNormal(pos);
        ao = objAO(pos, n);
        sha = gSunI > 0. ? min(objShadow(pos + n * .03, gSun, 12.), terrShadow(pos + vec3(0., 1., 0.))) : 1.;
        if (mat < 1.5) {
          vec3 lp = pos - CAL;
          alb = lp.y > 1.55 && lp.y < 1.76 && lp.x > .06 ? vec3(.4, .26, .2) : vec3(.075, .06, .055);   // dark coat and hat, face in shadow
          if (lp.y > 1.79 && lp.y < 1.83) alb = vec3(.25, .12, .08);                            // hatband
          rimK = sst(.12, .45, pos.y);
        }
        else if (mat < 2.5) {
          vec3 lp = pos - ARON;
          lp.x = -lp.x;
          alb = lp.y > .95 && lp.y < 1.52 ? vec3(.66, .6, .5) : lp.y > 1.52 ? vec3(.55, .38, .28) : vec3(.16, .14, .13);
          if (lp.y > 1.72 || (lp.y > 1.62 && lp.x < .04)) alb = vec3(.78, .6, .3);          // fair hair
          float brace = min(abs(lp.x - .1 + .06 * (lp.y - 1.)), abs(lp.x + .1 - .03 * (lp.y - 1.)));
          if (lp.y > .98 && lp.y < 1.47 && brace < .022) alb = vec3(.12, .08, .06);       // braces
          if (lp.y > .95 && lp.y < 1.01) alb = vec3(.1, .07, .05);                          // belt
          rimK = sst(.12, .45, pos.y);
        }
        else if (mat < 3.5) { alb = vec3(.13, .1, .08); rimK = .1; }
        else if (mat < 4.5) {
          alb = mix(vec3(.08, .1, .04), vec3(.11, .12, .05), noise(pos.xz * .15 + pos.y * .1));
          rimK = .03; gWK = .35;
          ao *= .55 + .45 * sst(4., 13., pos.y - OAK.y);
        }
        else { alb = vec3(.25, .2, .15); rimK = .15; }
      }
      col = lighting(pos, n, alb, rd, sha, ao, rimK);
      if (mat > 3.5 && mat < 4.5) {
        float fr = pow(1. - max(dot(n, -rd), 0.), 2.);
        float outer = sst(-1.6, .4, crownEnv(pos - OAK));   // light comes through only at the crown's edge
        col += vec3(1.8, .95, .3) * pow(max(dot(rd, gSun), 0.), 5.) * gSunI * (.02 + fr * fr * 1.4 * outer);
      }
    }
    gDepth = 48. * (1. - exp(-tHit * dot(rd, gFw) / 600.));
    gHero = (mat > .5 && mat < 2.5) ? step(bros(pos), .02) : (gShot == 1 && mat > 2.5 && mat < 4.5) ? 1. : 0.;
    // aerial perspective: thick with distance, heavier low in the valley
    float fogA = 1. - exp(-tHit * .00005 * (.45 + .55 * exp(-pos.y / 500.)));
    float fogN = 1. - exp(-tHit * .0045);
    if (gShot == 1) fogA = 1. - exp(-tHit * .00011 * (.5 + .5 * exp(-pos.y / 700.)));
    if (mat > 5.5 && mat < 6.5) fogA *= mix(1., .55, sst(0., -3000., pos.x));   // the Santa Lucias stay dark and near
    if (gShot == 1 && mat > 5.5 && mat < 6.5) col = mix(col, vec3(.06, .08, .13), .55 * sst(0., -2500., pos.x));
    col = mix(col, hazeC, clamp(fogA + fogN * .08, 0., 1.));
  }

  // ── foreground grass and oats, matte cards with parallax ──
  {
    float aS = 0., tc = cards(ro, rd, col, tHit, aS);
    if (tc < 1e8) { gDepth = 48. * (1. - exp(-tc * dot(rd, gFw) / 600.)); gHero = 0.; }
  }

  // ── sun shafts through the valley haze, fanning from the sun ──
  {
    vec2 ss = toScreen(gSun);
    vec2 d = p - ss;
    float ang = atan(d.y, d.x);
    float sn = noise(vec2(ang * 18., 2.)) * noise(vec2(ang * 5., 7.));
    float far = mat < .5 ? 1. : clamp(1. - exp(-tHit * .00025), 0., 1.);
    col += vec3(1.6, .8, .32) * sn * sn * 2.5 * exp(-length(d) * 4.) * gold * far * .18;
  }

  // ── the word: halo, shafts through the haze, gold-leaf letters ──
  float calm = 1. - .65 * sst(.42, .2, abs(p.x)) * sst(.035, .0, p.y) * sst(-.11, -.075, p.y);
  vec2 hq = (p - TS) * vec2(.95, 2.1);
  float halo = exp(-length(hq) * 6.) + .35 * exp(-length(hq) * 2.5) * sst(-.07, .2, p.y);
  col += vec3(.8, .42, .14) * halo * gWL * 1.2 * calm * (mat < .5 || (mat > 5.5 && mat < 6.5) ? 1. : .3);
  if (word > 0. && p.y < .33) {
    float ray = rays(p);
    col += vec3(1., .55, .2) * ray * gWL * .5 * calm * sst(.06, -.02, p.y - .04) * exp(-abs(p.x) * 1.8);
  }
  if (gShot == 4 && t > 18.3 && abs(p.x) < .46 && abs(p.y - TS.y) < .16) {
    float uu = clamp((t - 18.4) / 3.4, 0., 1.);
    float front = mix(.5, -.62, mix(uu, uu * uu * (3. - 2. * uu), .5));
    float wn = fbm3(p * vec2(6.5, 15.) + 3.);
    float ex = p.x - front + (wn - .5) * .17;
    float R = sst(-.008, .022, ex);
    float Rs = sst(-.06, .08, ex);
    float edge = exp(-abs(ex) / .018) * (1. - sst(.85, 1., uu)) * step(.001, uu);
    float m0 = mask(p, 0.), m1 = mask(p, 1.6), m3 = mask(p, 3.2), m5 = mask(p, 5.);
    float flow = fbm3(vec2(p.x * 9., p.y * 20. - t * .3));
    float mc = mask(p, 2.6);
    float bev = m1 - mask(p + vec2(-.0025, .0045), 1.6);     // lit from the upper right: embossed leaf
    float core = sst(.72, .98, mc);
    vec3 g = mix(vec3(.5, .17, .03), vec3(1.35, .6, .12), sst(.1, .6, m1));
    g *= .85 + .3 * noise(p * vec2(220., 90.));     // beaten leaf
    g = mix(g, vec3(2.4, 1.35, .42), core * (.35 + .75 * flow));
    g += vec3(1.8, 1.25, .6) * clamp(bev * 2.2, 0., 1.);
    g *= 1. - .45 * clamp(-bev * 2.2, 0., 1.);
    float sweep = mod(t * .23, 2.4) - 1.2;
    g += vec3(1.6, 1.1, .55) * exp(-pow(-p.x * .9 + p.y * .35 - sweep, 2.) / .006) * sst(22., 24., t);
    g *= br;
    col += vec3(1., .5, .15) * (m3 * .7 + m5 * 1.4) * Rs * br * word * calm;
    col = mix(col, g * (1. + edge * 1.6), m0 * R);
    col += vec3(2.2, 1.2, .45) * edge * (m3 * 1.4 + m5 * .5);
  }

  col *= gShot == 1 ? .7 : .8;
  if (any(isnan(col)) || any(isinf(col))) col = vec3(0.);
  return max(col, 0.);
}
`;
