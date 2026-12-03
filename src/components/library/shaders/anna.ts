// Painted scene: anna. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// A raymarched railway station at night in a snowstorm. The camera is the ANNA.project pinhole
// (eye at 1.6 m, looking down +z, horizon at y = .02, focal .3), so the headlamp lands on uV0.xy.
// A locomotive approaches head-on, a whiteout, then a single candle that gutters and goes out.
export const shader = /* glsl */ `
const vec3 AN_GAS = vec3(1., .5, .17);
const vec3 AN_LAMP = vec3(1.3, 1.08, .8);
const vec3 AN_SKY = vec3(.15, .17, .3);
const vec3 AN_WOMAN = vec3(-3.05, 1., 3.05);

float gZ;      // locomotive front (lamp) distance
float gWheel;  // wheel angle

float an_zAt(float t){ float a = clamp((t - 3.) / 16., 0., 1.); return 1.1 + 40. * pow(1. - a, 2.6); }
float an_box(vec3 p, vec3 b){ vec3 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.); }
float an_cylY(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float an_cylZ(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float an_cylX(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.yz), p.x)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float an_ell(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float an_cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float an_cone(vec3 q, float H, float R){ vec2 w = vec2(length(q.xz), q.y); return max(dot(vec2(w.x, w.y - H), normalize(vec2(H, R))), -w.y); }
vec2 an_u(vec2 a, float d, float m){ return d < a.x ? vec2(d, m) : a; }

float an_snowH(vec2 xz){
  float h = .07 * noise(xz * vec2(.55, .3)) + .025 * noise(xz * 2.3);
  float ax = abs(xz.x);
  h += .32 * exp(-pow((ax - 2.35) / .6, 2.)) * step(0., xz.x);
  h += .9 * smoothstep(4., 13., xz.x) * noise(xz * vec2(.16, .09));
  h += .022 * sin(dot(xz, vec2(1.3, .45)) * 2.6 + noise(xz * .7) * 5.) * smoothstep(1.2, 2.2, ax);
  h += .03 * smoothstep(1.9, 1.3, ax) * noise(xz * vec2(3., 1.3));
  return h;
}

// ── the woman, sculpted; local frame: +x forward (facing the track and the oncoming train) ──
float an_woman(vec3 q, out float m){
  float y = q.y;
  float r = .12 + .2 * pow(clamp(1. - y / .96, 0., 1.), 1.7);
  float d = max(length(q.xz) - r, max(y - .97, -y)) * .8;
  d = smin(d, an_ell(q - vec3(-.16, .8, 0.), vec3(.17, .15, .17)), .07);             // bustle
  d = smin(d, an_ell(q - vec3(-.28, .03, 0.), vec3(.36, .05, .22)), .06);            // trailing hem
  d = smin(d, an_ell(q - vec3(0., 1.17, 0.), vec3(.1, .24, .13)), .05);              // bodice
  d = smin(d, an_ell(q - vec3(0., 1.37, 0.), vec3(.1, .07, .18)), .05);              // shoulders
  d = smin(d, an_cap(q, vec3(0., 1.37, .16), vec3(.03, 1.12, .17), .042), .03);      // arms
  d = smin(d, an_cap(q, vec3(0., 1.37, -.16), vec3(.03, 1.12, -.17), .042), .03);
  d = smin(d, an_cap(q, vec3(.03, 1.12, .17), vec3(.15, 1.0, .05), .036), .02);
  d = smin(d, an_cap(q, vec3(.03, 1.12, -.17), vec3(.15, 1.0, -.04), .036), .02);
  d = smin(d, an_cap(q, vec3(0., 1.4, 0.), vec3(.01, 1.52, 0.), .042), .03);          // neck
  d = smin(d, length(q - vec3(.015, 1.585, 0.)) - .092, .03);                         // head
  d = smin(d, length(q - vec3(-.075, 1.6, 0.)) - .058, .02);                          // chignon
  vec3 h = q - vec3(.02, 1.675, 0.);
  h.xy = rot(-.22) * h.xy;
  d = min(d, an_cylY(h, .14, .008));                                                    // hat brim
  d = min(d, an_cylY(h - vec3(-.01, .045, 0.), .075, .045));                            // crown
  d = min(d, an_cap(q, vec3(-.04, 1.75, .02), vec3(-.2, 1.8, .03), .016));              // feather
  m = 7.;
  float bag = an_box(q - vec3(.2, .9, 0.), vec3(.055, .055, .03)) - .012;
  bag = min(bag, length(vec2(length(q.xy - vec2(.2, .96)) - .045, q.z)) - .007);
  if (bag < d) { d = bag; m = 8.; }
  return d;
}

// ── the locomotive; local frame: z = distance behind the lamp ──
vec2 an_loco(vec3 p){
  vec3 l = p - vec3(0., 0., gZ);
  float bb = an_box(l - vec3(0., 2.6, 4.2), vec3(2., 2.8, 6.4));
  if (bb > .6) return vec2(bb, 4.);
  vec2 r = vec2(an_cylZ(l - vec3(0., 2.6, .9), 1.1, .7), 4.);                         // smokebox
  r = an_u(r, an_cylZ(l - vec3(0., 2.6, 4.5), 1., 2.9), 4.);                          // boiler
  float door = smin(an_cylZ(l - vec3(0., 2.38, .17), .7, .04), an_ell(l - vec3(0., 2.38, .2), vec3(.66, .66, .16)), .04);
  r = an_u(r, door, 4.);
  r = an_u(r, length(vec2(length(l.xy - vec2(0., 2.6)) - 1.08, l.z - .2)) - .04, 6.);  // brass band
  vec3 dh = vec3(l.x + .12, abs(l.y - 2.38) - .3, l.z - .1);
  r = an_u(r, an_box(dh, vec3(.5, .035, .03)) - .01, 4.);                             // hinge straps
  r = an_u(r, an_cylZ(l - vec3(0., 2.38, .02), .07, .05), 6.);                        // dart handle
  r = an_u(r, an_box(l - vec3(0., 1.72, .17), vec3(.3, .1, .02)) - .01, 6.);          // number plate
  float lh = an_box(l - vec3(0., 3.07, .27), vec3(.33, .3, .26)) - .02;               // lamp housing
  lh = min(lh, an_cylY(l - vec3(0., 3.5, .3), .07, .13));
  lh = min(lh, an_box(l - vec3(0., 3.64, .3), vec3(.14, .02, .14)));
  r = an_u(r, lh, 13.);
  // flared funnel stack
  vec3 s = l - vec3(0., 0., 1.);
  float sr = s.y < 4.3 ? .25 : (s.y < 4.85 ? mix(.25, .6, (s.y - 4.3) / .55) : mix(.6, .42, (s.y - 4.85) / .37));
  if (s.y > 5.12) sr = .46;
  r = an_u(r, max(length(s.xz) - sr, max(s.y - 5.22, 3.3 - s.y)) * .75, 4.);
  r = an_u(r, an_ell(l - vec3(0., 3.55, 2.7), vec3(.36, .3, .36)), 4.);              // sand dome
  r = an_u(r, an_ell(l - vec3(0., 3.62, 4.7), vec3(.4, .42, .4)), 6.);                // brass steam dome
  // cab with spectacle plate
  float cab = an_box(l - vec3(0., 2.95, 8.6), vec3(1.55, 1.35, 1.2));
  cab = min(cab, an_box(l - vec3(0., 4.36, 8.55), vec3(1.72, .06, 1.5)) - .02);
  r = an_u(r, cab, 15.);
  r = an_u(r, an_box(l - vec3(0., 1.56, 4.), vec3(1.5, .035, 3.6)), 4.);              // running boards
  r = an_u(r, an_box(l - vec3(0., 1.05, 4.2), vec3(.52, .42, 3.8)), 4.);              // frame
  vec3 cy = vec3(abs(l.x) - 1.24, l.y - .95, l.z - .95);
  r = an_u(r, an_cylZ(cy, .32, .62), 4.);                                              // cylinders
  // wheels with turning coupling rods
  vec3 wq = vec3(abs(l.x) - .76, l.y, l.z);
  float wh = an_cylX(wq - vec3(0., .78, 3.4), .78, .06);
  wh = min(wh, an_cylX(wq - vec3(0., .78, 5.5), .78, .06));
  wh = min(wh, an_cylX(wq - vec3(0., .46, 1.45), .46, .06));
  wh = min(wh, an_box(wq - vec3(.0, 1.25, 4.45), vec3(.08, .4, 1.6)) - .02);          // splashers
  vec2 cr = vec2(cos(gWheel), sin(gWheel)) * .3;
  wh = min(wh, an_box(vec3(abs(l.x) - .9, l.y - .78 - cr.y, l.z - 4.45 - cr.x), vec3(.025, .05, 1.1)));
  r = an_u(r, wh, 4.);
  r = an_u(r, an_box(l - vec3(0., 1.15, -.16), vec3(1.56, .2, .15)), 5.);             // buffer beam
  vec3 bq = vec3(abs(l.x) - 1.18, l.y - 1.15, l.z);
  float buf = min(an_cylZ(bq - vec3(0., 0., -.42), .08, .12), an_cylZ(bq - vec3(0., 0., -.57), .2, .035) - .01);
  r = an_u(r, buf, 4.);
  // cowcatcher: a V-wedge cut into slats
  float zf = -.32 - (.95 - l.y) * .75 - (1.3 - abs(l.x)) * .32;
  float ck = max(max(abs(l.x) - 1.32, max(l.y - .95, .1 - l.y)), max(zf - l.z, l.z + .25)) * .7;
  float slat = abs(mod(l.x + .09, .18) - .09) - .035;
  float rails = min(abs(l.y - .9) - .04, abs(l.y - .17) - .05);
  ck = max(ck, min(slat, rails));
  r = an_u(r, ck, 4.);
  return r;
}

vec2 an_map(vec3 p){
  vec2 r = vec2((p.y - an_snowH(p.xz)) * .8, 0.);
  // track: ties and rails
  if (abs(p.x) < 1.7 && p.y < .6) {
    float tz = mod(p.z, .8) - .4;
    r = an_u(r, an_box(vec3(p.x, p.y + .02, tz), vec3(1.3, .07, .12)), 2.);
    vec2 rq = vec2(abs(p.x) - .76, p.y);
    float rl = min(sdBox(rq - vec2(0., .15), vec2(.018, .07)), sdBox(rq - vec2(0., .225), vec2(.036, .02)) - .005);
    rl = min(rl, sdBox(rq - vec2(0., .085), vec2(.06, .012)));
    r = an_u(r, rl, 1.);
  }
  // telegraph poles on the right
  if (p.x > 4.5 && p.x < 6.5) {
    float k = clamp(floor((p.z - 6.) / 14. + .5), 0., 6.);
    vec3 q = vec3(p.x - 5.5, p.y, p.z - 6. - 14. * k);
    float d = an_cylY(q - vec3(0., 3.6, 0.), .1, 3.6);
    d = min(d, an_box(q - vec3(0., 6.5, 0.), vec3(.85, .05, .06)));
    d = min(d, an_box(q - vec3(0., 6.05, 0.), vec3(.6, .045, .05)));
    r = an_u(r, d, 2.);
  }
  // fir forest
  if (p.x < 11.) r.x = min(r.x, 11.5 - p.x);
  else if (p.x < 40.) {
    vec2 c0 = floor((p.xz - vec2(13., 0.)) / 4.5 - .5);
    float t = 1e3;
    for (int j = 0; j < 4; j++) {
      vec2 cell = c0 + vec2(float(j & 1), float(j >> 1));
      if (cell.x < 0.) continue;
      vec2 jit = (h22(cell) - .5) * 2.2;
      vec3 q = vec3(p.x - 13. - (cell.x + .5) * 4.5 - jit.x, p.y - .3, p.z - (cell.y + .5) * 4.5 - jit.y);
      float H = 8. + 9. * h21(cell + 3.);
      float R = min(H * .22, 1.95);
      float tr = an_cone(q, H * .5, R);
      tr = min(tr, an_cone(q - vec3(0., H * .28, 0.), H * .45, R * .75));
      tr = min(tr, an_cone(q - vec3(0., H * .52, 0.), H * .48, R * .5));
      t = min(t, tr);
    }
    r = an_u(r, max(t * .7, p.y - 19.), 12.);
  }
  // the station
  if (p.x < -2.2) {
    r = an_u(r, an_box(p - vec3(-5.3, .5, 39.5), vec3(2.7, .5, 40.)), 3.);
    r = an_u(r, an_box(p - vec3(-8.3, 3., 39.5), vec3(.3, 3., 40.)), 10.);
    r = an_u(r, an_box(p - vec3(-5.4, 4.76, 39.5), vec3(3., .07, 40.)), 11.);
    float saw = abs(fract(p.z * 2.2) - .5) * 2.;
    float val = max(an_box(p - vec3(-2.43, 4.64, 39.5), vec3(.035, .3, 40.)), 4.3 + .17 * saw - p.y);
    r = an_u(r, val, 11.);
    // cast-iron columns with flared capitals
    float k = clamp(floor((p.z - 6.) / 8. + .5), 0., 9.);
    vec3 q = vec3(p.x + 4.2, p.y, p.z - 6. - 8. * k);
    float cr = .085 + .42 * pow(smoothstep(3.9, 4.7, q.y), 2.2) + .05 * smoothstep(1.4, 1.3, q.y);
    r = an_u(r, max(length(q.xz) - cr, abs(q.y - 2.85) - 1.85) * .7, 11.);
    // gas lamps
    k = clamp(floor((p.z - 5.6) / 9. + .5), 0., 8.);
    q = vec3(p.x + 3.6, p.y, p.z - 5.6 - 9. * k);
    float post = an_cylY(q - vec3(0., 2., 0.), .045 + .03 * smoothstep(1.4, 1.1, q.y), 1.);
    post = min(post, an_box(q - vec3(0., 3.58, 0.), vec3(.17 - (q.y - 3.52) * 1.2, .06, .17 - (q.y - 3.52) * 1.2)));
    float glass = an_box(q - vec3(0., 3.25, 0.), vec3(.12 + (q.y - 3.) * .08, .25, .12 + (q.y - 3.) * .08));
    r = an_u(r, post, 11.);
    r = an_u(r, glass, 9.);
    // her
    vec3 wq = p - AN_WOMAN;
    if (dot(wq, wq) < 6.) {
      vec2 f = vec2(.76, .65);
      vec3 lq = vec3(dot(wq.xz, f), wq.y, dot(wq.xz, vec2(-f.y, f.x)));
      float wm;
      float wd = an_woman(lq, wm);
      r = an_u(r, wd, wm);
    }
  }
  vec2 lo = an_loco(p);
  return an_u(r, lo.x, lo.y);
}

vec3 an_normal(vec3 p){
  vec3 n = vec3(0);
  for (int i = 0; i < 4; i++) {
    vec3 e = .5773 * (2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.);
    n += e * an_map(p + .0015 * e).x;
  }
  return normalize(n);
}
float an_ao(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 3; i++) { float h = .03 + .2 * float(i); o += (h - an_map(p + n * h).x) * s; s *= .7; }
  return clamp(1. - 2. * o, 0., 1.);
}
float an_shadow(vec3 ro, vec3 rd, float tmax){
  float res = 1., t = .04;
  for (int i = 0; i < 18; i++) {
    float h = an_map(ro + rd * t).x;
    res = min(res, 9. * h / t);
    t += clamp(h, .06, .9);
    if (res < .01 || t > tmax) break;
  }
  return clamp(res, 0., 1.);
}

vec3 an_lampPos(float k){ return vec3(-3.6, 3.25, 5.6 + 9. * k); }
float an_flick(float k){ return .9 + .1 * sin(uT * 7. + k * 2.3) * sin(uT * 3.1 + k); }

vec3 an_shade(vec3 pos, vec3 n, vec3 rd, float m){
  vec3 alb = vec3(.75, .8, .88);
  float spec = .05, gloss = 16.;
  vec3 emit = vec3(0);
  float snowy = 0.;
  if (m < .5) { alb = vec3(.52, .54, .7) * (.85 + .3 * noise(pos.xz * vec2(1.5, .6))); }
  else if (m < 1.5) { alb = vec3(.04, .042, .045); spec = 1.2; gloss = 60.; snowy = .4; }
  else if (m < 2.5) { alb = vec3(.07, .05, .04); snowy = 1.; }
  else if (m < 3.5) { alb = vec3(.1, .1, .11); snowy = 1.2; }
  else if (m < 4.5) { alb = vec3(.05, .052, .072); spec = .8; gloss = 30.; snowy = .55; }
  else if (m < 5.5) { alb = vec3(.38, .045, .03); spec = .3; snowy = .8; }
  else if (m < 6.5) { alb = vec3(.55, .36, .13); spec = 1.5; gloss = 40.; snowy = .4; }
  else if (m < 7.5) { alb = vec3(.03, .026, .045); spec = .15; }
  else if (m < 8.5) { alb = vec3(.6, .04, .035); spec = .4; }
  else if (m < 9.5) { alb = vec3(.1); emit = vec3(3.2, 1.75, .7) * an_flick(floor((pos.z - 5.6) / 9. + .5)); }
  else if (m < 10.5) {
    alb = vec3(.15, .085, .06) * (.8 + .4 * noise(pos.zy * vec2(3., 8.)));
    float cx = (fract(pos.z / 3.2) - .5) * 3.2;
    float win = max(abs(cx) - .72, max(1.45 - pos.y, pos.y - 3.3 - .72 * sqrt(max(0., 1. - cx * cx / .52))));
    if (win < 0. && pos.x > -8.05) {
      float mull = step(abs(cx), .03) + step(abs(pos.y - 2.75), .03);
      emit = vec3(1.5, .82, .33) * (.75 + .4 * noise(vec2(floor(pos.z / 3.2), 2.))) * (1. - .85 * mull);
    }
  }
  else if (m < 11.5) { alb = pos.y > 4.5 && pos.x < -2.5 ? vec3(.16, .1, .07) : vec3(.045, .045, .06); spec = .3; snowy = .6; }
  else if (m < 12.5) { alb = vec3(.025, .035, .05); snowy = 1.; }
  else if (m < 13.5) {
    alb = vec3(.035, .038, .045); spec = .6; snowy = .6;
    float ld = length(pos.xy - vec2(0., 3.));
    if (ld < .24 && pos.z < gZ + .03) emit = vec3(9., 8., 6.5);
    else if (ld < .29 && pos.z < gZ + .03) { alb = vec3(.5, .4, .2); spec = 2.; }
  }
  else { // cab: spectacle windows glow with the firebox
    alb = vec3(.035, .038, .045); spec = .5; snowy = .6;
    if (length(vec2(abs(pos.x) - 1.02, pos.y - 3.55)) < .22 && pos.z < gZ + 7.45) emit = vec3(2.2, .9, .3);
  }
  // snow settled on upward faces
  float sn = snowy * smoothstep(.55, .85, n.y) * smoothstep(.3, .6, noise(pos.xz * 6.) * .6 + .45);
  alb = mix(alb, vec3(.7, .72, .88), clamp(sn, 0., 1.));
  spec *= 1. - clamp(sn, 0., 1.);

  float ao = an_ao(pos, n);
  vec3 v = -rd;
  vec3 col = vec3(0);
  // cold sky fill and a dim moon through the cloud
  col += alb * AN_SKY * (.35 + .65 * (n.y * .5 + .5)) * ao * .9;
  vec3 mo = normalize(vec3(.45, .8, .35));
  col += alb * vec3(.24, .27, .45) * .25 * max(dot(n, mo), 0.) * ao;
  // lights: two nearest gas lamps, the headlamp spot, the firebox glow under the engine
  float k0 = clamp(floor((pos.z - 5.6) / 9. + .5), 0., 7.);
  float k1 = k0 + (pos.z > 5.6 + 9. * k0 ? 1. : -1.);
  for (int j = 0; j < 6; j++) {
    vec3 L; vec3 lc; float att;
    if (j < 2) {
      float k = j == 0 ? k0 : k1;
      if (k < 0.) continue;
      L = an_lampPos(k) + vec3(.2, 0., 0.);
      float dl2 = dot(L - pos, L - pos);
      lc = AN_GAS; att = 3.2 * an_flick(k) / (1. + dl2 * .9);
    } else if (j == 2) {
      L = vec3(0., 3., gZ - .75);
      vec3 lv = pos - L;
      float dl2 = dot(lv, lv);
      float cone = smoothstep(.8, .975, dot(lv * inversesqrt(dl2), normalize(vec3(0., -.07, -1.))));
      lc = AN_LAMP; att = 110. * cone / (dl2 + 1.);
    } else if (j == 3) {
      L = vec3(0., 3.05, gZ - .6);                   // light leaking round the lamp housing
      float dl2 = dot(L - pos, L - pos);
      lc = AN_LAMP; att = .7 / (1. + dl2 * 4.);
    } else if (j == 5) {
      L = vec3(0., -.5, gZ - 4.);                    // the lamp's light bouncing off the snow ahead
      float dl2 = dot(L - pos, L - pos);
      lc = AN_LAMP; att = 6. * smoothstep(30., 4., gZ) / (2. + dl2);
    } else {
      L = vec3(0., .55, gZ + 2.6);
      float dl2 = dot(L - pos, L - pos);
      lc = vec3(1., .38, .1); att = 1.6 * (.85 + .15 * sin(uT * 13.)) / (1. + dl2 * 1.5);
    }
    if (att < .003) continue;
    vec3 ld = L - pos;
    float dl = length(ld); ld /= dl;
    float dif = max(dot(n, ld), 0.);
    if (dif * att > .04 && (j == 0 || j == 2)) dif *= an_shadow(pos + n * .02, ld, dl - .4);
    vec3 hh = normalize(ld + v);
    col += lc * att * (alb * dif + spec * pow(max(dot(n, hh), 0.), gloss) * dif);
  }
  // fresnel rim: snow-glow and gaslight on silhouettes
  float fr = pow(1. - max(dot(n, v), 0.), 4.);
  vec3 gq = pos - an_lampPos(k0);
  float gasNear = 1. / (1. + dot(gq, gq) * .25);
  col += fr * (AN_SKY * .8 + AN_GAS * 1.2 * gasNear) * (m > 3.5 && m < 8.5 || m > 12.5 ? 1. : .3) * ao;
  return col + emit;
}

// plume puffs in world space: emitted from the stack, left behind as the engine advances
vec4 an_puff(int i){
  float a = (float(i) + fract(uT * 1.7)) / 1.7;
  float zz = an_zAt(uT - a) + 1. + .6 * a;
  vec3 W = vec3(.15 + 1.5 * a + .3 * sin(a * 2.3 + uT * .7), 5.4 + 2.3 * a - .12 * a * a, zz);
  return vec4(W, a);
}

vec3 an_sky(vec3 rd, vec2 p){
  float h = rd.y;
  vec3 c = mix(vec3(.075, .08, .135), vec3(.016, .018, .034), smoothstep(-.02, .5, h));
  float ih = 1. / max(rd.y + .15, .05);
  float cl = fbm(vec2(rd.x * ih * .8 - uT * .05, ih * .9 + uT * .02));
  c *= .45 + 1.1 * cl;
  c += vec3(.2, .1, .04) * .6 * exp(-length((p - vec2(-.55, .05)) * vec2(1., 2.6)) * 3.);
  return c;
}

vec3 an_station(vec2 p){
  gZ = uV1.w;
  gWheel = (41.1 - gZ) / .78;
  float A = uV1.x;
  vec3 ro = vec3(0., 1.6, 0.);
  vec3 rd = normalize(vec3(p.x / .3, (p.y - .02) / .3, 1.));

  // primary march
  float t = .2, m = -1.;
  for (int i = 0; i < 96; i++) {
    vec2 h = an_map(ro + rd * t);
    if (h.x < .0018 * t) { m = h.y; break; }
    t += h.x * (t > 12. ? 1.25 : 1.);
    if (t > 90.) break;
  }
  vec3 col;
  float tEnd = t;
  if (m >= 0.) {
    vec3 pos = ro + rd * t;
    vec3 n = an_normal(pos);
    col = an_shade(pos, n, rd, m);
    gDepth = mix(t * rd.z, 50., max(smoothstep(16., 34., t), m > 11.5 && m < 12.5 ? .9 : 0.));
    gHero = step(an_loco(pos).x, .02);
  } else {
    col = an_sky(rd, p);
    tEnd = 70.;
  }

  vec3 Lp = vec3(0., 3., gZ - .1);
  vec3 Ld = normalize(vec3(0., -.07, -1.));
  float jit = h21(gl_FragCoord.xy + fract(uT * 13.) * 71.);

  // steam and smoke: a firelit plume marched inside its bounding sphere
  vec3 pc = vec3(0);
  for (int i = 0; i < 7; i++) pc += an_puff(i).xyz;
  pc /= 7.;
  float pr = 0.;
  for (int i = 0; i < 7; i++) { vec4 w = an_puff(i); pr = max(pr, length(w.xyz - pc) + .6 + 1.2 * w.w); }
  float Ts = 1.; vec3 sAcc = vec3(0); float tS = 0.;
  vec3 oc = ro - pc;
  float pb = dot(oc, rd), disc = pb * pb - dot(oc, oc) + pr * pr;
  if (disc > 0.) {
    float t0 = max(-pb - sqrt(disc), .2), t1 = min(-pb + sqrt(disc), tEnd);
    if (t1 > t0) {
      float ds = (t1 - t0) / 16.;
      for (int i = 0; i < 16; i++) {
        vec3 s = ro + rd * (t0 + (float(i) + jit) * ds);
        float sm = 0., core = 0., under = 0.;
        for (int j = 0; j < 7; j++) {
          vec4 w = an_puff(j);
          float R = .6 + 1.2 * w.w;
          vec3 dq = s - w.xyz;
          float q = length(dq) / R;
          float kk = (1. - smoothstep(.2, 1., q)) * (1. - smoothstep(2.5, 4.1, w.w)) * smoothstep(0., .3, w.w);
          sm += kk;
          core += kk * (1. - smoothstep(0., .8, q)) * exp(-w.w * 1.2);
          under += kk * clamp(-dq.y / R, 0., 1.);
        }
        float tur = noise(s.xy * .55 + vec2(uT * .35, -uT * .7)) * .6 + noise(s.zy * 1.2 - vec2(uT * .5, uT)) * .4;
        float sig = sm * smoothstep(.2, .6, tur) * 4.;
        if (sig < .001) continue;
        vec3 Li = vec3(.17, .18, .28) * (.45 + .8 * clamp(1. - under, 0., 1.));
        float k0 = clamp(floor((s.z - 5.6) / 9. + .5), 0., 7.);
        vec3 g0 = s - an_lampPos(k0);
        Li += AN_GAS * 2.5 / (dot(g0, g0) * .5 + .5);
        vec3 lv = s - Lp;
        Li += AN_LAMP * 1.2 / (dot(lv, lv) * .4 + .3) * (.4 + under);
        Li += vec3(1., .4, .1) * 2.5 * core / max(sm, .01);            // firelight inside the steam
        sAcc += Ts * sig * Li * ds;
        tS += Ts * (1. - exp(-sig * ds)) * length(s - ro);
        Ts *= exp(-sig * ds);
      }
    }
  }

  // snow-fog: headlamp beam scattered toward the camera, gaslight halos
  float tv = min(tEnd, 70.);
  float dt = tv / 20.;
  float trans = 1.;
  vec3 acc = vec3(0);
  for (int i = 0; i < 20; i++) {
    float ts = (float(i) + jit) * dt;
    vec3 s = ro + rd * ts;
    float dens = .034 * (.5 + 1. * noise(s.xz * .3 + vec2(uT * .9, -uT * .3) + s.y * .4));
    vec3 Li = vec3(.062, .068, .115);
    vec3 lv = s - Lp;
    float dl2 = dot(lv, lv);
    vec3 ln = lv * inversesqrt(dl2);
    float spot = smoothstep(.78, .985, dot(ln, Ld));
    float hg = .64 / pow(1.36 - 1.2 * dot(ln, -rd), 1.5);
    Li += AN_LAMP * (7. * spot * hg / (dl2 + 6.) + .25 / (dl2 + .4));
    float k0 = clamp(floor((s.z - 5.6) / 9. + .5), 0., 7.);
    vec3 g0 = s - an_lampPos(k0);
    Li += AN_GAS * 1.3 * an_flick(k0) / (dot(g0, g0) * 1.4 + .2);
    vec3 g1 = s - an_lampPos(k0 + 1.);
    Li += AN_GAS * 1.3 / (dot(g1, g1) * 1.4 + .2);
    acc += trans * dens * Li * dt;
    trans *= exp(-dens * dt);
  }
  col = col * trans + acc;
  float fS = exp(-.034 * tS / max(1. - Ts, .01));
  col = col * Ts + (sAcc * fS + (1. - Ts) * (1. - fS) * vec3(.062, .068, .115));

  // headlamp glare: blinding core, bloom, rays radiating through the snow
  vec2 dl = p - uV0.xy;
  float d = length(dl), r = max(uV0.z, .0016);
  float dd = max(d - r, 0.);
  vec2 dir = dl / (d + 1e-4);
  vec3 g = vec3(9., 8., 6.5) * (1. - smoothstep(r * .8, r * 1.05, d));
  g += AN_LAMP * (1.4 * exp(-dd / (r * .2 + .004)) + .35 * exp(-dd / (r * .8 + .02)) + .08 * exp(-dd / (r * 2. + .12)));
  float ray = smoothstep(.45, .8, fbm3(dir * 4.5 + vec2(uT * .06, -uT * .045)));
  float rr = exp(-dd / (.05 + .25 * A));
  g += AN_LAMP * ray * ray * rr * (.1 + .25 * A);
  float st = noise(dir * 60. + vec2(floor(uT * 6.) * 3.7, 0.)) * noise(vec2(d * 25. - uT * 14., dot(dir, vec2(13., 7.))));
  g += AN_LAMP * smoothstep(.35, .8, st) * rr * .18 * smoothstep(r * 1.5, r * 4., d);
  col += g * mix(.6, 1., A);
  return col;
}

// ── the candle: a small still life in the dark, lit only by its own flame ──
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
  vec3 W = vec3(3., 2.7, 2.2);
  vec3 c = uV1.z > .5 ? an_candle(p) : an_station(p);
  if (uV0.w > .5) gDepth = 50.;
  return mix(c, W, uV0.w);
}
`;
