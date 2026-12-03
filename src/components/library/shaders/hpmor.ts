// Painted scene: hpmor. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// Azkaban, raymarched: the floor of a vast masonry shaft open to a storm. Harry (feet solved
// to screen (0,-0.33), ~0.2 tall) raises his wand; two Dementors lean in from either side.
// From 7 s his true Patronus grows from the wand tip into a standing human figure of light
// (centre at screen (0, 0), ~0.55 tall). It is the scene's light source: soft shadows, AO,
// volumetric in-scatter with occluder shadows. From 12 s the Dementors burn away.
export const shader = /* glsl */ `
const float H_FL = 1.1;
vec3 hRo, hUU, hVV, hWW;
vec3 hH; float hHs; vec3 hPc; float hPs; vec3 hTip; vec3 hL;
float hIgn, hBurn, hFrost, hLI, hMat, hEdge;

float hss(float a, float b, float x){ float u = clamp((x - a) / (b - a), 0., 1.); return u * u * (3. - 2. * u); }
vec3 hRay(vec2 p){ return normalize(p.x * hUU + p.y * hVV + H_FL * hWW); }
float hN3(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3. - 2. * f);
  float n = i.x + i.y * 157. + i.z * 113.;
  return mix(mix(mix(h11(n), h11(n + 1.), f.x), mix(h11(n + 157.), h11(n + 158.), f.x), f.y),
             mix(mix(h11(n + 113.), h11(n + 114.), f.x), mix(h11(n + 270.), h11(n + 271.), f.x), f.y), f.z);
}
float hFbm(vec3 p, int oct){
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++) { if (i >= oct) break; s += a * hN3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; }
  return s;
}
float hBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float hCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float hEll(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }

// ── Harry: local height 1, facing +z (away from camera) ──
float hHarry(vec3 q){
  vec3 qs = vec3(abs(q.x), q.y, q.z);
  float d = hEll(q - vec3(0., .885, 0.), vec3(.088, .098, .092));
  d = smin(d, hEll(q - vec3(0., .93, -.01), vec3(.1, .07, .1)) + (hN3(q * 40.) - .5) * .02, .03); // messy hair
  float sy = clamp(q.y / .74, 0., 1.);
  float robe = max(length(q.xz * vec2(1., 1.25)) - mix(.2, .1, sy) - (hN3(vec3(q.x * 14., q.y * 3., q.z * 14.)) - .5) * .02, max(q.y - .74, .06 - q.y));
  d = smin(d, robe * .8, .05);
  d = smin(d, hEll(q - vec3(0., .7, 0.), vec3(.14, .06, .08)), .04);
  d = smin(d, hCap(q, vec3(-.13, .71, 0.), vec3(-.16, .44, .02), .03), .02);
  d = smin(d, hCap(q, vec3(.13, .71, 0.), vec3(.21, .86, .12), .032), .02);
  d = smin(d, hCap(q, vec3(.21, .86, .12), vec3(.25, 1.03, .24), .027), .015);
  d = min(d, hCap(qs, vec3(.05, .08, 0.), vec3(.055, .0, .03), .03));
  return d;
}
float hWand(vec3 q){ return hCap(q, vec3(.25, 1.03, .24), vec3(.29, 1.17, .37), .008); }

// ── the Patronus: a standing human of light, local height 1, facing the camera ──
float hPat(vec3 q){
  vec3 qs = vec3(abs(q.x), q.y, q.z);
  float d = hEll(q - vec3(0., .915, 0.), vec3(.062, .074, .068));
  d = smin(d, hCap(q, vec3(0., .8, 0.), vec3(0., .87, 0.), .03), .02);
  float torso = hEll(q - vec3(0., .69, 0.), vec3(.115, .125, .07));
  torso = smin(torso, hEll(q - vec3(0., .54, 0.), vec3(.085, .1, .06)), .05);
  d = smin(d, torso, .03);
  float sy = clamp((.5 - q.y) / .5, 0., 1.);
  float robe = max(length(q.xz * vec2(1., 1.3)) - mix(.09, .2, sy), max(q.y - .5, -q.y));
  d = smin(d, robe, .04);
  d = smin(d, hCap(qs, vec3(.13, .76, 0.), vec3(.27, .6, -.04), .032), .03);
  d = smin(d, hCap(qs, vec3(.27, .6, -.04), vec3(.41, .52, -.1), .026), .02);
  return d;
}

// ── a Dementor: side = -1 left, +1 right ──
float hDem(vec3 p, float side){
  vec3 b = vec3(side * 3.5, .35 + sin(uT * .7 + side) * .08, hH.z + 1.3);
  vec3 q = (p - b) / 1.2;
  q.xy = rot(side * .22) * q.xy;        // lean the top toward Harry
  float bound = max(length(q.xz) - 1.9, max(-q.y - .9, q.y - 3.4));
  if (bound > .3) { hEdge = 1.; return bound * 1.2; }
  float y = q.y;
  float s = clamp(y / 2.6, 0., 1.);
  float ang = atan(q.z, q.x);
  float r = mix(.6, .17, pow(s, .7));
  r += .05 * sin(ang * 7. + y * 2.3 + uT * .4) + (hN3(q * vec3(2.2, 1., 2.2) + vec3(0., uT * .3, 0.)) - .5) * .16
     + (hN3(q * vec3(6., 1.6, 6.) + vec3(0., uT * .5, 0.)) - .5) * .12 * (1. - s * .6);
  float body = (length(q.xz * vec2(1., 1.1)) - r) * .7;
  body = max(body, y - 2.62);
  vec3 hc = q - vec3(-side * .1, 2.68, 0.);
  float hood = hEll(hc, vec3(.31, .4, .33));
  float cav = hEll(q - vec3(-side * .27, 2.62, 0.), vec3(.17, .25, .2));
  hood = max(hood, -cav);
  hood = smin(hood, hEll(q - vec3(-side * .2, 2.86, 0.), vec3(.24, .17, .26)), .12);
  hood = max(hood, -cav);
  float d = smin(body, hood, .18);
  // arms reaching for the boy, in rotting sleeves
  vec3 sh = vec3(-side * .2, 2.25, -.05);
  vec3 el = vec3(-side * .95, 1.85, -.2);
  vec3 ha = vec3(-side * 1.45, 1.95, -.32);
  float arm = hCap(q, sh, el, .09);
  arm = smin(arm, hCap(q, el, ha, .045), .05);
  arm = min(arm, hCap(q, ha, ha + vec3(-side * .22, -.05, -.06), .015));
  arm = min(arm, hCap(q, ha, ha + vec3(-side * .2, -.12, .02), .013));
  d = smin(d, arm, .08);
  // tattered hem: long ragged strips, dissolving into the dark
  float strip = noise(vec2(ang * 3.2 + side * 5., uT * .15)) * .7 + noise(vec2(ang * 9., uT * .3 + 4.)) * .3;
  float hem = .0 + strip * 1.5;
  d = max(d, (hem - y) * .5);
  float holes = hFbm(q * 2.6 + vec3(0., -uT * .25, 0.), 2);
  d = max(d, (holes - .56 - .28 * s) * .6);
  // being unmade: burn along a noise threshold
  float bn = hFbm(q * 1.4 + 7.3 * side, 2) + y * .06;
  float thr = mix(-.12, 1., hBurn * sqrt(hBurn));
  hEdge = bn - thr;
  d = max(d, (thr - bn) * .8);
  return d * 1.2;
}

// ── the shaft ──
float hWall(vec3 p){
  vec2 c = p.xz - vec2(0., 10.);
  float r = length(c);
  float ang = atan(c.y, c.x);
  float u = ang * 12.;
  float row = floor(p.y / .6);
  float bu = u / 1.25 + .5 * mod(row, 2.);
  vec2 f = vec2(fract(bu), fract(p.y / .6));
  float em = min(min(f.x, 1. - f.x) * 1.25, min(f.y, 1. - f.y) * .6);
  float groove = .045 * (1. - hss(0., .05, em));
  float bulge = (h21(vec2(floor(bu), row)) - .5) * .06;
  float rough = (noise(vec2(u, p.y) * 3.) - .5) * .04;
  float d = 12. - r + groove + bulge + rough;
  // tiers of cell doors
  float sec = TAU / 18.;
  float a2 = mod(ang + sec * .5, sec) - sec * .5;
  float lu = a2 * 12.;
  float ty = mod(p.y, 4.6) - .35;
  float door = max(abs(lu) - .75, ty - 1.9);
  door = min(door, length(vec2(lu, ty - 1.9)) - .75);
  door = max(door, -ty);
  float carve = max(door, r - 12.9);
  d = max(d, -carve);
  // walkways at each tier
  float ly = mod(p.y + .25, 4.6) - .25;
  float ledge = max(abs(ly) - .16, (12. - r) - .85);
  ledge = max(ledge, -p.y + 2.);
  d = min(d, ledge);
  // broken crown, open to the storm
  d = max(d, p.y - 9.5 - 4.5 * noise(vec2(ang * 5., 1.)) - 1.5 * noise(vec2(ang * 23., 3.)));
  return d;
}
float hFloor(vec3 p){
  vec2 g = p.xz / vec2(.9, .7);
  g.x += .5 * mod(floor(g.y), 2.);
  vec2 f = fract(g);
  float em = min(min(f.x, 1. - f.x) * .9, min(f.y, 1. - f.y) * .7);
  return p.y + .03 * (1. - hss(0., .04, em)) + (h21(floor(g)) - .5) * .035 + (noise(p.xz * 4.) - .5) * .015;
}

float hMap(vec3 p){
  float d = hFloor(p); hMat = 1.;
  float w = hWall(p);
  if (w < d) { d = w; hMat = 2.; }
  vec3 hq = (p - hH) / hHs;
  float hb = length(hq - vec3(0., .55, 0.)) - .75;
  if (hb < .3) {
    float hd = hHarry(hq) * hHs;
    if (hd < d) { d = hd; hMat = 3.; }
    float wd = hWand(hq) * hHs;
    if (wd < d) { d = wd; hMat = 4.; }
  } else d = min(d, hb * hHs + .05);
  if (hBurn < .999) {
    float dd = hDem(p, p.x < 0. ? -1. : 1.);
    dd = min(dd, abs(p.x) + .4);
    float ee = hEdge;
    if (dd < d) { d = dd; hMat = 5.; hEdge = ee; }
  }
  return d;
}

vec3 hNormal(vec3 p, float e){
  vec2 k = vec2(1., -1.);
  return normalize(k.xyy * hMap(p + k.xyy * e) + k.yyx * hMap(p + k.yyx * e) + k.yxy * hMap(p + k.yxy * e) + k.xxx * hMap(p + k.xxx * e));
}
float hShadow(vec3 ro, vec3 rd, float tmax){
  float res = 1., t = .03;
  for (int i = 0; i < 22; i++) {
    float h = hMap(ro + rd * t);
    res = min(res, 7. * h / t);
    t += clamp(h, .06, .8);
    if (res < .004 || t > tmax) break;
  }
  return clamp(res, 0., 1.);
}
float hAO(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 5; i++) {
    float h = .03 + .14 * float(i);
    o += (h - hMap(p + n * h)) * s; s *= .7;
  }
  return clamp(1. - 1.8 * o, 0., 1.);
}

// cheap occluders for the light shafts: Harry and the two Dementors as capsules
float hProxy(vec3 p){
  float d = hCap(p, hH + vec3(0., .1, 0.), hH + vec3(0., hHs * .95, 0.), hHs * .17);
  if (hBurn < .95) {
    float k = 1. - hBurn;
    d = min(d, hCap(p, vec3(-3.5, .2, hH.z + 1.3), vec3(-2.9, 3.4, hH.z + 1.3), .6 * k));
    d = min(d, hCap(p, vec3(3.5, .2, hH.z + 1.3), vec3(2.9, 3.4, hH.z + 1.3), .6 * k));
  }
  return d;
}

vec3 hSky(vec3 rd){
  vec2 uv = rd.xz / max(rd.y, .05);
  float w = fbm3(uv * .9 + vec2(uT * .03, 0.));
  float n = fbm(uv * 1.3 + w * 1.4 + vec2(uT * .05, uT * .02));
  vec3 c = mix(vec3(.045, .05, .09), vec3(.28, .31, .45), hss(.3, .8, n));
  c += vec3(.5, .52, .7) * pow(hss(.55, .85, n), 2.) * .5;
  c *= .8 + .4 * hss(.0, .6, rd.y);
  return c;
}

// the Patronus as a glowing volume
vec3 hPatVol(vec3 ro, vec3 rd, float tmax){
  if (hIgn < .001) return vec3(0.);
  float sz = hPs * hIgn;
  vec3 oc = ro - hPc;
  float b = dot(oc, rd);
  float rad = sz * .75 + .2;
  float h = b * b - dot(oc, oc) + rad * rad;
  if (h < 0.) return vec3(0.);
  h = sqrt(h);
  float t0 = max(-b - h, 0.), t1 = min(-b + h, tmax);
  if (t1 <= t0) return vec3(0.);
  float dt = (t1 - t0) / 18.;
  float tt = t0 + dt * h21(gl_FragCoord.xy + 3.);
  float acc = 0., hal3 = 0.;
  for (int i = 0; i < 18; i++) {
    vec3 pos = ro + rd * tt;
    vec3 q = (pos - hPc) / sz + vec3(0., .5, 0.);
    float d = hPat(q);
    float flow = hN3(q * 9. + vec3(0., -uT * 1.6, uT * .4));
    float core = exp(-max(d, 0.) / .006) * (.5 + 1. * flow);
    float halo = exp(-max(d, 0.) / .05) * .18;
    hal3 += halo * dt / sz;
    acc += core * 4. * dt / sz;
    tt += dt;
  }
  return (acc * vec3(.92, .96, 1.05) + hal3 * vec3(.7, .62, 1.)) * hLI * 1.1;
}

vec3 hShade(vec3 pos, vec3 rd, float t){
  hMap(pos);
  float mat = hMat; float edge = hEdge;
  vec3 nor = hNormal(pos, .001 * max(t, 1.));
  float ao = hAO(pos, nor);
  vec3 ld = hL - pos; float dl = length(ld); ld /= dl;
  float sh = hLI > .01 ? hShadow(pos + nor * .02, ld, dl - .3) : 0.;
  float att = hLI * 12. / (1. + dl * dl * .06);
  float dif = max(dot(nor, ld), 0.);
  float fre = pow(clamp(1. + dot(rd, nor), 0., 1.), 3.);
  vec3 hal = normalize(ld - rd);
  vec3 alb = vec3(.07, .08, .075); float spec = .2; float shin = 20.;
  vec3 emi = vec3(0.);
  if (mat < 1.5) {
    alb = vec3(.034, .037, .05) * (.6 + .6 * noise(pos.xz * 1.3)) * (.75 + .5 * h21(floor(pos.xz / vec2(.9, .7))));
    spec = .7; shin = 50.;
  } else if (mat < 2.5) {
    float m = noise(pos.xy * 2.2 + pos.z * 1.7);
    alb = mix(vec3(.07, .075, .09), vec3(.11, .112, .125), m);
    alb *= .7 + .6 * h21(floor(vec2(atan(pos.z - 10., pos.x) * 12. / 1.25, pos.y / .6)));
    alb = mix(alb, vec3(.025, .03, .045), hss(1.5, 0., pos.y) * .5);   // wet, weeded foot of the wall
  } else if (mat < 3.5) {
    alb = vec3(.035, .03, .03); spec = .1;
  } else if (mat < 4.5) {
    alb = vec3(.06, .04, .02);
    emi = vec3(.8, .9, 1.) * 2. * hss(6., 7.5, uT);
  } else {
    alb = vec3(.012, .013, .012) * hss(.0, 1.5, pos.y); spec = .05; shin = 6.;
    float on = hss(11.8, 12.6, uT);
    float ash = hss(.55, .8, hN3(pos * 16.));
    emi = vec3(.75, .8, 1.) * on * (exp(-max(edge, 0.) * 140.) * 2.2 + ash * exp(-max(edge, 0.) * 35.) * 1.2);
  }
  // frost creeping in from the frame edges
  float fr = 0.;
  if (mat < 2.5) {
    vec2 sp = vec2(dot(pos - hRo, hUU), dot(pos - hRo, hVV)) / max(dot(pos - hRo, hWW), .1) * H_FL;
    float edgeD = max(abs(sp.x) - .55, abs(sp.y) - .32);
    float cr = 1. - abs(noise(pos.xz * 5. + pos.y * 3.) * 2. - 1.);
    float cr2 = 1. - abs(noise(pos.xy * 19. + pos.z * 11.) * 2. - 1.);
    fr = hss(.0, .05, edgeD - (.42 - .4 * hFrost) + (cr * .6 + cr2 * .4 - .5) * .16) * hFrost;
    float feather = hss(.55, .95, cr2) * fr;
    alb = mix(alb, vec3(.2, .23, .33), fr * .6);
    emi += vec3(.12, .13, .2) * feather * 1.2;
    spec += fr * 1.5; shin = mix(shin, 90., fr);
  }
  vec3 amb = vec3(.05, .056, .095) * (.35 + .65 * nor.y) * ao;
  vec3 top = normalize(vec3(-.3, .75, -.55));
  vec3 sky = vec3(.3, .34, .5) * max(dot(nor, top), 0.) * ao * (1. - .5 * hIgn);
  vec3 pc = vec3(.85, .93, 1.1);
  vec3 col = alb * (amb * 2. + sky * 2.2 + pc * dif * sh * att);
  col += vec3(.1, .11, .17) * fre * ao * (mat > 4.5 ? .6 : .4);
  col += pc * spec * pow(max(dot(nor, hal), 0.), shin) * sh * att;
  col += pc * (mat > 4.5 ? fre * fre * .25 : fre * (mat > 2.5 ? .6 : .1)) * att * (.3 + .7 * sh);
  // the wand's faint light before the Patronus
  vec3 wl = hTip - pos; float dw = length(wl);
  col += alb * vec3(.6, .7, .8) * max(dot(nor, wl / dw), 0.) * .25 / (1. + dw * dw * 2.) * hss(5., 7.5, uT) * (1. - hIgn);
  col += emi;
  // wet floor mirror
  if (mat < 1.5) {
    float pud = hss(.45, .6, fbm3(pos.xz * .4 + 2.));
    vec3 rr = reflect(rd, normalize(nor + vec3(noise(pos.xz * 20. + uT) - .5, 0., noise(pos.zx * 20. - uT) - .5) * .03));
    vec3 lr = normalize(hL - pos);
    float gl = exp(-acos(clamp(dot(rr, lr), -1., 1.)) * 7.) * hLI;
    col += (vec3(.85, .93, 1.1) * gl * 1.2 + vec3(.02, .03, .03)) * pud * .6;
  }
  return col;
}

vec3 scene(vec2 p){
  float t = uT;
  hIgn = hss(7., 11.5, t);
  hBurn = hss(12., 19.5, t);
  hFrost = hss(0., 7., t) * (1. - hss(9., 15., t));
  hLI = hss(7., 9., t) * (1. + 1.4 * exp(-(t - 11.5) * (t - 11.5) / 4.84)) * (1. - .45 * hss(19., 24., t));

  hRo = vec3(0., .9, 0.);
  hWW = normalize(vec3(0., .18, 1.));
  hUU = normalize(cross(vec3(0., 1., 0.), hWW));
  hVV = cross(hWW, hUU);
  vec3 rH = hRay(vec2(0., -.33));
  hH = hRo + rH * (-hRo.y / rH.y);
  float zH = dot(hH - hRo, hWW);
  hHs = .2 * zH / H_FL;
  hTip = hH + vec3(.29, 1.17, .37) * hHs;
  vec3 pcF = hRo + hWW * (zH + 3.6) / dot(hWW, hWW);
  hPs = .55 * (zH + 3.6) / H_FL;
  float g = hss(0., 1., hIgn);
  hPc = mix(hTip + vec3(0., .1, .2), pcF, hss(0., .8, g));
  hL = hPc + vec3(0., .12 * hPs * g, -.4 * g);

  vec3 rd = hRay(p);
  float tt = .1; float tHit = -1.;
  for (int i = 0; i < 80; i++) {
    float h = hMap(hRo + rd * tt);
    if (abs(h) < .0015 * tt) { tHit = tt; break; }
    tt += h * .85;
    if (tt > 45.) break;
  }
  vec3 col; float depth = 50.;
  if (tHit > 0.) {
    vec3 pos = hRo + rd * tHit;
    col = hShade(pos, rd, tHit);
    depth = tHit * dot(rd, hWW);
  } else {
    col = hSky(rd);
    tHit = 60.;
  }
  // cold sea mist in the shaft, lit by the Patronus, with shafts of shadow
  {
    float tm = min(tHit, 30.);
    float dt = tm / 7.;
    float s = dt * h21(gl_FragCoord.xy + 7.);
    vec3 acc = vec3(0.); float tr = 1.;
    for (int i = 0; i < 7; i++) {
      vec3 pos = hRo + rd * s;
      float den = .035 + .08 * noise(pos.xz * .35 + vec2(t * .2, pos.y * .5)) * hss(3.5, 0., pos.y);
      vec3 l = hL - pos; float dl = length(l);
      float vis = 1.;
      if (hLI > .01) {
        vec3 ld = l / dl; float st = .3;
        for (int k = 0; k < 3; k++) {
          float hp = hProxy(pos + ld * st);
          vis = min(vis, hss(0., .25, hp));
          st += max(hp, .5);
          if (st > dl) break;
        }
      }
      vec3 inl = vec3(.85, .93, 1.1) * hLI * .45 / (1. + dl * dl * .2) * vis + vec3(.05, .056, .095) * (1. + .8 * hss(2., 9., pos.y));
      acc += tr * den * dt * inl;
      tr *= exp(-den * dt);
      s += dt;
    }
    col = col * tr + acc;
  }
  col *= mix(2.7, 1., hss(6.6, 8.4, t));   // the dark before the light, exposed for
  // the Patronus itself, blazing
  col += hPatVol(hRo, rd, tHit);
  // crepuscular streaks sweeping out from it
  {
    vec2 sc = vec2(dot(hPc - hRo, hUU), dot(hPc - hRo, hVV)) / dot(hPc - hRo, hWW) * H_FL;
    vec2 v = p - sc;
    float a = atan(v.y, v.x);
    float r = length(v);
    float rays = noise(vec2(a * 9. + t * .15, 0.)) * noise(vec2(a * 23. - t * .25, 3.));
    col += vec3(.75, .85, 1.) * hLI * pow(rays, 2.) * .45 * exp(-r * 2.5) * hss(.03, .15, r);
    col += vec3(.7, .62, 1.) * hLI * exp(-r * 6.) * .14;
  }
  // wand tip before the light comes
  {
    vec2 sc = vec2(dot(hTip - hRo, hUU), dot(hTip - hRo, hVV)) / dot(hTip - hRo, hWW) * H_FL;
    float r = length(p - sc);
    col += vec3(.7, .8, 1.) * exp(-r / .006) * hss(5.5, 7.5, t) * 1.5;
  }
  // despair drains colour; the light restores it
  float l = dot(col, vec3(.3, .55, .15));
  col = mix(vec3(l) * vec3(.9, .93, 1.12), col, .35 + .65 * hIgn);
  gDepth = depth;
  return col;
}
`;
