// Painted scene: eden. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// East of Eden, raymarched. The Salinas Valley at golden hour, looking down the
// valley: the dark Santa Lucias to the west (left), the sunlit Gabilans to the east
// (right), crop rows running to the vanishing point, the river, a great valley oak,
// a fence line, and Cal and Aron facing each other across the water, their shadows
// long on the field. Dusk falls; TIMSHEL is written in the sky, and its light (a
// real light source placed where the letters hang) gilds the brothers.
export const shader = /* glsl */ `
float sst(float a, float b, float x){ float u = clamp((x - a) / (b - a), 0., 1.); return u * u * (3. - 2. * u); }

const vec2 TS = vec2(0.0, 0.17);   // centre of the word on screen
const float FL = 1.5;              // focal length
const float W0 = 2000.;            // valley half-width where the ranges begin (m)
const float ZEND = 26000.;         // the valley's far end closes with low hills
const vec3 CAL = vec3(-3.9, 0., 21.);
const vec3 ARON = vec3(3.7, 0., 21.8);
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

// a standing man, feet at origin, facing +x, 1.8 m tall
float man(vec3 p, float hat, float coat){
  vec3 q = p * vec3(1.45, 1., 1.);   // flatten the torso front-to-back
  float d = sdCapT(q, vec3(0., .95, 0.), vec3(.03, 1.42, 0.), .15, .19) / 1.45;
  // legs apart front-to-back so the profile reads as a stance
  d = smin(d, sdCapT(p, vec3(.02, .92, .09), vec3(.1, .5, .1), .09, .07), .05);
  d = smin(d, sdCapT(p, vec3(.1, .5, .1), vec3(.19, .07, .11), .07, .055), .03);
  d = smin(d, sdCapT(p, vec3(-.03, .92, -.09), vec3(-.08, .5, -.1), .09, .07), .05);
  d = smin(d, sdCapT(p, vec3(-.08, .5, -.1), vec3(-.15, .07, -.11), .07, .055), .03);
  d = min(d, sdCapT(p, vec3(.17, .04, .11), vec3(.33, .03, .11), .05, .045));
  d = min(d, sdCapT(p, vec3(-.17, .04, -.11), vec3(-.02, .03, -.11), .05, .045));
  // arms: one a little forward, one a little back
  d = smin(d, sdCapT(p, vec3(.02, 1.42, .2), vec3(.12, 1.12, .23), .06, .05), .04);
  d = smin(d, sdCapT(p, vec3(.12, 1.12, .23), vec3(.16, .86, .24), .05, .042), .02);
  d = smin(d, sdCapT(p, vec3(.0, 1.42, -.2), vec3(-.07, 1.12, -.23), .06, .05), .04);
  d = smin(d, sdCapT(p, vec3(-.07, 1.12, -.23), vec3(-.06, .86, -.24), .05, .042), .02);
  d = smin(d, sdCapT(p, vec3(.02, 1.44, 0.), vec3(.05, 1.58, 0.), .055, .05), .03);
  d = smin(d, length((p - vec3(.05, 1.66, 0.)) * vec3(1., .92, 1.1)) - .105, .03);
  d = smin(d, sdCapT(p, vec3(.13, 1.68, 0.), vec3(.17, 1.64, 0.), .025, .015), .02);
  if (coat > 0.) d = smin(d, sdCapT(q, vec3(0., 1.3, 0.), vec3(-.04, .5, 0.), .2, .3) / 1.45, .05);
  if (hat > 0.) {
    vec3 h = p - vec3(.05, 1.74, 0.);
    vec2 w = abs(vec2(length(h.xz), h.y)) - vec2(.2, .012);
    float brim = min(max(w.x, w.y), 0.) + length(max(w, 0.));
    d = min(d, min(brim, sdCapT(h, vec3(0., .0, 0.), vec3(0., .08, 0.), .1, .085)));
  }
  return d;
}

// objects: x = distance, y = material (1 Cal, 2 Aron, 3 bark, 4 leaves, 5 fence)
vec2 objects(vec3 p){
  vec2 r = vec2(1e5, 0.);
  // brothers
  {
    vec3 c = p - CAL;
    float b = length(c.xz) - 1.;
    float d = b > .5 ? b : man(c, 1., 1.);
    if (d < r.x) r = vec2(d, 1.);
    vec3 a = p - ARON; a.xz = -a.xz;
    b = length(a.xz) - 1.;
    d = b > .5 ? b : man(a, 0., 0.);
    if (d < r.x) r = vec2(d, 2.);
  }
  // the valley oak
  {
    vec3 q = p - OAK;
    float bb = length((q - vec3(0., 6.5, 0.)) * vec3(1., 1.5, 1.)) / 1.5 - 13.;
    if (bb > 1.) { if (bb < r.x) r = vec2(bb, 4.); }
    else {
      float tr = sdCapT(q, vec3(0.), vec3(.4, 3.6, .2), .85, .5);
      tr = min(tr, sdCapT(q, vec3(.4, 3.2, .2), vec3(-6.2, 6.6, 1.4), .45, .16));
      tr = min(tr, sdCapT(q, vec3(.4, 3.2, .2), vec3(6.8, 6.1, -1.), .45, .16));
      tr = min(tr, sdCapT(q, vec3(.4, 3.4, .2), vec3(1.2, 8., -3.), .4, .15));
      tr = min(tr, sdCapT(q, vec3(.4, 3.4, .2), vec3(-2., 7.4, 4.), .38, .15));
      tr = min(tr, sdCapT(q, vec3(.4, 3.4, .2), vec3(3.4, 8.2, 3.2), .38, .15));
      vec3 f = q * vec3(1., 1.35, 1.);
      float l = length(f - vec3(-6.3, 9.6, 1.5)) - 3.3;
      l = smin(l, length(f - vec3(6.8, 8.9, -1.)) - 3.4, 2.);
      l = smin(l, length(f - vec3(.4, 12., 0.)) - 4.6, 2.);
      l = smin(l, length(f - vec3(-2.6, 10.6, -3.8)) - 3.3, 2.);
      l = smin(l, length(f - vec3(3.2, 11.2, 3.8)) - 3.4, 2.);
      l = smin(l, length(f - vec3(-3.8, 10., 4.2)) - 3., 2.);
      l = smin(l, length(f - vec3(4.2, 10., -4.4)) - 3., 2.);
      l /= 1.35;
      if (l < 2.) {
        l += (noise(q.xz * .45 + q.y * .35) - .5) * 2.4 + (noise(vec2(q.y * 1.1 + q.z * .6, q.x * 1.1)) - .5) * 1.3 + (noise(vec2(q.x * 2.6 - q.y, q.z * 2.6 + q.y)) - .5) * .6;
        l *= .6;
      }
      if (tr < r.x) r = vec2(tr, 3.);
      if (l < r.x) r = vec2(l, 4.);
    }
  }
  // fence posts and wires along the east side of the field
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
  vec3 lo = vec3(-36., -.5, -20.), hi = vec3(16., 17., 150.);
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
float kGold(){ return 1. - sst(8.5, 13., uT); }
float kDusk(){ return sst(9., 14., uT); }
float kNight(){ return sst(12.5, 18., uT); }
float kWord(){ return sst(12.4, 15.6, uT); }
float breath(){ return .92 + .08 * sin(uT * 1.15) + .04 * sin(uT * 2.7 + 1.); }

vec3 skyCol(vec3 rd){
  float dusk = kDusk(), night = kNight();
  float y = max(rd.y, 0.);
  float mu = dot(rd, gSun);
  float toward = pow(clamp(.5 + .5 * dot(normalize(rd.xz), normalize(gSun.xz)), 0., 1.), 3.);
  // day: Rayleigh blue overhead, a hot horizon, Mie glow around the sun
  vec3 zen = vec3(.04, .17, .36), horA = vec3(1.0, .4, .3), horS = vec3(2.2, .9, .24);
  vec3 hor = mix(horA, horS, toward);
  vec3 c = mix(hor, zen, 1. - exp(-y * 7.));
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
  vec3 body = mix(vec3(.22, .16, .36), vec3(.8, .36, .3), pow(mu, 4.));
  vec3 edge = mix(vec3(1.7, .55, .42), vec3(2.8, 1.3, .45), pow(mu, 3.));
  vec3 cd = mix(body, edge, lit);
  cd += vec3(2., 1.1, .5) * pow(mu, 8.) * dens * (1. - dens) * 3.;
  vec3 ce = mix(vec3(.06, .035, .1), mix(vec3(.85, .25, .25), vec3(.07, .05, .13), sst(11., 14.5, uT)), lit * (1. - sst(.1, .4, rd.y)));
  ce = mix(ce, mix(vec3(.085, .093, .14), vec3(.31, .37, .65) * .8, lit * .45), night);   // slate #6272A4 on night cloud edges
  return vec4(mix(cd, ce, dusk), dens * .95);
}

// screen position for any world direction
vec2 toScreen(vec3 v){ vec3 c = vec3(dot(v, gRt), dot(v, gUp), dot(v, gFw)); return c.xy / max(c.z, 1e-3) * FL; }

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

float riverX(float z){ return 2.4 * sin(z * .025 - .8) + 7. * sin(z * .006) + 18. * sin(z * .0011 + .4) - 7.6; }

vec3 lighting(vec3 pos, vec3 n, vec3 alb, vec3 rd, float sha, float ao, float rimK){
  float dusk = kDusk(), night = kNight();
  vec3 sunC = vec3(1.9, 1.05, .5) * 2.2;
  float dif = max(dot(n, gSun), 0.);
  if (rimK < 0.) dif = clamp(.3 + 3. * dot(n, gSun), 0., 1.5);   // flat ground: painterly wrap so the low sun still floods the field
  vec3 skyFill = mix(vec3(.38, .46, .75), mix(vec3(.16, .17, .3), vec3(.2, .22, .38), night), dusk);
  vec3 bounce = mix(vec3(.5, .32, .16), vec3(.04, .03, .05), dusk);
  vec3 c = alb * sunC * dif * sha * gSunI;
  c += alb * skyFill * (.55 + .45 * n.y) * ao;
  c += alb * bounce * clamp(.5 - .5 * n.y, 0., 1.) * ao * .5;
  // the word's light: a warm source hanging where the letters are
  vec3 lv = gTP - pos; float ld = length(lv); lv /= ld;
  float att = gWL * gWK * 11000. / (ld * ld + 3000.);
  float wd = max(dot(n, lv), 0.);
  vec3 wc = vec3(1.8, 1.0, .38);
  c += alb * wc * wd * att * (.4 + .6 * ao);
  float fres = pow(1. - max(dot(n, -rd), 0.), 2.5);
  c += wc * fres * pow(wd, .35) * att * max(rimK, 0.) * 6.;
  c += wc * att * pow(max(n.y, 0.), 2.) * max(rimK, 0.) * 1.6;   // gilded hair and shoulders
  // sun rim on silhouettes
  c += vec3(2.2, 1.2, .5) * fres * max(dot(n, gSun), 0.) * sha * gSunI * max(rimK, 0.) * .8;
  return c;
}

vec3 scene(vec2 p){
  float t = uT;
  float gold = kGold(), word = kWord(), br = breath();
  gWL = word * br;

  // sun: low in the west, sinking behind the Santa Lucias
  float el = mix(.2, -.035, clamp(t / 11.5, 0., 1.));
  gSun = normalize(vec3(-.42 * cos(el), sin(el), cos(el)));
  gSunI = sst(-.025, .02, el);

  // camera: a slow push down the valley
  float u = clamp(t / 14., 0., 1.); u = u * u * (3. - 2. * u);
  gRo = vec3(.8 - .8 * u, 2.3 - .4 * u, -6. + 13. * u);
  gFw = normalize(vec3(-.02 + .02 * u, -.042, 1.));
  gRt = normalize(cross(vec3(0., 1., 0.), gFw));
  gUp = cross(gFw, gRt);
  vec3 rd = normalize(p.x * gRt + p.y * gUp + FL * gFw);
  vec3 ro = gRo;
  gTP = vec3(ro.x, 40., ro.z + 110.);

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
      col += vec3(.8, .85, 1.) * on * sst(.1, .0, sd) * tw * sst(10.5, 14., t) * sst(.12, .3, p.y) * (1. - cl.a) * 1.3;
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
      vec3 crop = hf < .28 ? vec3(.25, .33, .12) : hf < .5 ? vec3(.86, .6, .28) : hf < .68 ? vec3(.44, .27, .15) : hf < .86 ? vec3(.74, .52, .25) : vec3(.33, .37, .15);
      float across = step(.82, hr);
      float ph = (across > .5 ? pos.z : pos.x) * TAU / .95;
      float amp = sst(.55, .18, fw / .95) * (.55 + .45 * noise(pos.xz * vec2(.08, .02)));
      float row = sin(ph);
      float rowM = sst(-.2, .5, row) * amp;
      alb = mix(crop, soil * .8, (1. - rowM) * amp * .6);
      alb *= .85 + .3 * noise(vec2(ph * .16, (across > .5 ? pos.x : pos.z) * 2.5));   // plants along each row
      alb *= .8 + .4 * fbm3(pos.xz * .03);
      vec2 fe = abs(fract(c) - .5) * 2.;
      float hedge = sst(.94, .99, max(fe.x, fe.y)) * sst(.25, .05, fw);
      alb = mix(alb, vec3(.12, .14, .06), hedge * .8);
      n = normalize(vec3(across > .5 ? 0. : cos(ph) * .35 * amp, 1., across > .5 ? cos(ph) * .35 * amp : 0.));
      float rd0 = abs(pos.x - riverX(pos.z)) - 1.1;
      float wcov = clamp(.5 - rd0 / max(fw * 1.5, .05), 0., 1.);
      float bank = clamp(.5 - (rd0 - 1.2) / max(fw * 1.5, .05), 0., 1.) * (1. - wcov);
      alb = mix(alb, vec3(.18, .2, .08), bank);
      sha = gSunI > 0. ? min(terrShadow(pos + vec3(0., .5, 0.)), objShadow(pos + vec3(0., .02, 0.), gSun, 10.)) : 1.;
      ao = (pos.z < 160. && objects(pos).x < 2.5) ? objAO(pos + vec3(0., .02, 0.), vec3(0., 1., 0.)) : 1.;
      vec2 pq = (pos.xz - vec2(0., 24.)) / vec2(14., 30.);
      gWK = .3 + 1.2 * exp(-dot(pq, pq));
      col = lighting(pos, n, alb, rd, sha, ao, -1.);
      gWK = 1.;
      if (gWL > .01 && tHit < 120.) {
        float ws = objShadow(pos + vec3(0., .05, 0.), normalize(gTP - pos), 14.);
        col *= mix(1., .55 + .45 * ws, gWL);
      }
      if (wcov > 0.) {
        vec3 wn = normalize(vec3((noise(pos.xz * vec2(1.6, 5.) + t * .6) - .5) * .12, 1., (noise(pos.xz * vec2(5., 1.6) - t * .5) - .5) * .12));
        vec3 rr = reflect(rd, wn);
        float fres = .04 + .96 * pow(1. - max(-rd.y, 0.), 5.);
        vec3 wcol = vec3(.02, .035, .05) + skyCol(rr) * (.25 + .9 * fres);
        float spark = pow(noise(pos.xz * vec2(3., 9.) + vec2(t * 1.3, -t)), 7.) * 9.;
        wcol += vec3(2.4, 1.4, .6) * spark * pow(max(dot(rr, gSun), 0.), 3.) * gSunI;
        vec2 rs = toScreen(rr);
        wcol += vec3(1.7, .9, .3) * (mask(rs, 2.) * 1.2 + mask(rs, 4.) * .8) * gWL;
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
        sha = gSunI > 0. ? terrShadow(pos + n * 5.) : 1.;
        ao = clamp(.4 + .6 * sst(0., 900., pos.y) + .3 * n.y, 0., 1.);
      } else {
        n = objNormal(pos);
        ao = objAO(pos, n);
        sha = gSunI > 0. ? min(objShadow(pos + n * .03, gSun, 12.), terrShadow(pos + vec3(0., 1., 0.))) : 1.;
        if (mat < 1.5) { alb = vec3(.09, .07, .06); rimK = 1.; }
        else if (mat < 2.5) {
          vec3 lp = pos - ARON;
          alb = lp.y > .95 && lp.y < 1.55 ? vec3(.62, .52, .4) : lp.y > 1.55 ? vec3(.45, .3, .22) : vec3(.12, .1, .1);
          rimK = 1.;
        }
        else if (mat < 3.5) { alb = vec3(.13, .1, .08); rimK = .1; }
        else if (mat < 4.5) {
          alb = mix(vec3(.08, .1, .04), vec3(.2, .22, .07), noise(pos.xz * 1.3 + pos.y));
          rimK = .03; gWK = .35;
          ao *= .55 + .45 * sst(4., 13., pos.y - OAK.y);
        }
        else { alb = vec3(.25, .2, .15); rimK = .15; }
      }
      col = lighting(pos, n, alb, rd, sha, ao, rimK);
    }
    gDepth = 48. * (1. - exp(-tHit * dot(rd, gFw) / 600.));
    // aerial perspective: thick with distance, heavier low in the valley
    float fogA = 1. - exp(-tHit * .00005 * (.45 + .55 * exp(-pos.y / 500.)));
    float fogN = 1. - exp(-tHit * .0045);
    if (mat > 5.5 && mat < 6.5) fogA *= mix(1., .55, sst(0., -3000., pos.x));   // the Santa Lucias stay dark and near
    col = mix(col, hazeC, clamp(fogA + fogN * .08, 0., 1.));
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
  if (t > 12. && abs(p.x) < .46 && abs(p.y - TS.y) < .16) {
    float uu = clamp((t - 12.4) / 3.8, 0., 1.);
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
    g += vec3(1.6, 1.1, .55) * exp(-pow(-p.x * .9 + p.y * .35 - sweep, 2.) / .006) * sst(15., 17., t);
    g *= br;
    col += vec3(1., .5, .15) * (m3 * .7 + m5 * 1.4) * Rs * br * word * calm;
    col = mix(col, g * (1. + edge * 1.6), m0 * R);
    col += vec3(2.2, 1.2, .45) * edge * (m3 * 1.4 + m5 * .5);
  }

  col *= .8;
  return max(col, 0.);
}
`;
