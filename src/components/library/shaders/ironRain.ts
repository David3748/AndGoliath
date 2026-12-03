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
  // surface coordinates in the plane tangent to the cap we look down on
  vec3 e1 = normalize(cross(D, vec3(0., 0., 1.))), e2 = cross(D, e1);
  vec2 uv = vec2(dot(n, e1), dot(n, e2));
  float f = fbm(uv * 6. + 1.7);
  vec3 alb = mix(vec3(.2, .095, .07), vec3(.5, .27, .15), smoothstep(.3, .72, f));
  alb = mix(alb, vec3(.6, .4, .26), smoothstep(.6, .78, fbm3(uv * 14. + 4.)) * .3);   // dust plains
  vec2 Ld = normalize(vec2(dot(L, e1), dot(L, e2)) + 1e-4);
  // craters at two scales: shaded bowl walls, lit rims, flat dark floors
  float csh = 0.;
  for (int sc = 0; sc < 2; sc++){
    vec2 x = uv * (sc == 0 ? 24. : 64.);
    vec2 ci = floor(x), cf = fract(x);
    for (int yy = -1; yy <= 1; yy++) for (int xx = -1; xx <= 1; xx++){
      vec2 g = vec2(float(xx), float(yy));
      vec2 id = ci + g + float(sc) * 17.;
      if (h21(id + 3.) < (sc == 0 ? .5 : .75)) continue;
      vec2 dv = cf - g - h22(id);
      float rad = .12 + .26 * h21(id + 7.);
      float l = length(dv) / rad;
      if (l > 1.4) continue;
      vec2 dir = dv / max(length(dv), 1e-4);
      float bowl = smoothstep(1., .85, l), rim = smoothstep(1.4, 1., l) * smoothstep(.85, 1., l);
      csh += bowl * dot(-dir, Ld) * smoothstep(.2, .7, l) + rim * dot(dir, Ld) * .7;
      alb *= 1. - bowl * smoothstep(.55, .3, l) * .25;
    }
  }
  // Valles Marineris: a long cut with a lit wall and a shadowed one
  vec2 vq = uv - vec2(-.14, .1);
  vq *= rot(.45);
  float ext = smoothstep(.2, .12, abs(vq.x));
  float vw = (.006 + .005 * noise(vec2(vq.x * 60., 1.))) * (.4 + .6 * ext);
  float vy = vq.y + .008 * sin(vq.x * 30.) + .004 * noise(vec2(vq.x * 120., 3.));
  float vm = smoothstep(vw, vw * .6, abs(vy)) * ext;
  alb = mix(alb, vec3(.12, .06, .06), vm * .7);
  csh += smoothstep(vw * 1.4, vw * .6, abs(vy)) * smoothstep(vw * .3, vw, abs(vy)) * sign(vy) * -Ld.y * ext * 1.4;
  float br = noise(vec2(uv.x * 200., uv.y * 700.)) * .6 + .2;
  col = rrPaint(alb, dot(n, L) * .55 + .38 + csh * .35, br, vec3(1.2, .92, .72), vec3(.03, .02, .05));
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
  vec3 alb = vec3(.25, .27, .31) * (.8 + .32 * pid);
  alb = mix(alb, vec3(.3, .22, .19), step(.93, pid));
  alb *= .78 + .3 * noise(vec2(pos.x * 3.5, pos.y * .35));       // streaked grime
  float ink = smoothstep(.06, .02, seam);
  vec3 key = vec3(1.3, 1.02, .78), shd = vec3(.03, .036, .08);
  vec3 col = rrPaint(alb, dot(n, L), br, key, shd);
  col += alb * vec3(.32, .12, .07) * max(-n.y, 0.) * .45;              // Mars bounce, dull
  col += alb * vec3(.08, .1, .18) * max(n.z, 0.) * .5;                 // starlight on the near flank
  float spill = op * exp(-length(vec3(bx * .5, by * .45, bz * .6))) * (.4 + .6 * max(n.y, 0.));
  col += vec3(1., .42, .12) * spill * 1.6;
  col *= 1. - ink * .65;
  col += vec3(.7, .8, 1.) * rrRim(n, rd, L, .5) * .45;   // cold sunlight rim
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

// a Gold's helm, upright (x, crown, face): crest, wolf ears laid back, a muzzle visor, cheek guards
float rrHelm(vec3 h){
  float hd = (length(h / vec3(.105, .135, .125)) - 1.) * .105;
  hd = smin(hd, rBr(h - vec3(0., .125, -.03), vec3(.011, .04, .12), .008), .02);        // crest
  vec3 eq = vec3(abs(h.x), h.y, h.z) - vec3(.068, .12, -.04);                            // wolf ears, laid back
  eq.yz *= rot(.75); eq.xy *= rot(-.25);
  float ear = max(rBr(eq, vec3(.016, .085, .035), .006), dot(eq.yz, normalize(vec2(1., .9))) - .022);
  hd = min(hd, ear);
  hd = min(hd, rBr(h - vec3(0., -.035, .1), vec3(.07, .04, .055), .015));               // wolf muzzle visor
  hd = min(hd, rBr(vec3(abs(h.x), h.yz) - vec3(.085, -.06, .02), vec3(.02, .05, .07), .01));   // cheek guards
  return hd;
}

