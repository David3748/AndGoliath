// Painted scene: ironRain. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// Mars at dusk under the Iron Rain, raymarched in 3D from a fixed camera so the particle
// overlay stays aligned: the near plain's skyline traces RAIN.ground(x) exactly and the
// three dreadnoughts project to RAIN.ship(s, uT). The overlay draws the falling soldiers.
export const shader = /* glsl */ `
const float RR_F = 1.2;          // focal length (scene units)
const float RR_PITCH = .2143;    // atan(.26 / 1.2): the true horizon sits at y = -.26
const float RR_CH = 1.;          // camera height above the plain (1 unit ~ 100 m)
const float RR_D0 = 26.;         // distance to the near ridge crest
const float RR_DK = .07;         // world distance -> gDepth
const vec3 RR_CITY = vec3(26., 0., 74.);

float rrGround(float x){ return -.235 + .012 * sin(x * 7. + 1.) + .008 * sin(x * 19.); }
float rrFire(){ return smoothstep(2., 16., uT); }
float rrBox(vec3 p, vec3 b){ vec3 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.); }

vec3 rrDir(vec2 p){
  float c = cos(RR_PITCH), s = sin(RR_PITCH);
  return normalize(vec3(p.x, p.y * c + RR_F * s, -p.y * s + RR_F * c));
}
vec3 rrFwd(){ return vec3(0., sin(RR_PITCH), cos(RR_PITCH)); }
vec3 rrSunDir(){ return rrDir(vec2(-.43, -.07)); }

// ── sky ──
vec3 rrSky(vec3 rd, float F){
  float e = max(rd.y, 0.);
  vec3 low = vec3(.8, .27, .08);
  vec3 mid = vec3(.26, .06, .06);
  vec3 top = vec3(.022, .02, .055);
  vec3 c = mix(low, mid, smoothstep(.0, .12, e));
  c = mix(c, top, smoothstep(.08, .45, e));
  vec3 sd = rrSunDir();
  float sa = max(dot(rd, sd), 0.);
  c += vec3(1., .55, .25) * pow(sa, 60.) * .6 + vec3(.7, .25, .08) * pow(sa, 10.) * .25;
  vec3 cd = normalize(RR_CITY + vec3(0., 4., 0.) - vec3(0., RR_CH, 0.));
  c += vec3(.9, .28, .06) * pow(max(dot(rd, cd), 0.), 30.) * (.2 + 1.1 * F) * exp(-e * 8.);
  c += vec3(.3, .09, .03) * F * exp(-e * 14.);
  return c;
}

// ── far terrain: plain, mesas, a butte, a canyon, distant ranges ──
float rrTerr(vec2 xz){
  vec2 q = xz * .02;
  float n = noise(q) * .62 + noise(q * 2.3 + 5.) * .26 + noise(q * 6.1 + 9.) * .12;
  float mesa = smoothstep(.67, .69, n);
  float tier = smoothstep(.73, .75, n);
  float h = mesa * (5. + 4. * noise(xz * .03)) + tier * 4.;
  h += (noise(xz * .3) - .5) * .9 * mesa;
  h *= smoothstep(80., 130., xz.y);
  float bd = length((xz - vec2(-82., 175.)) * vec2(1., .8));
  vec2 bv = xz - vec2(-82., 175.);
  float ba = atan(bv.y, bv.x);
  float br = bd + (noise(vec2(ba * 3., 1.)) - .5) * 9. + (noise(xz * .3) - .5) * 2.;
  float butte = 13. * smoothstep(19., 17., br) + 2.5 * smoothstep(17., 14., br) + 4. * smoothstep(30., 19., br) * smoothstep(30., 19., br);
  butte -= 2.5 * smoothstep(.55, .85, noise(vec2(ba * 14., 2.))) * smoothstep(13., 19., br) * step(br, 19.);
  h = max(h, butte);
  h -= 3. * smoothstep(5., 0., abs(xz.x + 30. + 8. * sin(xz.y * .03))) * smoothstep(110., 160., xz.y);
  float far = smoothstep(300., 450., xz.y);
  h += far * (16. * smoothstep(.3, .8, noise(vec2(xz.x * .007, 3.))) + 6. * noise(xz * .02));
  h *= smoothstep(18., 30., length((xz - RR_CITY.xz) * vec2(1., 1.5)));
  return h;
}

// ── the city ──
float rrCity(vec3 p, out float cit){
  cit = 0.;
  vec3 q = p - RR_CITY;
  float bb = rrBox(q - vec3(0., 12., 0.), vec3(19., 13., 13.));
  if (bb > 1.) return bb;
  float cs = 1.7;
  vec2 cell = clamp(floor(q.xz / cs + .5), vec2(-10., -7.), vec2(10., 7.));
  vec2 lc = q.xz - cell * cs;
  float r = h21(cell + 17.);
  vec2 cn = cell / vec2(7., 5.);
  float env = exp(-dot(cn, cn));
  float hgt = 1.2 + (2. + 7. * r * r) * env + 1.5 * env;
  vec2 hw = vec2(.42 + .2 * h21(cell + 3.), .42 + .2 * h21(cell + 7.));
  float d = rrBox(vec3(lc.x, q.y - hgt * .5, lc.y), vec3(hw.x, hgt * .5, hw.y));
  d = min(d, rrBox(vec3(lc.x, q.y - hgt - .5, lc.y), vec3(hw.x * .6, .5, hw.y * .6)));
  if (h21(cell + 11.) > .7) {
    float sh = hgt + 2. + 4. * h21(cell + 5.) * env;
    float rr = .22 * clamp((sh - q.y) / (sh - hgt), 0., 1.) + .02;
    d = min(d, max(length(lc) - rr, max(q.y - sh, hgt - q.y)) * .8);
  }
  // the citadel: a great needle flanked by two lesser towers
  float cy = q.y;
  float rad = .05 + 2.6 * pow(clamp(1. - cy / 24., 0., 1.), 3.5);
  float dc = max(length(q.xz) - rad, cy - 24.) * .7;
  vec2 sq = vec2(abs(q.x) - 4.5, q.z);
  float rad2 = .04 + 1.2 * pow(clamp(1. - cy / 14., 0., 1.), 3.);
  dc = min(dc, max(length(sq) - rad2, cy - 14.) * .7);
  cit = step(dc, d);
  return min(d, dc);
}

float rrMap(vec3 p, out float mat){
  float dt = (p.y - rrTerr(p.xz)) * .4;
  float cit;
  float dcty = rrCity(p, cit);
  mat = dcty < dt ? 1. + cit : 0.;
  return min(dt, dcty);
}
float rrMapS(vec3 p){ float m; return rrMap(p, m); }

vec3 rrNormal(vec3 p, float t){
  vec2 e = vec2(.002 * t, 0.);
  return normalize(vec3(rrMapS(p + e.xyy) - rrMapS(p - e.xyy), rrMapS(p + e.yxy) - rrMapS(p - e.yxy), rrMapS(p + e.yyx) - rrMapS(p - e.yyx)));
}

float rrShadow(vec3 ro, vec3 rd){
  float res = 1., t = .3;
  for (int i = 0; i < 24; i++) {
    float h = rrMapS(ro + rd * t);
    res = min(res, 10. * h / t);
    t += clamp(h, .4, 6.);
    if (res < .02 || t > 160.) break;
  }
  return clamp(res, 0., 1.);
}

float rrAO(vec3 p, vec3 n){
  float o = 0., w = 1.;
  for (int i = 1; i <= 5; i++) {
    float h = .35 * float(i);
    o += (h - rrMapS(p + n * h)) * w; w *= .6;
  }
  return clamp(1. - o * .35, 0., 1.);
}

// ── dreadnoughts: unit length along x, rear (engines) at -.5 ──
float rrRhomb(vec3 p, float w, float h){ return (abs(p.z) * h + abs(p.y) * w - w * h) / length(vec2(h, w)); }
float rrShipSDF(vec3 p){
  float u = p.x;
  float lin = clamp((.5 - u) / .82, 0., 1.);
  float w = .07 * lin + .003, h = .046 * lin + .003;
  // diamond-section blade with a flattened belly
  vec3 pb = vec3(p.x, p.y > 0. ? p.y : p.y * 1.4, p.z);
  float d = rrRhomb(pb, w, h);
  d = max(d, abs(u + .01) - .49);
  // stacked dorsal tiers of armour
  float d2 = rrRhomb(p - vec3(0., h * .8, 0.), w * .62, h * .55);
  d = min(d, max(d2, abs(u + .13) - .32));
  float d3 = rrRhomb(p - vec3(0., h * 1.25, 0.), w * .35, h * .4);
  d = min(d, max(d3, abs(u + .28) - .18));
  // plating seams by domain repetition
  float gx = abs(fract(u * 42.) - .5) / 42.;
  float gz = abs(fract(p.z * 60. + p.y * 30.) - .5) / 60.;
  d += .0012 * (smoothstep(.0025, .0, gx) + .5 * smoothstep(.002, .0, gz));
  // drop bays recessed along the keel, ribs between them
  float bx = mod(u + .5, 1. / 30.) - .5 / 30.;
  float keelY = -h / 1.4;
  float bay = rrBox(vec3(bx, p.y - keelY, p.z), vec3(.009, .006, .012 * lin + .004));
  d = max(d, -bay * step(-.36, u) * step(u, .3) + (1. - step(-.36, u) * step(u, .3)) * -1.);
  // command tower, bridge and mast
  d = min(d, rrBox(p - vec3(-.36, .06, 0.), vec3(.035, .022, .012)) - .002);
  d = min(d, rrBox(p - vec3(-.375, .087, 0.), vec3(.012, .008, .02)));
  d = min(d, length(vec2(p.x + .37, p.z)) - .0018 + max(0., abs(p.y - .11) - .02));
  // engine nacelles
  vec3 e = vec3(p.x + .4, p.y + .004, abs(p.z) - .045);
  d = min(d, length(e.yz) - .013 + max(0., abs(e.x) - .1));
  return d;
}

vec3 rrShipN(vec3 p){
  vec2 e = vec2(.0008, -.0008);
  return normalize(e.xyy * rrShipSDF(p + e.xyy) + e.yyx * rrShipSDF(p + e.yyx) + e.yxy * rrShipSDF(p + e.yxy) + e.xxx * rrShipSDF(p + e.xxx));
}

vec4 rrShip(vec3 ro, vec3 rd, float s, float F, inout vec3 glow){
  float sx = (s < .5 ? -.62 : (s < 1.5 ? -.08 : .38)) + .006 * uT;
  float sy = s < .5 ? .41 : (s < 1.5 ? .375 : .34);
  float len = s < .5 ? .5 : (s < 1.5 ? .42 : .34);
  float yaw = s < .5 ? .15 : (s < 1.5 ? -.14 : .18);
  float Ds = 900. + 260. * s;
  vec3 dc = rrDir(vec2(sx, sy));
  vec3 C = ro + dc * Ds;
  float Lw = len * Ds * dot(dc, rrFwd()) / RR_F / cos(yaw);
  vec3 ax = vec3(cos(yaw), 0., sin(yaw)), az = vec3(-sin(yaw), 0., cos(yaw));
  vec3 lo = (ro - C) / Lw; lo = vec3(dot(lo, ax), lo.y, dot(lo, az));
  vec3 ld = vec3(dot(rd, ax), rd.y, dot(rd, az));
  for (int k = 0; k < 2; k++) {
    vec3 ep = vec3(-.5, -.004, k == 0 ? .045 : -.045);
    vec3 w = ep - lo; float tt = dot(w, ld);
    float dd = length(w - ld * tt);
    glow += vec3(.4, .7, 1.6) * (exp(-dd / .01) * .5 + exp(-dd / .045) * .1) * (1. - .25 * s);
  }
  vec3 bmin = vec3(-.53, -.06, -.085), bmax = vec3(.52, .14, .085);
  vec3 inv = 1. / ld;
  vec3 t0 = (bmin - lo) * inv, t1 = (bmax - lo) * inv;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(tn.x, tn.y), tn.z), b = min(min(tf.x, tf.y), tf.z);
  if (a > b || b < 0.) return vec4(0.);
  float t = a; bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = rrShipSDF(lo + ld * t);
    if (d < .0004) { hit = true; break; }
    t += d * .9;
    if (t > b) break;
  }
  if (!hit) return vec4(0.);
  vec3 p = lo + ld * t;
  vec3 n = rrShipN(p);
  float ao = clamp(.35 + .65 * rrShipSDF(p + n * .012) / .012, 0., 1.);
  vec3 alb = vec3(.15, .13, .14) * (.55 + .8 * h21(floor(vec2(p.x * 42., p.z * 60. + p.y * 30.))));
  vec3 sun = rrSunDir(); vec3 sl = normalize(vec3(dot(sun, ax), sun.y, dot(sun, az)));
  vec3 planet = vec3(1.5, .5, .17) * (.8 + .7 * F);
  vec3 col = alb * planet * pow(max(-n.y, 0.), 2.) * 1.7;
  col += alb * vec3(1., .6, .35) * max(dot(n, sl), 0.) * .9;
  col += alb * vec3(.18, .16, .32) * (.5 + .5 * n.y);
  float fres = pow(1. - max(dot(n, -ld), 0.), 4.);
  col += vec3(.25, .22, .4) * fres * smoothstep(-.2, .6, n.y) * .6;
  col += vec3(.9, .35, .12) * fres * smoothstep(.0, -.6, n.y) * .5;
  col *= ao;
  float side = smoothstep(.5, .8, abs(n.z));
  float cellU = p.x * 140.;
  float row = smoothstep(.35, .1, abs(fract(p.y * 90.) - .5)) * step(p.y, .03) * step(-.02, p.y);
  float on = step(.5, h21(vec2(floor(cellU), floor(p.y * 90.)) + s * 7.)) * smoothstep(.35, .1, abs(fract(cellU) - .5));
  col += vec3(2.2, 1.5, .8) * side * row * on * .8;
  // the drop bays glow: the rain is falling from these
  float lin2 = clamp((.5 - p.x) / .82, 0., 1.);
  float inBay = step(abs(mod(p.x + .5, 1. / 30.) - .5 / 30.), .0085) * step(abs(p.z), .012 * lin2 + .004) * step(-.36, p.x) * step(p.x, .3);
  inBay *= step(p.y, -(.046 * lin2 + .003) / 1.4 + .007);
  col += vec3(2.4, 1.2, .45) * inBay * (.5 + .5 * F) * (.6 + .4 * sin(uT * 3. + p.x * 80.));
  col += vec3(.6, .9, 2.2) * smoothstep(-.47, -.5, p.x) * step(length(vec2(p.y + .004, abs(p.z) - .045)), .014) * 2.;
  gDepth = 48.;
  return vec4(col, 1.);
}

// ── volumes ──
float rrCloudD(vec3 p){
  float hp = smoothstep(30., 33., p.y) * smoothstep(48., 38., p.y);
  vec2 cq = p.xz * .015 + vec2(uT * .008, p.y * .06);
  cq += .6 * vec2(noise(cq * .5 + 4.), noise(cq * .5 + 9.));
  float n = fbm3(cq);
  float big = noise(p.xz * .0025 + 3.);
  float cov = .33 + .22 * big + .45 * smoothstep(130., 70., length(p.xz));
  return clamp((n - cov) * 6., 0., 1.) * hp;
}

vec3 rrSmokeAxis(float k, float y){
  vec3 b = RR_CITY + vec3(-12. + k * 6.2 + 1.5 * sin(k * 3.1), 0., -4. + 3. * sin(k * 5.7));
  return b + vec3(pow(max(y, 0.), 1.3) * .35 + .8 * sin(y * .2 + k), y, y * .08);
}
float rrSmokeD(vec3 p){
  if (p.y > 48. || p.y < 0.) return 0.;
  float m = 0.;
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float on = smoothstep(1. + fk * 2.2, 4. + fk * 2.2, uT);
    vec3 a = rrSmokeAxis(fk, p.y);
    float w = .8 + p.y * .17;
    m += smoothstep(w, w * .2, length(p.xz - a.xz)) * on;
  }
  if (m < .01) return 0.;
  float n = fbm3(p.xz * .18 + p.y * .11 - vec2(0., uT * .25 + p.y * .2));
  return clamp(m * (n * 1.8 - .45), 0., 1.) * smoothstep(48., 30., p.y);
}

// ── the near plain: a ruled surface whose crest projects exactly onto RAIN.ground ──
float rrDisp(vec2 xz){
  float d = .5 * fbm3(xz * .22);
  float rk = noise(xz * .9 + 7.);
  d += .4 * smoothstep(.6, .66, rk) + .2 * smoothstep(.66, .9, rk);
  float rk2 = noise(xz * 2.6 + 3.);
  d += .18 * smoothstep(.68, .74, rk2) + .06 * (1. - abs(2. * noise(xz * 5.) - 1.));
  d += .06 * noise(xz * 3.);
  return d - .35;
}

vec3 rrNear(vec2 p, vec3 ro, vec3 rd, float F){
  vec3 rg = rrDir(vec2(p.x, rrGround(p.x)));
  float A = (RR_CH + rg.y * RR_D0 / rg.z) / RR_D0;   // surface y = A z passes through the crest
  float closing = A * rd.z - rd.y;
  float t = RR_CH / closing * .75;
  for (int i = 0; i < 24; i++) {
    vec3 q = ro + rd * t;
    float f = q.y - (A * q.z + rrDisp(q.xz));
    if (f < .002) break;
    t += .7 * f / closing;
  }
  vec3 q = ro + rd * t;
  float e = .05;
  float dx = (rrDisp(q.xz + vec2(e, 0.)) - rrDisp(q.xz - vec2(e, 0.))) / (2. * e);
  float dz = (rrDisp(q.xz + vec2(0., e)) - rrDisp(q.xz - vec2(0., e))) / (2. * e);
  vec3 n = normalize(vec3(-dx, 1., -(A + dz)));
  vec3 sun = rrSunDir();
  float sh = 1., st = .08;
  for (int i = 0; i < 16; i++) {
    vec3 s = q + sun * st;
    float hgt = s.y - (A * s.z + rrDisp(s.xz));
    sh = min(sh, 8. * hgt / st);
    st += .12 + st * .15;
    if (sh < .02) break;
  }
  sh = clamp(sh, 0., 1.);
  float ao = clamp(.85 + 2.2 * (rrDisp(q.xz) - .5 * (rrDisp(q.xz + vec2(.3, .2)) + rrDisp(q.xz - vec2(.25, .3)))), 0., 1.);
  float tex = fbm3(q.xz * 1.7);
  vec3 alb = mix(vec3(.2, .07, .045), vec3(.13, .05, .04), tex) * (.75 + .5 * noise(q.xz * 6.));
  float rockM = max(smoothstep(.6, .64, noise(q.xz * .9 + 7.)), smoothstep(.68, .72, noise(q.xz * 2.6 + 3.)));
  alb = mix(alb, vec3(.06, .035, .035) * (.8 + .5 * noise(q.xz * 14.)), rockM * .8);
  vec3 col = alb * vec3(1., .55, .3) * max(dot(n, sun), 0.) * sh * 1.1;
  col += alb * vec3(.16, .08, .14) * (.5 + .5 * n.y) * ao;
  vec3 Lf = normalize(RR_CITY + vec3(0., 6., 0.) - q);
  col += alb * vec3(1., .35, .1) * max(dot(n, Lf), 0.) * (.15 + .9 * F) * ao * .6;
  float fres = pow(1. - max(dot(n, -rd), 0.), 3.);
  col += vec3(.5, .2, .08) * fres * sh * .25;
  float dist = t * dot(rd, rrFwd());
  col = mix(col, rrSky(vec3(rd.x, .02, rd.z), F) * .55, 1. - exp(-dist * .028));
  float rim = rrGround(p.x) - p.y;
  col += vec3(1.2, .45, .15) * exp(-rim / .0025) * (.45 + .4 * F);
  col += vec3(.006, .007, .018);
  gDepth = dist * RR_DK;
  return col;
}

vec3 scene(vec2 p){
  float F = rrFire();
  vec3 ro = vec3(0., RR_CH, 0.);
  vec3 rd = rrDir(p);
  vec3 fw = rrFwd();
  if (p.y < rrGround(p.x)) return rrNear(p, ro, rd, F);

  vec3 sun = rrSunDir();
  vec3 col = rrSky(rd, F);
  gDepth = 50.;
  float sa = dot(rd, sun);
  col = mix(col, vec3(1.6, 1.1, .6), smoothstep(.99955, .9997, sa) * .85);
  vec3 ph = rrDir(vec2(.6, .23));
  float pa = acos(clamp(dot(rd, ph), -1., 1.));
  if (pa < .02) {
    vec3 pl = rd - ph;
    float body = smoothstep(.013, .011, pa + (noise(pl.xy * 900.) - .5) * .002);
    float lit = clamp(dot(normalize(pl.xy + 1e-5), normalize(sun.xy - ph.xy)) * .8 + .2, 0., 1.);
    col = mix(col, mix(vec3(.05, .03, .04), vec3(.75, .45, .32), lit * lit) * (.75 + .5 * noise(pl.xy * 2500.)), body * .92);
  }

  // dreadnoughts holding orbit
  vec3 glow = vec3(0.);
  for (int k = 0; k < 3; k++) {
    float s = float(k);
    vec4 sh = rrShip(ro, rd, s, F, glow);
    if (sh.a > 0.) col = mix(sh.rgb, col * 1.1, .1 + .28 * s);
  }
  col += glow;

  // terrain and city
  float t = RR_D0 * .95, mat = -1.;
  bool hit = false;
  for (int i = 0; i < 110; i++) {
    vec3 q = ro + rd * t;
    if (q.y > 42. && rd.y > 0.) break;
    float d = rrMap(q, mat);
    if (d < .002 * t) { hit = true; break; }
    t += d;
    if (t > 900.) break;
  }
  float tHit = hit ? t : 1e4;
  if (hit) {
    vec3 q = ro + rd * t;
    vec3 n = rrNormal(q, t);
    float sh = rrShadow(q + n * .2, sun);
    float ao = rrAO(q, n);
    vec3 col2;
    vec3 Lf = RR_CITY + vec3(0., 1., 0.) - q;
    float fd = length(Lf); Lf /= fd;
    float fireL = (.25 + 1.8 * F) * 30. / (30. + fd * fd);
    if (mat > .5) {
      vec3 alb = vec3(.09, .06, .06);
      col2 = alb * vec3(1., .6, .35) * max(dot(n, sun), 0.) * sh * 1.2;
      col2 += alb * vec3(.2, .1, .15) * (.5 + .5 * n.y) * ao;
      col2 += vec3(1., .35, .09) * alb * 3.5 * exp(-max(q.y, 0.) * .55) * (.2 + .9 * F) * ao * (.4 + .6 * max(-n.y * .5 + .5, 0.));
      vec3 lq = q - RR_CITY;
      vec2 wc = vec2((abs(n.x) > .5 ? lq.z : lq.x) * 3.2, lq.y * 2.6);
      float wnd = step(.6, h21(floor(wc) + floor(lq.xz * .6) * 3.)) * smoothstep(.35, .2, abs(fract(wc.x) - .5)) * smoothstep(.35, .2, abs(fract(wc.y) - .5));
      col2 += vec3(2., 1.05, .45) * wnd * (1. - abs(n.y)) * (.35 + .5 * F) * (mat > 1.5 ? .5 : 1.);
      col2 += vec3(2.4, 1.3, .6) * exp(-length(lq - vec3(0., 21.5, 0.)) / .6) * .5;
      float fres = pow(1. - max(dot(n, -rd), 0.), 4.);
      col2 += vec3(.8, .35, .15) * fres * .3;
    } else {
      float strata = .8 + .25 * sin(q.y * 5. + noise(q.xz * .2) * 3.);
      vec3 alb = mix(vec3(.42, .15, .08), vec3(.3, .1, .06) * strata, smoothstep(.85, .5, n.y));
      alb *= .8 + .4 * noise(q.xz * .5);
      col2 = alb * vec3(1., .62, .35) * max(dot(n, sun), 0.) * sh * 1.3;
      col2 += alb * vec3(.18, .09, .14) * (.5 + .5 * n.y) * ao;
      col2 += alb * vec3(.4, .14, .06) * (.5 - .5 * n.y) * .3 * ao;
      col2 += alb * vec3(1., .35, .1) * max(dot(n, Lf), 0.) * fireL * ao;
      // backlit rim where the sun grazes the cliff tops
      col2 += vec3(1., .5, .2) * pow(1. - max(dot(n, -rd), 0.), 3.) * max(dot(rd, sun), 0.) * sh * .5;
    }
    vec3 haze = rrSky(vec3(rd.x, max(rd.y, .01), rd.z), F) * mix(.45, .9, smoothstep(150., 500., t));
    col = mix(col2, haze, 1. - exp(-t * .0038));
    gDepth = min(t * dot(rd, fw) * RR_DK, 49.);
  }

  // smoke columns from the besieged city
  {
    vec3 bmin = RR_CITY + vec3(-22., 0., -14.), bmax = RR_CITY + vec3(32., 48., 16.);
    vec3 inv = 1. / rd;
    vec3 t0 = (bmin - ro) * inv, t1 = (bmax - ro) * inv;
    vec3 tn = min(t0, t1), tf = max(t0, t1);
    float a = max(max(tn.x, tn.y), tn.z), b = min(min(min(tf.x, tf.y), tf.z), tHit);
    if (a < b) {
      float dt = (b - a) / 22.;
      float tt = a + dt * h21(p * 400.);
      float T = 1.;
      vec3 acc = vec3(0.);
      for (int i = 0; i < 22; i++) {
        vec3 q = ro + rd * tt;
        float den = rrSmokeD(q);
        if (den > .001) {
          float below = rrSmokeD(q - vec3(0., 2.5, 0.));
          float lit = exp(-below * 2.5);
          vec3 sc = mix(vec3(.025, .02, .035), vec3(1.1, .38, .1) * (.4 + 1.3 * F), lit * exp(-q.y * .16));
          sc += vec3(.3, .1, .04) * exp(-q.y * .25) * (.3 + F);
          float aa = 1. - exp(-den * dt * .55);
          acc += T * aa * sc;
          T *= 1. - aa;
          if (T < .03) break;
        }
        tt += dt;
      }
      col = col * T + acc;
    }
  }

  // cloud banks, lit from below by fire and the sunset
  if (rd.y > .01) {
    float a = (30. - ro.y) / rd.y, b = min((48. - ro.y) / rd.y, a + 420.);
    if (a < tHit) {
      float dt = (b - a) / 22.;
      float tt = a + dt * h21(p * 300. + 3.);
      float T = 1.;
      vec3 acc = vec3(0.);
      for (int i = 0; i < 22; i++) {
        vec3 q = ro + rd * tt;
        float den = rrCloudD(q);
        if (den > .002) {
          float below = rrCloudD(q - vec3(0., 4., 0.));
          float lit = exp(-below * 5.) * smoothstep(41., 31., q.y);
          float cityW = exp(-length(q.xz - RR_CITY.xz - vec2(20., 60.)) / 160.);
          vec3 under = vec3(1.25, .45, .14) * (.45 + .4 * cityW * (.4 + 1.4 * F)) + vec3(.5, .18, .06) * F;
          vec3 sc = mix(vec3(.03, .018, .04), under, lit);
          sc += vec3(1., .5, .2) * pow(max(dot(rd, sun), 0.), 12.) * (1. - den) * lit * .3;
          float aa = 1. - exp(-den * dt * .16);
          acc += T * aa * sc;
          T *= 1. - aa;
          if (T < .03) break;
        }
        tt += dt;
      }
      col = col * T + acc;
    }
  }

  // sun shafts through the cloud gaps
  {
    vec2 dv = p - vec2(-.43, -.07);
    float ang = atan(dv.y, dv.x);
    float sh = fbm3(vec2(ang * 7., 1.));
    col += vec3(.7, .32, .1) * smoothstep(.45, .8, sh) * exp(-length(dv) * 3.) * .18 * (hit ? .4 : 1.);
  }

  // fires in the city: halos rising over the ridge
  for (int k = 0; k < 7; k++) {
    float fk = float(k);
    vec3 fp = RR_CITY + vec3(-14. + fk * 4.8 + 2. * sin(fk * 5.3), 1.5, -3. + 4. * sin(fk * 2.7));
    float on = smoothstep(2. + fk * 1.8, 4. + fk * 1.8, uT);
    float fl = .75 + .25 * sin(uT * 7. + fk * 4.) * sin(uT * 3.1 + fk);
    vec3 w = fp - ro; float tt = dot(w, rd);
    float dd = length(w - rd * tt) / tt;
    col += vec3(1.5, .5, .12) * (exp(-dd / .004) * .9 + exp(-dd / .02) * .15) * on * fl;
  }
  col += vec3(.45, .16, .06) * exp(-max(rd.y, 0.) / .02) * (.2 + .3 * F);
  return col;
}
`;
