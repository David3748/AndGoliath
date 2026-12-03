// Painted scene: wheel. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// A raymarched night over the Two Rivers: wind-combed hills, the Westwood, a
// village and its stone bridge, the Mountains of Mist; a volumetric storm that
// spirals open, and in its eye the Wheel of Time turning, the Pattern weaving.
export const shader = /* glsl */ `
const vec3 GOLD = vec3(.8, .72, 1.08);   // the Wheel's light: lavender-white
const vec3 SILV = vec3(.72, .8, 1.);

vec3 gW; vec3 gAx; vec3 gE1; vec3 gE2; vec3 gWx; vec3 gWy; vec3 gWz;
float gR; float gT; float gVx; float gWh; float gEyeR; float gSpin; float gWaterY;
vec3 gMoon;
vec3 gHouse[7];

// ── noise ────────────────────────────────────────────────
float hs(float n){ return fract(sin(n) * 43758.5453); }
float n3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  float n = i.x + i.y * 57. + i.z * 113.;
  return mix(mix(mix(hs(n), hs(n + 1.), f.x), mix(hs(n + 57.), hs(n + 58.), f.x), f.y),
             mix(mix(hs(n + 113.), hs(n + 114.), f.x), mix(hs(n + 170.), hs(n + 171.), f.x), f.y), f.z);
}
float ridged(vec2 p){
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++){ float n = 1. - abs(noise(p) * 2. - 1.); s += a * n * n; p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; }
  return s;
}
float box3(vec3 p, vec3 b){ vec3 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.); }

// ── terrain ──────────────────────────────────────────────
float streamZ(float x){ return 34. + 3. * sin(x * .1); }
float groundH(vec2 q){
  float h = 1.9 * exp(-(q.x * q.x * .0025 + q.y * q.y * .012));
  h += .9 * sin(q.x * .13 + 1.) * sin(q.y * .11 + .4);
  h += 1.5 * (fbm3(q * .045 + 3.) - .5);
  float sz = q.y - streamZ(q.x);
  h -= 1.4 * exp(-sz * sz * .25) + .5 * exp(-sz * sz * .03);
  if (q.y > 35.) h += 2.2 * sstep(35., 70., q.y) * fbm3(q * .03 + 7.);
  if (q.y > 60.) h += 13. * sstep(72., 112., q.y) * pow(ridged(q * .02 + vec2(3., 1.)), 1.7) * (1. + .35 * sin(q.x * .025 + 1.));
  return h;
}
vec2 gCam;
float furH(vec2 q){
  float k = exp(-length(q - gCam) * .12);
  if (k < .02) return 0.;
  float gust = noise(q * vec2(.25, .4) - vec2(gT * .6, gT * .1));
  return k * (.05 + .08 * noise(vec2(q.x * 1.6 + q.y * .8 * gust - gT * .8, q.y * 1.)) * (.5 + gust));
}
float forestH(vec2 q){
  float m = sstep(-4., -10., q.x + .15 * q.y) * sstep(9., 15., q.y) * sstep(75., 58., q.y);
  if (m <= 0.) return 0.;
  float c = fbm3(q * .42);
  return m * (2.4 + 2.2 * c * c + .5 * noise(q * 1.3));
}
float houseD(vec3 p){
  float d = 1e3;
  if (length(p.xz - vec2(17., 48.)) > 14.) return d;
  for (int i = 0; i < 7; i++){
    vec3 lp = p - gHouse[i];
    float an = h11(float(i) * 7.31 + .13) * 1.4 - .7;
    lp.xz = rot(an) * lp.xz;
    float body = box3(lp - vec3(0., .55, 0.), vec3(1.15, .8, .85));
    float roof = max(abs(lp.z) - 1., max(abs(lp.x) * .85 + (lp.y - 2.35), -(lp.y - 1.3)));
    float chim = box3(lp - vec3(.6, 2.1, .3), vec3(.16, .45, .16));
    d = min(d, min(min(body, roof * .7), chim));
  }
  return d;
}
float bridgeD(vec3 p){
  vec3 lp = p - vec3(6., gWaterY + .45, streamZ(6.));
  if (length(lp) > 8.) return 1e3;
  float d = box3(lp, vec3(.75, .55, 3.));
  d = max(d, -(length(lp.yz - vec2(-1.3, 0.)) - 1.5));
  float par = box3(vec3(abs(lp.x) - .68, lp.y - .65, lp.z), vec3(.07, .12, 3.));
  return min(d, par);
}
float waterD(vec3 p){
  float sz = p.z - streamZ(p.x);
  if (abs(sz) > 4.5) return 1e3;
  return p.y - (groundH(vec2(p.x, streamZ(p.x))) + .3);
}
float mapT(vec3 p){
  float g = groundH(p.xz) + forestH(p.xz);
  float d = (p.y - g) * .5;
  d = min(d, houseD(p));
  d = min(d, bridgeD(p));
  d = min(d, waterD(p));
  return d;
}
vec3 normT(vec3 p, float t){
  float h = .004 * t + .01; vec2 k = vec2(1., -1.);
  return normalize(k.xyy * mapT(p + k.xyy * h) + k.yyx * mapT(p + k.yyx * h) + k.yxy * mapT(p + k.yxy * h) + k.xxx * mapT(p + k.xxx * h));
}
float softShadow(vec3 ro, vec3 rd){
  float res = 1., t = .3;
  for (int i = 0; i < 20; i++){
    float h = mapT(ro + rd * t);
    res = min(res, 7. * h / t);
    t += clamp(h * 1.2, .35, 7.);
    if (res < .005 || t > 90.) break;
  }
  return clamp(res, 0., 1.);
}
float calcAO(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 5; i++){
    float h = .15 + .35 * float(i);
    o += (h - mapT(p + n * h)) * s; s *= .7;
  }
  return clamp(1. - 1.1 * o, 0., 1.);
}

// ── sky and storm ────────────────────────────────────────
vec3 skyCol(vec3 rd){
  vec3 c = mix(vec3(.06, .065, .12), vec3(.02, .022, .045), sstep(-.02, .5, rd.y));
  float md = dot(rd, gMoon);
  c += vec3(.55, .65, .85) * (pow(max(md, 0.), 900.) * 3. + pow(max(md, 0.), 60.) * .35) * (1. - .7 * gWh);
  // the eye: deep sky with radiant light from the Wheel
  float ca = dot(rd, gAx);
  float ang = acos(clamp(ca, -1., 1.));
  vec2 sp = vec2(dot(rd, gE1), dot(rd, gE2));
  float pa = atan(sp.y, sp.x);
  float rays = .5 + .5 * sin(pa * 9. + sin(pa * 4. + gT * .2) * 1.6 - gT * .1);
  float eyeA = gEyeR;
  float inEye = sstep(eyeA * 1.15, eyeA * .5, ang) * gVx;
  vec3 deep = mix(vec3(.03, .025, .08), vec3(.1, .05, .14), n3(vec3(sp * 20., gT * .05)));
  deep += GOLD * exp(-ang / .07) * (.3 + .7 * rays) * (.9 - .5 * gWh);
  deep += vec3(.9, .86, 1.15) * (1. - gWh) * (1.8 * exp(-ang / (eyeA * .3 + .005)) + .7 * rays * rays * exp(-ang / (eyeA * .7 + .01)));
  c = mix(c, deep, inEye);
  // light pouring through the opening storm
  c += vec3(.85, .8, 1.1) * (exp(-ang / (eyeA * .5 + .008)) * 1.3 + exp(-ang / .12) * .25 * (.6 + .4 * rays)) * gVx * (1. - .7 * gWh);
  return c;
}
vec3 gRo;
float gRA;
// storm coordinates: a cone of swirl around the line of sight to the Wheel
vec3 stormP(vec3 p){
  vec3 v = p - gRo;
  float al = max(dot(v, gAx), 1.);
  vec2 uv = vec2(dot(v, gE1), dot(v, gE2));
  float rA = length(uv) / al;
  gRA = rA;
  float sw = gVx * 2.4 / (rA / .25 + .35) + gSpin * .45 / (rA / .25 + .5);
  uv = rot(sw) * uv;
  vec3 q = gRo + gAx * al + gE1 * uv.x + gE2 * uv.y;
  q.x -= gT * (9. - 7. * gVx);
  q *= .028; q.y *= 1.6;
  return q;
}
float eyeCut(float rA){ return gVx * 2.2 * sstep(gEyeR, gEyeR * .7, rA); }
float cloudDen(vec3 p){
  vec3 q = stormP(p);
  float n = n3(q) * .55 + n3(q * 2.3 + 4.1) * .3 + n3(q * 5.1 + 1.3) * .15;
  float hb = sstep(5., 16., p.y) * sstep(95., 45., p.y);
  float mh = pow(max(dot(normalize(p - gRo), gMoon), 0.), 60.) * (1. - gVx);
  return (n - .53 + .1 * sstep(20., 45., p.y) - .35 * mh) * hb * 3. - eyeCut(gRA);
}
float cloudLite(vec3 p){
  vec3 q = stormP(p);
  float n = n3(q) * .65 + n3(q * 2.3 + 4.1) * .35;
  return (n - .53 + .1 * sstep(20., 45., p.y)) * sstep(5., 16., p.y) * 3. - eyeCut(gRA);
}
vec4 clouds(vec3 ro, vec3 rd, float tMax){
  if (rd.y < .005) return vec4(0., 0., 0., 1.);
  float t0 = max((5. - ro.y) / rd.y, 0.);
  float t1 = min(min((95. - ro.y) / rd.y, tMax), 520.);
  if (t1 <= t0) return vec4(0., 0., 0., 1.);
  float dt = (t1 - t0) / 24.;
  float t = t0 + dt * h21(gl_FragCoord.xy);
  vec3 acc = vec3(0.); float T = 1.;
  vec3 mcol = vec3(.38, .45, .72) * (1. - .8 * gVx);
  for (int i = 0; i < 24; i++){
    vec3 p = ro + rd * t;
    float d = cloudDen(p);
    if (d > 0.){
      vec3 toW = gW - p; float dW = length(toW); toW /= dW;
      vec3 L = normalize(mix(gMoon, toW, sstep(.2, .7, gVx)));
      float dl = cloudLite(p + L * 7.);
      float beer = exp(-max(dl, 0.) * 4.);
      float powder = 1. - exp(-d * 4.);
      float wl = exp(-max(gRA - gEyeR * .8, 0.) / .07) * gVx * (.8 + .2 * gWh) * (1. + 5. * pow(max(dot(rd, toW), 0.), 30.));
      float ph = 1. + 4. * pow(max(dot(rd, gMoon), 0.), 10.);
      vec3 lc = (mcol * ph + vec3(.62, .52, 1.) * wl) * beer * powder * 2.;
      lc += vec3(.02, .02, .045) * (.3 + .7 * sstep(5., 40., p.y));
      lc += vec3(.45, .12, .35) * wl * .25 * (1. - beer);
      float a = 1. - exp(-d * dt * .22);
      acc += T * a * lc;
      T *= 1. - a;
      if (T < .03) break;
    }
    t += dt;
  }
  return vec4(acc, T);
}

// ── the Wheel ────────────────────────────────────────────
vec3 thrCol(float k){
  k = mod(k, 4.);
  if (k < 1.) return vec3(.82, .72, 1.25);   // lavender
  if (k < 2.) return vec3(1.3, .5, 1.);      // pink
  if (k < 3.) return vec3(.6, 1.1, 1.25);    // cyan
  return vec3(1.25, .85, .35);               // one gold
}
float threads(vec3 q, out vec3 tc){
  float best = 1e3; tc = vec3(0.);
  float reach = min((gT - 10.6) * .42, 1.9);
  if (reach <= 0.) return best;
  for (int g = 0; g < 5; g++){
    float fg = float(g);
    float h1 = h11(fg * 7.31 + 2.2), h2 = h11(fg * 3.17 + 9.4), h3 = h11(fg * 5.93 + 4.1);
    vec2 xy = rot((h1 - .5) * .8 + (fg - 2.) * .13) * q.xy;
    float x = xy.x;
    if (abs(x) > reach) continue;
    float yc = (fg - 2.) * .34 + (h2 - .5) * .15 + .08 * sin(x * 1.3 + gT * .3 + fg);
    float zc = (h3 - .5) * .5 + .12 * cos(x * 1.1 + fg);
    float k = 5. + 3. * h3, A = .05 + .02 * h1;
    float inv = inversesqrt(1. + A * A * k * k);
    for (int s = 0; s < 3; s++){
      float ph = x * k - gT * (.8 + .5 * h2) + float(s) * 2.0944;
      vec2 o = vec2(xy.y - yc - A * sin(ph), q.z - zc - A * cos(ph));
      float d = length(o) * inv;
      if (d < best){ best = d; tc = thrCol(g == 2 && s == 1 ? 3. : mod(fg + float(s), 3.)); }
    }
  }
  return best;
}
// distance in R units; mat: 0 metal serpent rim, 1 emissive light-thread
float wheelD(vec3 q, out float mat){
  float rho = length(q.xy);
  float as = atan(q.x, q.y);
  float s = fract(as / TAU);
  float grow = sstep(10., 14.5, gT) * 1.04;
  // the serpent rim, tapering to its tail
  float taper = mix(1., .35, sstep(.55, .995, s));
  float ta = atan(q.z, rho - 1.);
  float rim = length(vec2(rho - 1., q.z)) - .048 * taper;
  rim = (s > .012 && s < .996 && s < grow) ? rim : 1.;
  float ha = .1;
  vec3 hl = q - vec3(sin(ha), cos(ha), 0.);
  vec3 fwd = vec3(-cos(ha), sin(ha), 0.);
  float hf = dot(hl, fwd);
  float hr = length(hl - fwd * hf);
  float head = length(vec2(hf * .75, hr)) - .062 + .03 * sstep(-.02, .08, hf);
  head = grow > 1. ? head : 1.;
  float d = min(rim, head);
  mat = 0.;
  // seven spokes, each woven of three strands
  float sec = TAU / 7.;
  float a = atan(q.y, q.x) - gT * .1;
  float a2 = mod(a + sec * .5, sec) - sec * .5;
  vec2 sp = vec2(rho * cos(a2), rho * sin(a2));
  float u = sp.x;
  float spk = length(vec2(sp.y, q.z)) - .009 * (1.3 - .5 * u);
  for (int i = 0; i < 3; i++){
    float ph = u * 6. - gT * .8 + float(i) * 2.0944;
    vec2 c = vec2(cos(ph), sin(ph)) * .024 * (1.3 - .5 * u);
    spk = min(spk, length(vec2(sp.y, q.z) - c) - .005);
  }
  spk = max(spk, max(.1 - u, u - .96));
  // braided filigree ring, inner rings, hub
  float ph2 = a * 14.;
  vec2 rz = vec2(rho - .86, q.z);
  vec2 bo = vec2(cos(ph2), sin(ph2)) * .016;
  float fil = min(length(rz - bo), length(rz + bo)) - .005;
  fil = min(fil, length(vec2(rho - .76, q.z)) - .006);
  fil = min(fil, length(vec2(rho - .2, q.z)) - .01);
  float hub = length(q * vec3(1., 1., 1.8)) - .09;
  float lt = min(min(spk, fil), hub);
  lt = gT > 10.5 ? lt : 1e3;
  if (lt < d){ d = lt; mat = 1.; }
  return d;
}
vec4 wheelMarch(vec3 ro, vec3 rd, float tMax, out vec3 glow){
  glow = vec3(0.);
  // march in the wheel's local frame (units of R), clipped to a thin slab
  vec3 rel = (ro - gW) / gR;
  vec3 o = vec3(dot(rel, gWx), dot(rel, gWy), dot(rel, gWz));
  vec3 d = vec3(dot(rd, gWx), dot(rd, gWy), dot(rd, gWz));
  float tm = tMax / gR;
  float b = dot(o, d), c = dot(o, o) - 3.6, h = b * b - c;
  if (h < 0.) return vec4(0.);
  h = sqrt(h);
  float ta = -b - h, tb = -b + h;
  float za = (-.42 - o.z) / d.z, zb = (.42 - o.z) / d.z;
  ta = max(ta, min(za, zb)); tb = min(min(tb, max(za, zb)), tm);
  if (tb <= ta) return vec4(0.);
  float t = ta + .004 * h21(gl_FragCoord.xy);
  float wk = sstep(10.5, 14.5, gT);
  float thrA = sstep(10.8, 13.5, gT);
  float mat = 0.;
  for (int i = 0; i < 42; i++){
    vec3 q = o + d * t;
    float rq = length(q.xy);
    float dw = 1e3;
    if (rq < 1.15 && abs(q.z) < .2) dw = wheelD(q, mat);
    else dw = max(max(rq - 1.12, abs(q.z) - .15), .01);
    vec3 tc; float dt3 = threads(q, tc);
    float fade = sstep(1.9, 1.3, rq);
    float stp = clamp(min(dw, dt3) * .85, .004, .09);
    glow += tc * (exp(-dt3 / .004) * .7 + exp(-dt3 / .025) * .04) * thrA * fade * stp / .01;
    glow += GOLD * exp(-dw / .03) * (mat > .5 ? .06 : .025) * wk * stp / .01;
    if (dw < .002){
      if (mat > .5) return vec4(mix(GOLD, vec3(1., .9, .75), .35) * 1.7 * wk, 1.);
      vec3 e = vec3(.002, 0., 0.); float m2;
      vec3 n = normalize(vec3(wheelD(q + e.xyy, m2) - wheelD(q - e.xyy, m2), wheelD(q + e.yxy, m2) - wheelD(q - e.yxy, m2), wheelD(q + e.yyx, m2) - wheelD(q - e.yyx, m2)));
      vec3 nw = normalize(gWx * n.x + gWy * n.y + gWz * n.z);
      vec3 rf = reflect(rd, nw);
      float as = atan(q.x, q.y);
      vec3 base = mix(SILV * .9, GOLD, .6 + .4 * sin(as + gT * .25));
      float fres = pow(1. - max(dot(nw, -rd), 0.), 3.);
      vec3 env = skyCol(rf);
      vec3 toC = normalize(-(gWx * q.x + gWy * q.y + gWz * q.z));
      float inner = max(dot(nw, toC), 0.);
      float sweep = .5 + .5 * sin(as * 2. - gT * .9);
      vec3 col = base * (.25 + 1.2 * inner) * wk + base * env * .8;
      col += (base + .3) * pow(max(dot(rf, toC), 0.), 10.) * (1. + 2. * sweep) * wk;
      col += SILV * fres * 1.1 * wk;
      float ta2 = atan(q.z, length(q.xy) - 1.);
      vec2 sg = vec2(as * 26. / (1. - .6 * sstep(.55, 1., fract(as / TAU))), ta2 * 1.6);
      sg.x += floor(sg.y) * .5;
      float sc = length((fract(sg) - vec2(.5, .9)) * vec2(1., .8));
      col *= .85 + .15 * sin(ta2 * 3.);
      vec3 eyeP = vec3(sin(.1), cos(.1), 0.) + vec3(-cos(.1), sin(.1), 0.) * .03 + vec3(0., .02, .04);
      col += vec3(2.5, .4, .15) * exp(-length(q - eyeP) / .008);
      return vec4(col, 1.);
    }
    t += stp;
    if (t > tb) break;
  }
  return vec4(0.);
}

// ── shading the land ─────────────────────────────────────
vec3 shadeLand(vec3 p, vec3 rd, float t){
  vec3 n = normT(p, t);
  float g = groundH(p.xz), f = forestH(p.xz);
  float hd = houseD(p), bd = bridgeD(p), wd = waterD(p);
  int mat = 1;
  if (f > .2 && p.y > g + .3) mat = 2;
  if (p.z > 62. && g > 3.) mat = 3;
  if (hd < .05) mat = 4;
  if (bd < .05) mat = 5;
  if (wd < .02) mat = 6;
  vec3 Lw = normalize(gW - p);
  vec3 Ls = normalize(mix(gMoon, Lw, gWh));
  vec3 mcol = vec3(.6, .72, 1.05) * (1. - .55 * gWh);
  vec3 wcol = GOLD * .85 * gWh;
  if (mat == 6){
    vec3 nn = normalize(vec3(.06 * (noise(p.xz * vec2(2., 6.) + gT) - .5), 1., .06 * (noise(p.xz * 3. - gT) - .5)));
    vec3 rf = reflect(rd, nn);
    return skyCol(rf) * .9 + GOLD * gWh * .6 * pow(max(dot(rf, Lw), 0.), 12.) + vec3(.03, .04, .07) + vec3(.4, .5, .8) * .3 * pow(max(dot(rf, gMoon), 0.), 8.) * (1. - gWh);
  }
  float sh = softShadow(p + n * .05, Ls);
  float ao = calcAO(p, n);
  vec3 alb = vec3(.04, .07, .045);
  vec3 em = vec3(0.);
  float spec = 0.;
  if (mat == 1){
    // long grass: gusts roll downwind; blades lean and flash pale undersides
    vec2 wind = p.xz * vec2(1., .6);
    float gust = fbm3(wind * .14 - vec2(gT * .55, gT * .1));
    gust = sstep(.42, .72, gust + .18 * sin(p.x * .6 - gT * 2.4 + p.z * .2));
    float blade = noise(vec2(p.x * .9 - gT * 1.5, p.z * 5.));
    alb = mix(vec3(.035, .06, .04), vec3(.09, .12, .08), gust) * (.7 + .6 * blade);
    n = normalize(n + vec3(.35 * gust + .15, 0., .1 * (blade - .5)));
    spec = .25 + .6 * gust;
    em = (vec3(.45, .55, .85) * (1. - .6 * gWh) + GOLD * gWh) * vec3(.7, 1., .82) * gust * (.06 + .16 * exp(-t * .07)) * (.3 + blade);
  } else if (mat == 2){
    alb = vec3(.018, .03, .028) * (.7 + .6 * noise(p.xz * 2.));
  } else if (mat == 3){
    float snow = sstep(.55, .8, n.y + .15 * noise(p.xz * .5)) * sstep(6., 12., p.y);
    alb = mix(vec3(.06, .065, .08), vec3(.55, .6, .72), snow);
  } else if (mat == 4){
    float bestD = 1e3; int bi = 0;
    for (int i = 0; i < 7; i++){ float dd = length(p.xz - gHouse[i].xz); if (dd < bestD){ bestD = dd; bi = i; } }
    vec3 lp = p - gHouse[bi];
    float an = h11(float(bi) * 7.31 + .13) * 1.4 - .7;
    lp.xz = rot(an) * lp.xz;
    bool isRoof = lp.y > 1.33;
    alb = isRoof ? vec3(.11, .075, .045) * (.7 + .5 * noise(vec2(lp.x * 10., lp.y * 3.))) : vec3(.2, .19, .17);
    float wy = 1. - sstep(.17, .23, abs(lp.y - .7));
    float win = (1. - sstep(.14, .2, abs(abs(lp.x) - .5))) * wy;
    win = max(win, (1. - sstep(.14, .2, abs(lp.z))) * wy * step(1.05, abs(lp.x)));
    win *= isRoof ? 0. : step(.3, h11(float(bi) * 3.7 + 1.1));
    em = vec3(2.6, 1.1, .38) * win;
  } else if (mat == 5){
    alb = vec3(.17, .16, .15) * (.7 + .5 * noise(p.xy * vec2(4., 8.)));
  }
  float dm = max(dot(n, gMoon), 0.), dw = max(dot(n, Lw), 0.);
  float shM = mix(sh, 1., gWh * .7), shW = mix(1., sh, gWh);
  vec3 lig = mcol * dm * shM + wcol * dw * shW;
  lig += vec3(.08, .1, .18) * (.5 + .5 * n.y) * ao;
  lig += vec3(.03, .025, .02) * (.5 - .5 * n.y) * ao;
  // backlit rim light on every edge
  float fres = pow(1. - max(dot(n, -rd), 0.), 3.);
  lig += (mcol * (.5 + .5 * dot(rd, gMoon)) + wcol * (.5 + .5 * dot(rd, Lw))) * fres * (1.2 + spec) * max(sh, .25);
  vec3 hh = normalize(Lw - rd);
  vec3 col = alb * lig + em;
  col += wcol * pow(max(dot(n, hh), 0.), 16.) * spec * .25 * shW;
  return col;
}

vec3 scene(vec2 p){
  gT = uT;
  gVx = sstep(6.5, 12., gT);
  gWh = sstep(9.5, 15., gT);
  float xx = clamp((gT - 7.) / 5., 0., 1.);
  gSpin = 5. * (xx * xx * xx - .5 * xx * xx * xx * xx) + max(gT - 12., 0.);
  gMoon = normalize(vec3(.38, .26, 1.));

  // camera on a hilltop, drifting forward in the wind
  vec3 ro = vec3(sin(gT * .07) * .4, 0., gT * .06);
  gCam = vec2(1e4);
  ro.y = groundH(ro.xz) + .85;
  gCam = ro.xz;
  gRo = ro;
  vec3 fw = normalize(vec3(0., .06, 1.));
  vec3 rt = normalize(cross(vec3(0., 1., 0.), fw));
  vec3 up = cross(fw, rt);
  float fl = 1.5;
  vec3 rd = normalize(fw * fl + rt * p.x + up * p.y);

  // the Wheel's place in the sky (screen (0, .12))
  vec3 wd = normalize(fw * fl + up * .12);
  gW = ro + wd * 150.;
  gR = .33 / fl * 150.;
  gAx = wd;
  gE1 = normalize(cross(vec3(0., 1., 0.), gAx));
  gE2 = cross(gAx, gE1);
  gEyeR = .27 * sstep(7.5, 13., gT);
  float yaw = .5 + .06 * sin(gT * .2), pit = .16;
  gWz = normalize(vec3(sin(yaw) * cos(pit), sin(pit), -cos(yaw) * cos(pit)));
  gWx = normalize(cross(gWz, vec3(0., 1., 0.)));
  gWy = cross(gWx, gWz);

  gWaterY = groundH(vec2(6., streamZ(6.))) + .3;
  for (int i = 0; i < 7; i++){
    float fi = float(i);
    vec2 hp = vec2(10. + fi * 2.1 + 1.5 * sin(fi * 2.3), 46. + 3. * cos(fi * 1.7) + fi * .6);
    gHouse[i] = vec3(hp.x, groundH(hp) - .1, hp.y);
  }

  // primary march
  float t = .3, tHit = -1.;
  for (int i = 0; i < 80; i++){
    vec3 q = ro + rd * t;
    float d = mapT(q);
    if (d < .002 * t){ tHit = t; break; }
    t += max(d, .01 + .002 * t);
    if (t > 260. || q.y > 40.) break;
  }
  if (tHit < 0. && t < 260. && (ro + rd * t).y < 40.) tHit = t;

  vec3 col;
  vec3 fogC = vec3(.07, .075, .13);
  float ca = max(dot(rd, gAx), 0.);
  fogC += GOLD * gWh * (pow(ca, 40.) * .35 + pow(ca, 6.) * .05);
  fogC += vec3(.4, .5, .75) * pow(max(dot(rd, gMoon), 0.), 6.) * .12 * (1. - gWh);
  float tEnd = tHit > 0. ? tHit : 1e4;
  if (tHit > 0.){
    vec3 pos = ro + rd * tHit;
    col = shadeLand(pos, rd, tHit);
    float fa = 1. - exp(-tHit * .007);
    float mist = (1. - exp(-tHit * .03)) * exp(-max(pos.y + 1., 0.) * 1.2) * .25 * sstep(.35, .75, fbm3(pos.xz * .12 - vec2(gT * .4, 0.)));
    col = mix(col, fogC, clamp(fa + mist, 0., 1.));
    gDepth = min(tHit * .35, 49.);
  } else {
    col = skyCol(rd);
  }

  // the Wheel and the Pattern
  if (gWh > 0.){
    vec3 glow;
    vec4 wc = wheelMarch(ro, rd, tEnd, glow);
    col = mix(col, wc.rgb, wc.a);
    col += glow;
    if (wc.a > .5) gDepth = 49.;
  }

  // volumetric storm
  vec4 cl = clouds(ro, rd, tEnd);
  col = col * cl.a + cl.rgb;
  if (cl.a < .5) gDepth = 50.;
  return col;
}
`;
