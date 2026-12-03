// Painted scene: Red Rising, the Iron Rain. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
//
// Shot list (scene seconds), hard cuts:
//  A  0–6    ORBIT     under the keel of a dreadnought, tracking along it as the drop bays open and the
//                      first starShells fall away toward Mars. Cold gunmetal and night-side violet; the
//                      bays are the only heat. Bottom-left is empty space for the title card.
//  B  6–11   THE DROP  over the shoulder of a falling Gold, his armour white-hot at its edges, the plain
//                      and the besieged city rushing up through cloud, other burns below us.
//  C  11–17  THE RAIN  from the rubble at the citadel's foot, looking up: towers black against a sky
//                      full of burning streaks; a broken brick wall frames the left.
//  D  17–24  LANDFALL  impacts walk toward camera; the last lands in front of us (impact frame) and a
//                      Gold rises out of the crater with his slingBlade, rim-lit by the fire.
// Colour script: cold → hot. A steel blue/violet + one ember accent; B black above, ochre below,
// white-hot edge; C smoke violet, rust, ember streaks; D ochre dust, black silhouette, ember rim.
// Hand-drawn effects (streaks, plasma, dust, the Gold's rise) step on twos; cameras run on ones.
export const shader = /* glsl */ `
const float RRA = 6., RRB = 11., RRC = 17., RRHIT = 19.9;

vec3 cRo, cU, cV, cW; float cF;
void rrCam(vec3 ro, vec3 ta, float roll, float f){
  cRo = ro; cW = normalize(ta - ro);
  vec3 up = vec3(sin(roll), cos(roll), 0.);
  cU = normalize(cross(up, cW)); cV = cross(cW, cU); cF = f;
}
vec3 rrRay(vec2 p){ return normalize(p.x * cU + p.y * cV + cF * cW); }
vec3 rrProj(vec3 x){ vec3 q = x - cRo; float z = dot(q, cW); return vec3(cF * vec2(dot(q, cU), dot(q, cV)) / max(z, .001), z); }

float rB(vec3 p, vec3 b){ vec3 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.); }
float rBr(vec3 p, vec3 b, float r){ return rB(p, b - r) - r; }
float rCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float rT2(){ return floor(uT * 12.) / 12.; }
float rEase(float x){ x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }

// world-space dry brush: strokes stretched along each surface, triplanar
float rBrush(vec3 p, vec3 n, float s){
  vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z + 1e-4;
  float a = noise(vec2(p.y * s * .3, p.z * s * 3.) + noise(p.yz * s * .5) * 2.);
  float b = noise(vec2(p.z * s * .3, p.x * s * 3.) + noise(p.zx * s * .5) * 2.);
  float c = noise(vec2(p.x * s * .3, p.y * s * 3.) + noise(p.xy * s * .5) * 2.);
  return a * w.x + b * w.y + c * w.z;
}
// banded paint light: hued shadow / half-tone / light, brushy terminators
vec3 rrPaint(vec3 alb, float ndl, float br, vec3 key, vec3 shd){
  float x = ndl + (br - .5) * .5;
  float l1 = smoothstep(-.02, .06, x), l2 = smoothstep(.38, .46, x);
  vec3 a = alb * (.7 + .6 * br);
  return a * mix(shd, mix(key * .42, key, l2), l1);
}
float rrRim(vec3 n, vec3 rd, vec3 L, float w){
  return smoothstep(w, w + .08, 1. - max(dot(n, -rd), 0.)) * smoothstep(-.15, .3, dot(n, L));
}
#define RRN(MAP, P, E) normalize(vec3(1,-1,-1) * MAP(P + vec3(1,-1,-1) * (E)) + vec3(-1,-1,1) * MAP(P + vec3(-1,-1,1) * (E)) + vec3(-1,1,-1) * MAP(P + vec3(-1,1,-1) * (E)) + vec3(1,1,1) * MAP(P + vec3(1,1,1) * (E)))

// burning streaks in a 2D frame s: white head, ember trail, then a smoke wake darker than the sky
float rrSmoke;
vec3 rrStreaks(vec2 s, vec2 dir, float sp, float len, float wid, float t, float seed, float dens, float b0, float span, float vel){
  vec2 nr = vec2(-dir.y, dir.x);
  float a = dot(s, nr) / sp, b = dot(s, dir);
  float lane = floor(a);
  float h = h11(lane * 1.37 + seed);
  if (h > dens) return vec3(0.);
  float off = (fract(a) - .5 - (h11(lane * 5.3 + seed) - .5) * .5) * sp;
  float per = span * (1. + h11(lane * 3.7 + seed));
  float head = b0 + mod(t * vel * (.7 + .6 * h11(lane * 7.1 + seed)) + h * 13., per);
  float u = head - b;
  float w = wid * (.7 + 1.3 * h11(lane * 9.1 + seed));
  float k = clamp(u / len, 0., 1.);
  float tw = w * (1. - .75 * k);
  vec3 e = mix(vec3(1., .82, .55), vec3(.85, .22, .04), sqrt(k)) * pow(1. - k, 1.4)
         * smoothstep(tw * 1.3, tw * .3, abs(off)) * step(0., u) * step(u, len) * 1.8;
  e += vec3(1., .9, .75) * exp(-length(vec2(off * 1.5, u * .25)) / w) * .45;
  rrSmoke = max(rrSmoke, smoothstep(w * 3., 0., abs(off)) * smoothstep(len * .6, len, u) * (1. - smoothstep(len, len * 3., u)));
  return e;
}

// ═════════════════════════════ A · ORBIT ═════════════════════════════
float gMat, gGlow;
float rrRel(float i){ return .5 + h11(i * 7.13 + 2.) * 4.3; }   // starShell release, per bay
float mapA(vec3 p){
  float tp = smoothstep(20., 72., p.x);
  float W = 8. - 6.5 * tp, H = 5. - 3.4 * tp;
  float d = rB(p - vec3(-30., 0., 0.), vec3(102., H, W));
  d = max(d, abs(p.z) + abs(p.y) * .8 - (W + H * .8 - 2.4));          // chamfered section
  d = min(d, max(rB(p - vec3(-30., -H, 0.), vec3(100., .8, 1.1)), p.x - 60.)); // keel
  float rx = mod(p.x + 5., 10.) - 5.;
  d = min(d, max(d - .5, abs(rx) - .55));                                // frame ribs
  gMat = 0.;
  // flank greebles: plates, vents, conduit boxes
  vec2 gi = floor(vec2(p.x / 3., (p.y + .4) / 1.9));
  vec2 gc = vec2(mod(p.x, 3.) - 1.5, mod(p.y + .4, 1.9) - .95);
  float gh = h21(gi);
  float g = rB(vec3(gc, abs(p.z) - W + .1), vec3(.35 + .9 * gh, .2 + .55 * fract(gh * 7.), .1 + .3 * fract(gh * 13.)));
  d = min(d, max(g, abs(p.y) - H + 3.1));
  // drop bays on the belly, two rows
  float bx = mod(p.x, 5.) - 2.5, bz = abs(p.z) - 3.9, by = p.y + H;
  float bid = floor(p.x / 5.) * 2. + step(0., p.z);
  if (p.x > -70. && p.x < 25.) {
    float bay = rB(vec3(bx, by - .2, bz), vec3(1.6, 1.4, 1.5));
    float op = smoothstep(0., 1., (uT - rrRel(bid) + 1.6) / 1.2);
    d = max(d, -bay);
    float door = rB(vec3(abs(bx) - .8 - op * 1.6, by - .1, bz), vec3(.8, .1, 1.5));
    d = min(d, max(door, bay));
    float sT = uT - rrRel(bid);
    if (sT > 0.) {
      float fy = .4 + 1.5 * sT + 2.4 * sT * sT;
      vec3 q = vec3(bx, by + fy, bz);
      q.xy *= rot(sT * .5 * (h11(bid) - .5));
      float sh = length(q * vec3(1., .6, 1.)) * .8 - .4;
      sh = min(sh, rB(q - vec3(0., .45, 0.), vec3(.06, .3, .55)));
      gGlow = min(gGlow, sh);
      if (sh < d) gMat = 2.;
      d = min(d, sh);
    }
  }
  // a sister ship far off, stacked above and behind
  vec3 fp = p - vec3(70., 30., -170.);
  float fs = max(rB(fp, vec3(110., 6., 10.)), abs(fp.z) + abs(fp.y) * .8 - 12.);
  fs = max(fs, fp.x * .25 + abs(fp.z) - 12.);
  if (fs < d) gMat = 3.;
  return min(d, fs);
}
vec3 rrSpaceA(vec3 rd, vec3 L, vec2 p){
  vec3 D = normalize(vec3(.3, -1., -.5)); float al = 1.08;
  vec3 C = D * 1000.; float R = 1000. * sin(al);
  float b = dot(rd, C), h = b * b - dot(C, C) + R * R;
  float ang = acos(clamp(dot(rd, D), -1., 1.)) - al;
  vec3 col = mix(vec3(.018, .018, .04), vec3(.07, .035, .07), exp(-max(ang, 0.) * 5.));
  vec2 sc = vec2(atan(rd.z, rd.x), asin(rd.y)) * 160.;
  float sh = h21(floor(sc));
  col += vec3(.9, .85, .8) * step(.982, sh) * smoothstep(.4, .05, length(fract(sc) - .5)) * fract(sh * 91.);
  vec3 limbN = normalize(rd - D * dot(rd, D));
  float lit = smoothstep(-.4, .6, dot(limbN, L));
  if (h < 0.) {
    col += vec3(1., .5, .25) * exp(-ang / .008) * (.1 + 1.2 * lit) + vec3(.7, .25, .18) * exp(-ang / .05) * .3 * lit;
    return col;
  }
  float t = b - sqrt(h);
  vec3 n = normalize(rd * t - C);
  float mu = sqrt(h) / R;
  float f = fbm(n.xz * 7. + n.y * 4.);
  float r2 = 1. - abs(noise(n.xz * 24. + n.y * 9.) * 2. - 1.);
  vec3 alb = mix(vec3(.34, .12, .06), vec3(.62, .33, .17), smoothstep(.35, .72, f));
  alb = mix(alb, vec3(.2, .08, .06), smoothstep(.88, .98, r2) * .4);
  float br = noise(vec2(n.x * 40. + n.z * 25., n.y * 220.));
  col = rrPaint(alb, dot(n, L) * .55 + .38, br, vec3(1.25, .95, .75), vec3(.025, .018, .045));
  float night = 1. - smoothstep(-.15, .05, dot(n, L));
  vec2 cg = n.xz * 260.;
  float city = smoothstep(.55, .7, fbm3(n.xz * 14.)) * step(.8, h21(floor(cg))) * smoothstep(.45, .15, length(fract(cg) - .5));
  col += vec3(1., .55, .2) * city * night * 1.3;
  col += vec3(1., .5, .28) * exp(-mu / .08) * (.15 + .8 * lit);
  rrSmoke = 0.;
  col += rrStreaks(p, normalize(vec2(.2, -1.)), .028, .05, .0011, rT2(), 7., .4, -.6, 1.6, .22) * .8 * smoothstep(-.4, .1, p.x) * (1. - night * .5);
  return col;
}
vec3 shotA(vec2 p){
  float s = uT / RRA;
  rrCam(vec3(-32. + 8. * s, -10.8 + .5 * s, 13.5 - .8 * s), vec3(14. + 8. * s, -3.2, -5.), .14 - .04 * s, 1.1);
  vec3 rd = rrRay(p), ro = cRo;
  vec3 L = normalize(vec3(.8, .3, -.5));
  float t = 0., d = 0.; gGlow = 1e3;
  bool hit = false;
  for (int i = 0; i < 110; i++){
    d = mapA(ro + rd * t);
    if (d < .0015 * t) { hit = true; break; }
    t += d * .9;
    if (t > 520.) break;
  }
  if (!hit) { gDepth = 50.; return rrSpaceA(rd, L, p); }
  vec3 pos = ro + rd * t;
  mapA(pos); float mat = gMat;
  vec3 n = RRN(mapA, pos, .012 + t * .0004);
  float tp = smoothstep(20., 72., pos.x), H = 5. - 3.4 * tp;
  float bx = mod(pos.x, 5.) - 2.5, bz = abs(pos.z) - 3.9, by = pos.y + H;
  float bid = floor(pos.x / 5.) * 2. + step(0., pos.z);
  float inR = step(-70., pos.x) * step(pos.x, 25.);
  float op = inR * smoothstep(0., 1., (uT - rrRel(bid) + 1.6) / 1.2);
  float br = rBrush(pos, n, 1.3);
  // plating: staggered plates by dominant axis, value and rust varying plate to plate
  vec2 pq = abs(n.z) > .6 ? pos.xy : (abs(n.y) > .6 ? pos.xz : pos.zy);
  float row = floor(pq.y / 1.6);
  vec2 cel = vec2(mod(pq.x + row * 1.3, 2.6) - 1.3, mod(pq.y, 1.6) - .8);
  float seam = min(1.3 - abs(cel.x), .8 - abs(cel.y));
  float pid = h21(vec2(floor((pq.x + row * 1.3) / 2.6), row));
  vec3 alb = vec3(.3, .32, .36) * (.8 + .32 * pid);
  alb = mix(alb, vec3(.36, .24, .18), step(.84, pid));
  alb *= .78 + .3 * noise(vec2(pos.x * 3.5, pos.y * .35));       // streaked grime
  float ink = smoothstep(.06, .02, seam);
  vec3 key = vec3(1.3, 1.02, .78), shd = vec3(.03, .036, .08);
  vec3 col = rrPaint(alb, dot(n, L), br, key, shd);
  col += alb * vec3(.6, .18, .07) * max(-n.y, 0.) * .6;               // Mars bounce
  float spill = op * exp(-length(vec3(bx * .5, by * .45, bz * .6))) * (.4 + .6 * max(n.y, 0.));
  col += vec3(1., .42, .12) * spill * 1.6;
  col *= 1. - ink * .65;
  col += vec3(1., .6, .35) * rrRim(n, rd, L, .5) * .5;
  // portholes along the flank
  float port = step(abs(n.z), 1.) * step(.6, abs(n.z)) * step(abs(mod(pos.x, 1.4) - .7), .13) * step(abs(pos.y - .9), .11) * step(.35, h21(vec2(floor(pos.x / 1.4), 3.)));
  col = mix(col, vec3(1., .72, .42), port * .9);
  if (mat > 1.5 && mat < 2.5) {
    // starShell: dark ablative pod, lit from the bay above, heat blooming under it as it falls
    float sT = uT - rrRel(bid);
    vec3 a2 = vec3(.16, .13, .12);
    col = rrPaint(a2, dot(n, L), br, key, shd) + vec3(1., .45, .14) * spill * 1.5;
    col += vec3(1., .5, .2) * rrRim(n, rd, L, .45) * .6;
    col += vec3(1., .45, .1) * smoothstep(.0, -.8, n.y) * smoothstep(1.2, 3.2, sT) * 1.5;
  } else if (mat > 2.5) {
    col = mix(col, vec3(.16, .08, .1), .45);
  } else {
    float inBay = inR * step(abs(bx), 1.58) * step(abs(bz), 1.48) * step(.22, by) * step(by, 1.8);
    vec3 em = vec3(1., .48, .14) * (.7 + .6 * noise(pos.xz * 3.)) * (.55 + .45 * step(.5, fract(pos.z * 2.)));
    col = mix(col, em * 1.5, inBay * op);
  }
  col = mix(col, vec3(.2, .09, .1), (1. - exp(-t / 650.)));
  gDepth = t * .06;
  gHero = step(mat, 1.5);
  return col;
}

// ═════════════════════════════ B · THE DROP ═════════════════════════════
float mapB(vec3 p){
  // a Gold in freefall, prone, head toward -z; metres
  float tz = clamp(p.z / .5, 0., 1.);
  float d = rBr(p - vec3(0., 0., .22), vec3(.22 - .06 * tz, .11, .3), .07);
  d = min(d, rBr(p - vec3(0., .14, .2), vec3(.12, .05, .2), .04));          // drop pack
  d = min(d, rBr(p - vec3(0., .18, .2), vec3(.025, .03, .22), .01));          // pack ridge
  vec3 hq = p - vec3(0., .07, -.2);
  float hd = (length(hq / vec3(.12, .13, .15)) - 1.) * .12;
  hd = smin(hd, rBr(hq - vec3(0., .11, .03), vec3(.013, .06, .17), .01), .03);   // crest
  hd = min(hd, rBr(hq - vec3(0., .0, -.12), vec3(.1, .03, .03), .01));          // brow
  d = min(d, hd);
  vec3 aq = vec3(abs(p.x), p.y, p.z);
  for (int k = 0; k < 3; k++){
    float fk = float(k);
    vec3 lq = aq - vec3(.25 + fk * .055, .08 - fk * .04, .02);
    lq.xy *= rot(.5 + fk * .22);
    d = min(d, rBr(lq, vec3(.13, .022, .15 - fk * .02), .012));
  }
  d = min(d, rCap(aq, vec3(.27, 0., .02), vec3(.34, -.01, .3), .07));
  d = min(d, rCap(aq, vec3(.34, -.01, .3), vec3(.3, .0, .58), .06));
  d = min(d, rBr(aq - vec3(.32, .0, .45), vec3(.05, .07, .1), .02));         // vambrace
  d = min(d, rBr(aq - vec3(.3, .0, .64), vec3(.045, .06, .07), .025));       // gauntlet
  d = min(d, rCap(aq, vec3(.11, -.02, .55), vec3(.13, -.03, 1.05), .09));
  d = min(d, rCap(aq, vec3(.13, -.03, 1.05), vec3(.12, .0, 1.5), .075));
  return d;
}
vec3 rrPlain(vec2 x){
  float f = fbm(x / 600.);
  float fx = fbm((x + vec2(25., 0.)) / 600.), fy = fbm((x + vec2(0., 25.)) / 600.);
  float sl = clamp(.5 + ((fx - f) * 1. - (fy - f) * .6) * 28., 0., 1.);     // sun from the west on the relief
  float r = 1. - abs(noise(x / 340. + 3.) * 2. - 1.);
  vec3 c = mix(vec3(.2, .08, .05), vec3(.62, .36, .19), smoothstep(.42, .5, f + (sl - .5) * .15));
  c *= mix(.45, 1.25, smoothstep(.35, .65, sl));
  c = mix(c, vec3(.17, .08, .06), smoothstep(.93, .99, r) * .5);
  vec2 q = x - vec2(-250., -2700.);
  float rr = length(q);
  float inC = 1. - smoothstep(700., 800., rr);
  if (inC > 0.) {
    vec2 lf = fract(q / 28.);
    float bh = h21(floor(q / 28.));
    float roof = step(.16, lf.x) * step(lf.x, .84) * step(.16, lf.y) * step(lf.y, .84);
    vec3 cc = mix(vec3(.32, .21, .16), vec3(.12, .08, .08) * (.6 + bh), roof);
    cc += vec3(1., .6, .25) * roof * step(.93, h21(floor(q / 6.))) * .8;
    cc += vec3(1., .45, .1) * smoothstep(.72, .84, noise(q / 70. + rT2() * .05)) * step(rr, 480.) * 1.7;
    cc = mix(cc, vec3(.75, .62, .5), smoothstep(10., 4., abs(rr - 400.)));
    cc = mix(cc, vec3(.8, .66, .52) * (.65 + .35 * step(.5, fract(atan(q.y, q.x) * 1.273))), 1. - smoothstep(90., 110., rr));
    c = mix(c, cc, inC);
  }
  return c;
}
vec3 rrBelowB(vec3 rd, vec3 ro, float s){
  vec3 haze = vec3(.6, .32, .2);
  if (rd.y > -.02) return mix(haze, vec3(.08, .05, .09), smoothstep(-.02, .3, rd.y));
  float G = 2600. - 1950. * pow(s, 1.2);
  float tg = (G + ro.y) / -rd.y;
  vec3 c = rrPlain(ro.xz + rd.xz * tg + vec2(0., -s * 260.));
  c = mix(c, haze, 1. - exp(-tg / 5200.));
  float Gc = 950. - 915. * pow(s, 1.5);
  float tc = (Gc + ro.y) / -rd.y;
  vec2 cx = ro.xz + rd.xz * tc + vec2(40., 10.) * uT;
  float cl = fbm3(cx / 110.) + .5 * fbm3(cx / 31.);
  vec3 cc = mix(vec3(.42, .24, .18), vec3(.85, .62, .48), smoothstep(.6, 1.1, cl));
  return mix(c, cc, smoothstep(.72, 1., cl) * .85 * smoothstep(.2, .7, s));
}
vec3 rrDropsB(vec2 p, vec3 col){
  float sB = uT - RRA;
  vec3 f0 = normalize(vec3(-.36, -.53, -.77));
  for (int i = 0; i < 14; i++){
    float fi = float(i);
    float Dd = 60. + h11(fi * 5.7) * 900.;
    float ox = h11(fi * 3.1) * 2. - 1., oy = h11(fi * 8.9) * 2. - 1.;
    vec3 hp = f0 * Dd + vec3(ox * Dd * .55, oy * Dd * .3, -ox * Dd * .25) + vec3(0., sB * (h11(fi * 2.3) - .5) * 30., 0.);
    vec3 a = rrProj(hp);
    if (a.z < 1.) continue;
    vec3 b = rrProj(hp + vec3(0., 25. + 70. * h11(fi * 4.4), 0.));
    vec2 ba = b.xy - a.xy, pa = p - a.xy;
    float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
    float dd = length(pa - ba * hh);
    float w = max(1.4 * cF / a.z, .0016) * (1. - hh * .6);
    col = mix(col, col * .55, smoothstep(w * 3., 0., dd) * smoothstep(.5, 1., hh) * .7);
    col += mix(vec3(1., .85, .6), vec3(.8, .2, .03), sqrt(hh)) * pow(1. - hh, 1.3) * smoothstep(w, w * .2, dd) * 1.3;
    col += vec3(1., .8, .6) * exp(-length(pa) / (w * 1.5)) * .9;
  }
  return col;
}
vec3 shotB(vec2 p){
  float s = (uT - RRA) / (RRB - RRA);
  float tk = floor(uT * 12.);
  vec2 jit = (vec2(h11(tk), h11(tk + 7.)) - .5) * .012;
  rrCam(vec3(.6 + .05 * s + jit.x, 1.45 - .15 * s, 1.35 - .15 * s + jit.y), vec3(.15, -2.6, -3.6), -.18 + .06 * s + jit.x * 2., 1.1);
  vec3 rd = rrRay(p), ro = cRo;
  float t = .05, d, dmin = 1e3, tmin = 0.; bool hit = false;
  for (int i = 0; i < 80; i++){
    d = mapB(ro + rd * t);
    if (d < dmin) { dmin = d; tmin = t; }
    if (d < .0006 * t) { hit = true; break; }
    t += d * .9;
    if (t > 4.) break;
  }
  vec3 col = rrBelowB(rd, ro, s);
  float T2 = rT2();
  if (hit) {
    vec3 pos = ro + rd * t;
    vec3 n = RRN(mapB, pos, .002);
    float br = rBrush(pos, n, 16.);
    vec3 alb = vec3(.2, .14, .07) * (.6 + .5 * noise(pos.xz * 35. + pos.y * 9.));
    vec3 L = normalize(vec3(.4, .7, -.3));
    vec3 c = rrPaint(alb, dot(n, L), br, vec3(1., .85, .7), vec3(.03, .02, .045));
    float hot = smoothstep(-.25, -.75, n.y) + rrRim(n, rd, vec3(0., -1., 0.), .55) * .7;
    hot = clamp(hot, 0., 1.4);
    c += mix(vec3(1., .3, .05), vec3(1., .86, .62), clamp(hot - .4, 0., 1.)) * hot * (.75 + .45 * noise(pos.xz * 50. + T2 * 9.));
    c += vec3(.9, .35, .1) * max(-n.y, 0.) * .35;
    col = c;
    gDepth = t * 1.5;
    gHero = 1.;
  } else {
    col = rrDropsB(p, col);
    vec3 cp = ro + rd * tmin;
    float st = noise(vec2(cp.x * 14. + cp.z * 11., cp.y * 4. - T2 * 26.)) * .7 + noise(vec2(cp.x * 31. - cp.z * 7., cp.y * 9. - T2 * 40.)) * .5;
    float hal = exp(-dmin / .018) * (.35 + st) * .8 + exp(-dmin / .1) * st * st * .35;
    col += mix(vec3(.9, .25, .04), vec3(1., .86, .62), exp(-dmin / .015)) * hal * 1.2;
    gDepth = 50.;
  }
  return col;
}

// ═════════════════════════════ C · THE RAIN ═════════════════════════════
float gMatC;
float rrTower(vec3 p, float h, float w){
  float d = 1e3;
  for (int k = 0; k < 4; k++){
    float fk = float(k), ww = w * (1. - fk * .17);
    d = min(d, rB(p - vec3(0., h * fk / 4. + h / 8., 0.), vec3(ww, h / 8. + .4, ww)));
  }
  vec3 q = vec3(abs(p.x), p.y, abs(p.z)); if (q.z > q.x) q.xz = q.zx;
  float fin = rB(q - vec3(w * 1.08, h * .32, 0.), vec3(w * .16, h * .32, w * .07));
  fin = max(fin, dot(q.xy - vec2(w * 1.24, 0.), normalize(vec2(1., .2))));
  d = min(d, fin);
  float sp = max(length(p.xz) - w * .22 * (1. - clamp((p.y - h) / (h * .5), 0., 1.)), abs(p.y - h * 1.25) - h * .25) * .7;
  return min(d, sp);
}
float mapC(vec3 p){
  float d = p.y - .12 * sin(p.x * .7) * sin(p.z * .5);
  gMatC = 0.;
  float bnd = rB(p - vec3(0., 62., 105.), vec3(75., 64., 42.));
  float c = bnd;
  if (bnd < 4.) {
    c = rrTower(p - vec3(10., 0., 105.), 96., 12.);
    c = min(c, rrTower(p - vec3(-24., 0., 90.), 58., 7.5));
    c = min(c, rrTower(p - vec3(40., 0., 122.), 58., 8.));
    c = min(c, rrTower(p - vec3(-50., 0., 132.), 34., 6.));
    vec3 wq = p - vec3(0., 0., 70.);
    float wall = rB(wq - vec3(0., 4.5, 0.), vec3(80., 4.5, 2.5));
    wall = min(wall, rB(vec3(mod(wq.x, 3.) - 1.5, wq.y - 9.6, wq.z), vec3(.8, .8, 2.6)));
    c = min(c, max(wall, abs(wq.x) - 80.));
    c = min(c, rB(p - vec3(-7., 30., 98.), vec3(17., 1.2, 2.)));      // sky bridge
  }
  if (c < d) gMatC = 1.;
  d = min(d, c);
  vec3 fq = p - vec3(-9., 0., 9.);
  float top = 2.6 + 1.6 * sin(fq.x * 1.3 + 1.) + .7 * sin(fq.x * 3.7) + .35 * sin(fq.x * 9.1);
  float fw = max(rB(fq - vec3(0., 3., 0.), vec3(2.8, 3., .38)), fq.y - top);
  if (fw < d) gMatC = 2.;
  d = min(d, fw);
  vec2 rc = floor(p.xz / 2.2), rl = mod(p.xz, 2.2) - 1.1;
  float rh = h21(rc);
  if (rh > .55 && p.z < 40. && p.z > 2.) {
    vec3 rq = vec3(rl.x, p.y - .1, rl.y); rq.xz *= rot(rh * 6.); rq.xy *= rot((fract(rh * 17.) - .5) * .8);
    vec3 rs = vec3(.25 + .5 * fract(rh * 9.), .14 + .32 * fract(rh * 5.), .22 + .2 * fract(rh * 3.));
    float rb = max(rBr(rq, rs, .05), dot(rq, normalize(vec3(.6, 1., .3))) - rs.y * .7);
    if (rb < d) gMatC = 3.;
    d = min(d, rb);
  }
  return d;
}
float rrShip2(vec2 q, float L){
  float d = max(abs(q.y) - L * .085 * (1. - smoothstep(.2 * L, L, q.x) * .85), abs(q.x) - L);
  return min(d, sdBox(q - vec2(-.35 * L, L * .1), vec2(L * .12, L * .05)));
}
vec3 rrSky(vec3 rd, vec2 p, float b0){
  float el = rd.y;
  vec3 c = mix(vec3(.98, .46, .16), vec3(.38, .17, .19), smoothstep(-.02, .35, el));
  c = mix(c, vec3(.1, .06, .11), smoothstep(.32, .9, el));
  vec2 s = vec2(atan(rd.x, rd.z), el);
  float sm = fbm(s * vec2(4., 8.) + vec2(uT * .015, 0.));
  c = mix(c, vec3(.11, .06, .08), smoothstep(.45, .8, sm) * .8);
  // dreadnoughts, belly-lit by the burning plain
  for (int k = 0; k < 2; k++){
    float fk = float(k);
    vec2 q = s - vec2(.32 - fk * .75 + uT * .004, .62 - fk * .1);
    float L = .2 - fk * .07;
    float sd = rrShip2(q, L);
    float m = smoothstep(.002, -.002, sd);
    vec3 hc = mix(vec3(.08, .05, .07), vec3(.7, .3, .12), smoothstep(-.003, -L * .1, -q.y) * smoothstep(-.012, 0., sd) * .8);
    hc += vec3(1., .6, .3) * step(.75, h11(floor(q.x * 300.))) * smoothstep(.006, .0, abs(q.y + L * .055));
    c = mix(c, hc, m);
  }
  rrSmoke = 0.;
  float T2 = rT2();
  vec2 dir = normalize(vec2(.3, -1.));
  vec3 e = rrStreaks(s, dir, .016, .34, .0024, T2, 1., .7, b0, 1.6, .45);
  c = mix(c, vec3(.13, .08, .1), rrSmoke * .55);
  return c + e;
}
vec3 shotC(vec2 p){
  float s = rEase((uT - RRB) / (RRC - RRB));
  rrCam(vec3(-4.5 + .6 * s, 1.2 + 1.2 * s, -2. + 5. * s), vec3(4., 36. + 6. * s, 90.), .07 - .03 * s, 1.1);
  vec3 rd = rrRay(p), ro = cRo;
  float t = .1, d; bool hit = false;
  for (int i = 0; i < 110; i++){
    d = mapC(ro + rd * t);
    if (d < .0015 * t) { hit = true; break; }
    t += d * .85;
    if (t > 320.) break;
  }
  if (!hit) { gDepth = 50.; return rrSky(rd, p, -1.); }
  vec3 pos = ro + rd * t;
  mapC(pos); float mat = gMatC;
  vec3 n = RRN(mapC, pos, .003 * t);
  vec3 L = normalize(vec3(.35, .55, .76));
  vec3 key = vec3(1.3, .85, .55), shd = vec3(.07, .05, .1);
  float br = rBrush(pos, n, mat > 1.5 ? 4. : 1.);
  vec3 alb = vec3(.26, .14, .1);
  vec3 em = vec3(0.);
  if (mat > .5 && mat < 1.5) {
    alb = vec3(.36, .29, .26) * (.75 + .35 * noise(vec2(pos.x * .8 + pos.z * .8, pos.y * .06)));
    float u = abs(n.x) > abs(n.z) ? pos.z : pos.x;
    vec2 wc = vec2(mod(u, 2.4) - 1.2, mod(pos.y, 3.6) - 1.8);
    float win = step(abs(n.y), .3) * step(abs(wc.x), .45) * step(abs(wc.y), .8) * step(76., pos.z) * step(11., pos.y);
    float lit = step(.74, h21(floor(vec2(u / 2.4, pos.y / 3.6))));
    alb *= 1. - win * .6;
    em = vec3(1., .58, .22) * win * lit * 1.3;
  } else if (mat > 1.5 && mat < 2.5) {
    float row = floor(pos.y / .23);
    float bx = (abs(n.z) > abs(n.x) ? pos.x : pos.z) + row * .25;
    float mort = min(min(fract(pos.y / .23), 1. - fract(pos.y / .23)) * .23, min(fract(bx / .5), 1. - fract(bx / .5)) * .5);
    float bh = h21(vec2(floor(bx / .5), row));
    alb = mix(vec3(.4, .16, .1), vec3(.3, .2, .15), bh) * (.7 + .5 * bh);
    alb = mix(alb, vec3(.12, .09, .08), smoothstep(.022, .012, mort));
  } else if (mat > 2.5) {
    alb = vec3(.3, .22, .18);
  } else {
    alb = vec3(.17, .1, .08) * (.7 + .5 * fbm3(pos.xz * .3));
  }
  vec3 col = rrPaint(alb, dot(n, L), br, key, shd);
  col += alb * vec3(.2, .14, .26) * max(n.y, 0.) * .6;                       // smoke-sky fill
  float fire = exp(-pos.y / 15.) * step(55., pos.z) * (.65 + .35 * noise(vec2(pos.x * .15, rT2() * 4.)));
  col += alb * vec3(1., .42, .12) * fire * (1.2 + .8 * max(-n.z, 0.));      // the burning city up-lights the towers
  col += vec3(1., .5, .2) * rrRim(n, rd, L, .45) * .7;
  vec3 wv = vec3(1.5, .7, 6.5) - pos;   // a burning wreck just off frame right
  col += alb * vec3(1., .45, .12) * (2.2 + .8 * noise(vec2(rT2() * 5., 1.))) * 18. * max(dot(n, normalize(wv)), 0.) / (dot(wv, wv) + 3.);
  col += em;
  vec3 hz = mix(vec3(.92, .46, .18), vec3(.38, .19, .2), smoothstep(0., .4, rd.y));
  col = mix(col, hz, 1. - exp(-t / 170.));
  gDepth = t * .12;
  return col;
}

// ═════════════════════════════ D · LANDFALL ═════════════════════════════
float gMatD, gBlade;
vec4 rrImp(int i){
  return i == 0 ? vec4(-8., 0., 46., 17.5) : i == 1 ? vec4(6., 0., 29., 18.35) : i == 2 ? vec4(-3., 0., 17., 19.15) : vec4(.5, 0., 7., RRHIT);
}
float rrRise(){ return rEase((rT2() - 21.) / 1.6) * .88; }
vec3 rrKnee(vec3 a, vec3 b, float l, vec3 fw){
  vec3 ab = b - a; float d = min(length(ab), 2. * l - .001);
  vec3 m = a + normalize(ab) * d * .5;
  float h = sqrt(max(l * l - d * d * .25, 0.));
  return m + normalize(cross(normalize(cross(ab, fw)), ab)) * h;
}
float mapHero(vec3 p, float r){
  gBlade = 0.;
  float hy = mix(.62, 1.03, r), lean = mix(.5, .05, r);
  vec3 up = vec3(0., cos(lean), -sin(lean));
  vec3 pel = vec3(0., hy, -.04 * (1. - r));
  vec3 ch = pel + up * .48;
  float d = rCap(p, pel, pel + up * .3, .14);
  vec3 cq = p - ch; cq.yz *= rot(lean);
  d = smin(d, rBr(cq - vec3(0., .02, 0.), vec3(.24, .16, .13), .06), .06);
  d = smin(d, rBr(cq - vec3(0., -.19, -.01), vec3(.19, .06, .11), .04), .03);
  vec3 hq = p - (ch + up * .3); hq.yz *= rot(lean * .5);
  float hd = (length(hq / vec3(.115, .14, .13)) - 1.) * .115;
  hd = smin(hd, rBr(hq - vec3(0., .1, .04), vec3(.014, .08, .15), .01), .03);
  hd = min(hd, rBr(hq - vec3(0., -.02, -.11), vec3(.09, .03, .03), .01));
  d = min(d, hd);
  vec3 aq = cq; aq.x = abs(aq.x);
  for (int k = 0; k < 3; k++){
    float fk = float(k);
    vec3 lq = aq - vec3(.27 + fk * .05, .14 - fk * .055, 0.);
    lq.xy *= rot(.45 + fk * .2);
    d = min(d, rBr(lq, vec3(.12, .022, .15 - fk * .015), .012));
  }
  for (int sd = 0; sd < 2; sd++){
    float sg = sd == 0 ? -1. : 1.;
    vec3 hip = pel + vec3(.13 * sg, -.04, 0.);
    vec3 ft = sd == 0 ? mix(vec3(-.22, .08, -.34), vec3(-.19, .08, -.06), r) : mix(vec3(.21, .08, .32), vec3(.2, .08, .1), r);
    vec3 kn = rrKnee(hip, ft, .49, vec3(0., 0., -1.));
    d = smin(d, rCap(p, hip, kn, .085), .03);
    d = min(d, rCap(p, kn, ft, .072));
    d = min(d, rBr(p - kn - vec3(0., .02, -.05), vec3(.07, .07, .04), .02));
    d = min(d, rBr(p - ft - vec3(0., -.03, -.06), vec3(.065, .05, .13), .025));
  }
  vec3 rh = vec3(0.);
  for (int sd = 0; sd < 2; sd++){
    float sg = sd == 0 ? -1. : 1.;
    vec3 sh = ch + vec3(.3 * sg, .08, 0.);
    vec3 hd2 = sd == 0 ? mix(vec3(-.42, .6, -.5), vec3(-.36, hy - .02, .04), r) : mix(vec3(.46, .55, -.12), vec3(.42, hy - .02, .06), r);
    vec3 el = rrKnee(sh, hd2, .31, vec3(0., 0., 1.));
    d = min(d, rCap(p, sh, el, .07));
    d = min(d, rCap(p, el, hd2, .06));
    d = min(d, rBr(p - hd2, vec3(.055, .06, .055), .025));
    rh = hd2;
  }
  // slingBlade: a long curved blade from the right fist, its point dragging the ground
  vec3 bq = p - (rh + vec3(.55, -.28, 0.)); bq.x = -bq.x;
  float ba = atan(bq.y, bq.x);
  float tp = clamp((.47 - ba) / 1.52, 0., 1.);
  float bd = max(abs(length(bq.xy) - .6) - .04 * (1. - tp * .8), abs(bq.z) - .01);
  bd = max(bd, (abs(ba + .29) - .76) * .6);
  if (bd < d) gBlade = 1.;
  return min(d, bd);
}
float mapD(vec3 p){
  vec2 hq = p.xz - vec2(.5, 7.);
  float hr = length(hq);
  float land = step(RRHIT, uT);
  float d = p.y - .12 * sin(p.x * .4 + 1.) * sin(p.z * .3) + land * (smoothstep(1.7, .3, hr) * .14 - smoothstep(2.5, 1.8, hr) * smoothstep(1.1, 1.8, hr) * .1);
  gMatD = 0.;
  vec2 rc = floor(p.xz / 1.7), rl = mod(p.xz, 1.7) - .85;
  float rh = h21(rc + 11.);
  if (rh > .6 && hr > 2.4 && !(abs(p.x) < 1.4 && p.z < 3.)) {
    vec3 rq = vec3(rl.x, p.y, rl.y); rq.xz *= rot(rh * 9.);
    vec3 rs = vec3(.12 + .3 * fract(rh * 7.), .1 + .2 * fract(rh * 3.), .14 + .2 * fract(rh * 11.));
    rq.xy *= rot((fract(rh * 23.) - .5) * .7);
    float rk = max(rBr(rq, rs, .04), dot(rq, normalize(vec3(-.5, 1., .4))) - rs.y * .6);
    if (rk < d) gMatD = 1.;
    d = min(d, rk);
  }
  if (land > .5) {
    vec3 hp = p - vec3(.5, -.1, 7.);
    hp.xz *= rot(-.35);
    float bnd = rB(hp - vec3(.1, 1., 0.), vec3(1.2, 1.3, 1.));
    float hd = bnd > .3 ? bnd : mapHero(hp, rrRise());
    if (hd < d) gMatD = 2. + gBlade;
    d = min(d, hd);
  }
  return d;
}
vec3 shotD(vec2 p){
  float s1 = rEase((uT - 20.3) / 3.7);
  vec3 ro = vec3(-.3 + .05 * (uT - 17.), .5 - .14 * s1, mix(-2.6, 4.1, s1));
  vec3 ta = mix(vec3(.2, 1.5, 22.), vec3(.6, 1.2, 7.), s1);
  rrCam(ro, ta, .03, 1.1);
  vec3 rd = rrRay(p);
  float t = .05, d; bool hit = false;
  for (int i = 0; i < 100; i++){
    d = mapD(ro + rd * t);
    if (d < .001 * t) { hit = true; break; }
    t += d * .85;
    if (t > 250.) break;
  }
  vec3 col;
  float zs = 1e4;
  if (!hit) { col = rrSky(rd, p, -.7) * .85; gDepth = 50.; }
  else {
    vec3 pos = ro + rd * t;
    mapD(pos); float mat = gMatD;
    vec3 n = RRN(mapD, pos, .002 + .002 * t);
    vec3 L = normalize(vec3(-.25, .35, .9));
    vec3 key = vec3(1.25, .82, .5), shd = vec3(.06, .045, .09);
    float br = mat > .5 ? rBrush(pos, n, mat > 1.5 ? 12. : 4.) : .5 + (noise(pos.xz * 3.) - .5) * .8;
    vec2 hq = pos.xz - vec2(.5, 7.); float hr = length(hq);
    float land = step(RRHIT, uT);
    vec3 alb = vec3(.2, .11, .07) * (.7 + .5 * fbm3(pos.xz * .6));
    if (mat > .5 && mat < 1.5) alb = vec3(.27, .17, .13);
    if (mat > 1.5) alb = vec3(.24, .2, .16);
    float cr = 1. - abs(noise(pos.xz * 1.6) * 2. - 1.);
    if (mat < .5) alb *= 1. - smoothstep(.9, .97, cr) * .6;
    alb *= 1. - land * smoothstep(2.4, .8, hr) * .7 * step(mat, .5);   // scorch
    col = rrPaint(alb, dot(n, L), br, key, shd);
    col += alb * vec3(.18, .13, .24) * max(n.y, 0.) * .5;
    // the impacts light the plain
    for (int i = 0; i < 4; i++){
      vec4 I = rrImp(i); float lt = uT - I.w;
      if (lt < 0.) continue;
      vec3 lv = I.xyz + vec3(0., 1.2, 0.) - pos;
      float k = (i == 3 ? 3. : 30.) * exp(-lt * (i == 3 ? .25 : 1.2)) / (dot(lv, lv) + 2.);
      col += alb * vec3(1., .45, .12) * k * max(dot(n, normalize(lv)), 0.) * 4.;
    }
    col += vec3(1., .55, .22) * rrRim(n, rd, L, .45) * (mat > 1.5 ? 1.3 : .4);
    if (mat > 2.5) col = mix(col, vec3(1., .5, .16) * 1.6, .55) + vec3(1., .8, .5) * pow(max(dot(reflect(rd, n), L), 0.), 6.) * 2.;   // blade, still hot from the drop
    float cool = exp(-(uT - RRHIT) * .25);
    float ring = smoothstep(.45, 0., abs(hr - 1.5) - .2 + (noise(vec2(atan(hq.y, hq.x) * 3., rT2() * 6.)) - .5) * .5);
    col += vec3(1., .42, .1) * land * ring * step(mat, .5) * (.9 + .6 * cool);
    col += vec3(1., .4, .08) * land * smoothstep(.92, .985, cr) * smoothstep(2.2, .3, hr) * cool * 1.8 * step(mat, .5);
    vec3 hz = mix(vec3(.9, .45, .18), vec3(.4, .2, .2), smoothstep(0., .3, rd.y));
    col = mix(col, hz * .8, 1. - exp(-t / 120.));
    gDepth = t * .8;
    gHero = step(1.5, mat);
    zs = t * dot(rd, cW);
  }
  // incoming burns, flashes, and dust domes, walking toward camera
  float T2 = rT2();
  for (int i = 0; i < 4; i++){
    vec4 I = rrImp(i);
    float lt = uT - I.w, lt2 = T2 - I.w;
    if (lt < -.7 || lt > 7.) continue;
    vec3 ip = I.xyz;
    vec3 from = ip + vec3(-40., 170., 60.);
    if (lt < 0.) {
      float u = 1. + lt / .7;
      vec3 hp = mix(from, ip, u);
      vec3 a = rrProj(hp), b = rrProj(hp + normalize(from - ip) * (12. + 18. * u));
      if (a.z > .5 && a.z < zs + 2.) {
        vec2 ba = b.xy - a.xy, pa = p - a.xy;
        float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
        float w = max(1.5 * cF / a.z, .003) * (1. - hh * .7);
        col += mix(vec3(1., .88, .65), vec3(.85, .22, .04), sqrt(hh)) * pow(1. - hh, 1.2) * smoothstep(w, w * .2, length(pa - ba * hh)) * 1.6;
        col += vec3(1., .85, .6) * exp(-length(pa) / (w * 2.)) * 1.2;
      }
      continue;
    }
    float big = i == 3 ? .45 : 1.6;
    float Hd = (2.5 + 12. * (1. - exp(-lt2 * 1.3))) * big;
    vec3 c = rrProj(ip + vec3(0., Hd * .45, 0.));
    if (c.z < .5) continue;
    float Rs = cF * Hd * .62 / c.z;
    vec2 q = (p - c.xy) / Rs; q.y *= .85;
    float nz = fbm3(q * 2.4 + vec2(float(i) * 7., -lt2 * .5));
    float a = smoothstep(1., .4, length(q) + (nz - .5) * 1.) * (1. - smoothstep(3.5, 7., lt));
    if (i == 3) a *= 1. - smoothstep(20.7, 22.2, uT) * smoothstep(-.7, .1, q.y) * .92;
    a *= step(c.z - Hd * .4, zs);
    vec3 dc = mix(vec3(1., .5, .15) * 1.3, vec3(.13, .08, .07), smoothstep(-.8, .1, q.y + (1. - exp(-lt * 2.)) * .45));
    dc *= .75 + .5 * nz;
    dc += vec3(1., .55, .25) * smoothstep(.75, .95, length(q) + (nz - .5)) * smoothstep(0., .6, q.y) * .6;   // sky rim
    col = mix(col, dc, a * .93);
    col += vec3(1., .78, .5) * exp(-lt * 8.) * exp(-length(p - rrProj(ip).xy) / (Rs * .5)) * 2.;
  }
  return col;
}

vec3 scene(vec2 p){
  vec3 c = uT < RRA ? shotA(p) : uT < RRB ? shotB(p) : uT < RRC ? shotC(p) : shotD(p);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.);      // never hand the bloom a NaN
  return clamp(c, 0., 3.);
}
`;