// ═════════════════════════════ B · THE DROP ═════════════════════════════
// The Gold dives head-first along a line that ends in the citadel; we ride his right shoulder.
// His body lives in a local frame (head -z, back +y); the world (city at the origin, y up) is that
// frame pitched by RRDIVE.
const float RRDIVE = 1.;
vec3 rrW2L(vec3 v){ v.yz *= rot(RRDIVE); return v; }
vec3 rrL2W(vec3 v){ v.yz *= rot(-RRDIVE); return v; }
float gMatB;
float mapB(vec3 p){
  gMatB = 0.;
  float T2 = rT2();
  p.xy *= rot(.06 * sin(T2 * 2.1));                                         // buffeted roll, on twos
  float tz = clamp((p.z + .1) / .6, 0., 1.);
  float d = (length((p - vec3(0., 0., .2)) / vec3(.22 - .07 * tz, .13 - .025 * tz, .36)) - 1.) * .12;   // cuirass
  vec3 bq = vec3(abs(p.x) - .09, p.y - .1, p.z - .02); bq.xy *= rot(-.35);
  d = smin(d, rBr(bq, vec3(.075, .018, .12), .015), .02);                               // shoulder-blade plates
  d = min(d, rBr(p - vec3(0., .125, .12), vec3(.012, .02, .24), .008));                 // spine ridge
  // helm, built upright (x, crown, face) then tipped into the dive
  vec3 hq = p - vec3(0., .05, -.27);
  vec3 h = vec3(hq.x, -hq.z, -hq.y);
  h.yz *= rot(-.55);
  float hd = rrHelm(h);
  d = min(d, hd);
  d = smin(d, rCap(p, vec3(0., .02, -.12), vec3(0., .04, -.2), .07), .03);              // gorget
  // pauldrons: three flared lames a side, a raised rib on the top one
  vec3 aq = vec3(abs(p.x), p.y, p.z);
  for (int k = 0; k < 3; k++){
    float fk = float(k);
    vec3 lq = aq - vec3(.25 + fk * .052, .085 - fk * .045, .02 + fk * .012);
    lq.xy *= rot(.42 + fk * .24);
    lq.y += (lq.x * lq.x + lq.z * lq.z * .6) * 2.2;
    float lm = rBr(lq, vec3(.135, .02, .165 - fk * .022), .016) * .8;
    if (k == 0) lm = min(lm, rBr(lq - vec3(-.01, .026, 0.), vec3(.11, .008, .014), .005));
    d = min(d, lm);
  }
  // right arm reaches ahead for the city, left arm swept back along the body
  float ar = rCap(p, vec3(.26, -.01, .02), vec3(.31, -.07, -.26), .062);
  ar = min(ar, rCap(p, vec3(.31, -.07, -.26), vec3(.21, -.1, -.52), .052));
  ar = min(ar, rBr(p - vec3(.24, -.09, -.46), vec3(.062, .062, .08), .02));            // vambrace
  ar = min(ar, rBr(p - vec3(.2, -.1, -.6), vec3(.05, .055, .065), .025));               // gauntlet
  ar = min(ar, rCap(p, vec3(-.26, -.01, .04), vec3(-.33, -.03, .3), .062));
  ar = min(ar, rCap(p, vec3(-.33, -.03, .3), vec3(-.29, -.01, .55), .052));
  ar = min(ar, rBr(p - vec3(-.3, -.015, .46), vec3(.06, .062, .08), .02));
  if (ar < d) gMatB = 1.;
  d = min(d, ar);
  // legs trail behind, gravBoots at the ends
  vec3 lq = vec3(abs(p.x), p.y, p.z);
  d = min(d, rCap(lq, vec3(.11, -.02, .55), vec3(.14, -.03, 1.05), .09));
  d = min(d, rCap(lq, vec3(.14, -.03, 1.05), vec3(.13, .0, 1.45), .075));
  return d;
}
// the city: a stepped citadel at the origin ringed by blocks; metres, ground y = 0
float gMatCity;
float mapCity(vec3 p){
  float d = p.y;
  gMatCity = 0.;
  float r = length(p.xz);
  float cit = rB(p - vec3(0., 18., 0.), vec3(150., 18., 115.));
  cit = min(cit, rB(p - vec3(10., 50., -10.), vec3(88., 16., 62.)));
  cit = min(cit, rB(p - vec3(18., 82., -18.), vec3(40., 18., 30.)));
  cit = min(cit, length(p - vec3(-62., 66., 34.)) - 32.);
  vec3 sq = p - vec3(18., 0., -18.);
  cit = min(cit, max(length(sq.xz) - 11. * (1. - clamp((p.y - 100.) / 260., 0., 1.)), p.y - 360.) * .8);
  vec3 sq2 = vec3(abs(p.x - 10.) - 70., p.y, p.z + 70.);
  cit = min(cit, max(length(sq2.xz) - 7. * (1. - clamp((p.y - 60.) / 160., 0., 1.)), p.y - 220.) * .8);
  cit = min(cit, max(abs(r - 430.) - 7., p.y - 24.));                                   // ring wall
  if (cit < d) gMatCity = 2.;
  d = min(d, cit);
  const float C = 46.;
  vec2 cell = floor(p.xz / C), q = mod(p.xz, C) - C * .5;
  float rc = length((cell + .5) * C);
  float h = h21(cell + 3.);
  if (rc > 175. && rc < 1150. + 300. * h && h > .1 && abs(rc - 430.) > 25.) {
    float ht = (10. + 45. * h * h) * (1. + 2.2 * exp(-(rc - 170.) / 300.));
    vec2 hs = vec2(8. + 10. * fract(h * 7.), 8. + 10. * fract(h * 13.));
    float b;
    if (fract(h * 31.) > .84) b = length(vec3(q.x, p.y + 4., q.y)) - min(hs.x, hs.y);
    else {
      b = rB(vec3(q.x, p.y - ht * .5, q.y), vec3(hs.x, ht * .5, hs.y));
      b = min(b, rB(vec3(q.x, p.y - ht, q.y), vec3(hs.x * .55, ht * .2, hs.y * .55)));
    }
    if (b < d) gMatCity = 1.;
    d = min(d, b);
  }
  vec2 e = C * .5 - abs(q);
  return min(d, max(min(e.x, e.y) + 3., p.y - 180.));
}
float rrCloudB(vec2 x, float k){ return fbm3(x / 240. + k) + .5 * fbm3(x / 66. - k * 2.); }
vec3 rrPlainB(vec2 x){
  float f = fbm(x / 700.);
  float fx = fbm((x + vec2(30., 0.)) / 700.), fy = fbm((x + vec2(0., 30.)) / 700.);
  float sl = clamp(.5 + ((fx - f) * 1. - (fy - f) * .6) * 26., 0., 1.);
  float r = 1. - abs(noise(x / 380. + 3.) * 2. - 1.);
  vec3 c = mix(vec3(.24, .12, .08), vec3(.5, .32, .2), smoothstep(.42, .5, f + (sl - .5) * .15));
  c *= mix(.5, 1.2, smoothstep(.35, .65, sl));
  return mix(c, vec3(.14, .08, .07), smoothstep(.93, .99, r) * .6);
}
vec3 rrBelowB(vec3 ro, vec3 rd, vec3 Ls){
  vec3 haze = vec3(.66, .44, .32);
  if (rd.y > -.01) return mix(haze, vec3(.1, .07, .1), smoothstep(-.01, .25, rd.y));
  float tG = ro.y / -rd.y;
  float t = max(0., (ro.y - 365.) / -rd.y), d; bool hit = false;
  for (int i = 0; i < 72; i++){
    d = mapCity(ro + rd * t);
    if (d < .0012 * t) { hit = true; break; }
    t += d;
    if (t > tG) break;
  }
  if (!hit) t = tG;
  vec3 pos = ro + rd * t;
  mapCity(pos); float mat = hit ? gMatCity : 0.;
  vec3 n = hit ? RRN(mapCity, pos, .2 + t * .0004) : vec3(0., 1., 0.);
  vec2 cell = floor(pos.xz / 46.);
  float h = h21(cell + 3.), r = length(pos.xz);
  float br = rBrush(pos * .05, n, 1.);
  vec3 alb;
  if (mat > 1.5) alb = vec3(.5, .42, .34);
  else if (mat > .5) alb = mix(vec3(.42, .3, .24), vec3(.3, .25, .24), fract(h * 5.)) * (.8 + .3 * fract(h * 17.));
  else {
    alb = rrPlainB(pos.xz);
    float inC = 1. - smoothstep(1050., 1400., r);
    vec2 sq = abs(mod(pos.xz, 46.) - 23.);
    alb = mix(alb, mix(vec3(.3, .22, .18), vec3(.11, .07, .07), step(19., max(sq.x, sq.y))), inC * .85);
  }
  // hard sun shadows: a short march toward the low sun
  float sh = 1.;
  if (dot(n, Ls) > 0.) {
    float ts = 2.;
    for (int i = 0; i < 22; i++){
      float ds = mapCity(pos + n * .5 + Ls * ts);
      if (ds < .3) { sh = 0.; break; }
      ts += max(ds, 3.);
      if (ts > 600.) break;
    }
  }
  float cs = smoothstep(.75, 1.05, rrCloudB(pos.xz + Ls.xz / Ls.y * (1050. - pos.y) + vec2(40., 10.) * uT, 3.));
  sh *= 1. - cs * .75;
  vec3 key = vec3(1.3, 1.02, .78), shd = vec3(.09, .07, .13);
  vec3 col = rrPaint(alb, dot(n, Ls) * sh, br, key, shd);
  col += alb * vec3(.25, .2, .3) * max(n.y, 0.) * .5;
  // the siege: fires in a ring of blocks, burning from the ground up
  float fire = step(.84, h21(cell + 9.)) * smoothstep(250., 350., r) * smoothstep(1100., 800., r);
  fire += step(.96, h21(cell + 21.)) * step(r, 1300.);
  fire *= smoothstep(.35, .6, noise(pos.xz * .07 + cell * 3.1));
  float fl = .6 + .6 * noise(pos.xz * .08 + rT2() * 3.);
  col = mix(col, vec3(.07, .04, .05), fire * .5);
  col += vec3(1., .32, .06) * fire * smoothstep(.55, .9, fl) * exp(-pos.y / 10.) * 2.;
  col = mix(col, haze, (1. - exp(-t / 5200.)) * .8);
  return col;
}
// cloud decks, painted: warm lit tops, violet undersides
vec3 rrCloudsB(vec3 ro, vec3 rd, vec3 col, float alt, float k, vec3 Ls){
  float t = (ro.y - alt) / -rd.y;
  if (t < 0. || rd.y > 0.) return col;
  vec2 x = ro.xz + rd.xz * t + vec2(40., 10.) * uT;
  float c = rrCloudB(x, k);
  float a = smoothstep(.72, 1., c) * smoothstep(0., 60., t);
  float top = smoothstep(.75, 1.15, c + (noise(x / 9.) - .5) * .25);
  vec3 cc = mix(vec3(.36, .22, .24), vec3(.95, .74, .56), top);
  cc = mix(cc, vec3(.66, .44, .32), 1. - exp(-t / 4500.));
  return mix(col, cc, a * .9);
}
vec3 rrDropsB(vec2 p, vec3 col, vec3 G, vec3 fd){
  float sB = uT - RRA;
  for (int i = 0; i < 14; i++){
    float fi = float(i);
    float Dd = 80. + h11(fi * 5.7) * 900.;
    vec3 off = rrL2W(vec3((h11(fi * 3.1) * 2. - 1.) * .7, (h11(fi * 8.9) * 2. - 1.) * .25 - .25, -1.) * Dd);
    vec3 hp = G + off + fd * sB * (h11(fi * 2.3) - .5) * 40.;
    vec3 a = rrProj(hp);
    if (a.z < 1.) continue;
    vec3 b = rrProj(hp - fd * (25. + 70. * h11(fi * 4.4)));
    vec2 ba = b.xy - a.xy, pa = p - a.xy;
    float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
    float dd = length(pa - ba * hh);
    float w = max(1.4 * cF / a.z, .0016) * (1. - hh * .6);
    col = mix(col, col * .5, smoothstep(w * 3., 0., dd) * smoothstep(.5, 1., hh) * .7);
    col += mix(vec3(1., .85, .6), vec3(.8, .2, .03), sqrt(hh)) * pow(1. - hh, 1.3) * smoothstep(w, w * .2, dd) * 1.3;
    col += vec3(1., .8, .6) * exp(-length(pa) / (w * 1.5)) * .9;
  }
  return col;
}
vec3 shotB(vec2 p){
  float s = (uT - RRA) / (RRB - RRA);
  float rem = mix(4200., 430., pow(s, 1.2));
  vec3 fd = rrL2W(vec3(0., 0., -1.));
  vec3 G = -fd * rem;
  float tk = floor(uT * 12.);
  vec3 jit = (vec3(h11(tk), h11(tk + 7.), h11(tk + 3.)) - .5) * .008;
  vec3 cl = vec3(.6, 1., .85) + jit, tl = vec3(-.3, -1., -2.6);
  rrCam(G + rrL2W(cl), G + rrL2W(tl), -.12 + .05 * s, 1.05);
  vec3 rd = rrRay(p);
  vec3 Ls = normalize(vec3(.6, .3, .75));
  vec3 roL = cl, rdL = rrW2L(rd);
  float t = .05, d, dmin = 1e3, tmin = 0.; bool hit = false;
  for (int i = 0; i < 80; i++){
    d = mapB(roL + rdL * t);
    if (d < dmin) { dmin = d; tmin = t; }
    if (d < .0006 * t) { hit = true; break; }
    t += d * .9;
    if (t > 4.) break;
  }
  float T2 = rT2();
  vec3 col;
  if (hit) {
    vec3 pos = roL + rdL * t;
    mapB(pos); float mat = gMatB;
    vec3 n = RRN(mapB, pos, .0015);
    vec3 L = rrW2L(Ls);
    float br = rBrush(pos, n, 14.);
    vec3 alb = vec3(.4, .28, .11) * (.75 + .35 * noise(pos.xz * 30. + pos.y * 7.));
    // plate lames and engraved scrollwork on the gold
    float lame = abs(fract(pos.z / .085) - .5) * .085;
    float eng = abs(sin(pos.x * 90. + sin(pos.z * 70.) * 2.2 + noise(pos.xz * 40.) * 3.));
    float ink = smoothstep(.004, .0015, lame) * step(abs(pos.x), .1) * step(.13, pos.y) * step(mat, .5);
    alb *= 1. - smoothstep(.12, .03, eng) * .35;
    if (mat > .5) alb = vec3(.26, .18, .09);
    vec3 c = rrPaint(alb, dot(n, L), br, vec3(1.3, .98, .62), vec3(.03, .022, .06));
    c += alb * vec3(.3, .24, .4) * max(dot(n, rrW2L(vec3(0., 1., 0.))), 0.) * .3;   // sky
    c += alb * vec3(.7, .35, .2) * max(dot(n, rrW2L(vec3(0., -1., 0.))), 0.) * .35;   // ground bounce
    // heat: the leading faces (into the dive, -z) burn from orange to white
    float lead = smoothstep(.1, .85, -n.z);
    float rim = rrRim(n, rdL, vec3(0., 0., -1.), .5);
    float hot = clamp(lead * .9 + rim, 0., 1.5) * (.8 + .4 * noise(pos.xy * 60. + T2 * 11.));
    c += mix(vec3(.95, .28, .04), vec3(1., .9, .72), clamp(hot - .5, 0., 1.)) * hot * 1.1;
    c *= 1. - ink * .7;
    col = c;
    gDepth = t * 1.5;
    gHero = step(mapB(pos), .02);
  } else {
    // heat shimmer bends the world just around him
    vec3 rw = normalize(rd + (vec3(noise(p * 40. + T2 * 9.), noise(p * 40. - T2 * 7.), 0.) - .5) * .02 * exp(-dmin / .06));
    vec3 ro = cRo;
    col = rrBelowB(ro, rw, Ls);
    col = rrCloudsB(ro, rw, col, 1050., 3., Ls);
    col = rrCloudsB(ro, rw, col, 2300., 7., Ls);
    col = rrDropsB(p, col, G, fd);
    // the plasma sheath: torn streaks flowing back off his leading edges
    vec3 cp = roL + rdL * tmin;
    float st = noise(vec2((cp.x + cp.y * .7) * 28., cp.z * 3. - T2 * 26.)) * .7 + noise(vec2((cp.x - cp.y) * 61., cp.z * 7. - T2 * 40.)) * .5;
    float back = smoothstep(-.6, .3, cp.z);
    float hal = exp(-dmin / .014) * (.35 + st) * .9 + exp(-dmin / .08) * st * st * .5 * back;
    col += mix(vec3(.9, .25, .04), vec3(1., .88, .66), exp(-dmin / .012)) * hal * 1.2;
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
// the rise: crouched in the three-point landing, then up onto his feet over 21–22.7 s, on twos,
// with a small settle as the weight comes onto the back leg
float rrRise(){ float x = (rT2() - 21.) / 1.7; return rEase(x) + .06 * sin(clamp(x - .75, 0., .5) * 6.283); }
vec3 rrKnee(vec3 a, vec3 b, float l, vec3 fw){
  vec3 ab = b - a; float d = min(length(ab), 2. * l - .001);
  vec3 m = a + normalize(ab) * d * .5;
  float h = sqrt(max(l * l - d * d * .25, 0.));
  return m + normalize(cross(normalize(cross(ab, fw)), ab)) * h;
}
float mapHero(vec3 p, float r){
  gBlade = 0.;
  float hy = mix(.5, 1.02, r), lean = mix(.75, -.06, r);
  vec3 up = vec3(0., cos(lean), -sin(lean));
  vec3 pel = vec3(0., hy, -.04 * (1. - r));
  vec3 ch = pel + up * .48;
  float d = rCap(p, pel, pel + up * .3, .13);
  vec3 cq = p - ch; cq.yz *= rot(lean);
  d = smin(d, (length((cq - vec3(0., .01, 0.)) / vec3(.25, .18, .145)) - 1.) * .145, .06);   // cuirass
  d = smin(d, rBr(cq - vec3(0., -.2, -.01), vec3(.17, .07, .1), .045), .04);
  d = min(d, rBr(cq - vec3(0., .02, -.14), vec3(.012, .13, .02), .008));                   // breast ridge
  // helm: bowed over the landing, lifted to look at what he came for
  vec3 hq = p - (ch + up * .31); hq.yz *= rot(lean * .4 + (1. - r) * .45 - .12 * r);
  d = min(d, rrHelm(vec3(hq.x, hq.y, -hq.z) * .95) / .95);
  d = smin(d, rCap(p, ch + up * .14, ch + up * .22, .065), .03);                           // gorget
  vec3 aq = cq; aq.x = abs(aq.x);
  for (int k = 0; k < 3; k++){
    float fk = float(k);
    vec3 lq = aq - vec3(.26 + fk * .05, .15 - fk * .055, .0);
    lq.xy *= rot(.45 + fk * .22);
    lq.y += (lq.x * lq.x + lq.z * lq.z * .6) * 2.;
    float lm = rBr(lq, vec3(.13, .02, .16 - fk * .02), .016) * .8;
    if (k == 0) lm = min(lm, rBr(lq - vec3(-.01, .026, 0.), vec3(.1, .008, .014), .005));
    d = min(d, lm);
  }
  // legs: one knee down in the landing; at the end a wide stance, weight on the back leg
  for (int sd = 0; sd < 2; sd++){
    float sg = sd == 0 ? -1. : 1.;
    vec3 hip = pel + vec3(.12 * sg, -.04, 0.);
    vec3 ft = sd == 0 ? mix(vec3(-.2, .07, -.36), vec3(-.25, .07, -.2), r) : mix(vec3(.2, .07, .3), vec3(.24, .07, .22), r);
    vec3 kn = rrKnee(hip, ft, .5, vec3(0., 0., -1.));
    d = smin(d, rCap(p, hip, kn, .085), .03);
    d = min(d, rCap(p, kn, ft, .07));
    d = min(d, rBr(p - kn - vec3(0., .02, -.05), vec3(.07, .07, .04), .02));            // knee cop
    d = min(d, rBr(p - ft - vec3(0., -.025, -.06), vec3(.07, .05, .14), .025));          // gravBoot
  }
  // arms: left fist off the ground and clenched at his side; right arm out low with the blade
  vec3 rh = vec3(0.);
  for (int sd = 0; sd < 2; sd++){
    float sg = sd == 0 ? -1. : 1.;
    vec3 sh = ch + vec3(.29 * sg, .06, 0.);
    vec3 h2 = sd == 0 ? mix(vec3(-.36, .06, -.42), vec3(-.33, hy - .02, -.14), r) : mix(vec3(.55, .32, -.05), vec3(.6, hy - .1, -.06), r);
    vec3 el = rrKnee(sh, h2, .32, vec3(0., 0., 1.));
    d = min(d, rCap(p, sh, el, .068));
    d = min(d, rCap(p, el, h2, .058));
    d = min(d, rBr(p - mix(el, h2, .55), vec3(.065, .065, .065), .025));               // vambrace
    d = min(d, rBr(p - h2, vec3(.055, .06, .055), .025));
    rh = h2;
  }
  // slingBlade: a whip-blade gone rigid, curving from the right fist out and down to the ground,
  // its flat to camera; serrated along the back
  vec3 rel = p - rh;
  vec3 bu = normalize(vec3(1., 0., -.1)), bw = vec3(-bu.z, 0., bu.x);
  float Rh = 1.55, Rv = max(rh.y - .03, .1);
  vec2 e = vec2((dot(rel, bu) - Rh) / Rh, rel.y / Rv);
  float ang = atan(e.y, e.x); ang = (ang < 0. ? ang + 6.2832 : ang) - 3.1416;   // 0 at the fist, π/2 at the tip
  float k = ang / 1.5708;
  float bwid = .055 * (1. - .85 * clamp(k, 0., 1.)) * (.85 + .15 * step(.5, fract(k * 18.)));
  float bd = max(abs(length(e) - 1.) * min(Rh, Rv) - bwid, abs(dot(rel, bw)) - .009);
  bd = max(bd, (abs(ang - .76) - .76) * min(Rh, Rv));
  bd *= .7;
  if (bd < d) gBlade = 1.;
  return min(d, bd);
}
float mapD(vec3 p){
  vec2 hq = p.xz - vec2(.5, 7.);
  float hr = length(hq);
  float land = step(RRHIT, uT);
  float nr = noise(vec2(atan(hq.y, hq.x) * 4., 1.));
  float d = p.y - .12 * sin(p.x * .4 + 1.) * sin(p.z * .3)
          - land * (smoothstep(2.6, 1.75, hr) * smoothstep(1.1, 1.75, hr) * (.2 + .12 * nr) - smoothstep(1.6, .2, hr) * .12);   // bowl and thrown-up lip
  gMatD = 0.;
  vec2 rc = floor(p.xz / 1.7), rl = mod(p.xz, 1.7) - .85;
  float rh = h21(rc + 11.);
  if (rh > .6 && hr > 2.6 && !(abs(p.x) < 1.4 && p.z < 5.)) {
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
    float bnd = rB(hp - vec3(.6, 1., 0.), vec3(1.9, 1.3, 1.));
    float hd = bnd > .3 ? bnd : mapHero(hp, rrRise());
    if (hd < d) gMatD = 2. + gBlade;
    d = min(d, hd);
  }
  return d;
}
// the burning city on the horizon behind him: towers and a citadel in silhouette, fires at their
// feet, smoke leaning off them; one glow band the hero stands against
vec3 rrSkylineD(vec3 rd, vec3 col){
  float az = atan(rd.x, rd.z), el = rd.y;
  float T2 = rT2();
  col = mix(col, vec3(1., .5, .2) * 1.05, exp(-max(el, 0.) / .06) * .75);
  col = mix(col, vec3(.1, .05, .07), smoothstep(.1, .45, el) * .55);
  for (int k = 0; k < 4; k++){
    float fk = float(k);
    float a0 = -.62 + fk * .42 + (h11(fk * 3.3) - .5) * .12;
    float x = (az - a0 - el * (.5 + .4 * h11(fk))) / (.03 + el * .5);
    float n = fbm3(vec2(x * .7 + fk * 5., el * 7. - T2 * .3));
    float m = smoothstep(1.1, .3, abs(x) + (n - .5) * 1.5) * smoothstep(-.005, .03, el) * (1. - smoothstep(.3, .7, el));
    vec3 sc = mix(vec3(.7, .26, .08), vec3(.08, .045, .055), smoothstep(.0, .09, el));
    col = mix(col, sc * (.75 + .5 * n), m * .92);
  }
  float cw = .04;
  float ci = floor(az / cw), cx = fract(az / cw) - .5;
  float h = h11(ci * 1.71 + 4.);
  float span = smoothstep(.9, .55, abs(az));
  float ht = (.012 + .07 * h * h) * step(.2, h) * span;
  float hw = .26 + .18 * fract(h * 9.);
  float m = step(abs(cx), hw) * step(el, ht);
  m = max(m, step(abs(cx), hw * .35) * step(el, ht * 1.3 + .01) * step(.55, fract(h * 5.)) * span);
  float dc = abs(az - .2);
  m = max(m, step(dc, .13) * step(el, .065 - dc * .25));
  m = max(m, step(dc - .045, .05) * step(el, .1 - abs(dc - .045) * .6));
  m = max(m, step(dc, .005 + max(0., .26 - el) * .03) * step(el, .26));                      // the needle spire
  m *= step(-.012, el);
  float fire = smoothstep(.007, .0, el) * smoothstep(.3, .8, noise(vec2(az * 60., T2 * 3.)));
  float win = step(.97, h21(floor(vec2(az * 700., el * 500.)))) * step(.006, el);
  vec3 sil = vec3(.055, .03, .035) + vec3(1., .4, .1) * (fire * 1.1 + win * .6);
  return mix(col, sil, m);
}
vec3 shotD(vec2 p){
  float s1 = rEase((uT - 20.1) / 3.9);
  vec3 ro = mix(vec3(-.3 + .05 * (uT - 17.), .5, -2.6), vec3(-.72, .6, 3.75), s1);
  vec3 ta = mix(vec3(.2, 1.5, 22.), vec3(.62, 1.02, 7.), s1);
  rrCam(ro, ta, .03 - .03 * s1, 1.1);
  vec3 rd = rrRay(p);
  float t = .05, d; bool hit = false;
  for (int i = 0; i < 100; i++){
    d = mapD(ro + rd * t);
    if (d < .001 * t) { hit = true; break; }
    t += d * .85;
    if (t > 160.) break;
  }
  vec3 col;
  float zs = 1e4;
  float T2 = rT2();
  float land = step(RRHIT, uT);
  if (!hit || t > 70.) { col = rrSkylineD(rd, rrSky(rd, p, -.7) * .85); gDepth = 50.; }
  else {
    vec3 pos = ro + rd * t;
    mapD(pos); float mat = gMatD;
    vec3 n = RRN(mapD, pos, .002 + .002 * t);
    vec3 L = normalize(vec3(-.25, .35, .9));
    vec3 key = vec3(1.1, .7, .42), shd = vec3(.05, .035, .075);
    float br = mat > .5 ? rBrush(pos, n, mat > 1.5 ? 12. : 4.) : .5 + (noise(pos.xz * 3.) - .5) * .8;
    vec2 hq = pos.xz - vec2(.5, 7.); float hr = length(hq);
    vec3 alb = vec3(.16, .085, .06) * (.7 + .5 * fbm3(pos.xz * .6));
    if (mat > .5 && mat < 1.5) alb = vec3(.22, .14, .11);
    if (mat > 1.5) alb = vec3(.3, .22, .12);
    float cr = 1. - abs(noise(pos.xz * 1.6) * 2. - 1.);
    if (mat < .5) alb *= 1. - smoothstep(.9, .97, cr) * .6;
    alb *= 1. - land * smoothstep(2.4, .8, hr) * .75 * step(mat, .5);   // scorch
    alb *= mix(.4, 1., smoothstep(3., 14., pos.z)) * step(mat, 1.5) + step(1.5, mat);   // foreground in the dust cloud's shadow
    // the sun is behind the smoke: open ground sits in a hued shade, lit in pools by the fires
    col = rrPaint(alb, mat < 1.5 ? dot(n, L) * .55 - .05 : dot(n, L), br, key, shd);
    col += alb * vec3(.34, .22, .36) * max(n.y, 0.) * 1.1;
    // the impacts light the plain; the last crater keeps burning
    for (int i = 0; i < 4; i++){
      vec4 I = rrImp(i); float lt = uT - I.w;
      if (lt < 0.) continue;
      vec3 lv = I.xyz + vec3(0., i == 3 ? .25 : 1.2, 0.) - pos;
      float k = (i == 3 ? 2.2 * (.85 + .3 * noise(vec2(T2 * 6., 2.))) : 30. * exp(-lt * 1.2)) / (dot(lv, lv) + (i == 3 ? .6 : 2.));
      col += alb * vec3(1., .36, .08) * k * max(dot(n, normalize(lv)) + (i == 3 ? .15 : 0.), 0.) * (mat > 1.5 ? 1.2 : .45);
    }
    float cool = exp(-(uT - RRHIT) * .2);
    if (mat > 1.5) {
      // the Gold: black against the glow, gold only where the fire and the sky catch a plate
      float sp = pow(max(dot(reflect(rd, n), normalize(vec3(.1, .3, 1.))), 0.), 8.);
      col += vec3(1., .7, .32) * (rrRim(n, rd, L, .42) * 1.4 + sp * .5);
      col += vec3(1., .45, .12) * rrRim(n, rd, vec3(0., -1., 0.), .5) * .6;
    } else col += vec3(1., .55, .22) * rrRim(n, rd, L, .45) * (mat > .5 ? .35 : .07);   // the plain is too grazing for a full rim
    if (mat > 2.5) {   // the blade: white-hot core, ember edges
      float edge = 1. - abs(dot(n, rd));
      col = mix(vec3(1., .93, .75) * 2.2, vec3(1., .38, .06) * 1.8, smoothstep(.15, .75, edge));
    }
    // the molten lip: cracked crust over a glowing ring, flickering on twos
    float an = atan(hq.y, hq.x);
    float ring = smoothstep(.35, 0., abs(hr - 1.75) - .12 + (noise(vec2(an * 5., T2 * 5.)) - .5) * .35);
    float crust = smoothstep(.45, .62, noise(vec2(an * 14., hr * 9.)));
    float hotC = (1. - crust) * (.7 + .5 * noise(vec2(an * 9., T2 * 7.)));
    col += mix(vec3(.6, .08, .02), vec3(1., .55, .15), hotC * hotC) * land * ring * hotC * step(mat, .5) * (.4 + .3 * cool);
    col += vec3(1., .45, .1) * land * smoothstep(.93, .99, cr) * smoothstep(2.2, .3, hr) * (.5 + cool) * 1.6 * step(mat, .5);
    vec3 hz = mix(vec3(.9, .45, .18), vec3(.4, .2, .2), smoothstep(0., .3, rd.y));
    col = mix(col, hz * .8, 1. - exp(-t / 90.));
    gDepth = t * .8;
    gHero = step(mapD(pos), .02) * step(1.5, mat);
    zs = t * dot(rd, cW);
  }
  // flames licking up off the crater lip (hand-drawn, on twos)
  if (land > .5) {
    for (int k = 0; k < 9; k++){
      float fk = float(k);
      float an = fk * .698 + h11(fk * 3.1) * .4;
      vec3 bp = vec3(.5, 0., 7.) + vec3(cos(an), 0., sin(an)) * 1.75;
      float Hf = (.35 + .35 * h11(fk * 7.7)) * (.7 + .5 * noise(vec2(fk * 3., T2 * 4.)));
      vec3 a = rrProj(bp + vec3(0., .12, 0.)), b = rrProj(bp + vec3(0., .12 + Hf, 0.));
      if (a.z < 1.6 || a.z > zs + .4) continue;
      vec2 ba = b.xy - a.xy, pa = p - a.xy;
      float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
      float w = cF * (.08 + .05 * h11(fk)) / a.z * (1. - hh) * (1. - hh * .3);
      float sway = (noise(vec2(hh * 3. + fk, T2 * 5.)) - .5) * w * 1.6 * hh;
      float dd = abs(dot(pa - ba * hh, normalize(vec2(-ba.y, ba.x))) - sway);
      float f = smoothstep(w, w * .3, dd) * step(0., dot(pa, ba)) * smoothstep(1., .85, dot(pa, ba) / max(dot(ba, ba), 1e-6));
      col = mix(col, mix(vec3(1., .7, .3) * 1.25, vec3(.85, .18, .03) * 1.1, smoothstep(.0, .6, hh)), f * .85);
    }
  }
  // incoming burns, flashes, and dust domes, walking toward camera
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
    if (i == 3) a *= 1. - smoothstep(20.5, 21.6, uT) * .97;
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
