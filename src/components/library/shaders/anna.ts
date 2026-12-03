// Painted scene: anna. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// The night train: a snowbound provincial station in a blizzard, the engine's lamp growing from a star to a
// blinding disc, a whiteout, then a candle that gutters and goes out beside an open book. Nobody on the platform.
// Cameras live in an_cam and are mirrored in ANNA.cam (paintSpec.ts) so the overlay and impact find the lamp.
export const shader = /* glsl */ `
#define AN_ONLY 0
// ── Colour script ──
// S1 0-5.5  platform, establishing: cold violet night, a receding row of amber gas lamps, the far headlamp a warm star.
// S2 5.5-11 between the rails, long lens: deep blue blizzard, the lamp cone grows warm white over the snow.
// S3 11-15.5 tracking beside the wheels: black iron, steel rods catching amber, red buffer beam, steam lit warm.
// S4 15.5-19.4 track level, head-on: near-black engine towering into a blinding disc; amber rim left, cold rim right.
// whiteout 18.72: paper white, decays fast to dark through an amber afterglow.
// S5 19.4-24 the candle: brown-black, one amber flame, gutters, a thread of smoke.
const vec3 AN_GAS = vec3(1., .5, .17);
const vec3 AN_HEAD = vec3(1.3, 1.08, .78);
const vec3 AN_COLD = vec3(.2, .26, .5);

float gZf;     // locomotive front z
float gAng;    // driving wheel angle
float gTs;     // time on twos

float an_zf(float t){ return 3. + 260. * pow(1. - clamp((t - 1.) / 17.7, 0., 1.), 2.2); }
float an_box(vec3 p, vec3 b){ vec3 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.); }
float an_cylY(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float an_cylZ(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float an_cylX(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.yz), p.x)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float an_cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
vec2 an_u(vec2 a, float d, float m){ return d < a.x ? vec2(d, m) : a; }

void an_cam(float t, out vec3 ro, out vec3 ta, out float f, out float roll){
  float zf = an_zf(t);
  roll = 0.; f = 1.05;
  if (t < 5.5) {
    float e = 1. - pow(1. - t / 5.5, 2.);
    ro = mix(vec3(-2.2, 1.75, -17.), vec3(-2.15, 1.65, -13.), e);
    ta = ro + vec3(.07, -.03, 1.);
  } else if (t < 11.) {
    float u = (t - 5.5) / 5.5, e = u * u * (3. - 2. * u);
    ro = mix(vec3(.06, .52, -3.), vec3(0., .34, -1.), e);
    ta = ro + vec3(-.012, .06, 1.);
    f = mix(2.4, 2.05, e);
  } else if (t < 15.5) {
    float u = (t - 11.) / 4.5, e = u * u * (3. - 2. * u);
    ro = vec3(3.5, 1.05 + .1 * e, zf + 3.6 + 1.6 * e);
    ta = ro + vec3(-1., .06, .22 - .1 * e);
    f = .95; roll = -.03;
  } else {
    float u = clamp((t - 15.5) / 3.3, 0., 1.), e = 1. - pow(1. - u, 2.);
    ro = mix(vec3(3.3, .42, -1.2), vec3(3.5, .5, .1), e);
    ta = vec3(.2, mix(2.4, 2.6, u * u), zf + 3.);
    f = .76; roll = mix(.04, .08, e);
  }
}

float an_gH(vec2 xz){
  float ax = abs(xz.x);
  float h = .1 + .045 * noise(xz * vec2(.8, .35));
  h += .07 * smoothstep(.9, 1.6, ax);
  h -= .05 * smoothstep(.5, .7, ax) * smoothstep(.98, .8, ax);
  h += smoothstep(3., 14., xz.x) * (.7 * noise(xz * vec2(.12, .07)) + .35);
  h += .018 * sin(xz.x * 2.1 + xz.y * .9 + noise(xz * .5) * 4.) * smoothstep(1.6, 3., ax);
  return h;
}

// ── the locomotive: a Russian 4-4-0 with a balloon stack; q local, front at z = 0, body toward +z ──
float an_wheel(vec3 q, float r, float ang){
  float tyre = max(an_cylX(q, r, .065), -an_cylX(q, r - .1, 1.));
  float fl = max(an_cylX(q - vec3(-.07, 0., 0.), r + .055, .018), -an_cylX(q, r - .05, 1.));
  vec2 yz = rot(ang) * q.yz;
  float a = atan(yz.x, yz.y), n = 12.;
  float sa = mod(a + PI / n, TAU / n) - PI / n;
  vec2 sp = length(yz) * vec2(cos(sa), sin(sa));
  float spoke = max(max(abs(sp.y) - .028 - .02 * (1. - sp.x / r), sp.x - r + .05), abs(q.x) - .03);
  float hub = an_cylX(q, .16, .08);
  float cw = max(an_cylX(q, r - .07, .045), yz.y - r * .3);
  return min(min(min(tyre, fl), spoke), min(hub, cw)) - .004;
}

vec2 an_loco(vec3 q){
  float bnd = an_box(q - vec3(0., 2.5, 7.), vec3(1.7, 2.7, 8.2));
  if (bnd > .4) return vec2(bnd, 20.);
  vec3 s = vec3(abs(q.x), q.yz);
  // frames, running boards
  float iron = an_box(s - vec3(.62, .95, 5.4), vec3(.04, .38, 5.));
  iron = min(iron, an_box(s - vec3(1.02, 1.56, 5.6), vec3(.4, .025, 4.9)) - .005);
  // smokebox, door, boiler and its bands
  float sb = an_cylZ(q - vec3(0., 2.35, 1.45), .9, .82) - .02;
  vec2 dq = q.xy - vec2(0., 2.35);
  float dr = length(dq);
  // a dished door, hinge straps to the left, a dart handle wheel in the middle
  float door = max(dr - .78, abs(q.z - .6 + .09 * (1. - dr * dr / .61)) - .03) * .85 - .01;
  door = min(door, an_cylZ(q - vec3(0., 2.35, .48), .07, .05));
  door = min(door, length(vec2(length(dq) - .16, q.z - .46)) - .022);
  door = min(door, an_box(q - vec3(0., 2.35, .46), vec3(.17, .018, .018)));
  door = min(door, an_box(q - vec3(0., 2.35, .46), vec3(.018, .17, .018)));
  vec3 hq = vec3(q.x + .2, abs(q.y - 2.35) - .4, q.z - .53 + .06 * (1. - (q.x * q.x) / .61));
  door = min(door, an_box(hq, vec3(.68, .035, .02)) - .006);
  door = min(door, an_cylY(vec3(q.x + .86, abs(q.y - 2.35) - .4, q.z - .62), .045, .07));
  float da = atan(dq.y, dq.x), dn = 28.;
  float ra = mod(da + PI / dn, TAU / dn) - PI / dn;
  vec3 rv = vec3(length(dq) * cos(ra) - .84, length(dq) * sin(ra), q.z - .64);
  float ring = length(rv) - .03;
  ring = min(ring, max(length(vec2(length(dq) - .98, q.z - .66)) - .028, -dq.y - .2));
  ring = min(ring, an_box(q - vec3(0., 1.66, .6), vec3(.26, .08, .02)) - .01);
  ring = min(ring, max(length(vec2(dr - .82, q.z - .56)) - .03, .0));
  float boil = an_cylZ(q - vec3(0., 2.3, 4.9), .8, 2.9);
  boil = min(boil, an_cylZ(vec3(q.xy - vec2(0., 2.3), mod(q.z - 2.6, 1.25) - .62), .825, .03));
  boil = max(boil, abs(q.z - 4.9) - 2.9);
  iron = min(iron, min(sb, boil));
  // balloon stack
  vec3 c = q - vec3(0., 3.2, 1.35); c.y *= .78;
  float ry = .2 + .52 * smoothstep(.45, 1.4, c.y);
  float stack = max(abs(length(c.xz) - ry) - .035, abs(c.y - .72) - .72) * .8;
  stack = min(stack, an_cylY(c - vec3(0., 1.45, 0.), .76, .05) - .02);
  stack = min(stack, an_cylY(c - vec3(0., .1, 0.), .3, .14) - .01);
  stack = min(stack, max(an_cylY(c - vec3(0., 1.2, 0.), .68, .22), -an_cylY(c - vec3(0., 1.2, 0.), .58, .4))) * .78;
  // cab and tender
  vec3 cb = q - vec3(0., 2.65, 9.7);
  float cab = an_box(cb, vec3(1.3, 1.15, 1.1)) - .02;
  cab = max(cab, -an_box(vec3(abs(cb.x) - .7, cb.y - .35, cb.z + 1.1), vec3(.28, .32, .12)));
  cab = max(cab, -an_cylZ(vec3(abs(cb.x) - .82, cb.y - .45, cb.z + 1.1), .19, .2));
  cab = min(cab, an_box(cb - vec3(0., 1.2, 0.), vec3(1.42, .06, 1.3)) - .02);
  cab = min(cab, an_box(q - vec3(0., 1.8, 13.), vec3(1.3, 1., 2.2)) - .03);
  iron = min(iron, min(stack, cab));
  vec2 r = vec2(iron, 20.);
  // brass: dome, sand dome, handrails
  float br = length(q - vec3(0., 3.12, 4.3)) - .42;
  br = min(br, an_cylY(q - vec3(0., 3., 4.3), .4, .25));
  br = min(br, length(q - vec3(0., 3.05, 6.4)) - .3);
  br = min(br, an_cap(s, vec3(.86, 2.75, .9), vec3(.86, 2.75, 7.6), .022));
  r = an_u(r, min(br, ring), 22.);
  // headlamp: a big box lantern on the smokebox
  vec3 l = q - vec3(0., 3.42, .75);
  float lamp = an_box(l, vec3(.36, .34, .3)) - .02;
  lamp = min(lamp, max(an_box(l - vec3(0., .42, 0.), vec3(.4, .1, .34)), l.y - .42 + abs(l.x) * .35 - .1));
  lamp = min(lamp, an_cylY(l - vec3(0., .62, 0.), .07, .12));
  lamp = min(lamp, length(vec2(length(l.xy) - .29, l.z + .33)) - .035);                        // bezel
  float glass = an_cylZ(l + vec3(0., 0., .3), .27, .03);
  vec3 sq = vec3(abs(cb.x) - .82, cb.y - .45, cb.z + 1.06);
  r = an_u(r, max(an_cylZ(sq, .2, .02), .0), 26.);
  r = an_u(r, lamp, 22.);
  r = an_u(r, glass, 23.);
  // buffer beam and buffers
  float bb = an_box(q - vec3(0., 1.15, .35), vec3(1.38, .24, .09)) - .015;
  r = an_u(r, bb, 21.);
  float buf = an_cylZ(s - vec3(.95, 1.15, .05), .07, .25);
  buf = min(buf, an_cylZ(s - vec3(.95, 1.15, -.22), .15, .02) - .01);
  buf = min(buf, an_cylZ(s - vec3(.95, 1.15, .18), .15, .05));
  buf = min(buf, an_box(q - vec3(0., 1.1, .12), vec3(.05, .09, .2)));
  // cowcatcher: raked slats in a V
  vec3 k = q - vec3(0., 0., .3);
  float zs = -(.85 - k.y) * 1.05 - (1.25 - abs(k.x)) * .38;
  float pl = max(abs(k.z - zs) * .7 - .03, max(abs(k.y - .52) - .36, abs(k.x) - 1.25));
  float slat = abs(mod(k.x + .085, .17) - .085) - .028;
  pl = min(max(pl, slat), max(pl, abs(k.y - .2) - .04));
  pl = min(pl, max(pl - .01, abs(k.y - .86) - .05));
  r = an_u(r, min(buf, pl), 24.);
  // cylinders and motion
  float cyl = an_cylZ(s - vec3(1.04, 1.15, 1.95), .3, .55) - .01;
  cyl = min(cyl, an_cylZ(vec3(s.xy - vec2(1.04, 1.15), abs(s.z - 1.95) - .55), .34, .03));
  cyl = min(cyl, an_box(s - vec3(1.02, 1.62, 1.95), vec3(.2, .17, .5)) - .02);                 // steam chest
  cyl = min(cyl, an_box(s - vec3(1.02, 1.82, 1.95), vec3(.24, .03, .54)) - .01);
  cyl = min(cyl, an_cylZ(s - vec3(1.04, 1.15, 1.32), .07, .12));                                 // gland
  cyl = min(cyl, max(an_cylX(s - vec3(.86, 1.05, 4.6), .97, .16), 1.57 - s.y));                 // splashers
  cyl = min(cyl, max(an_cylX(s - vec3(.86, 1.05, 6.7), .97, .16), 1.57 - s.y));
  cyl = min(cyl, an_box(s - vec3(.62, .62, 1.97), vec3(.05, .14, .85)) - .01);                   // bogie frame
  cyl = min(cyl, an_cap(s, vec3(.9, 1.5, .5), vec3(.9, 1.5, 8.4), .02));                         // step rail
  cyl = min(cyl, an_cylY(q - vec3(.18, 3.42, 8.45), .05, .2));                                    // whistle
  cyl = min(cyl, an_cylY(vec3(abs(q.x) - .14, q.y - 3.25, q.z - 8.2), .055, .17));             // safety valves
  r = an_u(r, cyl, 20.);
  float steel = 1e3;
  steel = min(steel, an_wheel(s - vec3(.78, .65, 1.4), .45, gAng * 1.9));
  steel = min(steel, an_wheel(s - vec3(.78, .65, 2.55), .45, gAng * 1.9));
  steel = min(steel, an_wheel(s - vec3(.78, 1.05, 4.6), .85, gAng));
  steel = min(steel, an_wheel(s - vec3(.78, 1.05, 6.7), .85, gAng));
  float side = sign(q.x + 1e-4), ph = gAng + (side > 0. ? 0. : PI * .5);
  vec2 pin = vec2(1.05, 0.) + .4 * vec2(sin(ph), -cos(ph));
  float rod = an_box(vec3(s.x - .95, s.y - pin.x, s.z - 5.65 - pin.y), vec3(.03, .05, 1.15)) - .01;
  vec3 xh = vec3(.95, 1.15, 2.9 + .4 * (1. - cos(ph)) * .5);
  vec3 pp = vec3(.98, pin.x, 4.6 + pin.y);
  rod = min(rod, an_cap(s, xh, pp, .045));
  rod = min(rod, an_cap(s, vec3(1.04, 1.15, 2.4), xh, .03));
  rod = min(rod, an_box(s - vec3(1.04, 1.38, 3.2), vec3(.03, .05, .55)));
  steel = min(steel, rod);
  r = an_u(r, steel, 25.);
  return r;
}

float an_fir(vec3 p, float H, float R){
  float y = clamp(p.y / H, 0., 1.);
  float tier = fract(y * 6. + .3);
  float rr = R * (1. - y * .92) * (1. - .5 * tier) * (.8 + .35 * noise(p.xz * 2.3 + p.y * 1.7));
  return max(length(p.xz) - rr, abs(p.y - H * .5) - H * .5) * .6;
}

vec2 an_map(vec3 p){
  vec2 r = vec2((p.y - an_gH(p.xz)) * .8, 1.);
  // rails, sleepers
  vec2 rp = vec2(abs(p.x) - .76, p.y);
  float rail = min(sdBox(rp - vec2(0., .2), vec2(.04, .022)), sdBox(rp - vec2(0., .14), vec2(.012, .06)));
  rail = min(rail, sdBox(rp - vec2(0., .085), vec2(.07, .012)));
  r = an_u(r, rail - .004, 2.);
  float sl = an_box(vec3(p.x, p.y - .08, mod(p.z, .75) - .375), vec3(1.3, .05, .12)) - .01;
  r = an_u(r, sl, 3.);
  // platform, coping, canopy, lamps, station
  float bx = -1.55 - p.x;
  if (-bx < r.x) {
    float pf = max(p.x + 1.65, p.y - 1.);
    r = an_u(r, pf, 4.);
    float cp = an_box(vec3(p.x + 1.72, p.y - .97, mod(p.z, .9) - .45), vec3(.1, .05, .43)) - .01;
    r = an_u(r, cp, 4.5);
    float sn = max(p.x + 1.62 - .05 * noise(p.zz * 1.3), p.y - 1.06 - .05 * noise(p.xz * vec2(.9, .5)) - .03 * noise(p.xz * 3.));
    r = an_u(r, max(sn, -p.y + .9), 5.);
    // canopy columns, brackets
    vec3 cq = vec3(p.x + 3.6, p.y, mod(p.z + 4., 7.) - 3.5);
    float col = an_box(cq - vec3(.7, 3., 0.), vec3(1.3, 2.25, .45));
    if (col < .3) {
    col = an_cylY(cq - vec3(0., 2.75, 0.), .11 + .015 * cos(atan(cq.z, cq.x) * 8.), 1.75);
    col = min(col, an_cylY(cq - vec3(0., 4.35, 0.), .2, .08) - .02);
    col = min(col, an_cylY(cq - vec3(0., 1.15, 0.), .18, .15) - .01);
    vec2 bq = vec2(cq.x - .9, cq.y - 4.4);
    col = min(col, max(max(abs(length(bq) - .8) - .025, -bq.y), max(cq.x - 1.8, abs(cq.z) - .03)) - .01);
    col = max(col, abs(cq.z) - .4);
    }
    // roof, valance fretwork
    float ry = 4.55 + (-1.8 - p.x) * .22;
    float roof = max(abs(p.y - ry) - .07, max(p.x + 1.8, -p.x - 7.));
    float fz = fract(p.z * 2.5);
    float val = max(max(abs(p.x + 1.82) - .03, abs(p.y - 4.37) - .2), 4.17 + .14 * abs(fz - .5) - p.y);
    val = max(val, -(length(vec2(fz - .5, (p.y - 4.42) * 2.5)) - .17));
    float roofSnow = max(abs(p.y - ry - .14 - .05 * noise(p.xz * 1.7)) - .07, max(p.x + 1.75, -p.x - 7.));
    r = an_u(r, min(col, min(roof, val)), 6.);
    r = an_u(r, roofSnow, 5.);
    // gas lamps on the platform edge
    vec3 lq = vec3(p.x + 2.05, p.y, mod(p.z + 13., 14.) - 7.);
    float post = an_cylY(lq - vec3(0., 2.5, 0.), .045 + .03 * smoothstep(2.2, 1., lq.y), 1.5);
    post = min(post, an_cylY(lq - vec3(0., 1.15, 0.), .12, .15));
    float cage = an_box(lq - vec3(0., 3.6, 0.), vec3(.3, 1.2, .3));
    vec3 lt = lq - vec3(0., 4.25, 0.);
    if (cage < .3) {
    vec3 lt = lq - vec3(0., 4.25, 0.);
    cage = max(an_box(lt, vec3(.17, .26, .17)), -an_box(lt, vec3(.14, .21, .3)));
    cage = max(cage, -an_box(lt, vec3(.3, .21, .14)));
    cage = min(cage, max(an_box(lt - vec3(0., .3, 0.), vec3(.22, .07, .22)), lt.y - .37 + (abs(lt.x) + abs(lt.z)) * .4));
    cage = min(cage, an_box(lt - vec3(.0, -.28, 0.), vec3(.1, .03, .1)));
    cage = min(cage, an_box(lq - vec3(.0, 3.85, 0.), vec3(.25, .02, .02)));
    }
    r = an_u(r, min(post, cage), 7.);
    r = an_u(r, max(an_box(lt, vec3(.12, .19, .12)), cage - .3), 8.);
    // station building
    float bld = max(p.x + 6.6, p.y - 7.5);
    float wz = mod(p.z + 1., 4.5) - 2.25;
    vec2 wq = vec2(wz, p.y - 3.2);
    float win = max(sdBox(wq, vec2(.6, 1.)), -sdBox(wq - vec2(0., 1.), vec2(.6, 1.)));
    win = min(win, length(wq - vec2(0., 1.)) - .6);
    bld = max(bld, -max(win, abs(p.x + 6.7) - .2));
    r = an_u(r, bld, 11.);
    float pane = abs(p.x + 6.74) - .02;
    float mull = min(abs(wq.x) - .035, abs(wq.y - .4) - .035);
    r = an_u(r, max(max(pane, win), -mull), 12.);
  }
  // telegraph poles and wires, firs
  float bxR = p.x - 3.6;
  if (bxR < r.x) {
    vec3 tq = vec3(p.x - 4.4, p.y, mod(p.z + 9., 24.) - 12.);
    float pole = an_cylY(tq - vec3(0., 3.8, 0.), .1 - .015 * (tq.y / 7.6), 3.8);
    pole = min(pole, an_box(tq - vec3(0., 7., 0.), vec3(.75, .06, .06)));
    pole = min(pole, an_box(tq - vec3(0., 6.5, 0.), vec3(.55, .05, .05)));
    vec3 iq = vec3(abs(abs(tq.x) - .45) - .2, tq.y - 7.12, tq.z);
    pole = min(pole, an_cylY(iq, .04, .07));
    float u = tq.z / 12.;
    float wire = length(vec2(abs(tq.x) - .65, tq.y - 7.15 + .55 * (1. - u * u))) - .018;
    wire = min(wire, length(vec2(abs(tq.x) - .45, tq.y - 6.6 + .55 * (1. - u * u))) - .018);
    r = an_u(r, min(pole, wire), 9.);
    vec3 fq = p; fq.z = mod(p.z, 4.2) - 2.1;
    float id = floor(p.z / 4.2);
    float f1 = an_fir(fq - vec3(9.5 + 2.5 * h11(id), 1.1, 0.), 8. + 4. * h11(id + 3.), 2.1);
    fq.z = mod(p.z + 2.1, 5.1) - 2.55; id = floor((p.z + 2.1) / 5.1);
    float f2 = an_fir(fq - vec3(15. + 4. * h11(id + 7.), 1.4, 0.), 11. + 5. * h11(id + 1.), 2.8);
    fq.z = mod(p.z + 1.3, 3.4) - 1.7; id = floor((p.z + 1.3) / 3.4);
    float f0 = an_fir(fq - vec3(6.3 + 1.6 * h11(id + 11.), .9, 0.), 6. + 3.5 * h11(id + 5.), 1.7);
    r = an_u(r, min(min(f1, f2), f0), 10.);
    // the home signal: a lattice-less iron post, its arm down, a red lamp
    vec3 sg = p - vec3(2.25, 0., 41.);
    float sig = an_cylY(sg - vec3(0., 3.4, 0.), .07, 3.4);
    sig = min(sig, an_box(sg - vec3(-.45, 6.1, -.05), vec3(.45, .07, .02)));
    sig = min(sig, an_box(sg - vec3(0., 6.95, 0.), vec3(.12, .1, .12)));
    sig = min(sig, an_box(sg - vec3(.12, 5.6, -.1), vec3(.14, .14, .1)));
    sig = min(sig, an_cap(sg, vec3(.3, .3, 0.), vec3(.3, 5.6, 0.), .02));
    r = an_u(r, sig, 9.);
    r = an_u(r, length(sg - vec3(.12, 5.6, -.2)) - .07, 13.);
  }
  // the engine
  vec2 lo = an_loco(p - vec3(0., 0., gZf));
  if (lo.x < r.x) r = lo;
  return r;
}

vec3 an_normal(vec3 p, float e){
  vec2 k = vec2(1., -1.) * e;
  return normalize(k.xyy * an_map(p + k.xyy).x + k.yyx * an_map(p + k.yyx).x + k.yxy * an_map(p + k.yxy).x + k.xxx * an_map(p + k.xxx).x);
}

vec3 an_headPos(){ return vec3(0., 3.42, gZf + .45); }
const vec3 AN_HDIR = vec3(0., -.124, -.992);

float an_band(float x){ return .3 * smoothstep(-.05, .05, x) + .7 * smoothstep(.36, .46, x); }
vec2 an_uv(vec3 p, vec3 n){ vec3 a = abs(n); return a.x > a.y && a.x > a.z ? p.zy : (a.y > a.z ? p.xz : p.xy); }

vec3 an_shade(vec3 pos, vec3 n, vec3 rd, float m, float tt){
  vec2 uv = an_uv(pos, n);
  float brush = noise(uv * vec2(2.2, 9.) + noise(uv * 1.3) * 2.) - .5;
  float grain = noise(uv * 6.) * .5 + noise(uv * 23.) * .5;
  vec3 alb = vec3(.8, .84, .92); float shin = 0.; vec3 emit = vec3(0.);
  bool isSnow = m < 1.5 || (m > 4.9 && m < 5.1);
  if (m > 1.5 && m < 2.5) { alb = vec3(.12, .13, .16); shin = 1.; }
  else if (m > 2.5 && m < 3.5) { alb = vec3(.09, .06, .045); }
  else if (m > 3.5 && m < 4.4) {
    vec2 bq = vec2(pos.z * 3.6 + step(.5, fract(pos.y * 6.)) * .5, pos.y * 6.);
    float mort = step(.86, fract(bq.x)) + step(.82, fract(bq.y));
    alb = mix(vec3(.3, .13, .08) * (.7 + .5 * h21(floor(bq))), vec3(.22, .2, .2), min(mort, 1.));
  }
  else if (m > 4.4 && m < 4.9) { alb = vec3(.32, .3, .3); }
  else if (m > 5.9 && m < 7.5) { alb = vec3(.06, .07, .07); shin = .6; }
  else if (m > 7.5 && m < 8.5) { emit = AN_GAS * 3.2 * (.92 + .08 * noise(vec2(gTs * 5., pos.z))); }
  else if (m > 8.5 && m < 9.5) { alb = vec3(.16, .11, .08); }
  else if (m > 9.5 && m < 10.5) { alb = mix(vec3(.025, .05, .045), vec3(.62, .66, .78), smoothstep(.05, .3, n.y + brush * .6)); }
  else if (m > 12.5 && m < 13.5) { emit = vec3(2.2, .16, .08); }
  else if (m > 10.5 && m < 11.5) { alb = vec3(.36, .3, .26); }
  else if (m > 11.5 && m < 12.5) { emit = AN_GAS * vec3(1.1, .85, .6) * (.8 + .4 * noise(pos.yz * 2.)); }
  else if (m > 19.5 && m < 20.5) { alb = vec3(.19, .19, .21); shin = .8; }
  else if (m > 20.5 && m < 21.5) { alb = vec3(.36, .045, .03); shin = .5; }
  else if (m > 21.5 && m < 22.5) { alb = vec3(.42, .28, .1); shin = 1.5; }
  else if (m > 22.5 && m < 23.5) { emit = AN_HEAD * 9.; }
  else if (m > 23.5 && m < 24.5) { alb = vec3(.13, .13, .15); shin = .8; }
  else if (m > 25.5) { emit = vec3(1.4, .5, .14) * (1.6 + .5 * noise(vec2(gTs * 7., pos.x * 4.))); }
  else if (m > 24.5) {
    alb = vec3(.3, .31, .34); shin = 2.;
    // wheel centres painted oxide red; tyres and rods bare steel
    float lz = pos.z - gZf;
    vec3 wc = lz > 3.6 ? vec3(1.05, lz < 5.65 ? 4.6 : 6.7, .85) : vec3(.65, lz < 1.97 ? 1.4 : 2.55, .45);
    float wr = length(vec2(pos.y - wc.x, lz - wc.y));
    if (abs(abs(pos.x) - .78) < .085 && wr < wc.z - .09) { alb = vec3(.34, .06, .035); shin = .4; }
  }
  // the spark arrester: a wire mesh over the balloon
  if (m > 19.5 && m < 20.5 && pos.y > 4.05 && pos.y < 5.1 && abs(pos.z - gZf - 1.35) < .9) {
    vec2 mg = abs(fract(vec2(atan(pos.x, pos.z - gZf - 1.35) * 9., pos.y * 9.)) - .5);
    alb *= mix(.35, 1.4, smoothstep(.08, .2, min(mg.x, mg.y)));
  }
  // snow settles on every upward face of the iron
  float settle = smoothstep(.55, .8, n.y + brush * .4) * step(5.5, m) * step(m, 25.5) * (1. - step(7.5, m) * step(m, 8.5)) * (1. - step(22.5, m) * step(m, 23.5));
  alb = mix(alb, vec3(.78, .8, .88), settle);
  if (isSnow) alb = vec3(.8, .83, .92) * (.92 + .1 * grain);
  else alb *= .75 + .5 * grain;
  if (emit.r > 0.) return emit;

  vec3 col = alb * vec3(.035, .045, .09);                       // cold ambient: shadows lean violet-blue
  col += alb * vec3(.04, .05, .1) * clamp(n.y, 0., 1.);
  // moon through the storm
  float mn = dot(n, normalize(vec3(.55, .6, -.5)));
  col += alb * AN_COLD * 1.25 * an_band(mn + brush * .3);
  // headlamp
  vec3 hp = an_headPos();
  vec3 lv = hp - pos; float ld = length(lv); lv /= ld;
  float spot = smoothstep(.94, .99, dot(-lv, AN_HDIR)) + .12 * smoothstep(.75, .94, dot(-lv, AN_HDIR));
  float hd = an_band(dot(n, lv) + brush * .35);
  col += alb * AN_HEAD * 260. * spot * hd / (8. + ld * ld);
  // gas lamps: the two nearest
  float k0 = floor((pos.z + 6.) / 14.);
  for (int i = 0; i < 2; i++) {
    vec3 gp = vec3(-2.05, 4.25, (k0 + float(i)) * 14. - 6.);
    vec3 gv = gp - pos; float gd = length(gv); gv /= gd;
    float gl = an_band(dot(n, gv) + brush * .35);
    col += alb * AN_GAS * 2.4 * gl / (1. + gd * gd * .3);
    col += AN_GAS * .5 * shin * pow(max(dot(reflect(rd, n), gv), 0.), 18.) / (1. + gd * gd * .3);
  }
  // the firebox glowing through the ashpan, under the cab
  vec3 fb = vec3(0., .75, gZf + 8.3) - pos; float fd = length(fb); fb /= fd;
  col += alb * vec3(1., .42, .12) * 1.6 * an_band(dot(n, fb) + brush * .3) / (1. + fd * fd * .5) * (.85 + .15 * noise(vec2(gTs * 9., 2.)));
  col += vec3(1., .42, .12) * .35 * shin * pow(max(dot(reflect(rd, n), fb), 0.), 14.) / (1. + fd * fd * .5);
  // warm bounce from the lit snow ahead of the engine
  col += alb * AN_HEAD * (.15 + .5 * smoothstep(2.8, .4, pos.y)) * max(-n.z, 0.) * step(19.5, m) * smoothstep(60., 10., gZf);
  // rims: cold from the sky, sharp
  float fr = pow(1. - max(dot(n, -rd), 0.), 4.);
  col += AN_COLD * .9 * fr * smoothstep(-.2, .3, n.y + n.x * .6) * (isSnow ? .2 : 1.);
  col += AN_GAS * 1.1 * fr * smoothstep(.1, .6, -n.x) * step(19.5, m);
  col += vec3(.6, .7, 1.) * .35 * shin * pow(max(dot(reflect(rd, n), normalize(vec3(-.3, .9, .3))), 0.), 24.);
  return col;
}

// the driven snow and smoke the headlamp lights
vec3 an_volume(vec3 ro, vec3 rd, float tend, vec2 p, out float trans){
  vec3 hp = an_headPos();
  float N = 14., tm = min(tend, 90.);
  float j = h21(p * uRes.y + gTs * 61.);
  vec3 acc = vec3(0.); trans = 1.;
  float dt = tm / N;
  for (int i = 0; i < 14; i++) {
    float s = (float(i) + j) * dt;
    vec3 x = ro + rd * s;
    vec3 lv = x - hp; float ld = length(lv);
    float cs = dot(lv / ld, AN_HDIR);
    float spot = smoothstep(.93, .985, cs) + .06 * smoothstep(.8, .93, cs);
    vec2 sp = vec2(x.x * 1.7 + x.z * .6 - gTs * 3.1, x.y * .7 + gTs * 4.4 + x.z * .2);
    float flake = smoothstep(.55, .95, noise(sp * 3.1)) * 1.6 + .35 * noise(sp * .5);
    float hl = spot * 220. / (6. + ld * ld * .25) * (.25 + flake) * (uT > 15.5 ? smoothstep(.5, 4., ld) * .6 + .1 : 1.);
    // smoke from the stack, rolling back over the boiler
    vec3 sc = x - vec3(0., 5., gZf + 1.35);
    float along = max(sc.z + .3, 0.);
    float smk = smoothstep(.6 + .22 * along, .1, length(sc.xy - vec2(.3 * along, 1.2 * sqrt(along + .01))));
    smk *= step(-.6, sc.z) * smoothstep(0., .3, noise(vec2(along * .9 - gTs * 2.2, sc.y * 1.3)) + .1);
    smk *= step(5.5, uT) * smoothstep(22., 4., along);
    // steam from the drain cocks
    vec3 st = vec3(abs(x.x) - 1.35, x.y - .75, x.z - gZf - 1.5);
    float sr = .25 + .35 * max(st.x, 0.);
    float stm = exp(-dot(st.yz, st.yz) / (sr * sr)) * step(0., st.x) * smoothstep(2.6, .5, st.x) * (.4 + .9 * noise(vec2(st.x * 2.5 - gTs * 9., st.z * 3. + st.y * 2.)));
    stm *= step(11., uT) * 1.8;
    float hlit = .022 * hl * .02 * (1. + flake * .8);
    vec3 lc = AN_HEAD * hlit + AN_GAS * .004 * exp(-abs(x.x + 2.) * .6) * smoothstep(4.5, 1., x.y);
    float dens = smk * .9 + stm * .7;
    vec3 sl = vec3(.16, .17, .22) + AN_HEAD * spot * hl * .01 + AN_GAS * .3 * smoothstep(-1., -3., x.x) + AN_GAS * stm * .35;
    float a = 1. - exp(-dens * dt);
    acc += trans * (lc * dt + a * sl);
    trans *= 1. - a;
  }
  return acc;
}

vec3 an_station(vec2 p){
  float t = uT;
  gTs = floor(t * 12.) / 12.;
  gZf = an_zf(t);
  gAng = (263. - gZf) / .85;
  vec3 ro, ta; float f, roll;
  an_cam(t, ro, ta, f, roll);
  float cr = cos(roll), srr = sin(roll);
  vec2 q = vec2(cr * p.x - srr * p.y, srr * p.x + cr * p.y);
  vec3 fw = normalize(ta - ro), rt = normalize(cross(vec3(0., 1., 0.), fw)), up = cross(fw, rt);
  vec3 rd = normalize(q.x * rt + q.y * up + f * fw);
  float tt = .05, m = -1.;
  float tmax = t < 5.5 ? 120. : 175.;
  for (int i = 0; i < 110; i++) {
    vec2 h = an_map(ro + rd * tt);
    if (abs(h.x) < .0015 * tt) { m = h.y; break; }
    tt += h.x * .9;
    if (tt > tmax) break;
  }
  float fogK = t < 5.5 ? .04 : (t < 11. ? .032 : (t < 15.5 ? .03 : .022));
  vec3 fogC = mix(vec3(.03, .035, .075), vec3(.08, .085, .14), smoothstep(-.1, .25, rd.y));
  vec3 col;
  if (m > 0.) {
    vec3 pos = ro + rd * tt;
    vec3 n = an_normal(pos, .002 * tt);
    col = an_shade(pos, n, rd, m, tt);
    float zl = tt * dot(rd, fw);
    gDepth = zl;
    gHero = step(an_loco(pos - vec3(0., 0., gZf)).x, .02);
  } else {
    tt = tmax;
    col = fogC;
    gDepth = 50.;
  }
  col = mix(fogC, col, exp(-tt * fogK));
  float tr;
  vec3 vol = an_volume(ro, rd, tt, p, tr);
  col = col * tr + vol;
  // gas lamp halos
  float k0 = floor((ro.z + 6.) / 14.);
  for (int i = 0; i < 9; i++) {
    vec3 gp = vec3(-2.05, 4.25, (k0 + float(i)) * 14. - 6.);
    float s = clamp(dot(gp - ro, rd), 0., tt);
    float d = length(ro + rd * s - gp);
    col += AN_GAS * (.012 / (d * d + .015) + .05 * exp(-d * 1.2)) * exp(-s * fogK * .6);
  }
  // the home signal's red lamp
  {
    vec3 sgp = vec3(2.37, 5.6, 40.8);
    float s = clamp(dot(sgp - ro, rd), 0., tt + .5);
    float d = length(ro + rd * s - sgp);
    col += vec3(1., .12, .05) * (.004 / (d * d + .004) + .03 * exp(-d * 1.5)) * exp(-s * fogK * .5);
  }
  // the headlamp itself: a star, then a blinding disc
  vec3 hp = an_headPos();
  vec3 hv = hp - ro; float hdist = length(hv); hv /= hdist;
  float face = smoothstep(.72, .97, dot(-hv, AN_HDIR));
  float vis = step(hdist - 1.2, tt) + step(tmax - 1., tt);
  float ang = sqrt(max(2. * (1. - dot(rd, hv)), 0.));
  float rr = .27 / hdist;
  float rays = .6 + .4 * noise(vec2(atan(dot(rd, up) - dot(hv, up), dot(rd, rt) - dot(hv, rt)) * 7., gTs * 3.));
  float hold = t > 11. ? mix(.3, 1., smoothstep(17.6, 18.72, t)) : 1.;
  vec3 glare = AN_HEAD * (8. * smoothstep(rr * 1.05, rr * .7, ang) + hold * (1.4 * exp(-ang / (rr * 2.5 + .004)) + .5 * rays * exp(-ang / (rr * 9. + .02))));
  col += glare * face * min(vis, 1.) * mix(.6, 1., smoothstep(2., 18., t));
  if (t < 5.5) gHero = max(gHero, step(ang, max(rr * 2.5, .012)) * min(vis, 1.));   // the & lands on the far lamp
  col = max(col, 0.);
  return col;
}

vec2 an_cmap(vec3 p){
  vec2 r = vec2(p.y - 1.25, 20.);                                                     // table
  vec3 c = p - vec3(0., 0., .3);
  float body = an_cylY(c - vec3(0., 1.385, 0.), .016, .135);
  body = max(body, -(length(c - vec3(0., 1.528, 0.)) - .014));                         // melted pool
  body = smin(body, an_cap(c, vec3(-.012, 1.51, -.011), vec3(-.0135, 1.45, -.012), .0035), .004);
  body = smin(body, an_cap(c, vec3(.009, 1.51, -.013), vec3(.011, 1.47, -.014), .003), .004);
  body = smin(body, an_cap(c, vec3(.015, 1.51, -.004), vec3(.0165, 1.42, -.004), .0032), .004);
  r = an_u(r, body, 21.);
  float dish = min(an_cylY(c - vec3(0., 1.254, 0.), .055, .004) - .002, an_cylY(c - vec3(0., 1.267, 0.), .022, .012));
  r = an_u(r, dish, 22.);
  r = an_u(r, an_cylY(c - vec3(0., 1.52, 0.), .0012, .012), 25.);                     // wick
  // an open book, pages curling up from the spine
  vec3 b = p - vec3(-.2, 1.25, .33);
  b.xz = rot(.25) * b.xz;
  float page = an_box(vec3(abs(b.x) - .075, b.y - .012 - .012 * sin(abs(b.x) * 20.), b.z), vec3(.072, .008, .1)) - .002;
  float cover = an_box(b - vec3(0., .003, 0.), vec3(.158, .003, .108));
  r = an_u(r, page, 23.);
  r = an_u(r, cover, 24.);
  return r;
}

vec3 an_candle(vec2 p){
  float life = uV1.y, t = uT;
  float gut = 1. - smoothstep(.15, .75, life);
  float fl = .88 + .07 * sin(t * 11.) + .05 * sin(t * 23. + 1.) + .1 * (noise(vec2(t * 8., 1.)) - .5);
  fl *= mix(1., .45 + 1.1 * noise(vec2(t * 18., 3.)), gut);
  float L = life * fl;
  float ember = (1. - smoothstep(0., .25, life)) * step(21.5, t) * exp(-max(t - 23.2, 0.) * 1.4);
  vec3 ro = vec3(0., 1.6, 0.);
  vec3 rd = normalize(vec3(p.x / .3, (p.y - .02) / .3, 1.));
  vec3 F = vec3(.003 * sin(t * 3.), 1.555, .3);                                        // flame light
  float tt = .05, m = -1.;
  for (int i = 0; i < 80; i++) {
    vec2 h = an_cmap(ro + rd * tt);
    if (h.x < .0004 * tt) { m = h.y; break; }
    tt += h.x;
    if (tt > 4.) break;
  }
  vec3 col = vec3(.006, .007, .012);
  vec3 warm = vec3(1., .55, .22);
  if (m > 0.) {
    vec3 pos = ro + rd * tt;
    gDepth = mix(tt * rd.z, 50., m < 20.5 ? smoothstep(.12, .3, length(pos.xz - vec2(0., .3))) : 0.);
    gHero = step(20.5, m) * step(m, 22.5);
    vec2 e = vec2(.0004, -.0004);
    vec3 n = normalize(e.xyy * an_cmap(pos + e.xyy).x + e.yyx * an_cmap(pos + e.yyx).x + e.yxy * an_cmap(pos + e.yxy).x + e.xxx * an_cmap(pos + e.xxx).x);
    vec3 alb = vec3(.09, .055, .035); float spec = .2; vec3 emit = vec3(0);
    if (m > 20.5 && m < 21.5) {
      alb = vec3(.92, .84, .66);
      float dn = 1.52 - pos.y;
      emit = alb * warm * L * (1.1 * exp(-max(dn, 0.) / .012) + .25 * exp(-max(dn, 0.) / .05));   // light through the wax
    }
    else if (m > 21.5 && m < 22.5) { alb = vec3(.5, .33, .12); spec = 2.; }
    else if (m > 22.5 && m < 23.5) { alb = vec3(.8, .72, .55) * (.9 + .1 * noise(pos.xz * 300.)); spec = 0.; }
    else if (m > 23.5 && m < 24.5) { alb = vec3(.25, .04, .03); }
    else if (m > 24.5) { alb = vec3(.02); emit = vec3(1.6, .35, .06) * (ember + L * .4) * smoothstep(1.515, 1.53, pos.y); }
    vec3 ld = F - pos; float dl = length(ld); ld /= dl;
    float dif = max(dot(n, ld), 0.);
    float sh = 1.;
    if (dif > 0. && m < 24.5) {
      float res = 1., s = .004;
      for (int i = 0; i < 24; i++) {
        float h = an_cmap(pos + n * .001 + ld * s).x;
        res = min(res, 12. * h / s);
        s += clamp(h, .002, .05);
        if (res < .01 || s > dl - .01) break;
      }
      sh = clamp(res, 0., 1.);
    }
    float att = .085 / (dl * dl + .002);
    vec3 hh = normalize(ld - rd);
    col = warm * L * att * (alb * dif * sh + spec * pow(max(dot(n, hh), 0.), 40.) * dif * sh);
    col += alb * vec3(.01, .014, .022) * .4;                                            // the faintest cold fill
    col += emit;
  }
  // the flame: an emissive teardrop
  vec2 b = vec2(0., -.06);
  float h = .068 * pow(smoothstep(0., .6, life), .6) * mix(1., fl, .6);
  if (h > .002) {
    vec2 f = (p - b) / h;
    f.x -= (sin(t * 3.1 + f.y * 2.) * .05 + (noise(vec2(t * 6., 7.)) - .5) * .12 * (1. + gut * 2.)) * f.y * f.y;
    float y = f.y;
    float w = y < .28 ? .25 * sqrt(max(0., 1. - pow((.28 - y) / .3, 2.))) : .25 * pow(max(0., 1. - (y - .28) / .72), 1.15);
    float inner = clamp(1. - abs(f.x) / max(w, 1e-3), 0., 1.) * step(-.02, y) * step(y, 1.);
    float edge = smoothstep(0., .25, inner);
    vec3 fc = mix(vec3(1.4, .45, .1), vec3(3.4, 2.6, 1.5), smoothstep(.2, .8, inner) * smoothstep(1., .45, y));
    fc = mix(fc, vec3(.25, .35, 1.2), smoothstep(.22, .0, y) * smoothstep(.7, .2, inner) * .8);
    fc = mix(fc, vec3(.15, .07, .03), smoothstep(.16, .04, y) * smoothstep(.1, .0, abs(f.x)) * .7);
    col = mix(col, fc * (.6 + .4 * life), edge);
    if (edge > .5) gDepth = .3;
  }
  vec2 dv = (p - b - vec2(0., .018)) * vec2(1., .8);
  float dB = length(dv);
  col += warm * L * (.45 * exp(-dB / .025) + .18 * exp(-dB / .09) + .05 * exp(-dB / .4));
  col += vec3(1., .3, .05) * ember * .25 * exp(-length(p - vec2(.0, -.066)) / .005);
  // the smoke wisp curling up after it goes out
  float smk = smoothstep(22.6, 23.4, t);
  if (smk > 0.) {
    float hg = p.y + .066;
    float len = (t - 22.6) * .3;
    float cx = .005 * sin(hg * 34. - t * 2.6) * min(hg * 10., 1.) + .022 * sin(hg * 9. - t * 1.1) * hg * 3.;
    float wd = .002 + hg * .03;
    float wisp = exp(-abs(p.x - cx) / wd) * smoothstep(0., .01, hg) * (1. - smoothstep(len - .15, len, hg)) * exp(-hg * 2.2);
    wisp *= .6 + .6 * noise(vec2(hg * 30. - t * 2., 1.));
    col += vec3(.34, .34, .4) * wisp * smk * (1. - smoothstep(23.6, 24.2, t) * .6) + vec3(.4, .1, .02) * wisp * ember * .5;
  }
  return col;
}

vec3 scene(vec2 p){
  float t = uT;
  vec3 c;
  gHero = 0.;
  float cz = mix(.6, .48, smoothstep(19.4, 24., t));
  vec2 cp = p * cz + vec2(.006, -.06 + .06 * cz);
#if AN_ONLY == 5
  c = an_candle(cp);
#elif AN_ONLY > 0
  c = an_station(p);
#else
  if (uV1.z > .5) c = an_candle(cp); else c = an_station(p);
#endif
  // the whiteout: paper white, then light dying fast through amber to dark
  if (uV1.z < .5 && t > 18.78) { c = vec3(0.); gDepth = 50.; gHero = 0.; }
  float k = smoothstep(18.8, 19.7, t);
  float g = exp(-length(p - uV0.xy) * mix(0., 4., k));
  vec3 W = mix(vec3(3., 2.8, 2.45), vec3(2.6, 1.15, .4), k);
  c = mix(c, W * g, clamp(uV0.w, 0., 1.));
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.);
  return max(c, 0.);
}
`;
