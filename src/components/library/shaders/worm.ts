// Painted scene: worm. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// Brockton Bay at night, raymarched. Skitter stands on a rooftop parapet; her feet are
// solved so they project to screen (0.18, -0.28) and she is ~0.26 tall on screen.
// Near set (roof, parapet, water tower, vents, figure + cape) is sphere-traced; the city
// below is a ray-traced grid of buildings (DDA) with emissive windows, a reflective bay,
// volumetric moonlit cloud and screen-space rain.
export const shader = /* glsl */ `
const float W_FL = 1.6;
const float W_S = -40.;     // street level (world y)
const float W_XL = -.5;     // left edge of our roof
const float W_DECK = -.55;  // roof deck height (parapet top is y = 0)
const float W_CS = 25.;     // city cell size
const vec3 W_NA = vec3(1., .5, .16);   // sodium

vec3 wF; float wHs; vec3 wMoon; vec3 wRo; vec3 wUU; vec3 wVV; vec3 wWW;
float wOpen; float wFl; float wMat; vec3 wMoonC; vec2 wFace;

float wss(float a, float b, float x){ float u = clamp((x - a) / (b - a), 0., 1.); return u * u * (3. - 2. * u); }

vec3 wRay(vec2 p){ return normalize(p.x * wUU + p.y * wVV + W_FL * wWW); }

float wN3(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3. - 2. * f);
  float n = i.x + i.y * 157. + i.z * 113.;
  return mix(mix(mix(h11(n), h11(n + 1.), f.x), mix(h11(n + 157.), h11(n + 158.), f.x), f.y),
             mix(mix(h11(n + 113.), h11(n + 114.), f.x), mix(h11(n + 270.), h11(n + 271.), f.x), f.y), f.z);
}
float wFbm3(vec3 p, int oct){
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++) { if (i >= oct) break; s += a * wN3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; }
  return s;
}

float wBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float wCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float wEll(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float wCyl(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }

// ── Skitter, local units: height 1, x right, y up, z facing ──
float wBody(vec3 q){
  vec3 qs = vec3(abs(q.x), q.y, q.z);
  float d = wEll(q - vec3(0., .912, .006), vec3(.06, .074, .07));
  d = smin(d, wEll(q - vec3(0., .9, .045), vec3(.052, .05, .04)), .015);            // mask front
  d = smin(d, wCap(q, vec3(0., .8, 0.), vec3(0., .87, .008), .032), .02);
  float torso = wEll(q - vec3(0., .69, 0.), vec3(.112, .12, .066));
  torso = smin(torso, wEll(q - vec3(0., .56, .004), vec3(.082, .09, .056)), .05);
  torso = smin(torso, wEll(q - vec3(0., .47, 0.), vec3(.098, .06, .06)), .04);
  d = smin(d, torso, .03);
  d = smin(d, length(qs - vec3(.122, .765, -.006)) - .046, .018);                    // shoulder plates
  d = smin(d, wCap(qs, vec3(.13, .755, 0.), vec3(.155, .575, -.012), .03), .02);
  d = smin(d, wCap(qs, vec3(.155, .575, -.012), vec3(.148, .405, .03), .025), .014);
  d = smin(d, wCap(qs, vec3(.054, .47, 0.), vec3(.07, .26, .012), .045), .03);
  d = smin(d, wCap(qs, vec3(.07, .26, .012), vec3(.078, .045, -.012), .033), .02);
  d = smin(d, wBox(qs - vec3(.078, .022, .018), vec3(.028, .018, .055)) - .01, .02);
  return d;
}
float wCape(vec3 q){
  float s = clamp((.8 - q.y) / .68, 0., 1.);
  float fl = wFbm3(vec3(q.x * 5., q.y * 4. - uT * .9, uT * .6), 2);
  float zc = -.072 - s * s * .3 - s * .05 + (fl - .5) * .16 * s + sin(q.x * 20. + s * 3. - uT * 1.7) * .03 * s;
  float xc = s * s * .1 + sin(q.y * 9. - uT * 2.3) * .015 * s;
  float hw = .118 + s * .17;
  float sheet = abs(q.z - zc) - .011 - (1. - s) * .012;
  float side = abs(q.x - xc) - hw;
  float hem = .13 + (wN3(vec3(q.x * 16., 3., uT * .7)) - .5) * .1;
  return max(sheet, max(side, max(q.y - .8, hem - q.y))) * .6;
}
vec3 wLocal(vec3 p){
  vec3 d = p - wF;
  vec2 r = vec2(wFace.y, -wFace.x);
  return vec3(dot(d.xz, r), d.y, dot(d.xz, wFace)) / wHs;
}

float wMap(vec3 p){
  // the roof block: parapet ring around a sunken deck
  vec3 bc = vec3((W_XL - .22 + 60.) * .5, -4., (wF.z + .22 - 20.) * .5);
  vec3 bh = vec3((60. - W_XL + .22) * .5, 4., (wF.z + .22 + 20.) * .5);
  vec3 ic = vec3((W_XL + .22 + 61.) * .5, W_DECK + 3., (wF.z - .22 - 21.) * .5);
  vec3 ih = vec3((61. - W_XL - .22) * .5, 3., (wF.z - .22 + 21.) * .5);
  float d = max(wBox(p - bc, bh), -wBox(p - ic, ih));
  d = min(d, wBox(p - vec3(30., -.03, wF.z), vec3(30.6, .03, .27)));   // coping lip
  wMat = 1.;
  // vent stacks, domain repeated
  vec3 vq = p - vec3(.3, W_DECK, wF.z - 1.9);
  float id = clamp(floor(vq.x / 1.25 + .5), 0., 2.);
  vq.x -= id * 1.25;
  float v = wCyl(vq - vec3(0., .26, 0.), .1, .26);
  v = min(v, wCyl(vq - vec3(0., .55, 0.), .17, .03));
  v = min(v, wBox(p - vec3(-.05, W_DECK + .2, wF.z - 4.), vec3(.35, .2, .3)) - .02);
  if (v < d) { d = v; wMat = 3.; }
  // water tower
  vec3 tq = p - vec3(3.9, W_DECK, wF.z - .7);
  float rr = length(tq.xz);
  float tb = max(rr - 1.3, abs(tq.y - 1.85) - 1.9);
  if (tb < .1) {
    vec3 lq = vec3(abs(tq.x), tq.y, abs(tq.z));
    float legs = wCap(lq, vec3(.42, 0., .42), vec3(.37, 1.62, .37), .045);
    legs = min(legs, wBox(tq - vec3(0., 1.62, 0.), vec3(.52, .03, .52)));
    legs = min(legs, wCap(lq, vec3(.41, .25, .41), vec3(.38, 1.3, -.38), .016));
    float ang = atan(tq.z, tq.x);
    vec2 dd = vec2(rr - .56 - .006 * smoothstep(.6, .9, cos(ang * 40.)), abs(tq.y - 2.27) - .62);
    float tank = min(max(dd.x, dd.y), 0.) + length(max(dd, 0.));
    float yh = tq.y - 2.27; yh -= .3 * clamp(floor(yh / .3 + .5), -2., 2.);
    float hoop = length(vec2(rr - .575, yh)) - .014;
    vec2 cq = vec2(rr, tq.y - 2.88);
    float cone = max(dot(cq - vec2(.64, 0.), normalize(vec2(.52, .64))), -cq.y);
    cone = min(cone, wCap(tq, vec3(0., 3.3, 0.), vec3(0., 3.55, 0.), .012));
    float tw = min(tank, legs);
    if (tw < d) { d = tw; wMat = tank < legs ? 2. : 3.; }
    float mt = min(hoop, cone);
    if (mt < d) { d = mt; wMat = 3.; }
  } else d = min(d, tb);
  // Skitter
  vec3 fd = p - wF;
  float bound = max(length(fd.xz) - .55 * wHs, max(-fd.y - .05, fd.y - 1.05 * wHs));
  if (bound < .2) {
    vec3 q = wLocal(p);
    float b = wBody(q) * wHs;
    if (b < d) { d = b; wMat = 4.; }
    float c = wCape(q) * wHs;
    if (c < d) { d = c; wMat = 5.; }
  } else d = min(d, bound + .1);
  return d;
}

vec3 wNormal(vec3 p, float e){
  vec2 k = vec2(1., -1.);
  return normalize(k.xyy * wMap(p + k.xyy * e) + k.yyx * wMap(p + k.yyx * e) + k.yxy * wMap(p + k.yxy * e) + k.xxx * wMap(p + k.xxx * e));
}
float wShadow(vec3 ro, vec3 rd){
  float res = 1., t = .02;
  for (int i = 0; i < 20; i++) {
    float h = wMap(ro + rd * t);
    res = min(res, 9. * h / t);
    t += clamp(h, .025, .45);
    if (res < .004 || t > 10.) break;
  }
  return clamp(res, 0., 1.);
}
float wAO(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 5; i++) {
    float h = .02 + .09 * float(i);
    o += (h - wMap(p + n * h)) * s; s *= .7;
  }
  return clamp(1. - 2.2 * o, 0., 1.);
}
float wMarch(vec3 ro, vec3 rd, float tmax, int steps){
  float t = .05;
  for (int i = 0; i < 110; i++) {
    if (i >= steps) break;
    float h = wMap(ro + rd * t);
    if (abs(h) < .0008 * t) return t;
    t += h * .9;
    if (t > tmax) break;
  }
  return -1.;
}

// ── sky ──
vec3 wSkyBg(vec3 rd){
  float y = rd.y;
  vec3 c = mix(vec3(.16, .175, .27), vec3(.028, .032, .075), wss(-.02, .5, y));
  c += vec3(.38, .18, .06) * exp(-max(y, 0.) * 14.) * wss(.25, -.6, rd.x) * .7;
  float md = max(dot(rd, wMoon), 0.);
  float mb = .85 + .55 * wOpen;
  c += wMoonC * (pow(md, 14.) * .28 + pow(md, 90.) * .45 + pow(md, 900.) * .9) * mb;
  return c;
}
vec4 wClouds(vec3 ro, vec3 rd){
  if (rd.y < .012) return vec4(0., 0., 0., 1.);
  float t0 = (150. - ro.y) / rd.y, t1 = (430. - ro.y) / rd.y;
  t1 = min(t1, t0 + 2200.);
  float dt = (t1 - t0) / 12.;
  float tt = t0 + dt * h21(gl_FragCoord.xy);
  float T = 1.; vec3 acc = vec3(0.);
  float cm = dot(rd, wMoon);
  float ang = acos(clamp(cm, -1., 1.));
  float ph = .25 + 1.6 * pow(max(cm, 0.), 6.) + 3. * pow(max(cm, 0.), 60.);
  vec3 boltD = wRay(vec2(.4, .1));
  float bolt = wFl * exp(-acos(clamp(dot(rd, boltD), -1., 1.)) * 9.);
  for (int i = 0; i < 12; i++) {
    vec3 pos = ro + rd * tt;
    float h = (pos.y - 150.) / 280.;
    float prof = wss(0., .25, h) * wss(1., .55, h);
    vec3 q = pos * .0042 + vec3(uT * .035, 0., uT * .01);
    float n = wFbm3(q, 4);
    float hole = wss(.07 + .1 * wOpen, .32 + .14 * wOpen, ang + (n - .5) * .35);
    float cov = mix(.74, .45, hole);
    float den = clamp((n - cov) * 3.5, 0., 1.) * prof;
    if (den > .005) {
      float nl = wFbm3(q + wMoon * .22, 2);
      float lt = exp(-clamp((nl - cov) * 3.5, 0., 1.) * 3.);
      vec3 sc = wMoonC * lt * ph * (.75 + .6 * wOpen);
      sc += vec3(.055, .055, .1) * (.6 + h);
      sc += vec3(.3, .14, .05) * (1. - h) * wss(.2, -.6, rd.x) * .7;
      sc += vec3(.7, .75, 1.1) * bolt * 2.5;
      float a = 1. - exp(-den * dt * .012);
      acc += T * a * sc; T *= 1. - a;
      if (T < .03) break;
    }
    tt += dt;
  }
  float far = exp(-t0 * .00035);
  return vec4(acc * far, mix(1., T, far));
}
vec3 wSky(vec3 rd){
  vec3 c = wSkyBg(rd);
  float md = dot(rd, wMoon);
  c += vec3(1.25, 1.27, 1.33) * (.8 + .35 * wOpen) * wss(.99984, .99989, md);
  vec4 cl = wClouds(wRo, rd);
  return c * cl.w + cl.rgb;
}

// ── the city: grid of buildings, ray traced with DDA ──
bool wLand(vec2 xz){ return xz.x < -5. - .025 * xz.y || xz.y > 1550.; }
bool wCell(vec2 cell, out vec3 bmin, out vec3 bmax, out float hs){
  vec2 c = (cell + .5) * W_CS;
  hs = h21(cell + 17.3);
  bmin = vec3(0.); bmax = vec3(0.);
  if (!wLand(c)) return false;
  if (c.x > -14. && c.y < 26.) return false;
  vec2 h2 = h22(cell * 1.7 + 3.1);
  if (h2.x < .1) return false;
  float H = 8. + 26. * hs * hs;
  float down = wss(-30., -260., c.x) * wss(120., 420., c.y) * (1. - wss(900., 1300., c.y));
  H += down * 150. * h2.y * h2.y + down * 20.;
  H = min(H, 26. + max(length(c) - 80., 0.) * .55);
  if (c.y > 1550.) H = 5. + 22. * hs * hs;
  if (h2.y > .88) H *= .45;    // gutted
  vec2 jc = c + (h22(cell + 9.) - .5) * 5.;
  vec2 hz = vec2(5.5) + h22(cell + 4.) * 4.;
  bmin = vec3(jc.x - hz.x, W_S, jc.y - hz.y);
  bmax = vec3(jc.x + hz.x, W_S + H, jc.y + hz.y);
  return true;
}
vec2 wBoxI(vec3 ro, vec3 rd, vec3 ird, vec3 bmin, vec3 bmax, out vec3 n){
  vec3 t0 = (bmin - ro) * ird, t1 = (bmax - ro) * ird;
  vec3 mn = min(t0, t1), mx = max(t0, t1);
  float tn = max(max(mn.x, mn.y), mn.z), tf = min(min(mx.x, mx.y), mx.z);
  n = -sign(rd) * step(mn.yzx, mn) * step(mn.zxy, mn);
  return vec2(tn, tf);
}
// kind (info.y): 1 building, 2 ground, 3 water, 4 crane
float wCity(vec3 ro, vec3 rd, int steps, out vec3 nor, out vec2 info){
  vec3 ird = 1. / (rd + vec3(1e-6));
  float best = 1e5; info = vec2(0.); nor = vec3(0., 1., 0.);
  if (rd.y < 0.) { best = (W_S - ro.y) / rd.y; vec2 g = (ro + rd * best).xz; info = vec2(0., wLand(g) ? 2. : 3.); }
  for (int k = 0; k < 2; k++) {
    vec3 b = k == 0 ? vec3(-7.5, W_S, 190.) : vec3(-11.5, W_S, 310.);
    float hgt = k == 0 ? 56. : 48.;
    vec3 n; vec2 r;
    r = wBoxI(ro, rd, ird, b - vec3(.9, 0., .9), b + vec3(.9, hgt, .9), n);
    if (r.x < r.y && r.x > 0. && r.x < best) { best = r.x; nor = n; info = vec2(0., 4.); }
    r = wBoxI(ro, rd, ird, b + vec3(-30., hgt - 2.5, -.7), b + vec3(13., hgt - 1., .7), n);
    if (r.x < r.y && r.x > 0. && r.x < best) { best = r.x; nor = n; info = vec2(0., 4.); }
    r = wBoxI(ro, rd, ird, b + vec3(6., hgt - 7., -1.6), b + vec3(12., hgt - 1., 1.6), n);
    if (r.x < r.y && r.x > 0. && r.x < best) { best = r.x; nor = n; info = vec2(0., 4.); }
    r = wBoxI(ro, rd, ird, b + vec3(-1.6, hgt - 6., -1.6), b + vec3(1.6, hgt - 2.5, 1.6), n);
    if (r.x < r.y && r.x > 0. && r.x < best) { best = r.x; nor = n; info = vec2(0., 4.); }
  }
  vec2 cell = floor(ro.xz / W_CS);
  vec2 sg = sign(rd.xz + 1e-7);
  vec2 tD = W_CS / max(abs(rd.xz), 1e-6);
  vec2 tM = ((cell + step(0., sg)) * W_CS - ro.xz) / (rd.xz + sg * 1e-7);
  float tc = 0.;
  for (int i = 0; i < 120; i++) {
    if (i >= steps || tc > best) break;
    vec3 bmin, bmax; float hs;
    if (wCell(cell, bmin, bmax, hs)) {
      vec3 n; vec2 r = wBoxI(ro, rd, ird, bmin, bmax, n);
      if (r.x < r.y && r.y > 0. && r.x < best) { best = max(r.x, 0.); nor = n; info = vec2(hs, 1.); }
    }
    if (tM.x < tM.y) { tc = tM.x; tM.x += tD.x; cell.x += sg.x; }
    else { tc = tM.y; tM.y += tD.y; cell.y += sg.y; }
    if (ro.y + rd.y * tc > 190. && rd.y > 0.) break;
  }
  if (info.y == 0.) return -1.;
  return best;
}

vec3 wShadeBld(vec3 pos, vec3 n, vec3 rd, float t, float hs){
  vec3 alb = vec3(.07, .068, .075) * (.6 + .7 * hs);
  float dif = max(dot(n, wMoon), 0.);
  float hgt = pos.y - W_S;
  vec3 col = alb * (wMoonC * dif * 1.1 + vec3(.06, .065, .11) * (.6 + .4 * n.y) + W_NA * 1.1 * exp(-hgt / 12.) * (1. - n.y));
  if (abs(n.y) < .5) {
    float u = dot(pos.xz, vec2(-n.z, n.x));
    vec2 g = vec2(u / 3.1, hgt / 3.5);
    vec2 gi = floor(g), gf = fract(g);
    float dens = .03 + .32 * h11(hs * 71.) * h11(hs * 13.);
    float on = step(1. - dens, h21(gi + hs * 91.));
    float win = step(.18, gf.x) * step(gf.x, .82) * step(.28, gf.y) * step(gf.y, .82) * step(1.5, hgt);
    float far = wss(120., 650., t);
    float wl = mix(on * win, dens * .4, far);
    vec3 wc = h21(gi + 3.) > .72 ? vec3(.85, .9, .8) : W_NA * 1.3;
    col += wc * wl * (.6 + .9 * h21(gi + 7.));
    col += wMoonC * .05 * win * (1. - on) * (1. - far) * dif;
  }
  return col;
}
vec3 wShadeGround(vec3 pos, float t){
  vec2 g = pos.xz / W_CS;
  vec2 f = (fract(g + .5) - .5) * W_CS;
  float lamp = step(.25, h21(floor(g + .5)));
  float pool = exp(-dot(f, f) / 55.) * lamp;
  return vec3(.02, .02, .025) + W_NA * pool * 1.1 * (1. - wss(200., 900., t) * .6);
}
vec3 wShadeWater(vec3 pos, vec3 rd, float t){
  float amp = .22 / (1. + t * .004);
  vec2 q = pos.xz * vec2(.05, .11) + vec2(uT * .12, -uT * .2);
  float e = .35;
  float n0 = noise(q), nx = noise(q + vec2(e, 0.)), nz = noise(q + vec2(0., e));
  float m0 = noise(q * 4.1 + 7.), mx = noise(q * 4.1 + 7. + vec2(e, 0.)), mz = noise(q * 4.1 + 7. + vec2(0., e));
  vec3 n = normalize(vec3(-(nx - n0 + (mx - m0) * .5) * amp * 6., 1., -(nz - n0 + (mz - m0) * .5) * amp * 6.));
  vec3 rr = reflect(rd, n);
  float fre = .03 + .97 * pow(1. - max(dot(-rd, n), 0.), 5.);
  vec3 refl = wSkyBg(rr);
  refl += vec3(1.3, 1.3, 1.4) * pow(max(dot(rr, wMoon), 0.), 260.) * 7. * (.8 + .7 * wOpen);
  vec3 cn; vec2 ci;
  float tr = wCity(pos + vec3(0., .1, 0.), rr, 28, cn, ci);
  if (tr > 0. && ci.y == 1.) refl = wShadeBld(pos + rr * tr, cn, rr, t + tr, ci.x);
  if (tr > 0. && ci.y == 4.) refl = vec3(.02, .022, .03);
  vec3 c = mix(vec3(.01, .015, .025), refl, fre);
  c += W_NA * .12 * exp(-max(pos.x + 5. + .025 * pos.z, 0.) * .3) * wss(400., 60., t);
  return c;
}
vec3 wShadeCrane(vec3 pos, vec3 n, vec3 rd){
  float fre = pow(clamp(1. + dot(rd, n), 0., 1.), 2.);
  return vec3(.03, .03, .04) + wMoonC * max(dot(n, wMoon), 0.) * .08 + wMoonC * fre * .1;
}

vec3 wFog(vec3 col, vec3 rd, float t, float y){
  float f = 1. - exp(-t * .0013);
  vec3 fc = wSkyBg(rd);
  float low = exp(-max(y - W_S, 0.) / 30.);
  fc = mix(fc, vec3(.3, .16, .07) + fc * .5, low * .55 * wss(.2, -.5, rd.x));
  return mix(col, fc, f);
}

// ── near set shading ──
vec3 wShadeNear(vec3 pos, vec3 rd, float t){
  wMap(pos);
  float mat = wMat;
  vec3 nor = wNormal(pos, .0008 * max(t, 1.));
  float sh = wShadow(pos + nor * .01, wMoon);
  float ao = wAO(pos, nor);
  float fre = pow(clamp(1. + dot(rd, nor), 0., 1.), 3.);
  float dif = max(dot(nor, wMoon), 0.);
  vec3 hal = normalize(wMoon - rd);
  vec3 bounce = normalize(vec3(-1., -.3, .25));
  vec3 alb = vec3(.07, .068, .075); float spec = .1; float shin = 16.; float rim = .5;
  vec3 emi = vec3(0.);
  if (mat < 1.5) {
    alb = vec3(.075, .072, .078) * (.7 + .5 * noise(pos.xz * 3.1 + pos.y * 2.)); rim = .12;
  } else if (mat < 2.5) {
    float ang = atan(pos.z - wF.z + .7, pos.x - 3.9);
    alb = vec3(.11, .07, .045) * (.75 + .4 * h11(floor(ang * 40. / TAU) + 3.));
    shin = 8.; spec = .05;
  } else if (mat < 3.5) {
    alb = vec3(.06, .065, .075); spec = .35; shin = 30.;
  } else if (mat < 4.5) {
    vec3 q = wLocal(pos);
    alb = vec3(.035, .038, .05);
    float seam = wss(.08, .0, abs(fract(q.y * 15.) - .5) - .38) * step(.42, q.y) * step(q.y, .82);
    alb *= 1. - .5 * seam;
    spec = 1.2; shin = 60.; rim = 1.;
    float l1 = length(q - vec3(.024, .912, .07)), l2 = length(q - vec3(-.024, .912, .07));
    emi = vec3(1.4, 1.05, .35) * wss(.03, .012, min(l1, l2)) * 3.;
  } else {
    alb = vec3(.014, .015, .022); spec = .12; shin = 10.; rim = .35;
  }
  float moonI = 1.5 + 1.2 * wOpen;
  vec3 col = alb * (wMoonC * dif * sh * moonI + vec3(.055, .06, .1) * (.6 + .4 * nor.y) * ao * 1.3
          + W_NA * max(dot(nor, bounce), 0.) * .45 * ao);
  col += wMoonC * spec * pow(max(dot(nor, hal), 0.), shin) * sh * moonI;
  float back = wss(.3, 1., dot(rd, wMoon));
  col += wMoonC * fre * rim * (.6 + 1.8 * wOpen + 3. * wFl) * back * mix(.5, 1., ao);
  col += emi;
  if (mat < 1.5 && nor.y > .9 && pos.y < W_DECK + .01) {
    float pn = fbm3(pos.xz * vec2(.9, 1.6) + 3.);
    float pud = wss(.5, .56, pn);
    vec3 rn = normalize(nor + vec3(noise(pos.xz * 30. + uT * 3.) - .5, 0., noise(pos.xz * 30. - uT * 3.) - .5) * .06 * pud);
    vec3 rr = reflect(rd, rn);
    float fr = mix(.05, .7, pud) * (.04 + .96 * pow(1. - max(dot(-rd, rn), 0.), 4.));
    float tr = wMarch(pos + rn * .02, rr, 14., 40);
    vec3 refl = tr > 0. ? vec3(.012, .013, .018) : wSkyBg(rr) * 1.1;
    col = mix(col, refl * .8, clamp(fr + pud * .3, 0., 1.));
  }
  return col;
}

vec3 scene(vec2 p){
  float t = uT;
  wOpen = wss(8., 17., t);
  float a = t - 18.3;
  wFl = step(0., a) * exp(-max(a, 0.) * 16.) + step(.11, a) * exp(-max(a - .11, 0.) * 11.) * .85
      + step(.32, a) * exp(-max(a - .32, 0.) * 5.) * .45 + step(-.08, a) * step(a, 0.) * .35;
  wMoonC = vec3(.6, .67, .95);

  wRo = vec3(0., 1.5, 0.);
  wWW = normalize(vec3(0., .0375, 1.));
  wUU = normalize(cross(vec3(0., 1., 0.), wWW));
  wVV = cross(wWW, wUU);
  vec3 rdF = wRay(vec2(.18, -.28));
  wF = wRo + rdF * (-wRo.y / rdF.y);
  float zf = dot(wF - wRo, wWW);
  wHs = .26 * zf / W_FL;
  wFace = normalize(vec2(-.9, .44));
  wMoon = wRay(vec2(.09, .24));

  vec3 rd = wRay(p);
  vec3 col;
  float depth = 50.;
  bool skyish = false;
  float tn = wMarch(wRo, rd, 30., 80);
  if (tn > 0.) {
    vec3 pos = wRo + rd * tn;
    col = wShadeNear(pos, rd, tn);
    col = mix(col, wSkyBg(rd) * .8, 1. - exp(-tn * .012));
    depth = tn * dot(rd, wWW);
  } else {
    vec3 n; vec2 info;
    float tc = wCity(wRo, rd, 96, n, info);
    if (tc > 0.) {
      vec3 pos = wRo + rd * tc;
      if (info.y == 1.) col = wShadeBld(pos, n, rd, tc, info.x);
      else if (info.y == 2.) col = wShadeGround(pos, tc);
      else if (info.y == 3.) col = wShadeWater(pos, rd, tc);
      else col = wShadeCrane(pos, n, rd);
      col = wFog(col, rd, tc, pos.y);
      depth = min(tc * dot(rd, wWW), 49.);
      skyish = tc > 900.;
    } else {
      col = wSky(rd);
      skyish = true;
    }
  }
  for (int k = 0; k < 2; k++) {
    vec3 lp = k == 0 ? vec3(-7.5, W_S + 57., 190.) : vec3(-11.5, W_S + 49., 310.);
    vec3 dl = normalize(lp - wRo);
    float an = acos(clamp(dot(rd, dl), -1., 1.));
    if (depth > 40.) col += vec3(1., .18, .08) * exp(-an / .0025) * (.7 + .3 * sin(t * 3. + float(k) * 2.));
  }
  float mg = pow(max(dot(rd, wMoon), 0.), 24.);
  col += wMoonC * mg * .08 * (1. + wOpen) * (depth < 49. ? 1. : 0.);

  if (wFl > .02 && skyish && p.y > -.075 && p.y < .16) {
    float xb = .4 + (abs(fract(p.y * 7. + .3) - .5) - .25) * .07 + (abs(fract(p.y * 21. + .1) - .5) - .25) * .03 + (noise(vec2(p.y * 60., 9.)) - .5) * .01;
    float db = abs(p.x - xb);
    float br = abs(p.x - (xb + (.1 - p.y) * .35 + (noise(vec2(p.y * 40., 1.)) - .5) * .02)) + step(p.y, .02) * 9. + step(.1, p.y) * 9.;
    db = min(db, br * 1.3);
    col += vec3(.85, .9, 1.2) * wss(.05, .4, wFl) * (exp(-db / .0035) * 6. + exp(-db / .018) * .35);
  }

  {
    vec2 rp = rot(.13) * p;
    float sheet = wss(.3, .75, fbm3(vec2(p.x * 1.6 + t * .35, p.y * .8 - t * .1)));
    float r1 = noise(vec2(rp.x * 70., rp.y * 2. + t * 6.));
    r1 *= wss(.3, .7, noise(vec2(rp.x * 70., rp.y * 6. + t * 16.)));
    float r2 = noise(vec2(rp.x * 48. + 7., rp.y * 1.2 + t * 4.3));
    r2 *= wss(.35, .75, noise(vec2(rp.x * 48. + 7., rp.y * 3.5 + t * 11.)));
    float rain = wss(.6, .85, r1) * .6 + wss(.64, .86, r2) * .7;
    rain *= .35 + .65 * sheet;
    vec3 rc = mix(wMoonC * .55, W_NA * .7, wss(-.1, -.5, p.y) * wss(.2, -.4, p.x));
    col += rc * rain * (.15 + .12 * wFl);
  }
  col += vec3(.35, .38, .55) * wFl * .07;
  // her lenses catch the light at the edge of her mask
  {
    vec2 rr = vec2(wFace.y, -wFace.x);
    vec3 lw = wF + vec3(rr.x * -.05 + wFace.x * .05, .915, rr.y * -.05 + wFace.y * .05) * wHs;
    vec3 v = lw - wRo;
    vec2 sp = vec2(dot(v, wUU), dot(v, wVV)) / dot(v, wWW) * W_FL;
    float dl = length((p - sp) * vec2(1., 1.4));
    col += vec3(1., .8, .3) * (exp(-dl / .003) * 1.3 + exp(-dl / .012) * .06) * (.7 + .3 * sin(t * 1.3));
  }
  gDepth = depth;
  return col;
}
`;
