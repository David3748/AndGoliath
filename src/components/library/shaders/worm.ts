// Painted scene: worm. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// Brockton Bay at night in the rain. Skitter on a rooftop parapet over the port.
//
// LEVIATHAN. The Endbringer comes out of the bay and Brockton Bay drowns.
// SHOT LIST (hard cuts; cameras on ones; water, hide streaming, rain, sheet on twos)
//  1  0.0– 5.0  SURGE. Water level in a drowned street, buildings walling the frame, the
//               tidal surge rolling up the street at camera; at the street's end, in fog,
//               Leviathan's back and spines breaking the bay; a distant flash at 2.4 s.
//               Palette: black-green water, sodium windows shorting out, steel-blue sky.
//  2  5.0–11.0  RISING. Low at the shore past a crane: it rises out of the bay, huge, water
//               cascading off a lean four-armed body; hunched eyeless head, slit eyes cyan.
//  3 11.0–16.0  STRIKE. Wide side-on: anticipation (arm up), a 0.45 s strike onto the
//               shore with a seawater afterimage following the arm a beat later, then the
//               sheet collapses into a splash. Impact frame + jolt at 13.75 s.
//  4 16.0–22.0  STAND. Low on a roof: a tiny cape (Skitter) on the parapet against its
//               silhouette; lightning at 19.0 s turns everything to silhouette; the moon
//               breaks at (0.09, 0.24), where the next book opens.
// Arc: closed and drowning (1) -> cold awe (2) -> white violence (3) -> silver silence (4).
export const shader = /* glsl */ `
const float W_S = -40.;     // street level (world y)
const float W_DECK = -.55;  // roof deck height (parapet top is y = 0)
const float W_CS = 25.;     // city cell size
const float W_H = 1.7;      // her height
const vec3 W_F = vec3(.4, 0., 3.);     // her feet, on the parapet
const vec3 W_TB = vec3(12., -.55, -6.); // water tower base
const float W_TS = 1.7;
const vec3 W_NA = vec3(1., .5, .16);   // sodium
const vec3 W_CY = vec3(.3, .72, 1.);   // cyan accent
const float W_FLD = -36.;   // flood level
const float L_S = 110.;     // Leviathan scale (local unit)
const vec3 L_P = vec3(45., -36., 95.);
const vec2 L_F = vec2(-.94, -.34);
float lRise; float lPitch; float lA; float lAL; float lAge; vec3 lOff; float lMat; float wXf;

vec3 wMoon; vec3 wRo; vec3 wUU; vec3 wVV; vec3 wWW; vec3 wBoltD;
float wFLv; float wOpen; float wFl; float wMat; vec3 wMoonC; float wTw; float wHA; float wShot;
const vec2 wFace = vec2(-.28, .96);

float wss(float a, float b, float x){ float u = clamp((x - a) / (b - a), 0., 1.); return u * u * (3. - 2. * u); }
vec3 wRay(vec2 p){ return normalize(p.x * wUU + p.y * wVV + wFLv * wWW); }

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
float wCapT(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(ra, rb, h); }
float wEll(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float wCyl(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
// sagging cable between a and b
float wWire(vec3 p, vec3 a, vec3 b, float sag, float r){
  vec3 ba = b - a; float h = clamp(dot(p - a, ba) / dot(ba, ba), 0., 1.);
  vec3 c = a + ba * h - vec3(0., sag * 4. * h * (1. - h), 0.);
  return length(p - c) - r;
}

// ── Skitter, local units: height 1, x right, y up, z facing ──
vec3 wHeadQ(vec3 q){ vec3 hq = q - vec3(0., .86, 0.); hq.xz = rot(wHA) * hq.xz; hq.y -= .07; return hq; }
// x: distance, y: material (4 suit, 6 mask, 7 hair, 8 lens)
vec2 wBody(vec3 q){
  float sg = q.x < 0. ? -1. : 1.;
  vec3 qs = vec3(abs(q.x), q.y, q.z);
  float L = sg < 0. ? 1. : 0.;               // her left leg steps out (contrapposto)
  vec3 hip = vec3(.05 * sg, .52, 0.);
  vec3 kn = vec3((.066 + .016 * L) * sg, .285, .014 - .01 * L);
  vec3 an = vec3((.07 + .04 * L) * sg, .055, -.008);
  float d = wCapT(q, hip, kn, .05, .035);
  d = smin(d, wCapT(q, kn, an, .033, .023), .014);
  d = smin(d, wEll(q - kn - vec3(0., .008, .028), vec3(.028, .036, .02)), .008);        // knee guard
  d = smin(d, wBox(q - an - vec3(0., -.032, .03), vec3(.027, .022, .056)) - .007, .02); // boot
  // torso: chest, waist, pelvis
  float tor = wEll(q - vec3(0., .728, .004), vec3(.096, .08, .057));
  tor = smin(tor, wEll(q - vec3(0., .615, 0.), vec3(.068, .074, .046)), .04);
  tor = smin(tor, wEll(q - vec3(0., .53, -.004), vec3(.092, .06, .055)), .04);
  // raised abdominal plates (chitin segments)
  float ab = abs(fract((q.y - .56) * 22.) - .5);
  tor -= .0035 * wss(.12, .3, ab) * step(.56, q.y) * step(q.y, .7) * step(0., q.z);
  d = smin(d, tor, .03);
  d = smin(d, wCap(q, vec3(0., .79, -.005), vec3(0., .87, 0.), .026), .025);           // neck
  // spine: stacked chitin plates
  vec3 sq = q - vec3(0., 0., -.05);
  float sy = clamp(floor((sq.y - .56) / .042 + .5), 0., 5.);
  sq.y -= .56 + sy * .042;
  d = smin(d, wEll(sq, vec3(.032 - sy * .002, .02, .016)), .006);
  // shoulder pauldrons: two overlapping hard plates
  vec3 sp = qs - vec3(.118, .79, -.004); sp.xy = rot(-.45) * sp.xy;
  float pa = wEll(sp, vec3(.056, .028, .056));
  pa = min(pa, wEll(sp - vec3(.014, -.028, 0.), vec3(.048, .024, .05)));
  d = min(d, pa);
  // arms: right hangs, left slightly forward and bent
  vec3 sh = vec3(.124 * sg, .775, -.005);
  vec3 el = vec3(.148 * sg, .6, -.015 + .02 * L);
  vec3 wr = vec3((.152 - .01 * L) * sg, .445, .02 + .05 * L);
  d = smin(d, wCapT(q, sh, el, .031, .025), .02);
  float fa = wCapT(q, el, wr, .026, .021);
  fa = smin(fa, wEll(q - mix(el, wr, .45), vec3(.031, .062, .031)), .015);              // gauntlet
  d = smin(d, fa, .01);
  d = smin(d, wEll(q - wr - vec3(0., -.034, .004), vec3(.016, .036, .024)), .012);     // hand
  vec2 res = vec2(d, 4.);
  // head: smooth mask over the face, lenses, hair
  vec3 hq = wHeadQ(q);
  float head = wEll(hq - vec3(0., -.006, .012), vec3(.053, .064, .058));
  head = smin(head, wEll(hq - vec3(0., -.05, .022), vec3(.032, .025, .035)), .02);     // jaw/chin plate
  head = smin(head, wEll(hq - vec3(0., .022, .05), vec3(.05, .011, .018)), .01);        // brow ridge
  if (head < res.x) res = vec2(head, 6.);
  vec3 lq = vec3(abs(hq.x), hq.y, hq.z) - vec3(.023, .006, .058);
  lq.xy = rot(.5) * lq.xy;
  float lens = wEll(lq, vec3(.022, .012, .012));
  if (lens < res.x + .002) res = vec2(min(lens, res.x), 8.);
  float hair = wEll(hq - vec3(0., .01, -.012), vec3(.061, .073, .066));
  hair = max(hair, hq.z - .018 - max(hq.y - .035, 0.) * 1.4) - .005 * noise(hq.xy * 90. + wTw);
  // long hair falling down her back, blown to her left
  float s = clamp((.93 - q.y) / .44, 0., 1.);
  float wv = sin(q.y * 11. - wTw * 5.) * .5 + wFbm3(vec3(q.x * 9., q.y * 5. - wTw * 1.6, wTw * .5), 2) - .5;
  vec3 hp = q - vec3(-s * .05 - s * s * .17 + wv * .035 * s, 0., -.075 - s * .02 - s * s * .07 + wv * .03 * s);
  float strands = sin(hp.x * 150. + s * 9. + wv * 4.) * .004 * s;
  float hw = .058 + .05 * s;
  float fall = max(abs(hp.z + strands) - .03 * (1. - s * .5), max(abs(hp.x) - hw, max(q.y - .93, mix(.47, .6, abs(fract(q.x * 38. + wv * .3) - .5) * 2.) + .04 * noise(vec2(q.x * 50., 1.)) - q.y))) * .6;
  hair = smin(hair, fall, .02);
  if (hair < res.x) res = vec2(hair, 7.);
  return res;
}
float wCape(vec3 q){
  float s = clamp((.79 - q.y) / .43, 0., 1.);
  float fl = wFbm3(vec3(q.x * 5., q.y * 4. - wTw * 1.3, wTw * .7), 2);
  float zc = -.064 - s * .04 - s * s * .13 + (fl - .5) * .13 * s + sin(q.x * 17. + s * 4. - wTw * 5.5) * .024 * s;
  float xc = -s * s * .07 + sin(q.y * 9. - wTw * 3.) * .012 * s;
  float hw = .112 + s * .085;
  float sheet = abs(q.z - zc) - .007;
  float u = (q.x - xc) / hw;
  float cell = floor(u * 3.5);
  float teeth = abs(fract(u * 3.5) - .5) * 2.;
  float hem = .37 + teeth * (.04 + .05 * h11(cell + 3.)) + h11(cell) * .05 + (wN3(vec3(q.x * 24., 3., wTw * 2.)) - .5) * .03;
  return max(sheet, max(abs(q.x - xc) - hw, max(q.y - .79, hem - q.y))) * .6;
}
vec3 wLocal(vec3 p){
  vec3 d = p - W_F;
  vec2 r = vec2(wFace.y, -wFace.x);
  return vec3(dot(d.xz, r), d.y, dot(d.xz, wFace)) / W_H;
}
vec3 wWorld(vec3 q){
  vec2 r = vec2(wFace.y, -wFace.x);
  q *= W_H;
  return W_F + vec3(r.x * q.x + wFace.x * q.z, q.y, r.y * q.x + wFace.y * q.z);
}

float wMap(vec3 p){
  wMat = 1.;
  float zf = W_F.z + .22;
  // the building: parapet ring around a sunken deck, facade down to the street
  float d = wBox(p - vec3(29.64, -20., (zf - 20.) * .5), vec3(30.36, 20., (zf + 20.) * .5));
  d = max(d, -wBox(p - vec3(30.36, W_DECK + 3., (zf - .44 - 21.) * .5), vec3(30.64, 3., (zf - .44 + 21.) * .5)));
  d = min(d, wBox(p - vec3(30., -.03, W_F.z), vec3(30.8, .035, .27)));             // coping lip
  d = min(d, wBox(p - vec3(30., -.95, zf + .05), vec3(30.8, .06, .09)));            // cornice
  // roof clutter: vents, an access hut, a conduit, an antenna mast with cables
  vec3 vq = p - vec3(5.6, W_DECK, -2.4);
  float id = clamp(floor(vq.x / 1.4 + .5), 0., 2.);
  vq.x -= id * 1.4;
  float v = wCyl(vq - vec3(0., .3, 0.), .12, .3);
  v = min(v, wCyl(vq - vec3(0., .63, 0.), .2, .035));
  v = min(v, wBox(p - vec3(10.7, W_DECK + .65, -5.2), vec3(.9, .65, .75)) - .02);
  v = min(v, wBox(p - vec3(10.7, W_DECK + 1.33, -5.2), vec3(1., .04, .85)));
  v = min(v, wCap(p, vec3(-.28, W_DECK + .1, zf - .52), vec3(14., W_DECK + .1, zf - .52), .05));
  vec3 M = vec3(1.2, W_DECK, -1.2);
  float mb = length(p.xz - M.xz) - .6;
  if (mb < .3) {
    v = min(v, wCap(p, M, M + vec3(0., 3.3, 0.), .025));
    vec3 mq = p - M; mq.y -= 2.55; mq.y -= .32 * clamp(floor(mq.y / .32 + .5), 0., 2.);
    v = min(v, wCap(mq, vec3(-.32, 0., 0.), vec3(.32, 0., 0.), .011));
  } else v = min(v, mb);
  v = min(v, wWire(p, M + vec3(0., 3.1, 0.), vec3(-14., 4.2, 9.), .9, .011));
  v = min(v, wWire(p, M + vec3(0., 2.9, 0.), W_TB + vec3(0., 3.4 * W_TS, 0.), .25, .01));
  if (v < d) { d = v; wMat = 3.; }
  // water tower (scaled)
  vec3 tq = (p - W_TB) / W_TS;
  float rr = length(tq.xz);
  float tb = max(rr - 1.3, abs(tq.y - 1.85) - 1.9) * W_TS;
  if (tb < .15) {
    vec3 lq = vec3(abs(tq.x), tq.y, abs(tq.z));
    float legs = wCap(lq, vec3(.42, 0., .42), vec3(.37, 1.62, .37), .04);
    legs = min(legs, wBox(tq - vec3(0., 1.62, 0.), vec3(.6, .03, .6)));
    legs = min(legs, wCap(lq, vec3(.41, .25, .41), vec3(.38, 1.3, -.38), .012));
    legs = min(legs, wCap(lq, vec3(.41, .25, .41), vec3(-.38, 1.3, .38), .012));
    float ang = atan(tq.z, tq.x);
    vec2 dd = vec2(rr - .56 - .005 * smoothstep(.6, .9, cos(ang * 44.)), abs(tq.y - 2.27) - .62);
    float tank = min(max(dd.x, dd.y), 0.) + length(max(dd, 0.));
    float yh = tq.y - 2.27; yh -= .26 * clamp(floor(yh / .26 + .5), -2., 2.);
    float hoop = length(vec2(rr - .572, yh)) - .011;
    vec2 cq = vec2(rr, tq.y - 2.88);
    float cone = max(dot(cq - vec2(.64, 0.), normalize(vec2(.52, .64))), -cq.y);
    cone = min(cone, wCap(tq, vec3(0., 3.3, 0.), vec3(0., 3.6, 0.), .012));
    float lad = max(abs(tq.z + .6) - .005, max(abs(abs(tq.x) - .1) - .008, abs(tq.y - 2.) - 1.2));
    float tw = min(tank, legs) * W_TS;
    if (tw < d) { d = tw; wMat = tank < legs ? 2. : 3.; }
    float mt = min(min(hoop, cone), lad) * W_TS;
    if (mt < d) { d = mt; wMat = 3.; }
  } else d = min(d, tb);
  // the surge rolling up the drowned street (shot 1 only): a wall of water whose lip curls
  // over toward camera, ragged along its length
  if (wShot < .5) {
    float m = wss(8., 6., abs(p.z - 100.));
    float x = p.x - wXf + 2.4 * (noise(vec2(p.z * .15, wTw * .4)) - .5);
    float yy = p.y - W_FLD;
    float H = 4.8 * (.8 + .35 * noise(vec2(p.z * .22, 3.))) * m + .01;
    float hgt = H * wss(-3.6, .6, x) * (1. - .3 * wss(3., 16., x)) + .25 * noise(p.xz * .4 + wTw * 2.);
    float sg = (yy - hgt) * .4;
    vec3 c2 = vec3(x, yy, 0.);
    float lip = wCapT(c2, vec3(.3, H * .96, 0.), vec3(-1.9, H * .84, 0.), .7 * m + .01, .32 * m + .01);
    lip = min(lip, wCapT(c2, vec3(-1.9, H * .84, 0.), vec3(-2.7, H * .3, 0.), .32 * m + .01, .12 * m + .005));
    sg = smin(sg, lip * .75, .4);
    if (sg < d) { d = sg; wMat = 9.; }
  }
  // Skitter
  vec3 fd = p - W_F;
  float bound = max(length(fd.xz) - .6 * W_H, max(-fd.y - .05, fd.y - 1.06 * W_H));
  if (bound < .1) {
    vec3 q = wLocal(p);
    vec2 b = wBody(q); b.x *= W_H;
    if (b.x < d) { d = b.x; wMat = b.y; }
    float c = wCape(q) * W_H;
    if (c < d) { d = c; wMat = 5.; }
  } else d = min(d, bound + .05);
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
    res = min(res, 10. * h / t);
    t += clamp(h, .02, .5);
    if (res < .004 || t > 12.) break;
  }
  return clamp(res, 0., 1.);
}
float wAO(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 4; i++) {
    float h = .015 + .07 * float(i);
    o += (h - wMap(p + n * h)) * s; s *= .7;
  }
  return clamp(1. - 2.6 * o, 0., 1.);
}
float wMarch(vec3 ro, vec3 rd, float tmax, int steps){
  float t = .02;
  for (int i = 0; i < 110; i++) {
    if (i >= steps) break;
    float h = wMap(ro + rd * t);
    if (abs(h) < .0006 * t) return t;
    t += h * .85;
    if (t > tmax) break;
  }
  return -1.;
}

// ── Leviathan, local units: x right, y up from the waterline at its pelvis, z facing ──
vec3 lLoc(vec3 p){ vec3 d = p - L_P - lOff; vec2 r = vec2(L_F.y, -L_F.x); return vec3(dot(d.xz, r), d.y, dot(d.xz, L_F)) / L_S; }
vec3 lDir(float a){ return vec3(0., -cos(a), sin(a)); }
// a bone: tapered segment whose cross-section is part round, part diamond (hard ridges
// top and bottom catch the light), with a sinew belly between the joints
float lBone(vec3 p, vec3 a, vec3 b, float ra, float rb, float sharp){
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  vec3 v = pa - ba * h;
  vec3 ax = normalize(ba);
  vec3 sd = normalize(cross(ax, vec3(.001, 1., .002)));
  vec3 up = cross(sd, ax);
  vec2 c = vec2(dot(v, sd), dot(v, up));
  float r = mix(ra, rb, h) * (1. + .22 * sin(h * 3.1416));
  return mix(length(v), length(vec2(abs(c.x) * .6 + abs(c.y) * .8, dot(v, ax))), sharp) - r;
}
// a long hooked claw from w along hd, curling toward cd
float lClaw(vec3 q, vec3 w, vec3 hd, vec3 cd, float L, float r){
  vec3 m = w + hd * L * .6;
  float c = lBone(q, w, m, r, r * .55, .7);
  return min(c, lBone(q, m, m + hd * L * .4 + cd * L * .35, r * .55, .0008, .7));
}
// a limb: upper bone, forearm, elbow spur, three hooked claws
float lLimb(vec3 q, vec3 s, vec3 e, vec3 w, float r){
  float bs = length(q - (s + w) * .5) - (length(e - s) + length(w - e)) * .62 - r * 6.;
  if (bs > .06) return bs;
  float d = lBone(q, s, e, r * 1.3, r * .7, .55);
  d = smin(d, lBone(q, e, w, r * .9, r * .42, .65), .012);
  vec3 ue = normalize(e - s);
  d = smin(d, lBone(q, e - ue * .02, e + ue * .07 + vec3(0., .025, 0.), r * .55, .0008, .9), .008);   // elbow spur
  vec3 hd = normalize(w - e);
  vec3 sd = normalize(cross(hd, vec3(0., 1., .001)));
  vec3 cd = normalize(cross(sd, hd));
  float c = lClaw(q, w, normalize(hd + sd * .35), -cd, .15, r * .4);
  c = min(c, lClaw(q, w, normalize(hd - sd * .05), -cd, .17, r * .42));
  c = min(c, lClaw(q, w, normalize(hd - sd * .45), -cd, .13, r * .38));
  return smin(d, c, .012);
}
// the strike arm's pose at angle a
void lStrike(float a, out vec3 S, out vec3 E, out vec3 W){
  S = vec3(.17, .44, .1);
  E = S + lDir(a) * .29 + vec3(.075, 0., 0.);
  W = E + lDir(a - .4) * .31;
}
float lMap(vec3 q0){
  lMat = 10.;
  vec3 q = q0; q.yz = rot(lPitch) * q.yz;     // the whole upper body rears back about the pelvis
  vec3 qs = vec3(abs(q.x), q.y, q.z);
  // torso, pitched forward: pelvis, a narrow waist, a deep keeled ribcage, bony shoulders
  float d = lBone(q, vec3(0., -.14, -.07), vec3(0., .14, -.01), .075, .06, .5);
  d = smin(d, lBone(q, vec3(0., .12, -.02), vec3(0., .42, .12), .07, .085, .65), .05);
  d = smin(d, wEll(q - vec3(0., .3, .1), vec3(.08, .11, .085)), .05);                       // ribcage
  d = smin(d, wEll(q - vec3(0., .43, .03), vec3(.1, .075, .1)), .05);                       // the hunch
  d = smin(d, lBone(qs, vec3(.05, .44, .05), vec3(.1, .52, -.03), .035, .004, 1.), .03);    // scapulae, jutting up
  d += .004 * wss(.3, .7, sin(q.y * 80. + q.z * 30.)) * step(.18, q.y) * step(q.y, .4) * step(.03, q.z);   // ribs
  // neck thrust forward and down, the head a long blind wedge
  d = smin(d, lBone(q, vec3(0., .43, .12), vec3(0., .4, .25), .055, .035, .7), .04);
  float head = lBone(q, vec3(0., .41, .23), vec3(0., .335, .41), .042, .006, .85);
  head = smin(head, wEll(q - vec3(0., .405, .27), vec3(.045, .034, .07)), .02);              // skull
  head = min(head, lBone(qs, vec3(.022, .425, .25), vec3(.06, .47, .14), .014, .0008, .9));   // swept-back horns
  d = smin(d, head, .02);
  // dorsal spines along the back, raked backward, longest over the shoulders
  vec3 A = vec3(0., -.02, -.14), B = vec3(0., .5, .03);
  vec3 BA = B - A;
  float hh = clamp(dot(q - A, BA) / dot(BA, BA), 0., 1.);
  float si = floor(hh * 9. + .5) / 9.;
  vec3 sb = A + BA * si;
  float sz = .4 + .6 * si;
  d = smin(d, lBone(q, sb, sb + vec3(0., .035, -.07) * sz, .018 * sz, .0008, .9), .012);
  // thighs: knees breaking the water in front of it
  d = smin(d, lBone(qs, vec3(.07, -.08, -.04), vec3(.16, .06, .16), .06, .04, .5), .04);
  d = smin(d, lBone(qs, vec3(.16, .06, .16), vec3(.15, -.2, .1), .04, .03, .6), .02);
  // arms: the lower pair folded, the upper left planted, the upper right strikes
  float sw = sin(wTw * 1.7) * .015;
  vec3 qx = vec3(qs.x, q.y, q.z);
  float ar = lLimb(qx, vec3(.08, .3, .09), vec3(.19, .16, -.01 + sw), vec3(.2, .0, .22), .017);
  ar = min(ar, lLimb(q, vec3(-.15, .44, .1), vec3(-.29, .27, .03), vec3(-.31, .02, .34 - sw), .027));
  vec3 S, E, W; lStrike(lA, S, E, W);
  ar = min(ar, lLimb(q, S, E, W, .025));
  d = smin(d, ar, .025);
  // tail: out of the water behind it, arching, a blade-thin end
  float tw = sin(wTw * 1.3) * .04;
  vec3 t0 = vec3(0., -.1, -.12), t1 = vec3(.08 + tw, .07, -.38), t2 = vec3(.24, .13 - tw, -.64), t3 = vec3(.44, -.04, -.86);
  float tb = length(q0 - t2) - .5;
  if (tb < d) {
    float tl = lBone(q0, t0, t1, .075, .05, .6);
    tl = smin(tl, lBone(q0, t1, t2, .05, .028, .7), .02);
    tl = smin(tl, lBone(q0, t2, t3, .028, .002, .8), .015);
    d = smin(d, tl, .04);
  } else d = min(d, tb);
  // the water ghost: the arm again, in seawater, a beat behind and coming apart
  float ga = wTw - 13.75 - .25;
  if (lAL - lA > .02 || (ga > 0. && ga < 1.4)) {
    vec3 gS, gE, gW; lStrike(lAL, gS, gE, gW);
    float col = wss(0., 1.3, ga);
    vec3 gq = q + vec3(0., col * col * .25, 0.);
    float n = wN3(gq * 26. + vec3(0., wTw * 2., 0.));
    float gh = lLimb(gq, gS, gE, gW, .03 + .02 * col) - .012 - .02 * col + (n - .5) * .03;
    gh = max(gh, (n - 1.05 + col * .8) * .05);                    // tearing apart as it falls
    // the sheet it drags between the arm and its ghost
    vec2 v = vec2(q.y - S.y, q.z - S.z);
    float r = length(v);
    float ph = atan(v.y, -v.x); if (ph < -1.5708) ph += TAU;
    float fade = clamp((ph - lA) / max(lAL - lA, .01), 0., 1.);
    float tear = (wN3(vec3(r * 28., ph * 5., wTw * 3.)) - .5) * .3;
    float ang = max(lA - ph, ph - min(lAL, lA + .5) + tear * .4) * r;
    float sh = max(max(abs(q.x - .24 - .03 * fade) - .004 - .012 * fade, ang), max(r - .68 - .06 * tear, .44 - r)) * .7;
    if (gh < d) { d = gh; lMat = 12.; }
  }
  // the splash where it hits: a torn crown thrown outward, then falling back as a wave
  if (lAge > 0. && lAge < 3.) {
    vec3 c = q0 - vec3(.25, 0., .55);
    float rr = length(c.xz);
    float an = atan(c.z, c.x);
    float H = .34 * (1. - exp(-lAge * 4.)) * (1. - wss(.9, 2.6, lAge));
    float R = .04 + .16 * (1. - exp(-lAge * 1.6));
    float fing = noise(vec2(an * 5., 3.)) * .75 + noise(vec2(an * 23., 5.)) * .25;
    float Hh = H * (.45 + .8 * fing);
    float shell = abs(rr - R - max(c.y, 0.) * (.5 + .4 * lAge)) - .007 - .008 * fing;
    float hole = wN3(vec3(an * 4., c.y * 10. - wTw * 3., lAge)) - .72 - .4 * (1. - c.y / max(Hh, .01));
    float sp = max(shell, max(-c.y, c.y - Hh)) * .6;
    // the fallen wall rolling out as a low surge
    float ring = max(length(vec2(rr - (R + lAge * .12), c.y)) - .02 * (1. - wss(.5, 3., lAge)), -c.y);
    sp = min(sp, ring);
    if (sp < d) { d = sp; lMat = 13.; }
  }
  return d;
}
float lMarch(vec3 ro, vec3 rd, float tmax){
  vec3 c = L_P + lOff + vec3(0., .3 * L_S, .05 * L_S);
  float R = 1.05 * L_S;
  vec3 oc = ro - c; float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h < 0.) return -1.;
  h = sqrt(h);
  float t = max(-b - h, 0.), t1 = min(-b + h, tmax);
  for (int i = 0; i < 64; i++) {
    if (t > t1) break;
    float dd = lMap(lLoc(ro + rd * t)) * L_S;
    if (dd < .0015 * t) return t;
    t += dd;
  }
  return -1.;
}
vec3 lShade(vec3 pos, vec3 rd, float t){
  vec3 q = lLoc(pos);
  lMap(q);
  float m = lMat;
  vec2 e = vec2(.0012, 0.);
  vec3 nl = normalize(vec3(lMap(q + e.xyy) - lMap(q - e.xyy), lMap(q + e.yxy) - lMap(q - e.yxy), lMap(q + e.yyx) - lMap(q - e.yyx)));
  lMat = m;
  vec2 r = vec2(L_F.y, -L_F.x);
  vec3 nor = normalize(vec3(r.x * nl.x + L_F.x * nl.z, nl.y, r.y * nl.x + L_F.y * nl.z));
  // dry brush stuck to the hide: long strokes down the body, cross-hatched across the limbs
  float br = noise(q.xy * vec2(46., 150.) + q.z * 30.) * .6 + noise(q.zy * vec2(140., 34.)) * .4;
  float k = dot(nor, wMoon) + (br - .5) * .4;
  float band = .05 + .3 * wss(-.04, .05, k) + .65 * wss(.4, .48, k);
  float fre = pow(clamp(1. + dot(rd, nor), 0., 1.), 2.);
  float back = wss(-.2, .7, dot(rd, wMoon));
  float rim = wss(.42, .52, fre + (br - .5) * .3) * (.35 + .65 * wss(-.3, .4, dot(nor, wMoon) + .3));
  vec3 ref = reflect(rd, nor);
  if (m > 11.5) {
    // seawater: black-green body, light through its thin edges, foam dragged along the swing
    vec3 S, E, W; lStrike(lA, S, E, W);
    vec3 qp = q; qp.yz = rot(lPitch) * qp.yz;
    vec2 v = qp.yz - S.yz;
    float sr = length(v), sa = atan(v.y, -v.x);
    float splash = step(12.5, m);
    float fn = mix(noise(vec2(sr * 70., sa * 1.5 + wTw * 2.)) * .7 + noise(q.xz * 160. - wTw * 5.) * .3,
                   noise(vec2(atan(q.z - .55, q.x - .25) * 14., q.y * 60. - wTw * 6.)) * .7 + noise(q.xy * 140. + wTw * 7.) * .3, splash);
    float fo = wss(.48 - .3 * splash, .72 - .05 * splash, fn);
    float thin = wss(.2, .65, fre);
    vec3 c = mix(vec3(.01, .028, .03), vec3(.06, .14, .135), thin * (.35 + .65 * back));
    c += wMoonC * wss(.6, .9, pow(max(dot(ref, wMoon), 0.), 10.)) * .35;
    c = mix(c, vec3(.42, .48, .54) * (.45 + .7 * band) + W_NA * .06 * splash, fo * (.3 + .7 * max(thin, splash)));
    c += mix(W_CY, wMoonC, .6) * rim * (.3 + 1.1 * back);
    return c + vec3(.8, .85, 1.) * wFl * .5;
  }
  // wet black stone: cracked plates, mineral streaks, hard wet light only on the ridges
  float cr = wss(.035, .0, abs(wN3(q * 55.) - .5));
  float pl = wN3(q * vec3(20., 9., 20.));
  vec3 alb = vec3(.024, .027, .03) * (.7 + .6 * pl) * (.75 + .5 * br) * (1. - .55 * cr);
  alb = mix(alb, vec3(.03, .036, .034), wss(.6, .8, noise(vec2(q.x * 60. + q.z * 40., q.y * 8.))));   // green-black mineral runs
  float stream = wss(.6, .85, noise(vec2((q.x + q.z) * 50., q.y * 9. + wTw * 2.5))) * (1.4 - lRise * .6);
  float spk = pow(max(dot(ref, wMoon), 0.), 24.);
  float sp = wss(.35, .5, spk + (br - .5) * .3) * (1. - cr);
  vec3 c = alb * wMoonC * band * (2.4 + 1.2 * wOpen);
  c += alb * vec3(.18, .26, .28) * (.4 + .6 * max(nor.y, 0.));                               // black-green shadow side
  c += alb * W_NA * 2.2 * max(dot(nor, normalize(vec3(-.6, -.35, -.2))), 0.);               // the burning port below
  c += wMoonC * sp * (.55 + .5 * stream);
  c += wMoonC * stream * .025 * (.3 + band);
  c += mix(W_CY, wMoonC, .55) * rim * (.15 + .9 * back + 2.5 * wFl);
  c += wMoonC * .07 * pow(max(ref.y, 0.), 3.) * wss(.3, .7, br);                             // storm sky on wet tops
  // vestigial eye slits: three a side along the blind head, a faint cold sheen in each
  vec3 qh = q; qh.yz = rot(lPitch) * qh.yz;
  vec3 ax = normalize(vec3(0., -.075, .18));
  float u = dot(qh - vec3(0., .41, .23), ax);
  float vv = qh.y - (.41 + ax.y / ax.z * (qh.z - .23));
  float sl = wss(.25, .6, abs(nl.x)) * step(.03, u) * step(u, .1) * wss(.25, .1, abs(fract(u * 46. + vv * 25.) - .5)) * step(abs(vv - .004), .016);
  c = mix(c, vec3(.004, .006, .01), sl * .85);
  c += W_CY * sl * .1 * (.4 + band);
  // the waterline: foam where it breaks the surface
  c = mix(c, vec3(.32, .37, .41) * (.45 + band), wss(.025, .0, q.y + .012 * noise(q.xz * 60. + wTw * 3.)) * .7);
  c *= 1. - .85 * wss(.04, .3, wFl);
  return c;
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
  vec3 boltD = wBoltD;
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
  if (cell.y == 3.) bmax.z = min(bmax.z, 93.);   // the drowned street at z = 100
  if (cell.y == 4.) bmin.z = max(bmin.z, 107.);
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
  if (rd.y < 0. && ro.y > W_FLD) { best = (W_FLD - ro.y) / rd.y; info = vec2(0., 3.); }
  for (int k = 0; k < 2; k++) {
    vec3 b = k == 0 ? vec3(-8., W_S, 70.) : vec3(-11.5, W_S, 310.);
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
    float on = step(1. - dens, h21(gi + hs * 91.)) * step(W_FLD + 1.5, pos.y) * step(.22, h21(gi * .7 + floor(uT * 7.) * .31 + hs));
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
  {
    vec3 la = L_P + lOff, lb = la + vec3(0., .45 * L_S, 0.);
    vec3 w0 = pos - la; float rb = dot(rr, vec3(0., 1., 0.));
    float tt = max(dot(la.xz - pos.xz, rr.xz) / max(dot(rr.xz, rr.xz), 1e-4), 0.);
    vec3 cp = pos + rr * tt;
    float dl = length(cp.xz - la.xz);
    if (cp.y < lb.y && cp.y > la.y - 5.) refl = mix(refl, vec3(.006, .007, .01), wss(.2 * L_S, .12 * L_S, dl));
  }
  vec3 c = mix(vec3(.01, .015, .025), refl, fre);
  float dlz = length(pos.xz - (L_P + lOff).xz) / L_S;
  float fn = noise(pos.xz * .3 + wTw * 1.5);
  c = mix(c, vec3(.3, .34, .38) * (.6 + .4 * wOpen), wss(.32, .12, dlz + fn * .08) * wss(.5, .75, fn + .3) * lRise * .6);
  if (lAge > 0.) {
    vec2 r2 = vec2(L_F.y, -L_F.x);
    vec2 ipw = (L_P + lOff).xz + (r2 * .25 + L_F * .55) * L_S;
    float rg = length(pos.xz - ipw) - lAge * 32.;
    c = mix(c, vec3(.4, .45, .5), wss(5., 0., abs(rg)) * wss(.4, .7, fn) * exp(-lAge * .8));
  }
  c += W_NA * .05 * exp(-abs(pos.x + 5. + .025 * pos.z) * .15) * wss(400., 60., t);
  // foam lines streaked along the wind, thin and long
  float fl2 = noise(vec2(pos.x * .03 + uT * .05, pos.z * .8 + 3. * noise(pos.xz * .02)));
  c = mix(c, vec3(.2, .23, .26) * (.6 + .4 * wOpen), wss(.74, .86, fl2) * wss(.9, .98, 1. - abs(fl2 - .8) * 2.) * wss(300., 30., t) * .6);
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

// ── near set shading: banded moon key, warm sodium shadows, cyan rim, dry brush ──
vec3 wShadeNear(vec3 pos, vec3 rd, float t){
  wMap(pos);
  float mat = wMat;
  vec3 nor = wNormal(pos, .0005 * max(t, 1.));
  vec3 an = abs(nor);
  vec2 uvb = an.x > max(an.y, an.z) ? pos.zy : (an.y > an.z ? pos.xz : pos.xy);
  bool fig = mat > 3.5;
  vec3 q = wLocal(pos);
  if (fig) uvb = (an.x > max(an.y, an.z) ? q.zy : (an.y > an.z ? q.xz : q.xy)) * 2.2;
  // dry brush: strokes stretched across the form, two scales
  float br = noise(uvb * vec2(7., 34.)) * .6 + noise(uvb * vec2(26., 6.) + 4.) * .4;
  float ndl = dot(nor, wMoon);
  float sh = wShadow(pos + nor * .008, wMoon);
  float ao = wAO(pos, nor);
  float k = min(ndl, mix(-.2, 1., sh)) + (br - .5) * .32;
  float band = .1 + .45 * wss(-.04, .06, k) + .45 * wss(.38, .5, k);   // shadow / half / light
  float fre = pow(clamp(1. + dot(rd, nor), 0., 1.), 2.);
  vec3 alb = vec3(.075, .072, .078); float spec = .15; float shin = 20.; float rimA = .25;
  vec3 emi = vec3(0.);
  float wet = .3;
  if (mat < 1.5) {
    // concrete and brick, grimed and rain-dark
    float gr = fbm3(pos.xz * .7 + pos.y * .3);
    alb = vec3(.08, .074, .072) * (.65 + .6 * gr) * (.8 + .35 * br);
    if (an.y < .5) {
      float u = dot(pos.xz, vec2(-nor.z, nor.x));
      float row = floor(pos.y / .085);
      float bx = fract(u / .23 + .5 * mod(row, 2.)), by = fract(pos.y / .085);
      float mortar = max(wss(.07, .0, bx) + wss(.93, 1., bx), wss(.14, .0, by));
      alb *= (1. - .45 * mortar) * (.8 + .4 * h21(vec2(floor(u / .23 + .5 * mod(row, 2.)), row)));
      alb *= .7 + .5 * wss(.2, .8, fbm3(vec2(u * 3., pos.y * .25)));          // rain streaks
    }
    if (nor.y > .9 && pos.y < W_DECK + .01) {
      // tar-paper roofing: dark, seamed, patched
      float sx = fract(pos.x / .9);
      alb = vec3(.04, .039, .042) * (.7 + .5 * gr) * (1. - .5 * wss(.03, .0, abs(sx - .5) - .47));
      alb *= .75 + .4 * wss(.4, .6, noise(pos.xz * vec2(.6, 2.5)));
    }
    rimA = .1; wet = .45;
  } else if (mat < 2.5) {
    vec3 tq = (pos - W_TB) / W_TS;
    float ang = atan(tq.z, tq.x);
    float st = floor(ang * 44. / TAU);
    alb = vec3(.12, .075, .048) * (.65 + .5 * h11(st + 3.)) * (.7 + .5 * noise(vec2(st, tq.y * 14.)));
    alb *= .6 + .5 * wss(.1, .7, fbm3(vec2(ang * 9., tq.y * 1.5)));
    shin = 8.; spec = .06; rimA = .5;
  } else if (mat < 3.5) {
    alb = mix(vec3(.055, .06, .07), vec3(.12, .06, .035), wss(.55, .8, noise(pos.xy * 4. + pos.z * 3.)));
    spec = .5; shin = 34.; rimA = .6;
  } else if (mat < 4.5) {
    // chitin armour: plates, seams, wet sheen
    alb = vec3(.034, .037, .048) * (.8 + .4 * br);
    float seam = wss(.06, .0, abs(fract(q.y * 22. + .3 * q.x) - .5) - .42) * step(.4, q.y) * step(q.y, .82);
    seam = max(seam, wss(.004, .0, abs(abs(q.x) - .03) - .002) * step(.56, q.y) * step(q.y, .78) * step(0., q.z));
    alb *= 1. - .6 * seam;
    spec = 1.3; shin = 70.; rimA = 1.; wet = .7;
  } else if (mat < 5.5) {
    alb = vec3(.02, .021, .03) * (.75 + .5 * br); spec = .2; shin = 12.; rimA = .55; wet = .4;
  } else if (mat < 6.5) {
    alb = vec3(.055, .056, .062) * (.85 + .25 * br); spec = 2.4; shin = 110.; rimA = 1.; wet = 1.;
  } else if (mat < 7.5) {
    alb = vec3(.034, .024, .02) * (.7 + .6 * br); spec = .5; shin = 26.; rimA = .7; wet = .5;
  } else {
    alb = vec3(.4, .3, .08); spec = 2.5; shin = 160.; rimA = .3;
    emi = vec3(.75, .5, .1) * (.35 + .65 * wss(-.2, .8, dot(nor, -rd))) * (.8 + .25 * wOpen) * (.6 + .4 * wss(.3, .7, br));
  }
  // insects crawling on her armour and cape (stepped on twos)
  if (fig && mat < 5.5 && wShot > 1.5 && wShot < 2.5) {
    vec2 bu = vec2(atan(q.z, q.x) * .32, q.y) * 26.;
    vec2 bc = floor(bu);
    vec2 hb = h22(bc + 7.);
    if (hb.x > .55) {
      float an2 = hb.y * TAU;
      vec2 dir = vec2(cos(an2), sin(an2));
      vec2 bp = bc + .5 + dir * (fract(wTw * (.15 + .2 * hb.x) + hb.y) - .5) * .7;
      vec2 dv = bu - bp;
      vec2 lc = vec2(dot(dv, dir), dot(dv, vec2(-dir.y, dir.x)));
      float bug = wss(1., .7, length(lc * vec2(3.2, 5.5)));
      bug = max(bug, wss(.05, .0, abs(abs(lc.y) - .1) - .03) * step(abs(lc.x), .2));   // legs
      alb = mix(alb, vec3(.012, .011, .01), bug);
      emi += W_CY * .15 * wss(1., .6, length((lc - vec2(.06, .04)) * vec2(14., 18.))) * bug;
    }
  }
  vec3 ref = reflect(rd, nor);
  float ndh = max(dot(ref, wMoon), 0.);
  float sp = wss(.6, .85, pow(ndh, shin * .5)) * spec * sh * wss(.25, .65, br);
  vec3 col = alb * wMoonC * band * (1.6 + 1.1 * wOpen);
  vec3 fill = vec3(.12, .07, .06) * (.45 + .55 * max(-nor.y, 0.) + .3 * max(dot(nor, normalize(vec3(-.2, -.3, .9))), 0.));
  col += alb * (fill * 1.6 + vec3(.05, .06, .1) * (.5 + .5 * nor.y)) * ao * (1. - band * .5);
  col += alb * W_NA * max(dot(nor, normalize(vec3(-.1, -.55, .85))), 0.) * .9 * ao;         // the port's glow
  col += wMoonC * sp * (.6 + .6 * wOpen) * (.5 + wet);
  // hard coloured rim on silhouettes
  float back = wss(.0, .7, dot(rd, wMoon));
  float rimL = wss(.42, .55, fre + (br - .5) * .2) * (mat < 1.5 && an.y > .5 ? 0. : 1.);
  col += mix(W_CY, wMoonC, .4) * rimL * rimA * (.25 + 1.1 * back + 3. * wFl) * mix(.4, 1., ao);
  // wet skin: sky reflection on rain-slick tops
  col += wSkyBg(ref) * wet * .12 * fre * wss(-.2, .6, nor.y + .3);
  col += emi;
  // rain beads and runnels on her mask and armour
  if (fig && mat < 6.5 && wShot > 1.5 && wShot < 2.5) {
    vec2 dq = vec2(atan(q.z, q.x) * .32, q.y) * vec2(130., 130.);
    vec2 dc = floor(dq); vec2 dh = h22(dc);
    float run = fract(dh.x + wTw * (.15 + .4 * dh.y));
    vec2 dp = dc + vec2(.5 + (dh.x - .5) * .6, 1. - run);
    float dr = length((dq - dp) * vec2(1., .8));
    float bead = wss(.32, .2, dr) * step(.62, dh.y + (mat > 5.5 ? .25 : 0.));
    col = mix(col, col * .45, bead * .6);
    col += vec3(.85, .9, 1.) * wss(.12, .02, length(dq - dp - vec2(-.07, .08))) * bead * 1.4;
  }
  // puddles on the deck
  if (mat < 1.5 && nor.y > .9 && pos.y < W_DECK + .01) {
    float pn = fbm3(pos.xz * vec2(.9, 1.6) + 3.);
    float pud = wss(.53, .58, pn);
    vec2 rp = fract(pos.xz * 3. + .5) - .5; vec2 ri = floor(pos.xz * 3. + .5);
    float rg = fract(wTw * 1.3 + h21(ri));
    float ring = wss(.03, .0, abs(length(rp) - rg * .45)) * (1. - rg) * pud;
    vec3 rn = normalize(nor + vec3(rp.x, 0., rp.y) * ring * .8);
    vec3 rr = reflect(rd, rn);
    float fr = mix(.05, .75, pud) * (.04 + .96 * pow(1. - max(dot(-rd, rn), 0.), 4.));
    float tr = wMarch(pos + rn * .02, rr, 14., 30);
    vec3 refl = tr > 0. ? vec3(.01, .011, .016) : wSkyBg(rr) * .9;
    col = mix(col, refl, clamp(fr + pud * .35, 0., 1.));
  }
  if (mat > 8.5 && mat < 9.5) {
    col = wShadeWater(pos, rd, t);
    float m = wss(8., 6., abs(pos.z - 100.));
    float x = pos.x - wXf + 2.4 * (noise(vec2(pos.z * .15, wTw * .4)) - .5);
    float yy = pos.y - W_FLD;
    float H = 4.8 * (.8 + .35 * noise(vec2(pos.z * .22, 3.))) * m + .01;
    float hy = clamp(yy / H, 0., 1.2);
    float face = wss(.85, .45, nor.y) * step(x, 1.5);
    // the face: black-green, going bottle-green where it thins toward the lip and the sky shows through
    vec3 fc = mix(vec3(.004, .016, .018), vec3(.035, .1, .09), wss(.35, .95, hy) * (.5 + .5 * wss(-.3, .5, -nor.x)));
    fc += W_NA * .05 * wss(.6, .0, hy);
    // foam streaks dragged down the face, and the face's wet sheen
    float st = wss(.7, .86, noise(vec2(pos.z * 3.1 + x * .5, yy * .3 - wTw * 2.6))) * wss(1.05, .5, hy) * wss(.05, .3, hy);
    fc = mix(fc, vec3(.2, .24, .26) * (.45 + .4 * band), st * .35);
    col = mix(col, fc, face);
    // the lip and crest: broken white water, torn on twos, lit hard from behind
    float cr = wss(.8, .97, hy) * (1. - step(1.5, x) * wss(1.5, 4., x));
    float fo = wss(.4, .7, noise(vec2(pos.z * 1.6 + x * .8, yy * 2.2 - wTw * 7.)) * .7 + noise(pos.xz * 5. + wTw * 9.) * .45);
    col = mix(col, vec3(.48, .53, .58) * (.45 + .6 * band) + W_CY * .04, clamp(cr * fo * 1.2, 0., 1.));
    // churned water behind the crest
    float ch = wss(1.5, 4., x) * wss(.55, .8, noise(vec2(pos.z * .7, x * .35 - wTw * 1.5)) * .6 + noise(pos.xz * 2.1 + wTw * 3.) * .5);
    col = mix(col, vec3(.3, .34, .38) * (.5 + .5 * band), ch * .7);
    col += mix(W_CY, wMoonC, .5) * wss(.45, .6, fre) * cr * .5;
  }
  // the flash: everything near goes to black against the sky
  col *= 1. - .9 * wss(.04, .3, wFl);
  return col;
}

// shot cameras
void wCam(float t, out vec3 ro, out vec3 ta, out float fl, out float shot){
  if (t < 5.) {
    float u = t / 5.;
    ro = mix(vec3(-150., -34.6, 100.), vec3(-139., -34.3, 100.), u); ta = vec3(40., -21., 97.); fl = 1.3; shot = 0.;
  } else if (t < 11.) {
    float u = mix((t - 5.) / 6., wss(5., 11., t), .5);
    ro = mix(vec3(-30., -33.4, -10.), vec3(-29., -32.4, -8.5), u); ta = mix(vec3(30., -4., 100.), vec3(30., 6., 100.), u); fl = 1.; shot = 1.;
  } else if (t < 16.) {
    float u = mix((t - 11.) / 5., wss(11., 16., t), .5);
    ro = mix(vec3(-40., 8., 228.), vec3(-44., 10., 222.), u); ta = vec3(8., 12., 96.); fl = .9; shot = 2.;
  } else {
    float u = mix((t - 16.) / 6., wss(16., 22., t), .5);
    ro = mix(vec3(1.5, -.28, -17.5), vec3(1.5, -.2, -16.), u); ta = vec3(38., 10., 95.); fl = 1.15; shot = 3.;
  }
}
void wBasis(vec3 ro, vec3 ta){
  wWW = normalize(ta - ro);
  wUU = normalize(cross(vec3(0., 1., 0.), wWW));
  wVV = cross(wWW, wUU);
}

vec3 scene(vec2 p){
  float t = uT;
  wTw = floor(t * 12.) / 12.;
  wOpen = wss(15., 21., t) + .35 * wss(5., 9., t) * (1. - wss(11.5, 15.5, t));
  float a = t - 19.;
  wFl = step(0., a) * exp(-max(a, 0.) * 16.) + step(.11, a) * exp(-max(a - .11, 0.) * 11.) * .85
      + step(.32, a) * exp(-max(a - .32, 0.) * 5.) * .45 + step(-.08, a) * step(a, 0.) * .35;
  float a2 = t - 2.4;
  wFl += (step(0., a2) * exp(-max(a2, 0.) * 9.) + step(.2, a2) * exp(-max(a2 - .2, 0.) * 7.) * .6) * .5;
  // Leviathan: risen from the bay over shots 1-2; the strike on twos
  lRise = .5 + .5 * wss(5.2, 10.5, wTw);
  lPitch = mix(mix(-.25, 0., wss(11.2, 12.2, wTw)), -.55, wss(14.6, 16.4, wTw));
  lOff = vec3(0., -(1. - lRise) * .5 * L_S, 0.);
  float ts = wTw, tl = wTw - .25;
  lA = ts < 13.3 ? mix(.7, 3.6, wss(11.6, 13.3, ts)) : ts < 13.75 ? mix(3.6, .85, pow((ts - 13.3) / .45, 2.)) : .85 - .4 * wss(14.2, 16., ts);
  lAL = tl < 13.3 ? mix(.7, 3.6, wss(11.6, 13.3, tl)) : tl < 13.75 ? mix(3.6, .85, pow((tl - 13.3) / .45, 2.)) : .85 - .4 * wss(14.2, 16., tl);
  lAge = ts - 13.75;
  wXf = -10. - 24. * t;
  wMoonC = vec3(.6, .67, .95);
  vec3 ro, ta; float fl, shot;
  // the moon and the bolt are fixed in the world where the last frame needs them
  wCam(22., ro, ta, fl, shot); wBasis(ro, ta); wFLv = fl;
  wMoon = wRay(vec2(.09, .24));
  wBoltD = wRay(vec2(-.62, .15));
  wCam(t, ro, ta, fl, shot); wBasis(ro, ta); wFLv = fl; wRo = ro; wShot = shot;
  wHA = 0.;

  vec3 rd = wRay(p);
  vec3 col;
  float depth = 50.;
  bool skyish = false;
  vec3 n; vec2 info;
  float tc = wCity(wRo, rd, 96, n, info);
  float tn = wMarch(wRo, rd, shot < .5 ? (tc > 0. ? min(tc, 170.) : 170.) : 40., 100);
  float tlv = lMarch(wRo, rd, tn > 0. ? tn : (tc > 0. ? tc : 1e4));
  if (tlv > 0.) {
    vec3 pos = wRo + rd * tlv;
    col = lShade(pos, rd, tlv);
    col = wFog(col, rd, tlv * .5, pos.y);
    depth = 10. + tlv * .03;
    gHero = step(lMat, 11.);   // Leviathan is the hero for the morph (not its water)
  } else if (tn > 0.) {
    vec3 pos = wRo + rd * tn;
    col = wShadeNear(pos, rd, tn);
    col = mix(col, wSkyBg(rd) * .75, 1. - exp(-tn * .018));
    depth = tn * dot(rd, wWW);
  } else {
    if (tc > 0.) {
      vec3 pos = wRo + rd * tc;
      if (info.y == 1.) col = wShadeBld(pos, n, rd, tc, info.x);
      else if (info.y == 2.) col = wShadeGround(pos, tc);
      else if (info.y == 3.) col = wShadeWater(pos, rd, tc);
      else col = wShadeCrane(pos, n, rd);
      col = wFog(col, rd, tc, pos.y);
      col *= 1. + 2. * wFl;
      depth = min(tc * dot(rd, wWW), 49.);
      skyish = tc > 700.;
    } else {
      col = wSky(rd);
      skyish = true;
    }
  }
  // crane warning lights
  for (int k = 0; k < 2; k++) {
    vec3 lp = k == 0 ? vec3(-8., W_S + 57., 70.) : vec3(-11.5, W_S + 49., 310.);
    vec3 dl = normalize(lp - wRo);
    float an = acos(clamp(dot(rd, dl), -1., 1.));
    if (depth > 40.) col += vec3(1., .18, .08) * exp(-an / .0025) * (.7 + .3 * sin(t * 3. + float(k) * 2.));
  }
  // moon shafts through the rain, stepped on twos
  {
    vec3 mv = wMoon;
    vec2 ms = vec2(dot(mv, wUU), dot(mv, wVV)) / max(dot(mv, wWW), .05) * wFLv;
    vec2 dm = p - ms;
    float ang = atan(dm.y, dm.x);
    float rays = wss(.42, .75, noise(vec2(ang * 7., wTw * .15))) * wss(.35, .75, noise(vec2(ang * 19. + 3., wTw * .3)));
    float md = pow(max(dot(rd, wMoon), 0.), 5.);
    col += wMoonC * md * rays * (.05 + .16 * wOpen) * (tlv > 0. ? .3 : depth > 8. ? 1. : .35);
  }

  // the bolt (shot 4 only)
  if (wFl > .02 && shot > 2.5 && skyish) {
    vec2 bs = vec2(dot(wBoltD, wUU), dot(wBoltD, wVV)) / dot(wBoltD, wWW) * wFLv;
    float yt = .55;
    if (p.y > bs.y - .2 && p.y < yt) {
      float xb = bs.x + (abs(fract(p.y * 7. + .3) - .5) - .25) * .07 + (abs(fract(p.y * 21. + .1) - .5) - .25) * .03 + (noise(vec2(p.y * 60., 9.)) - .5) * .012;
      float db = abs(p.x - xb);
      float br = abs(p.x - (xb + (.3 - p.y) * .35 + (noise(vec2(p.y * 40., 1.)) - .5) * .02)) + step(p.y, bs.y - .05) * 9. + step(.3, p.y) * 9.;
      db = min(db, br * 1.3);
      col += vec3(.85, .9, 1.2) * wss(.05, .4, wFl) * (exp(-db / .003) * 6. + exp(-db / .02) * .4);
    }
  }

  // spray torn off the surge's crest: three sheets between camera and wave, on twos
  if (shot < .5 && abs(rd.x) > 1e-3) {
    float tHit = tlv > 0. ? tlv : tn > 0. ? tn : tc > 0. ? tc : 1e4;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float tp = (wXf - .4 - fk * 1.2 - wRo.x) / rd.x;
      if (tp > 0. && tp < tHit) {
        vec3 P = wRo + rd * tp;
        float m = wss(8., 6., abs(P.z - 100.));
        float H = 4.8 * (.8 + .35 * noise(vec2(P.z * .22, 3.))) * m;
        float yy = P.y - W_FLD;
        float u = (yy - H * .8) / (3. + fk);
        float n = noise(vec2(P.z * 1.1 + fk * 13., yy * .8 - wTw * 8.)) * .65 + noise(vec2(P.z * 3.7 + fk * 5., yy * 2.6 - wTw * 15.)) * .35;
        float a = wss(.52, .78, n) * wss(-.1, .12, u) * wss(1., .15, u) * m * (.6 - .15 * fk);
        col = mix(col, vec3(.38, .43, .5) + W_CY * .03, a);
      }
    }
  }
  // rain: two sheets of streaks, on twos, sodium-lit low in frame
  {
    float tr = wTw;
    vec2 rp = rot(.13) * p;
    float sheet = wss(.3, .75, fbm3(vec2(p.x * 1.6 + tr * .35, p.y * .8 - tr * .1)));
    float r1 = noise(vec2(rp.x * 70., rp.y * 2. + tr * 6.));
    r1 *= wss(.3, .7, noise(vec2(rp.x * 70., rp.y * 6. + tr * 16.)));
    float r2 = noise(vec2(rp.x * 42. + 7., rp.y * 1.1 + tr * 4.3));
    r2 *= wss(.35, .75, noise(vec2(rp.x * 42. + 7., rp.y * 3.3 + tr * 11.)));
    float rain = wss(.6, .85, r1) * .6 + wss(.64, .86, r2) * .8;
    rain *= .35 + .65 * sheet;
    vec3 rc = mix(wMoonC * .55, W_NA * .7, wss(-.1, -.5, p.y) * wss(.2, -.4, p.x));
    col += rc * rain * (.13 + .1 * wFl + (shot > 1.5 && shot < 2.5 ? .08 : 0.));
  }
  col += vec3(.35, .38, .55) * wFl * .07;
  // her lenses catch the light
  if (shot < 2.5) {
    vec3 lw = wWorld(vec3(0., .93, .06));
    vec3 v = lw - wRo;
    float vz = dot(v, wWW);
    vec2 sp = vec2(dot(v, wUU), dot(v, wVV)) / vz * wFLv;
    float dl = length((p - sp) * vec2(1., 1.4));
    float vis = 0.;
    col += vec3(1., .8, .3) * (exp(-dl / .0025) * 1.2 + exp(-dl / .012) * .05) * vis * (.7 + .3 * sin(t * 1.3));
  }
  gDepth = depth;
  return col;
}
`;
