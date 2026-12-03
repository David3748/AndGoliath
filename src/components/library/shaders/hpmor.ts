// Painted scene: hpmor. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// Azkaban. One world: floor y = 0, a masonry shaft of radius 10 around the y axis, open to
// the storm at y ~ 34. Harry stands at the origin facing +z; three Dementors spiral down the
// shaft and close on him; his Patronus, a human figure of light 2.5 tall, rises from the wand
// tip and stands at (0, 0, 1.75) between him and them. Cameras come from HPMOR in paintSpec
// (uV0 = ro, roll; uV1 = target, shot), so the particle overlay projects with the same lens.
//
// SHOTS / COLOUR SCRIPT
//  0  0.0-4.5  THE WELL. From the floor beside Harry's head, looking straight up the shaft:
//              tiers of cells converging on a bruised storm sky; rags spiralling down. Slate,
//              bruise violet, lightning white. Harry a black silhouette lower right.
//  1  4.5-10   THEY COME. Low over Harry's right shoulder; a Dementor at hero scale leans in,
//              scabbed hand reaching; frost crawls over the flags. Colour drains to grey-green.
//              Wand arm rises, cocks back, thrusts; the tip sparks.
//  2  10-17    EXPECTO. Low behind the boy: the Patronus blazes up out of the tip, silver-white,
//              throwing his shadow and the Dementors' at us across wet stone; they catch light
//              and burn (13 s). Warm umber returns to the shadows.
//  3  17-24    LIGHT. High three-quarter front, craning up and back: the Patronus faces us over
//              the boy, a pool of silver on the flags, shadows raying out, the Dementors gone to ash.
export const shader = /* glsl */ `
const float PAT_H = 3.3;
vec3 cRo, cU, cV, cW; float cFL; int cShot;
float T2, gIgn, gLI, gBurn, gFrost, gFlash, gSc, gTipOn;
vec3 gTip, gEl, gHa, gC, gL;
vec3 gD0, gD1, gD2;
float hMat, hSub, hIron, dEdge, mEdge; vec3 dLoc, mLoc;
const vec3 HP_P0 = vec3(0., 0., 1.75);
const vec3 CP = vec3(.86, .94, 1.1);

float hss(float a, float b, float x){ float u = clamp((x - a) / (b - a), 0., 1.); return u * u * (3. - 2. * u); }
float hN3(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3. - 2. * f);
  float n = i.x + i.y * 157. + i.z * 113.;
  return mix(mix(mix(h11(n), h11(n + 1.), f.x), mix(h11(n + 157.), h11(n + 158.), f.x), f.y),
             mix(mix(h11(n + 113.), h11(n + 114.), f.x), mix(h11(n + 270.), h11(n + 271.), f.x), f.y), f.z);
}
float hFbm(vec3 p, int oct){
  float s = 0., a = .5;
  for (int i = 0; i < 3; i++) { if (i >= oct) break; s += a * hN3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; }
  return s;
}
float hBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float hCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float hCone(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(ra, rb, h); }
float hEll(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }

// ── Harry, 1.35 tall, facing +z, wand arm on +x ──
float hHarry(vec3 q){
  float bb = length(q - vec3(0., .75, .15)) - 1.;
  if (bb > .1) return bb;
  float d = hEll(q - vec3(0., 1.2, .01), vec3(.092, .108, .1));
  vec3 hq = q - vec3(0., 1.235, -.012);
  vec3 hn = normalize(hq);
  float clump = hN3(hn * 6.5 + 2.3);
  float tuft = hN3(hn * 11. + 5.1);
  float sp = sin(atan(hn.x, hn.z) * 7. + 1.3 + clump * 2.) * sin(hn.y * 8. + 2.);
  float hair = length(hq / vec3(1.08, .96, 1.1)) - .104 - .022 * hss(.35, .9, tuft) - .018 * clump - .006 * sp;
  hair = max(hair, 1.115 - q.y + .07 * hss(.0, .1, q.z));
  d = smin(d, hair, .012);
  d = smin(d, hCap(q, vec3(0., 1.06, -.005), vec3(0., 1.13, 0.), .042), .02);
  float sy = clamp((1.04 - q.y) / 1., 0., 1.);
  float rx = mix(.15, .25, sy), rz = mix(.095, .2, sy);
  float ang = atan(q.x, q.z);
  float fold = (.012 * sin(ang * 9. + q.y * 2.5) + .007 * sin(ang * 17. - q.y * 4.)) * (.3 + sy);
  float robe = (length(q.xz / vec2(rx, rz)) - 1.) * rz + fold;
  robe = max(robe, max(q.y - 1.04, .03 - q.y + .015 * sin(ang * 5.)));
  d = smin(d, robe, .03);
  d = smin(d, hEll(q - vec3(0., .99, -.01), vec3(.19, .065, .11)), .05);
  d = smin(d, hEll(q - vec3(0., 1.02, -.085), vec3(.12, .055, .05)), .03);
  d = smin(d, hCone(q, vec3(-.16, .99, 0.), vec3(-.2, .6, .03), .05, .068), .03);
  vec3 cuff = gHa - normalize(gHa - gEl) * .045;
  d = smin(d, hCone(q, vec3(.16, .99, 0.), gEl, .05, .05), .03);
  d = smin(d, hCone(q, gEl, cuff, .05, .064), .02);
  d = smin(d, length(q - gHa) - .03, .012);
  return d;
}
float hWand(vec3 q){ return hCap(q, gHa, gTip, .0065); }

// ── the Patronus: a man of light, height 1 local, feet at 0, facing +z, right hand thrust at them ──
float hPat(vec3 q){
  float br = .004 * sin(T2 * 2.1);
  float d = hEll(q - vec3(0., .925 + br, .005), vec3(.05, .062, .056));
  d = smin(d, hCap(q, vec3(0., .84, -.004), vec3(0., .89, .004), .024), .02);
  float tor = hEll(q - vec3(0., .755 + br, .0), vec3(.108, .078, .062));
  tor = smin(tor, hEll(q - vec3(0., .63, .0), vec3(.075, .07, .048)), .05);
  tor = smin(tor, hEll(q - vec3(0., .535, -.004), vec3(.085, .05, .052)), .04);
  d = smin(d, tor, .03);
  // legs, in a stride: left forward, right back
  d = smin(d, hCone(q, vec3(.045, .52, -.01), vec3(.06, .28, -.07), .042, .032), .03);
  d = smin(d, hCone(q, vec3(.06, .28, -.07), vec3(.065, .03, -.15), .031, .022), .015);
  d = smin(d, hCone(q, vec3(-.045, .52, .0), vec3(-.055, .28, .07), .042, .032), .03);
  d = smin(d, hCone(q, vec3(-.055, .28, .07), vec3(-.06, .03, .08), .031, .022), .015);
  // right arm thrust up and forward, the palm open toward them; left arm swept low and back
  vec3 sR = vec3(.105, .80, 0.), eR = vec3(.18, .9, .12), hR = vec3(.215, 1.01, .23);
  d = smin(d, hCone(q, sR, eR, .032, .025), .03);
  d = smin(d, hCone(q, eR, hR, .025, .019), .012);
  d = smin(d, hEll(q - hR - vec3(.01, .035, .02), vec3(.022, .042, .012)), .015);
  vec3 sL = vec3(-.105, .80, 0.), eL = vec3(-.17, .66, -.06), hL = vec3(-.2, .53, -.11);
  d = smin(d, hCone(q, sL, eL, .032, .025), .03);
  d = smin(d, hCone(q, eL, hL, .025, .019), .012);
  d = smin(d, hEll(q - hL - vec3(-.008, -.035, -.01), vec3(.016, .04, .02)), .015);
  return d;
}
// its light, sampled inside the volume: a hot white core, filaments running up it, caustic
// ripples, edges that break into rising tongues; on twos like everything drawn
vec3 hPatEm(vec3 q, float d, out float dens){
  float tf = T2;
  if (d > .07) { dens = 0.; return vec3(.45, .58, 1.) * exp(-d / .03) * .25; }
  float lick = hN3(vec3(q.x * 15., q.y * 5.5 - tf * 2.4, q.z * 15.));
  float dd = d - (lick - .45) * .026 * (.5 + .8 * hss(.1, .6, q.y)) - .02 * hss(.25, 0., q.y);
  dens = hss(.01, -.008, dd) * mix(.35, 1., hss(.0, .3, q.y));
  float aura = exp(-max(dd, 0.) / .02) * .4;
  float core = hss(-.004, -.03, d);
  float fil = 1. - abs(hN3(vec3(q.x * 36., q.y * 8. - tf * 2., q.z * 36.)) * 2. - 1.);
  fil = fil * fil; fil *= fil; fil *= fil;
  vec3 cq = q * 17. + vec3(sin(q.y * 23. + tf * 1.3) * .6, -tf * 1.1, 0.);
  float cau = 1. - abs(hN3(cq) * 2. - 1.);
  cau = cau * cau * cau;
  vec3 e = (vec3(.5, .62, .95) * (1. + .35 * cau) + vec3(1., .97, .92) * (core * 3. + fil * 1.6 + cau * core * .8)) * dens;
  return e + vec3(.45, .58, 1.) * aura * (1. - dens);
}

// ── a Dementor, ~3.3 tall, hem at b, leaning toward the boy ──
float hDem(vec3 p, vec3 b, float seed, out float sub){
  sub = 0.; dEdge = 1.;
  vec3 fz = normalize(vec3(-b.x, 0., -b.z)); vec3 fx = vec3(fz.z, 0., -fz.x);
  vec3 o = p - b;
  vec3 q = vec3(dot(o, fx), o.y, dot(o, fz));
  float bnd = hCap(q, vec3(0., .2, .25), vec3(0., 2.9, .7), 1.25);
  if (bnd > .25) return bnd;
  float tw = T2 + seed * 3.;
  q.z -= .045 * q.y * q.y;
  float y = q.y, s = clamp(y / 2.75, 0., 1.);
  float ang = atan(q.x, -q.z);
  float r = mix(.62, .21, pow(s, .75));
  r += (.07 * sin(ang * 5. + y * 1.1 + tw * .9) + .035 * sin(ang * 11. - y * 2. + tw * 1.3)) * (1. - s * .7);
  r += (hN3(vec3(ang * 1.6, y * 1.4 - tw * .5, seed * 5.)) - .5) * .2 * (1. - s * .5);
  float rr = length(q.xz * vec2(1., 1.12));
  float body = (rr - r) * .6;
  body = mix(max(body, -body - .05), body, hss(.5, 1.2, y));
  body = max(body, y - 2.8);
  float hem = -.55 + 1.35 * noise(vec2(ang * 2.6 + seed * 3., tw * .15)) + .5 * pow(noise(vec2(ang * 9. + seed * 11., tw * .3)), 2.);
  body = max(body, (hem - y) * .45);
  float ss = seed > .4 ? 1. : -1.;
  float reach = hss(4.5, 9.5, uT) * (1. - hss(13., 15., uT));
  vec3 sh = vec3(.26 * ss, 2.38, .12);
  vec3 el = vec3(.5 * ss, 2.0, .62 + .1 * reach);
  vec3 wr = vec3(.28 * ss, 2.0 + .1 * reach, 1.1 + .35 * reach) + .03 * vec3(sin(tw * 1.3), sin(tw * 1.7), 0.);
  float sl = hCone(q, sh, el, .1, .13);
  sl = smin(sl, hCone(q, el, wr - normalize(wr - el) * .05, .12, .085), .06);
  sl = min(sl, hCone(q, vec3(-.26 * ss, 2.35, .05), vec3(-.45 * ss, 1.5, .4), .1, .17));
  float cloth = smin(body, sl, .08);
  float holes = hN3(vec3(q.x * 3.2, y * 1.5 - tw * .15, q.z * 3.2) + seed * 4.) * .5;
  cloth = max(cloth, (holes - .33 - .12 * s) * 1.);
  float hood = hEll(q - vec3(0., 2.86, .14), vec3(.34, .42, .37));
  hood = smin(hood, hEll(q - vec3(0., 3.12, -.06), vec3(.19, .2, .24)), .12);
  hood -= (hN3(q * 7. + seed) - .5) * .04;
  float cav = hEll(q - vec3(0., 2.8, .42), vec3(.23, .3, .27));
  hood = max(hood, -cav);
  float d = smin(cloth, hood, .2);
  if (cav < .035) sub = 2.;
  if (length(q - wr) < .42) {
    vec3 f = normalize(wr - el + vec3(0., -.05, 0.));
    vec3 sd = normalize(cross(f, vec3(0., 1., 0.)));
    vec3 up = cross(sd, f);
    float curl = .35 + .25 * sin(tw * 1.5 + seed * 4.);
    vec3 pb = wr + f * .1;
    float hd = hCap(q, wr - f * .06, pb, .032);
    for (int k = 0; k < 4; k++) {
      float fk = float(k) - 1.5;
      vec3 a = pb + sd * fk * .028;
      vec3 d1 = normalize(f + sd * fk * .18 - up * curl * .4);
      vec3 b1 = a + d1 * (.15 - abs(fk) * .02);
      vec3 d2 = normalize(d1 - up * (.5 + curl));
      hd = min(hd, min(hCap(q, a, b1, .012), hCone(q, b1, b1 + d2 * .14, .012, .004)));
    }
    hd = min(hd, hCone(q, wr - sd * .035 * ss, wr - sd * .09 * ss + f * .07 - up * .03, .013, .005));
    hd -= .004 * hN3(q * 60.);
    if (hd < d) { d = hd; sub = 1.; }
  }
  if (gBurn > .001) {
    float bn = hFbm(q * 2.4 + seed * 7., 3) * .9 + hN3(q * .8 + seed) * .25 - .12 * q.z + .04 * y;
    float thr = mix(-.25, 1.15, pow(gBurn, 1.3));
    dEdge = bn - thr;
    d = max(d, (thr - bn) * .7);
  }
  dLoc = q;
  return d * .8;
}

// ── the shaft: ashlar courses, pilasters, tiers of barred cells, walkways on corbels ──
float hWall(vec3 p){
  hIron = 0.;
  float r = length(p.xz);
  if (r < 8.6) return 8.75 - r;
  float ang = atan(p.z, p.x);
  float u = ang * 10.;
  float row = floor(p.y / .5);
  float bu = u / 1.15 + .5 * mod(row, 2.);
  vec2 f = vec2(fract(bu), fract(p.y / .5));
  float em = min(min(f.x, 1. - f.x) * 1.15, min(f.y, 1. - f.y) * .5);
  float d = 10. - r + .05 * (1. - hss(0., .045, em)) + (h21(vec2(floor(bu), row)) - .5) * .07 + (noise(vec2(u, p.y) * 3.5) - .5) * .035;
  float sec = TAU / 12.;
  float lu = (mod(ang + sec * .5, sec) - sec * .5) * 10.;
  d = min(d, max(abs(lu) - .45, 9.62 - r));
  float ty = mod(p.y + 1., 5.) - 1.;
  float dx = abs(abs(lu) - 1.35);
  float dy = ty - .13;
  float door = max(dx - .42, max(dy - 1.45, -dy));
  door = min(door, max(length(vec2(dx, dy - 1.45)) - .42, -dy));
  d = max(d, -max(door, r - 10.4));
  float bx = mod(dx + .07, .14) - .07;
  float bars = max(length(vec2(bx, r - 10.12)) - .016, max(dx - .42, abs(dy - .9) - .9));
  float cu = mod(u + .575, 1.15) - .575;
  float ledge = max(abs(ty) - .12, 8.9 - r);
  ledge = min(ledge, hBox(vec3(cu, ty + .32, r - 9.3), vec3(.1, .2, .4)));
  ledge = max(ledge, 2. - p.y);
  float post = max(length(vec2(cu, r - 9.)) - .025, abs(ty - .55) - .43);
  post = min(post, length(vec2(ty - .98, r - 9.)) - .03);
  post = max(post, 2. - p.y);
  float iron = min(bars, post);
  d = min(d, ledge);
  float crown = p.y - 34. - 4. * noise(vec2(ang * 5., 1.)) - 1.5 * noise(vec2(ang * 23., 3.));
  d = max(d, crown);
  iron = max(iron, crown + 1.);
  if (iron < d) { hIron = 1.; d = iron; }
  return d;
}
float hFloor(vec3 p){
  if (p.y > .3) return p.y - .05;
  vec2 g = p.xz / vec2(1.1, .8);
  float row = floor(g.y);
  g.x += h11(row * 7.31 + 2.);
  vec2 id = vec2(floor(g.x), row), f = fract(g);
  float em = min(min(f.x, 1. - f.x) * 1.1, min(f.y, 1. - f.y) * .8);
  return p.y + .04 * (1. - hss(0., .04, em)) + (h21(id) - .5) * .03 + dot(f - .5, h22(id) - .5) * .03 + (noise(p.xz * 6.) - .5) * .01;
}

float hChain(vec3 p){
  float rr = length(p.xz);
  if (abs(rr - 7.3) > .9) return abs(rr - 7.3) - .6;
  if (p.y < 6.) return 7. - p.y;
  float d = 1e3;
  for (int k = 0; k < 5; k++) {
    float fk = float(k), a = fk * 1.2566 + .5;
    float yb = 7. + 4. * h11(fk * 3.7);
    vec2 c = 7.3 * vec2(cos(a), sin(a));
    c += vec2(sin(T2 * .6 + fk), cos(T2 * .5 + fk * 2.)) * .2 * (34. - p.y) / 27.;
    float r = .05 + .035 * abs(sin(p.y * 13. + fk));
    d = min(d, max(length(p.xz - c) - r, yb - p.y));
  }
  return d;
}
float hMap(vec3 p){
  float d = hFloor(p); hMat = 1.;
  float ch = hChain(p); if (ch < d) { d = ch; hMat = 7.; }
  float w = hWall(p); if (w < d) { d = w; hMat = hIron > .5 ? 7. : 2.; }
  float hd = hHarry(p); if (hd < d) { d = hd; hMat = 3.; }
  float wd = hWand(p); if (wd < d) { d = wd; hMat = 4.; }
  if (gBurn < .999) {
    float sb;
    float dd = hDem(p, gD0, .2, sb); if (dd < d) { d = dd; hMat = 5.; hSub = sb; mEdge = dEdge; mLoc = dLoc; }
    dd = hDem(p, gD1, .57, sb); if (dd < d) { d = dd; hMat = 5.; hSub = sb; mEdge = dEdge; mLoc = dLoc; }
    dd = hDem(p, gD2, .94, sb); if (dd < d) { d = dd; hMat = 5.; hSub = sb; mEdge = dEdge; mLoc = dLoc; }
  }
  return d;
}
float hOcc(vec3 p){
  float d = min(hHarry(p), hWand(p) + .01);
  if (gBurn < .999) { float sb; d = min(d, min(hDem(p, gD0, .2, sb), min(hDem(p, gD1, .57, sb), hDem(p, gD2, .94, sb)))); }
  return d;
}
vec3 hNormal(vec3 p, float e){
  vec2 k = vec2(1., -1.);
  return normalize(k.xyy * hMap(p + k.xyy * e) + k.yyx * hMap(p + k.yyx * e) + k.yxy * hMap(p + k.yxy * e) + k.xxx * hMap(p + k.xxx * e));
}
float hShadow(vec3 ro, vec3 rd, float tmax){
  float res = 1., t = .03;
  for (int i = 0; i < 16; i++) {
    float h = hOcc(ro + rd * t);
    res = min(res, 18. * h / t);
    t += clamp(h, .05, .8);
    if (res < .01 || t > tmax) break;
  }
  return clamp(res, 0., 1.);
}
float hAO(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 3; i++) { float h = .04 + .16 * float(i); o += (h - hMap(p + n * h)) * s; s *= .65; }
  return clamp(1. - 2. * o, 0., 1.);
}
float hProxy(vec3 p){
  float d = hCap(p, vec3(0., .1, 0.), vec3(0., 1.25, 0.), .2);
  float k = 1. - gBurn;
  if (k > .02) {
    d = min(d, hCap(p, gD0 + vec3(0., .2, 0.), gD0 + vec3(0., 2.9, .3), .45 * k));
    d = min(d, hCap(p, gD1 + vec3(0., .2, 0.), gD1 + vec3(0., 2.9, .3), .45 * k));
    d = min(d, hCap(p, gD2 + vec3(0., .2, 0.), gD2 + vec3(0., 2.9, .3), .45 * k));
  }
  return d;
}
float band(float x, float br){ x += (br - .5) * .28; return .06 + .4 * hss(.28, .34, x) + .54 * hss(.6, .66, x); }

vec3 hSky(vec3 rd){
  vec2 uv = rd.xz / max(rd.y, .05);
  float w = fbm3(uv * .7 + vec2(uT * .02, 0.));
  float n = fbm(uv * 1.1 + w * 1.5 + vec2(uT * .06, uT * .03));
  vec3 c = mix(vec3(.045, .042, .07), vec3(.27, .27, .36), hss(.35, .8, n));
  c += vec3(.55, .58, .72) * pow(hss(.55, .9, n), 2.) * .5;
  c *= 1. + gFlash * 3.5 * (.4 + n);
  float bx = uv.x + .35 + (fbm3(vec2(uv.y * 2.5, 5.)) - .5) * .5;
  c += vec3(.85, .9, 1.) * exp(-abs(bx) * 70.) * gFlash * hss(.4, .9, gFlash) * 2.5 * hss(1.2, -.4, uv.y);
  return c;
}

vec3 hShade(vec3 pos, vec3 rd, float t){
  hMap(pos);
  float mat = hMat, sub = hSub, edge = mEdge; vec3 loc = mLoc;
  vec3 nor = hNormal(pos, .0012 * max(t, 1.));
  vec3 bp = (mat > 4.5 && mat < 6.5) ? loc : pos;
  float brush = hN3(bp * vec3(22., 5., 22.)) * .6 + hN3(bp * vec3(5., 38., 5.)) * .4;
  float fre = 1. - max(dot(nor, -rd), 0.);
  float ao = hAO(pos, nor);
  vec3 alb = vec3(.06); float spec = 0., wet = 0.;
  if (mat < 1.5) {
    vec2 g = pos.xz / vec2(1.1, .8); float row = floor(g.y); g.x += h11(row * 7.31 + 2.);
    vec2 id = vec2(floor(g.x), row), f = fract(g);
    float em = min(min(f.x, 1. - f.x) * 1.1, min(f.y, 1. - f.y) * .8);
    alb = vec3(.075, .076, .086) * (.65 + .7 * h21(id)) * (.8 + .4 * brush);
    alb = mix(alb, vec3(.018, .022, .018), 1. - hss(0., .05, em));
    wet = .35 + .65 * hss(.45, .6, fbm3(pos.xz * .35 + 2.));
    alb *= 1. - .35 * wet;
    spec = wet;
  } else if (mat < 2.5) {
    float ang = atan(pos.z, pos.x);
    float row = floor(pos.y / .5);
    float bu = ang * 10. / 1.15 + .5 * mod(row, 2.);
    alb = vec3(.074, .076, .086) * (.85 + .3 * h21(vec2(floor(bu), row))) * (.8 + .4 * brush);
    float streak = hN3(vec3(ang * 60., pos.y * .35, 1.));
    float wide = hN3(vec3(ang * 9., pos.y * .08, 4.));
    alb *= (.75 + .45 * hss(.3, .7, streak)) * (.45 + .75 * hss(.35, .65, wide));
    alb = mix(alb, vec3(.028, .036, .03), hss(1.8, 0., pos.y) * .7);
    wet = .3 * hss(.5, .8, streak);
    spec = wet;
  } else if (mat < 3.5) {
    alb = vec3(.022, .021, .026) * (.8 + .4 * brush);
    if (pos.y > 1.12) alb = vec3(.03, .022, .016);
    if (length(pos - gHa) < .036) alb = vec3(.2, .15, .12);
  } else if (mat < 4.5) {
    alb = vec3(.07, .045, .025);
  } else if (mat < 5.5) {
    alb = vec3(.034, .036, .035) * (.45 + 1.1 * brush);
    alb = mix(alb, vec3(.07, .074, .07) * (.6 + .8 * brush), hss(1.2, -.3, loc.y));
    alb *= 1. - .6 * hss(2.35, 2.9, loc.y);
    if (gBurn > .001) alb *= .25 + .75 * hss(0., .12, edge);
    if (sub > .5) alb = mix(vec3(.24, .25, .2), vec3(.05, .04, .03), hss(.5, .66, hN3(loc * 38.)));
    if (sub > 1.5) return vec3(0.);
  } else {
    alb = vec3(.035, .033, .04); spec = .6;
    alb = mix(alb, vec3(.06, .035, .02), hss(.5, .8, brush) * .6);
  }
  // frost spreading from where they hover
  float fr = 0.;
  if (mat < 2.5 && gFrost > 0.) {
    float fd = min(length(pos.xz - gD0.xz), min(length(pos.xz - gD1.xz), length(pos.xz - gD2.xz)));
    if (mat > 1.5) fd = 1e3;
    float cr = 1. - abs(noise(pos.xz * 4.) * 2. - 1.);
    float cr2 = 1. - abs(noise(pos.xz * 17.) * 2. - 1.);
    fr = hss(.1, -.1, fd - (.3 + 3.6 * gFrost) - cr * .7 + cr2 * .3) * gFrost;
    alb = mix(alb, vec3(.17, .2, .27), fr * (.12 + .75 * hss(.6, .92, cr2)));
    spec = mix(spec, .8, fr);
  }
  vec3 amb = mix(vec3(.02, .024, .04), vec3(.05, .034, .028), gIgn) * (.55 + .45 * nor.y) * ao;
  vec3 col = alb * amb * 2.;
  // storm light from the open top
  vec3 ls = normalize(vec3(.3, 1., .2));
  vec3 cS = vec3(.34, .37, .5) * (1. + gFlash * 2.5) * (1. - .65 * gIgn) * (.45 + .55 * hss(-2., 30., pos.y));
  col += alb * cS * band(dot(nor, ls) * .5 + .5, brush) * (.5 + .5 * ao) * 3.;
  col += cS * hss(.6, .75, fre) * max(nor.y + .5, 0.) * (mat > 2.5 ? 1.1 : .08);
  vec3 lf = normalize(vec3(.25, .45, -1.));
  col += alb * vec3(.22, .25, .34) * band(dot(nor, lf) * .5 + .5, brush) * (1. - .7 * gIgn) * (mat > 4.5 ? .8 : .6) * ao;
  // the Patronus
  if (gLI > .01) {
    vec3 ld = gL - pos; float dl = length(ld); ld /= dl;
    float sh = hss(.25, .6, hShadow(pos + nor * .03, ld, dl - .5 * gSc));
    float att = gLI * 7. / (1. + dl * dl * .14);
    float lam = dot(nor, ld);
    col += alb * CP * band(lam * .5 + .5 - (mat > 4.5 && mat < 5.5 ? .18 : 0.), brush) * sh * att * 1.6;
    col += CP * hss(.5, .7, fre) * hss(-.2, .5, dot(ld, rd)) * att * (mat > 2.5 ? .55 : .1) * (.3 + .7 * sh);
    vec3 rr = reflect(rd, normalize(nor + (vec3(brush, 0., hN3(pos * 31.)) - .5) * .06));
    col += CP * spec * pow(max(dot(rr, ld), 0.), 24.) * sh * att * .7;
    if (mat > 4.5 && mat < 5.5) {
      float on = hss(12.9, 13.15, uT);
      col += vec3(1., .97, .9) * on * exp(-max(edge, 0.) * 70.) * 2.2 + CP * on * hss(.55, .8, hN3(loc * 19.)) * exp(-max(edge, 0.) * 16.) * .45;
    }
  }
  // the wand tip, just before
  if (gTipOn > 0.) {
    vec3 wl = gTip - pos; float dw = length(wl);
    col += alb * CP * max(dot(nor, wl / dw), 0.) * 1.5 / (1. + dw * dw * 8.) * gTipOn;
    col += CP * hss(.55, .75, fre) * .3 / (1. + dw * dw * 10.) * gTipOn * (mat > 2.5 ? 1. : 0.);
  }
  // wet stone mirrors the storm
  if (mat < 1.5) col += vec3(.12, .13, .18) * wet * pow(fre, 6.) * (.25 + gFlash * 3.) * (1. - gIgn * .6);
  return col;
}

vec3 hRain(vec2 p, float lit){
  if (lit < .01) return vec3(0.);
  float acc = 0.;
  vec2 q; float spd;
  if (cShot == 0) {
    vec3 vd = vec3(0., 1., 0.);
    vec2 vp = vec2(dot(vd, cU), dot(vd, cV)) / max(dot(vd, cW), .05) * cFL;
    vec2 v = p - vp;
    q = vec2(atan(v.y, v.x) / TAU * 160., log(length(v) + .001) * 3.);
    spd = -1.;
  } else {
    q = vec2((p.x + p.y * .3) * 70., p.y * 2.6);
    spd = 1.;
  }
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    vec2 g = q * vec2(1. + fk * 1.1, 1. + fk * .7);
    float cx = floor(g.x);
    float yy = g.y + T2 * spd * (4. + 3. * fk) + h11(cx * 1.37 + fk * 7.) * 9.;
    float seg = hss(0., .05, fract(yy)) * hss(.5, .3, fract(yy)) * step(.86, h11(cx * 3.1 + floor(yy) * 1.7));
    acc += seg * (1. - hss(.06, .3, abs(fract(g.x) - .5))) * (k == 0 ? .7 : .4);
  }
  return vec3(.75, .82, 1.) * acc * lit;
}
// the burnt Dementors: flakes of ash lifting on the light's heat, grey with silver edges
vec3 hAsh(vec2 p, vec2 ph, inout float a){
  vec3 c = vec3(0.);
  for (int k = 0; k < 2; k++) {
    float fk = float(k), sc = 11. + fk * 9.;
    vec2 g = p * sc + vec2(sin(T2 * .4 + fk * 2. + p.y * 3.) * .6, -T2 * (.7 + fk * .5));
    vec2 id = floor(g), f = fract(g) - .5;
    float hh = h21(id + fk * 17.);
    if (hh < .55) continue;
    vec2 o = (vec2(h21(id + 3.1), h21(id + 7.7)) - .5) * .5;
    float an = T2 * (1. + hh * 3.) + hh * 20.;
    vec2 r = rot(an) * (f - o);
    float fl = length(r * vec2(1., 2.6 + 2. * hh)) - .09 - .05 * hh;
    float m = hss(.03, -.02, fl);
    float lit = .3 + 1.2 * exp(-length(p - ph) * 2.5);
    vec3 fc = mix(vec3(.035, .035, .04), CP * .55 * lit, hss(.4, .9, h21(id + 11.)) * .8 + .2 * hss(-.06, 0., r.y));
    c = mix(c, fc, m); a = max(a, m);
  }
  return c;
}

vec3 scene(vec2 p){
  float t = uT;
  T2 = floor(t * 12.) / 12.;
  cRo = uV0.xyz; vec3 ta = uV1.xyz; float roll = uV0.w; cShot = int(uV1.w + .5);
  cW = normalize(ta - cRo);
  vec3 u0 = normalize(cross(vec3(0., 1., 0.), cW)); vec3 v0 = cross(cW, u0);
  cU = u0 * cos(roll) + v0 * sin(roll); cV = v0 * cos(roll) - u0 * sin(roll);
  cFL = cShot == 0 ? .9 : cShot == 1 ? 1.2 : cShot == 2 ? 1.05 : 1.;

  gIgn = hss(10., 12.4, t);
  gBurn = hss(13., 18.5, t);
  gFrost = hss(4.5, 9.8, t) * (1. - hss(10.5, 15., t));
  gTipOn = hss(9.1, 9.5, T2) * (1. - hss(10., 10.2, t));
  gLI = hss(9.95, 10.1, t) * (1. + 2.2 * exp(-(t - 10.1) * (t - 10.1) * 6.) + .9 * exp(-(t - 13.) * (t - 13.) * 5.)) * (1. - .3 * hss(19., 24., t));
  float fl = 0.;
  for (int i = 0; i < 3; i++) {
    float t0 = i == 0 ? 1.3 : i == 1 ? 3.1 : 6.4;
    if (T2 > t0) fl += exp(-(T2 - t0) * 6.) * (.55 + .45 * h11(floor(T2 * 12.) + t0)) * (i == 0 ? 1. : .7);
  }
  gFlash = fl * (1. - gIgn);

  // the wand arm: rise, tremble, cock back, thrust (drawn on twos)
  vec3 S = vec3(.16, .99, 0.);
  float pr = hss(6.2, 8.3, T2), ck = hss(8.8, 9.2, T2) * (1. - hss(9.25, 9.42, T2));
  gEl = mix(mix(S + vec3(.03, -.2, .01), S + vec3(.02, .08, .19), pr), S + vec3(.1, .06, .08), ck);
  gHa = mix(mix(S + vec3(.04, -.42, .05), S + vec3(-.02, .24, .39), pr), S + vec3(.08, .3, -.05), ck);
  gHa += vec3(sin(T2 * 37.), sin(T2 * 29. + 1.), 0.) * .006 * pr * (1. - hss(9.2, 9.4, T2));
  vec3 wd = normalize(mix(gHa - gEl, vec3(0., .25, 1.), .3));
  gTip = gHa + wd * .3;

  // the Dementors spiral down the shaft, then recoil as they burn
  float e2 = 1. - hss(0., 7.5, t);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec3 f = i == 0 ? vec3(-1.55, .45, 3.3) : i == 1 ? vec3(1.85, .7, 4.3) : vec3(.2, 1.7, 6.6);
    f.xz = rot(e2 * (1.9 + .5 * fi)) * f.xz;
    f.y += pow(e2, 1.5) * (11. + 3. * fi) + .08 * sin(t * .8 + fi * 2.) + .4 * gBurn;
    f.xz *= 1. + .15 * gBurn;
    if (i == 0) gD0 = f; else if (i == 1) gD1 = f; else gD2 = f;
  }

  // the Patronus grows out of the tip
  gSc = .05 + .95 * (1. - pow(1. - gIgn, 3.)) + .05 * sin(gIgn * PI);
  gC = mix(gTip + vec3(0., .05, .1), HP_P0 + vec3(0., PAT_H * .5, 0.), hss(0., .6, gIgn));
  gL = gC + vec3(0., PAT_H * .22 * gSc, 0.);

  vec3 rd = normalize(p.x * cU + p.y * cV + cFL * cW);
  float tt = .05, tHit = -1.;
  for (int i = 0; i < 96; i++) {
    float h = hMap(cRo + rd * tt);
    if (abs(h) < .0012 * tt) { tHit = tt; break; }
    tt += h * .87;
    if (tt > 90.) break;
  }
  vec3 col; float depth = 50.;
  if (tHit > 0.) {
    col = hShade(cRo + rd * tHit, rd, tHit);
    depth = tHit * dot(rd, cW);
    gHero = hMat > 2.5 && hMat < 4.5 && gIgn < .5 ? 1. : 0.;   // Harry until the Patronus takes over (below)
  } else {
    col = hSky(rd);
    tHit = 90.;
  }
  // mist in the shaft: storm light from above, Patronus light with the shadows of what stands in it
  {
    float tm = min(tHit, 40.);
    float dt = tm / 8.;
    float s = dt * h21(gl_FragCoord.xy + fract(T2 * 1.37) * 91.);
    vec3 acc = vec3(0.); float tr = 1.;
    for (int i = 0; i < 8; i++) {
      vec3 pp = cRo + rd * s;
      float den = .03 + .07 * hss(2.5, 0., pp.y) * noise(pp.xz * .4 + vec2(T2 * .15, 0.)) + .006 * hss(5., 30., pp.y);
      vec3 inl = vec3(.15, .155, .21) * (.4 + .6 * hss(0., 32., pp.y)) * (1. + gFlash * 3.) * (1. - .6 * gIgn);
      if (gLI > .01) {
        vec3 l = gL - pp; float dl = length(l); vec3 ld = l / dl;
        float vis = 1., st = .15;
        for (int k = 0; k < 3; k++) { float hp = hProxy(pp + ld * st); vis = min(vis, hss(0., .12, hp)); st += max(hp, .35); if (st > dl - .6) break; }
        inl += CP * gLI * 1.6 / (1. + dl * dl * .45) * vis;
      }
      acc += tr * den * dt * inl;
      tr *= exp(-den * dt);
      s += dt;
    }
    col = col * tr + acc;
  }
  col *= mix(2.3, 1., hss(9.8, 10.4, t));
  // the Patronus: a volume of light, marched through its bound, in front of whatever the ray hit
  float pm = 1e3;
  if (gIgn > 0.) {
    float sz = PAT_H * gSc, R = .64 * sz;
    vec3 oc = cRo - gC; float bq = dot(oc, rd), cq = dot(oc, oc) - R * R, disc = bq * bq - cq;
    if (disc > 0.) {
      float sq = sqrt(disc), t0 = max(-bq - sq, .05), t1 = min(-bq + sq, tHit);
      if (t1 > t0) {
        vec3 E = vec3(0.); float tr = 1., tz = -1.;
        float ts = t0 + .01 * sz * h21(gl_FragCoord.xy + 7.3);
        for (int i = 0; i < 30; i++) {
          vec3 q = (cRo + rd * ts - gC) / sz + vec3(0., .5, 0.);
          float d = hPat(q);
          pm = min(pm, d);
          float dl = clamp(d * .8, .011, .09);
          float dens;
          vec3 e = hPatEm(q, d, dens);
          E += tr * e * dl * 9.;
          tr *= exp(-dens * dl * 26.);
          if (tz < 0. && dens > .5) tz = ts;
          ts += dl * sz;
          if (ts > t1 || tr < .03) break;
        }
        float al = 1. - tr;
        col = col * (1. - .9 * al) + E * gLI * 2.6;
      }
    }
    gHero = max(gHero * (1. - gIgn), step(pm, .015) * step(.5, gIgn));
    // no ink around light: inside it the depth is one smooth sheet, eased out over a wide ramp
    depth = mix(depth, dot(gC - cRo, cW), hss(.1, -.005, pm));
    col += CP * gLI * exp(-max(pm, 0.) / .25) * .06;
    vec3 dl = gL - cRo;
    if (dot(dl, cW) > 0.) {
      vec2 sc = vec2(dot(dl, cU), dot(dl, cV)) / dot(dl, cW) * cFL;
      vec2 v = p - sc; float a = atan(v.y, v.x), r = length(v);
      float rays = noise(vec2(a * 9. + T2 * .15, 0.)) * noise(vec2(a * 23. - T2 * .25, 3.));
      col += CP * gLI * pow(rays, 2.) * .14 * exp(-r * 2.5) * hss(.03, .15, r);
    }
  }
  if (gTipOn > 0.) {
    vec3 dl = gTip - cRo;
    vec2 sc = vec2(dot(dl, cU), dot(dl, cV)) / dot(dl, cW) * cFL;
    float r = length(p - sc);
    col += CP * (exp(-r / .004) * 2. + exp(-r / .02) * .25) * gTipOn;
  }
  vec2 ph = vec2(10.);
  { vec3 dl = gL - cRo; if (dot(dl, cW) > 0.) ph = vec2(dot(dl, cU), dot(dl, cV)) / dot(dl, cW) * cFL; }
  col += hRain(p, .18 + gFlash * .9 + gLI * (.15 + 1.1 * exp(-length(p - ph) * 2.2)));
  float ashA = hss(13.6, 15.5, t) * (1. - hss(22.5, 24., t)) * (cShot >= 2 ? 1. : 0.);
  if (ashA > 0.) { float aa = 0.; vec3 ac = hAsh(p, ph, aa); col = mix(col, ac, aa * ashA * .85); }
  float l = dot(col, vec3(.3, .55, .15));
  col = mix(vec3(l) * vec3(.9, .96, 1.06), col, .3 + .7 * gIgn);
  gDepth = depth;
  return col;
}
`;
