// Painted scene: wheel. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
//
// SHOT LIST (scene seconds)
//  1  0.0– 5.5  THE WIND. Track low and fast over wind-combed grass beside the Winespring
//               Water toward Emond's Field; the moon (where the last book's moon lands) ahead.
//               Indigo night, silver moon, black grass, one far amber of windows.
//  2  5.5–10.2  THE VILLAGE. Low on the near bank, trucking right past the arched stone bridge
//               to the Winespring Inn: thatch, timber, lit windows, all backlit by the moon.
//               Cool whitewash in shadow, amber windows; lavender starts in the clouds.
//  3 10.2–14.2  THE SKY TEARS. Steep up from the lane between two houses, eaves framing; the
//               storm spirals and the eye rips open (impact at 11.0), the Wheel glimpsed in it.
//               Violet storm, black eaves with lavender rims, embers of windows at the edges.
//  4 14.2–20.0  THE WHEEL. Hero: the seven-spoked Wheel, bronze and ancient, the serpent eating
//               its tail around the rim, threads of the Pattern woven over and under the spokes;
//               low three-quarter push-in against the eye wall. Warm key, lavender rim, violet dark.
//  5 20.0–24.0  THE VALLEY. Wide from the hill above the village, the Wheel's light raking the
//               whole valley, long shadows, shafts; hub settles at (0, .12) for the next book.
export const shader = /* glsl */ `
const float WY = -.35;
const float ZB = -3.;
const vec4 HS[8] = vec4[8](
  vec4(9.5, 6., 0., 2.6), vec4(-6., 3., .3, 1.7), vec4(-6.5, 9.5, -.2, 1.8), vec4(9.8, -1.5, .15, 1.6),
  vec4(-11.5, 6., 1.4, 1.6), vec4(13.8, 11.8, -.4, 1.7), vec4(-4.4, 15.5, .1, 1.5), vec4(8.6, 16., -.3, 1.6));

float gShot, gT2, gStorm, gEyeR, gSpin, gWR, gFogD;
vec3 gL, gLc, gAmb, gRim, gRimC, gMoon, gE, gWc, gWx, gWy, gWz, gFog;
float gMat, gGround;

float box3(vec3 p, vec3 b){ vec3 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.); }
float ridged(vec2 p){
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++){ float n = 1. - abs(noise(p) * 2. - 1.); s += a * n * n; p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; }
  return s;
}
float brush(vec3 p, vec3 n){
  vec3 a = abs(n);
  vec2 uv = a.y > max(a.x, a.z) ? p.xz : (a.x > a.z ? p.zy : p.xy);
  return .6 * noise(uv * vec2(2.5, 11.)) + .4 * noise(uv * vec2(8., 2.));
}

// ── the Two Rivers ───────────────────────────────────────
float streamX(float z){ return 2.2 * sin(z * .06 + .8) + .9 * sin(z * .17); }
float terrH(vec2 xz){
  float dx = abs(xz.x - streamX(xz.y));
  float bank = smoothstep(1.2, 3.4, dx);
  float h = mix(-.95, 0., bank) + bank * (.35 * noise(xz * .13) + .1 * noise(xz * .55));
  float side = max(dx - 20., 0.), back = max(xz.y - 40., 0.);
  h += side * side * .012 + back * back * .004 * (.7 + .6 * noise(xz * .04));
  vec2 hq = xz - vec2(13., -50.);
  return h + 6.5 * exp(-dot(hq, hq) / 60.);
}
float house(vec3 q, float w, out float m){
  float d0 = w * .7, h = w * .8 + (w > 2. ? .6 : 0.);
  float walls = box3(q - vec3(0., h * .5 - .3, 0.), vec3(w, h * .5 + .3, d0));
  float ry = h + (d0 + .5) * 1.05;
  vec2 rq = vec2(abs(q.z), q.y - ry);
  float th = .035 * sin(q.y * 16. + 2.5 * noise(q.xz * 2.5)) + .04 * noise(q.xy * vec2(9., 1.5));
  float roof = max(dot(rq, vec2(.7245, .69)) + th,
    max(abs(q.x) - w - .4 - .06 * noise(q.yz * 5.), h - .15 - q.y + .1 * noise(q.xz * 7.)));
  float ch = box3(q - vec3(w * .55, ry - .3, -.2), vec3(.26, 1., .26));
  float d = min(walls, roof); m = roof < walls ? 3. : 2.;
  if (ch < d){ d = ch; m = 6.; }
  return d;
}
float bridge(vec3 p){
  vec3 q = p - vec3(streamX(ZB), 0., ZB);
  float top = .3 + .5 * (1. - q.x * q.x / 18.);
  float body = max(box3(q - vec3(0., -.8, 0.), vec3(4.2, 1.6, 1.05)), q.y - top);
  body = max(body, -(length(q.xy - vec2(0., -1.25)) - 1.75));
  float par = box3(vec3(q.x, q.y - top - .22, abs(q.z) - .92), vec3(4., .24, .13));
  return min(body, par);
}
float mapW(vec3 p){
  float d = (p.y - terrH(p.xz)) * .6; gMat = 1.;
  float w = p.y - WY; if (w < d){ d = w; gMat = 5.; }
  float bd = box3(p - vec3(1., 3., 6.), vec3(16., 4., 13.));
  if (bd < .3){
    float b = bridge(p); if (b < d){ d = b; gMat = 4.; }
    for (int i = 0; i < 8; i++){
      vec4 H = HS[i];
      vec3 q = p - vec3(H.x, 0., H.y);
      if (length(q.xz) - H.w * 2.3 > d) continue;
      q.xz = rot(H.z) * q.xz;
      float m; float hd = house(q, H.w, m) * .85;
      if (hd < d){ d = hd; gMat = m; }
    }
  } else d = min(d, bd + .05);
  return d;
}
float marchW(vec3 ro, vec3 rd, float tmax){
  float t = .05;
  for (int i = 0; i < 110; i++){
    float d = mapW(ro + rd * t);
    if (d < .0015 * t) return t;
    t += max(d, .004 * t);
    if (t > tmax) return 1e5;
  }
  return t;
}
vec3 nrmW(vec3 p, float e){
  vec2 k = vec2(1., -1.);
  return normalize(k.xyy * mapW(p + k.xyy * e) + k.yyx * mapW(p + k.yyx * e) + k.yxy * mapW(p + k.yxy * e) + k.xxx * mapW(p + k.xxx * e));
}
float shadowW(vec3 p, vec3 l){
  float r = 1., t = .1;
  for (int i = 0; i < 22; i++){
    float d = mapW(p + l * t);
    r = min(r, 9. * d / t);
    t += clamp(d, .12, 1.6);
    if (r < .02 || t > 26.) break;
  }
  return smoothstep(.15, .55, r);
}
vec3 houseLocal(vec3 p, out float w, out float idx){
  float best = 1e5; vec3 bq = p; w = 1.; idx = 0.;
  for (int i = 0; i < 8; i++){
    vec4 H = HS[i];
    vec3 q = p - vec3(H.x, 0., H.y); q.xz = rot(H.z) * q.xz;
    float m; float d = house(q, H.w, m);
    if (d < best){ best = d; bq = q; w = H.w; idx = float(i); }
  }
  return bq;
}

// ── the Wheel ────────────────────────────────────────────
// a bar's cross-section with chamfered corners, so every edge catches a line of light
float bev(vec2 p, vec2 b, float c){
  vec2 d = abs(p) - b;
  return max(length(max(d, 0.)) + min(max(d.x, d.y), 0.), (abs(p.x) + abs(p.y) - (b.x + b.y - c)) * .7071);
}
vec2 gSv;   // the serpent's (along, around) at the last wheelD call
float wheelD(vec3 q, out float m){
  float r = length(q.xy), a0 = atan(q.y, q.x), a = a0 - gSpin, az = abs(q.z);
  // rim: a bevelled bronze band, a channel sunk in each face for the engraving
  float rim = bev(vec2(r - 1., q.z), vec2(.085, .062), .03);
  rim = max(rim, -max(abs(r - 1.) - .034, .054 - az));
  float sa = TAU / 7.;
  float al = a - floor(a / sa + .5) * sa;
  vec2 sp = vec2(cos(al), sin(al)) * r;
  rim = min(rim, length(vec3(sp.x - 1., sp.y, az - .055)) - .048);          // a boss over each spoke
  float ring = bev(vec2(r - .78, q.z), vec2(.026, .044), .016);
  // hub: stepped discs and a domed boss, a groove round it
  float hub = min(bev(vec2(r, q.z), vec2(.21, .072), .03), bev(vec2(r, q.z), vec2(.125, .11), .035));
  hub = min(hub, length(vec3(q.xy, az - .095)) - .07);
  hub = max(hub, -sdBox(vec2(r - .168, az - .072), vec2(.009, .012)));
  // spokes: tapered, chamfered, a collar at mid-span, flared into hub and rim
  float wd = .054 - .02 * sp.x, th = .044 - .012 * sp.x;
  float spoke = max(bev(vec2(sp.y, q.z), vec2(wd, th), .024), abs(sp.x - .6) - .42);
  spoke = min(spoke, max(bev(vec2(sp.y, q.z), vec2(wd + .02, th + .016), .022), abs(sp.x - .5) - .028));
  float d = smin(spoke, min(min(rim, hub), ring), .035);
  m = 10.;
  // the serpent eating its tail, drifting slower than the Wheel
  float u = fract((a0 + gSpin * .35) / TAU + .5);
  float R = 1.205;
  float cz = .03 * sin(u * TAU * 7.);
  float rad = mix(.018, .066, smoothstep(0., .4, u)) * (1. - .74 * smoothstep(.93, .985, u));
  vec2 bq = vec2(r - R, q.z - cz);
  float sr = length(bq) - rad;
  if (sr < d + .3){
    float ah = (.962 - .5) * TAU - gSpin * .35;
    vec2 nr = vec2(cos(ah), sin(ah)), tg = vec2(-nr.y, nr.x);
    vec3 hq = vec3(dot(q.xy - nr * R, tg), dot(q.xy - nr * R, nr), q.z - .03 * sin(.962 * TAU * 7.));
    float k = smoothstep(-.06, .13, hq.x);
    vec3 hs = vec3(.135, .085 * (1. - .4 * k), .07 * (1. - .3 * k));
    float head = (length(hq / hs) - 1.) * .065;
    head = smin(head, length(vec3(hq.x + .005, abs(hq.y) - .0, abs(hq.z) - .052)) - .03, .02);     // brows
    head = max(head, -max(.012 - hq.x, abs(hq.y + .004) - (hq.x - .012) * .55));                 // the jaws, open on the tail
    sr = smin(sr, head, .025);
    float eye = length(vec3(hq.x - .01, hq.y - .018, abs(hq.z) - .062)) - .016;
    if (eye < min(sr, d)){ d = eye; m = 14.; return d; }
  }
  if (sr < d){ d = sr; m = 11.; gSv = vec2(u, atan(bq.y, bq.x)); }
  return d;
}
vec3 wLocal(vec3 p){ vec3 x = (p - gWc) / gWR; return vec3(dot(x, gWx), dot(x, gWy), dot(x, gWz)); }
float mapWh(vec3 p, out float m){ return wheelD(wLocal(p), m) * gWR; }
float marchWh(vec3 ro, vec3 rd){
  vec3 oc = ro - gWc; float b = dot(oc, rd), R = 1.34 * gWR;
  float h = b * b - dot(oc, oc) + R * R;
  if (h < 0.) return 1e5;
  h = sqrt(h);
  float t = max(-b - h, 0.), t1 = -b + h, m;
  for (int i = 0; i < 84; i++){
    float d = mapWh(ro + rd * t, m);
    if (d < .0007 * t) return t;
    t += d * .8;
    if (t > t1) break;
  }
  return 1e5;
}
vec3 nrmWh(vec3 p){
  vec2 k = vec2(1., -1.) * .0025 * gWR; float m;
  return normalize(k.xyy * mapWh(p + k.xyy, m) + k.yyx * mapWh(p + k.yyx, m) + k.yxy * mapWh(p + k.yxy, m) + k.xxx * mapWh(p + k.xxx, m));
}
// threads of the Pattern: six strands spiralling out from the hub, over and under the spokes
vec4 threads(vec3 ro, vec3 rd, float tHit, float spokeK, float px){
  float dn = dot(rd, gWz);
  if (abs(dn) < 1e-3) return vec4(0.);
  float tp = dot(gWc - ro, gWz) / dn;
  if (tp < 0.) return vec4(0.);
  vec3 x = (ro + rd * tp - gWc) / gWR;
  vec2 uv = vec2(dot(x, gWx), dot(x, gWy));
  float r = length(uv);
  if (r < .16 || r > 2.5) return vec4(0.);
  float a = atan(uv.y, uv.x);
  bool hidden = tHit < tp - .015 * gWR;
  vec4 acc = vec4(0.);
  float pw = px * tp / gWR;
  for (int i = 0; i < 6; i++){
    float fi = float(i);
    float ac = fi * TAU / 6. + gSpin * 1.3 + 1.35 * r + .1 * sin(r * 5. + fi * 2. + gT2 * 1.5);
    float da = abs(mod(a - ac + PI, TAU) - PI) * r;
    float w = .008 + .005 * r + pw;
    float vis = hidden ? ((spokeK >= 0. && mod(fi + spokeK, 2.) < .5) ? 1. : 0.) : 1.;
    float x = da / w;
    float core = smoothstep(1., .7, x);
    // a twisted cord: round in section, its plies catching the light in turn
    float ply = .55 + .45 * smoothstep(-.2, .6, sin(r * 46. + (a - ac) * r / w * 1.2 + fi * 2.1));
    float pulse = .75 + .25 * sin(r * 12. - gT2 * 5. + fi * 1.7);
    float fade = smoothstep(.16, .3, r) * (1. - smoothstep(1.3, 2.5, r));
    vec3 tc = i % 3 == 0 ? vec3(.8, .82, .92) : (i % 3 == 1 ? vec3(.62, .48, .9) : vec3(1., .7, .3));
    vec3 cc = tc * (.35 + 1.1 * (1. - x * x)) * ply * pulse;
    float al = core * fade * vis * (1. - acc.a);
    acc.rgb += cc * al + tc * exp(-da / (.015 + .015 * r)) * .06 * fade * vis;
    acc.a += al;
  }
  return acc;
}

// ── shot 3: two thatched eaves over the lane, seen from below (its own set, camera at the origin) ──
vec3 gLan; float gS, gWt;
float thatch(vec3 p, float zE, float yE, float side, out float s, out float w){
  float u = (p.z - zE) * side, y = p.y - yE;
  s = (u + y * .8) * .7809; w = (y - u * .8) * .7809;       // along the slope, out of it
  float course = .08 * smoothstep(.3, .45, fract(s * 1.4 + .2));
  float straw = .035 * noise(vec2(p.x * 24., s * 2.5)) + .03 * noise(vec2(p.x * 6., s * 1.2 + 3.));
  float th = .56 + course;
  float fringe = (1. - smoothstep(0., .3, s)) * (.07 * noise(vec2(p.x * 45., w * 4.)) + .05 * noise(vec2(p.x * 13., 2.)));
  return (sdBox(vec2(s - 6., w - th * .5), vec2(5.8, th * .5 - .2)) - .2 - straw - fringe) * .75;
}
float eaveSide(vec3 p, float zE, float yE, float side, out float m, out float s, out float w){
  float d = thatch(p, zE, yE, side, s, w); m = 7.;
  float u = (p.z - zE) * side;
  float wall = max(.95 - u, p.y - yE - .6);
  if (wall < d){ d = wall; m = 9.; }
  float xr = mod(p.x + .2, .8) - .4;
  float raf = max(sdBox(vec2(xr, w + .08), vec2(.055, .075)) - .012, max(.3 - s, s - 1.5));
  raf = max(raf, -sdBox(vec2(s - .4, w + .16), vec2(.045, .03)));   // the notch cut under each end
  if (raf < d){ d = raf; m = 8.; }
  return d;
}
float mapE(vec3 p, out float m){
  float m1, m2, s1, w1, s2, w2;
  float d = eaveSide(p, -1.55 + .07 * sin(p.x * .9) + .04 * sin(p.x * 2.3 + 1.), 1.7, -1., m1, s1, w1);
  float d2 = eaveSide(p, 2.3 + .08 * sin(p.x * .7 + 2.), 2.4, 1., m2, s2, w2);
  m = m1; gS = s1; gWt = w1;
  if (d2 < d){ d = d2; m = m2; gS = s2; gWt = w2; }
  // the left house's chimney, its smoke torn toward the eye
  float ch = min(box3(p - vec3(4.2, 4.2, 3.75), vec3(.36, 1.9, .36)), box3(p - vec3(4.2, 6.15, 3.75), vec3(.44, .07, .44)));
  if (ch < d){ d = ch; m = 12.; }
  // iron bracket, chain and lantern hanging from the right eave
  float br = min(box3(p - vec3(2.2, 1.42, -1.9), vec3(.022, .022, .62)), sdSeg(vec2(p.z + 2.5, p.y - 1.), vec2(0.), vec2(.55, .42), .018) + max(abs(p.x - 2.2) - .02, 0.));
  vec3 piv = vec3(2.2, 1.4, -1.33);
  vec3 pa = p - piv, ba = gLan - piv; float hc = clamp(dot(pa, ba) / dot(ba, ba), 0., .7);
  br = min(br, length(pa - ba * hc) - .012);
  if (br < d){ d = br; m = 8.; }
  vec3 dl = p - gLan, up = normalize(piv - gLan);
  vec3 lq = vec3(dot(dl, vec3(up.y, -up.x, 0.)), dot(dl, up), dl.z);
  float lan = box3(lq, vec3(.075, .1, .075)) - .01;
  lan = min(lan, max(length(lq.xz) - (.14 - (lq.y - .1)), max(.1 - lq.y, lq.y - .2)) * .7);
  if (lan < d){ d = lan; m = 13.; }
  return d;
}
float marchE(vec3 ro, vec3 rd){
  float t = .05, m;
  for (int i = 0; i < 100; i++){
    float d = mapE(ro + rd * t, m);
    if (d < .001 * t) return t;
    t += d;
    if (t > 45.) return 1e5;
  }
  return 1e5;
}
vec3 nrmE(vec3 p, float e){
  vec2 k = vec2(1., -1.) * e; float m;
  return normalize(k.xyy * mapE(p + k.xyy, m) + k.yyx * mapE(p + k.yyx, m) + k.yxy * mapE(p + k.yxy, m) + k.xxx * mapE(p + k.xxx, m));
}

// ── sky: wind-torn cloud, the storm, the Mountains of Mist ───
vec3 skyCol(vec3 rd){
  float el = rd.y;
  vec3 c = mix(vec3(.06, .065, .125), vec3(.014, .016, .04), smoothstep(-.05, .55, el));
  float md = max(dot(rd, gMoon), 0.), mv = 1. - gStorm;
  vec2 uv = rd.xz / (abs(rd.y) + .1);
  float cn = fbm(uv * vec2(.7, .22) + vec2(0., -gT2 * .45)) + .12 * noise(uv * vec2(3., 1.) - vec2(0., gT2));
  // hard-edged painted cloud masses; their border carries the silver lining
  float cl = smoothstep(.5, .56, cn);
  float lining = cl * (1. - smoothstep(.56, .6, cn));
  // the moon: a hard disc and a tight corona, no wide bloom
  c += mv * (vec3(.9, .92, 1.) * smoothstep(.99935, .9996, md) + vec3(.2, .21, .32) * pow(md, 900.) + vec3(.025, .025, .05) * pow(md, 40.));
  float near = pow(md, 60.) * mv;
  vec3 cc = mix(vec3(.04, .045, .085), vec3(.1, .1, .17), near);
  cc += vec3(.5, .53, .72) * lining * (.04 + .9 * near);
  cc = mix(cc, vec3(.2, .14, .34), gStorm * .5 * smoothstep(.1, .5, el));
  c = mix(c, cc, cl * .94);
  if (gStorm > .01){
    vec3 A = normalize(cross(gE, abs(gE.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
    vec3 B = cross(gE, A);
    float rr = acos(clamp(dot(rd, gE), -1., 1.));
    float ang = atan(dot(rd, B), dot(rd, A));
    float wA = (ang + PI) / TAU;
    float lw = 2.4 * log(rr + .06) + gT2 * .5;
    vec2 k1 = vec2((ang + lw) * .8, rr * 9.), k2 = vec2((ang - TAU + lw) * .8, rr * 9.);
    float f = mix(fbm(k1), fbm(k2), wA);
    // a step toward the eye: the face of each band that looks into the eye catches its light
    float lit = .5;
    if (gShot > 2.){
      float fi = mix(fbm3(k1 - vec2(.1, .3)), fbm3(k2 - vec2(.1, .3)), wA);
      float f3 = mix(fbm3(k1), fbm3(k2), wA);
      lit = smoothstep(-.01, .05, f3 - fi);
    }
    // the torn edge of the eye: ragged, with spikes of cloud dragged into it
    float tear = noise(vec2(ang * 2.2 + 7., gT2 * .25)) + .5 * noise(vec2(ang * 6., gT2 * .4 + 3.));
    float spikes = pow(abs(sin(ang * 3. + tear * 7.)), 6.) * noise(vec2(ang * 9., 1.));
    float rag = gShot == 3. ? 1. : .35;
    float eye = gEyeR * (1. + rag * (.5 * (tear - .75) + .14 * spikes + .08 * (noise(vec2(ang * 30., gT2)) - .5)) + .3 * (f - .5));
    float wall = exp(-max(rr - eye, 0.) * 5.);
    float body = smoothstep(.43, .53, f);
    vec3 dark = vec3(.028, .022, .055), mid = vec3(.09, .068, .155), hot = vec3(.38, .3, .6);
    vec3 st = mix(dark + vec3(.05, .035, .1) * wall, mix(mid, hot * (.35 + .65 * wall), lit), body);
    // shreds: torn streaks pulled round the lip of the eye
    float shred = smoothstep(.55, .85, noise(vec2((ang + lw * .3) * 22., rr * 4. - gT2 * .8))) * step(.001, gEyeR);
    st = mix(st, vec3(.55, .46, .8), shred * smoothstep(eye * 1.4, eye, rr) * smoothstep(eye * .98, eye * 1.04, rr) * .6 * rag);
    st += vec3(.9, .85, 1.) * smoothstep(.014, .004, abs(rr - eye)) * step(.001, gEyeR);
    if (rr < eye){
      float spk = smoothstep(0., .18, abs(sin(3.5 * (ang - gSpin))));
      float rq = rr / max(eye, 1e-3);
      vec3 core = mix(vec3(.13, .09, .26), vec3(.62, .54, .85), smoothstep(.3, 1., rq)) * (.8 + .4 * f);
      core += vec3(.25, .18, .08) * (1. - smoothstep(0., .5, rq));
      st = core * (gShot == 3. ? .72 + .28 * spk * smoothstep(.1, .5, rq) : 1.);
    }
    c = mix(c, st, gStorm);
  }
  float az = atan(rd.x, rd.z);
  float mh = .012 + .07 * ridged(vec2(az * 2.6 + 3., .7)) * smoothstep(1.6, .3, abs(az));
  if (el < mh){
    vec3 mcol = mix(vec3(.15, .15, .25), vec3(.05, .05, .1), clamp((mh - el) / .05, 0., 1.));
    mcol += gRimC * smoothstep(.006, 0., mh - el) * .4;
    c = mix(mcol, gFog, .3);
  }
  return c;
}

vec3 light(vec3 alb, vec3 n, vec3 rd, float sh, float br){
  float j = (br - .5) * .35;
  float ndl = dot(n, gL);
  float hf = smoothstep(-.06, .06, ndl + j) * sh;
  float full = smoothstep(.36, .46, ndl + j * 1.2) * sh;
  vec3 c = alb * (gAmb * (1.3 + .7 * n.y) + gLc * (.4 * hf + .6 * full));
  float fr = 1. - max(dot(n, -rd), 0.);
  float rim = smoothstep(.62, .72, fr + j * .5) * smoothstep(-.25, .25, dot(n, gRim));
  rim *= smoothstep(.85, .45, n.y * gGround);
  return c + gRimC * rim * (.35 + .65 * sh) * (.4 + alb);
}

vec3 shadeWorld(vec3 ro, vec3 rd, float t){
  vec3 p = ro + rd * t;
  vec3 n = nrmW(p, .002 * t + .002);
  mapW(p); float m = gMat;
  float br = brush(p, n);
  vec3 alb = vec3(.2); vec3 emit = vec3(0.);
  if (m == 5.){
    vec2 wq = p.xz * vec2(1.6, .35) + vec2(0., -gT2 * 1.2);
    vec3 wn = normalize(vec3((noise(wq) - .5) * .22, 1., (noise(wq * 1.7 + 4.) - .5) * .22));
    vec3 rr = reflect(rd, wn);
    vec3 c = skyCol(rr) * .32 + vec3(0., .004, .012);
    float gl = pow(max(dot(rr, gStorm > .5 ? gL : gMoon), 0.), 160.) * step(.55, noise(p.xz * vec2(5., 1.4) + vec2(0., gT2 * 2.)));
    return (c + gLc * gl * 3.) * (gShot == 5. ? .45 : 1.);
  }
  if (m == 1.){
    float bank = smoothstep(1.2, 2.6, abs(p.x - streamX(p.z)));
    alb = mix(vec3(.065, .09, .07), vec3(.15, .18, .13), br);
    alb = mix(vec3(.11, .09, .07), alb, bank);
    float wave = sin(p.z * .55 - gT2 * 6. + noise(p.xz * .3) * 4.);
    alb += vec3(.06, .07, .1) * smoothstep(.55, 1., wave) * smoothstep(.3, .7, br) * bank;
  } else if (m == 2.){
    float w, idx; vec3 q = houseLocal(p, w, idx);
    float d0 = w * .7, h = w * .8 + (w > 2. ? .6 : 0.);
    bool front = abs(q.z) > d0 - .06;
    vec2 fc = front ? q.xy : q.zy;
    float hw = front ? w : d0;
    float beam = min(abs(fc.y - h * .52), abs(fc.y - h + .08));
    beam = min(beam, min(abs(abs(fc.x) - hw + .07), abs(abs(fc.x) - hw * .33)));
    float tim = smoothstep(.075, .05, beam + .025 * br);
    alb = mix(vec3(.5, .47, .43) * (.75 + .35 * br), vec3(.1, .07, .05), tim);
    alb *= .6 + .4 * smoothstep(-.2, .7, q.y);
    if (front){
      float wy = w > 2. ? (fc.y < h * .52 ? h * .27 : h * .76) : h * .34;
      vec2 wq = vec2(abs(fc.x) - hw * .64, fc.y - wy);
      float win = max(abs(wq.x) - .2, abs(wq.y) - .24);
      float lit = step(.3, h21(vec2(idx * 3.7 + sign(fc.x) + sign(q.z) * 5., fc.y > h * .52 ? 2. : 1.)));
      if (win < .045) alb = vec3(.08, .05, .035);
      if (win < 0.){
        float glass = smoothstep(.012, .03, min(abs(wq.x), abs(wq.y)));
        emit = vec3(1., .56, .22) * lit * glass * (1.5 + .35 * noise(vec2(gT2 * 5., idx)));
      }
      if (w > 2. && q.z < 0. && abs(fc.x) < .36 && fc.y < 1.1) emit = vec3(1., .5, .2) * 1.1 * (.8 + .2 * noise(vec2(gT2 * 4., 9.)));
    }
  } else if (m == 3.){
    float s = noise(vec2((p.x + p.z) * 16., p.y * 1.4)) * .6 + noise(vec2((p.x - p.z) * 5., p.y * 3.)) * .4;
    alb = vec3(.3, .24, .15) * (.5 + .7 * s) * (.75 + .3 * br);
  } else {
    vec2 cell = vec2((p.x + p.z * .7) * 2.2, p.y * 4.2);
    cell.x += floor(cell.y) * .5;
    float mort = smoothstep(0., .1, min(min(fract(cell.x), 1. - fract(cell.x)) * 2., min(fract(cell.y), 1. - fract(cell.y)) * 2.));
    alb = vec3(.3, .29, .31) * (.65 + .5 * h21(floor(cell))) * (.5 + .5 * mort) * (.8 + .3 * br);
    if (m == 6.) alb *= .8;
  }
  float sh = gShot == 1. ? 1. : shadowW(p + n * .03, gL);
  vec3 c = light(alb, n, rd, sh, br) + emit;
  // window light spilling on the ground and the bridge
  if (gShot < 4. && p.y < 1.5){
    float sp = 0.;
    for (int i = 0; i < 8; i++){ vec2 dq = p.xz - HS[i].xy; sp += exp(-dot(dq, dq) / (HS[i].w * HS[i].w * 2.2)); }
    c += alb * vec3(1., .55, .22) * sp * .5 * (1. - smoothstep(.2, 1.5, p.y));
  }
  return c;
}

float shadowE(vec3 p, vec3 l, float tmax){
  float t = .03, m;
  for (int i = 0; i < 14; i++){
    float d = mapE(p + l * t, m);
    if (d < .002) return 0.;
    t += max(d, .03);
    if (t > tmax) break;
  }
  return 1.;
}
vec3 shadeE(vec3 ro, vec3 rd, float t){
  vec3 p = ro + rd * t; float m;
  vec3 n = nrmE(p, .0012 + .0008 * t);
  mapE(p, m);
  float s = gS, w = gWt;
  float br = brush(p * 1.3, n);
  vec3 alb = vec3(.2), emit = vec3(0.);
  if (m == 7.){
    // bundled straw: clumps along the eave, fibres down the slope, the courses stepping up
    float bundle = noise(vec2(p.x * 7., s * 1.4 + 2.));
    float fib = noise(vec2(p.x * 38., s * .9)) * .55 + noise(vec2(p.x * 110., s * 1.6)) * .45;
    alb = vec3(.22, .19, .14) * (.55 + .5 * bundle) * (.35 + .85 * smoothstep(.3, .7, fib));
    float butt = 1. - smoothstep(.12, .3, s);
    float ends = step(.42, noise(vec2(p.x * 80., w * 80.))) * (.6 + .6 * noise(vec2(p.x * 6., w * 9.)));
    alb = mix(alb, vec3(.27, .22, .15) * (.25 + .95 * ends) * (.55 + .55 * bundle), butt);
    alb *= .65 + .4 * smoothstep(0., .25, fract(s * 1.4 + .2));
  } else if (m == 8.){
    alb = vec3(.1, .07, .045) * (.6 + .6 * br);
  } else if (m == 9.){
    float side = p.z > 0. ? 1. : -1.;
    float beam = min(abs(fract(p.x * .42 + .3) - .5) * 2.4, abs(p.y - (side > 0. ? 1.05 : .55)) * 1.1);
    beam = min(beam, abs(p.y - (side > 0. ? 2.35 : 1.95)) * 1.4);
    alb = mix(vec3(.4, .37, .34) * (.7 + .4 * br), vec3(.08, .055, .04), smoothstep(.11, .08, beam + .03 * br));
    vec2 wq = side > 0. ? vec2(p.x - 2.9, p.y - 1.75) : vec2(p.x - 3.95, p.y - 1.3);
    float win = max(abs(wq.x) - .34, abs(wq.y) - .3);
    if (win < .05) alb = vec3(.07, .05, .03);
    if (win < 0.){
      float glass = smoothstep(.015, .035, min(abs(wq.x), abs(wq.y)));
      emit = vec3(1., .55, .2) * glass * (1.4 + .4 * noise(vec2(gT2 * 4., side)));
    }
  } else if (m == 12.){
    vec2 cell = vec2(p.x * 3.2 + p.z * 3.2, p.y * 5.);
    cell.x += floor(cell.y) * .5;
    float mort = smoothstep(0., .12, min(min(fract(cell.x), 1. - fract(cell.x)), min(fract(cell.y), 1. - fract(cell.y))) * 2.);
    alb = vec3(.26, .25, .27) * (.6 + .5 * h21(floor(cell))) * (.45 + .55 * mort);
  } else {
    vec3 dl = p - gLan;
    float pane = step(min(abs(dl.x), abs(dl.z)), .058) * step(abs(dl.y), .08);
    alb = vec3(.05, .04, .035);
    emit = vec3(1., .66, .3) * 3. * pane * (.85 + .15 * noise(vec2(gT2 * 9., 2.)));
  }
  vec3 c = light(alb, n, rd, 1., br);
  // the lantern: warm, falling off fast, hard shadows from the rafters and the bracket
  vec3 L = gLan - p; float dl = length(L); L /= max(dl, 1e-3);
  float ndl = dot(n, L);
  if (ndl > 0. && m != 13. && dl < 4.){
    float lsh = shadowE(p + n * .02, L, dl - .16);
    c += alb * vec3(1., .56, .24) * 3.2 * smoothstep(0., .12, ndl) * lsh / (1. + dl * dl * 1.4);
  }
  // bounce from the lit lane and the windows below: warm in everything that faces down
  c += alb * vec3(.55, .26, .1) * smoothstep(-.1, .8, -n.y) * .5;
  return c + emit;
}
// a chimney's smoke: ray to plume-axis closest approach, billowing on twos
vec4 smoke(vec3 ro, vec3 rd, float tS, vec3 C, vec3 D, float len, float seed){
  vec3 w0 = ro - C; float b = dot(rd, D), dd = dot(rd, w0), e = dot(D, w0);
  float den = 1. - b * b;
  if (den < 1e-4) return vec4(0.);
  float sa = clamp((e - b * dd) / den, 0., len);
  vec3 cp = C + D * sa;
  float t = dot(cp - ro, rd);
  if (t < .2 || t > tS) return vec4(0.);
  float dist = length(ro + rd * t - cp), r = .12 + .2 * sa;
  float x = dist / r;
  if (x > 1.6) return vec4(0.);
  float bil = noise(vec2(sa * 2.2 - gT2 * 1.6, x * 1.3 + seed)) * .65 + noise(vec2(sa * 5. - gT2 * 3., seed * 3.)) * .35;
  float a = smoothstep(1.4, .5, x + .6 * (bil - .5)) * smoothstep(.0, .35, sa) * (1. - smoothstep(len * .4, len, sa));
  a *= smoothstep(.25, .5, bil) * .85;
  vec3 c = mix(vec3(.07, .07, .11), vec3(.36, .36, .48), smoothstep(.3, .9, bil)) * (1. + gStorm * vec3(.2, 0., .5));
  return vec4(c * a, a);
}

vec4 grassCards(vec3 ro, vec3 rd, float tMax, out float tg){
  vec4 acc = vec4(0.); tg = 1e5;
  if (rd.z < .05) return acc;
  float base = floor(ro.z / .5);
  for (int i = 0; i < 8; i++){
    float zc = (base + 2. + float(i)) * .5;
    float t = (zc - ro.z) / rd.z;
    if (t > tMax) break;
    vec3 p = ro + rd * t;
    float y = p.y - terrH(vec2(p.x, zc));
    if (y < 0. || y > 1.) continue;
    if (abs(p.x - streamX(zc)) < 1.8) continue;
    for (int k = 0; k < 2; k++){
      float cx = p.x * 11. + float(k) * .5;
      float id = floor(cx), fx = fract(cx) - .5;
      float rnd = h21(vec2(id, zc * 3.1 + float(k)));
      if (rnd < .35) continue;
      float hb = .1 + .36 * rnd * rnd, yy = y / hb;
      if (yy > 1.) continue;
      float bend = (.5 + .5 * rnd) * yy * yy * (1. + .4 * sin(gT2 * 4. + id * .9 + zc)) * (rnd > .6 ? 1. : -.6);
      float wd = .16 * (1. - yy * yy) + .015;
      float dx = fx - (rnd - .5) * .4 - bend;
      if (abs(dx) < wd){
        float a = smoothstep(.6, 1.4, t) * (1. - acc.a);
        float edge = smoothstep(wd * .3, wd, abs(dx));
        vec3 c = vec3(.014, .02, .022) + gRimC * (.85 * edge * smoothstep(.25, 1., yy) + .06);
        acc.rgb += c * a; acc.a += a;
        tg = min(tg, t);
        break;
      }
    }
    if (acc.a > .97) break;
  }
  return acc;
}

vec3 scene(vec2 p){
  float T = uT;
  gT2 = floor(T * 12.) / 12.;
  gMoon = normalize(vec3(.06, .2, 1.));
  gStorm = 0.; gEyeR = 0.; gE = vec3(0., 1., 0.); gWR = 0.; gSpin = -gT2 * .09;
  gWc = vec3(0.); gFog = vec3(.09, .1, .17); gFogD = .012;
  gL = gMoon; gLc = vec3(.5, .56, .8); gAmb = vec3(.035, .04, .075); gRim = gMoon; gRimC = vec3(.6, .62, .85);
  vec3 ro, ta; float f = 1.55; vec2 off = vec2(0.); bool aim = false;
  if (T < 5.5){
    gShot = 1.;
    float s = T / 5.5;
    float z = -64. + 42. * (s - .12 * s * s) / .88;
    ro = vec3(streamX(z) - 2.9, 0., z);
    ro.y = terrH(ro.xz) + .5 + .05 * sin(T * 1.7);
    ta = ro + vec3(.04 * sin(T * .5), .04, 1.);
  } else if (T < 10.2){
    gShot = 2.;
    float s = (T - 5.5) / 4.7, e = smoothstep(0., 1., s);
    ro = vec3(-5.8 + 2.4 * e, 0., -10.5 + 1.6 * e);
    ro.y = terrH(ro.xz) + 1.;
    ta = vec3(7., 1.9, 6.);
    gStorm = .3 * s; gE = normalize(vec3(.4, 1., .5));
    gFogD = .02; gL = normalize(vec3(.75, .5, -.25)); gLc = vec3(.42, .48, .72); gAmb = vec3(.04, .045, .09);
  } else if (T < 14.2){
    gShot = 3.;
    float e = smoothstep(10.2, 14.2, T);
    ro = vec3(.3 * e, .25 * e, .15);
    float pitch = mix(.72, 1.02, e);
    ta = ro + vec3(cos(pitch), sin(pitch), .1);
    float sw = .2 * sin(gT2 * 2.4) + .07 * sin(gT2 * 5.7) + .25 * smoothstep(10.9, 11.3, gT2) * exp(-max(gT2 - 11., 0.) * 1.5) * sin((gT2 - 11.) * 9.);
    gLan = vec3(2.2, 1.4, -1.33) + vec3(sin(sw), -cos(sw), 0.) * .36;
    f = 1.;
    gE = normalize(vec3(.5, 1., .08));
    gStorm = .55 + .45 * smoothstep(10.4, 11.2, T);
    gEyeR = mix(.015, .19, smoothstep(10.95, 13.8, T)) * step(10.95, T);
    float fl = step(10.95, T) * (1. - smoothstep(11., 11.6, T));
    gL = gE; gLc = vec3(.75, .66, 1.) * (.45 + .6 * smoothstep(10.9, 11.4, T) + 1.5 * fl);
    gAmb = vec3(.04, .03, .075); gRim = gE; gRimC = vec3(.75, .6, 1.) * (.6 + fl);
    gFog = vec3(.12, .09, .2); gFogD = .015;
  } else if (T < 20.){
    gShot = 4.;
    float s = (T - 14.2) / 5.8, e = smoothstep(0., 1., s) * .7 + .3 * s;
    gWc = vec3(0., 40., 160.); gWR = 24.;
    float ang = mix(-.55, -.3, e), D = mix(94., 70., e);
    ro = gWc + vec3(sin(ang) * D, -.26 * D, -cos(ang) * D);
    aim = true; off = vec2(.2, .02);
    gWz = normalize(vec3(-.2, -.15, -1.));
    gStorm = 1.; gEyeR = .37;
    gL = normalize(vec3(-.6, .55, -.45)); gLc = vec3(.95, .82, .62) * 1.1;
    gAmb = vec3(.05, .04, .085); gRimC = vec3(.8, .65, 1.) * 1.3;
    gFog = vec3(.1, .07, .17); gFogD = .0;
  } else {
    gShot = 5.;
    float s = (T - 20.) / 4.;
    gWc = vec3(0., 30., 112.); gWR = 26.;
    ro = vec3(12. - 1.5 * s, 0., -50. + 4. * s);
    ro.y = terrH(ro.xz) + .75;
    aim = true; off = vec2(0., .12);
    gWz = normalize(vec3(.1, -.15, -1.));
    gStorm = 1.; gEyeR = .27;
    gL = normalize(gWc - vec3(0., 0., 10.)); gLc = vec3(.8, .72, 1.) * 1.1;
    gAmb = vec3(.035, .03, .065); gRim = gL; gRimC = vec3(.85, .7, 1.);
    gFog = vec3(.07, .055, .13); gFogD = .006;
  }
  vec3 cw, cu, cv;
  if (aim){
    vec3 d = normalize(gWc - ro);
    vec3 u0 = normalize(cross(vec3(0., 1., 0.), d)), v0 = cross(d, u0);
    cw = normalize(f * d - off.x * u0 - off.y * v0);
    gE = d;
  } else cw = normalize(ta - ro);
  cu = normalize(cross(vec3(0., 1., 0.), cw)); cv = cross(cw, cu);
  if (gWR > 0.){ gWx = normalize(cross(vec3(0., 1., 0.), gWz)); gWy = cross(gWz, gWx); }
  if (gShot == 4.){ gRim = -gE; gL = normalize(-.75 * gWx + .62 * gWy + .3 * gWz); }
  vec3 rd = normalize(p.x * cu + p.y * cv + f * cw);

  float tW = gShot == 4. ? 1e5 : (gShot == 3. ? marchE(ro, rd) : marchW(ro, rd, 150.));
  float tWh = gWR > 0. ? marchWh(ro, rd) : 1e5;
  vec3 col; float tS; gGround = 0.;
  float spokeK = -1.;
  if (tWh < tW){
    vec3 hp = ro + rd * tWh;
    vec3 n = nrmWh(hp);
    vec3 q = wLocal(hp);
    float m; mapWh(hp, m);
    float r = length(q.xy), a = atan(q.y, q.x) - gSpin;
    float br = brush(q * 9., n);
    vec3 alb; vec3 emit = vec3(0.);
    // worn edges (the inside sample comes close to the surface on a convex edge) and patina in the recesses
    float ew = .01 * gWR, mm;
    float wear = smoothstep(.25, .7, 1. + mapWh(hp - n * ew, mm) / ew);
    float ao = clamp(mapWh(hp + n * .04 * gWR, mm) / (.04 * gWR), 0., 1.);
    mapWh(hp, m);
    if (m == 14.){
      alb = vec3(.05); emit = vec3(1., .62, .2) * 2.2;
    } else if (m == 11.){
      // carved scales: overlapping plates laid toward the tail, the belly in bands
      vec2 sv = vec2(gSv.x * 96., gSv.y / TAU * 7.);
      sv.x += floor(sv.y) * .5;
      vec2 fv = fract(sv) - .5;
      float sc = length(fv * vec2(1., 1.25) + vec2(.12, 0.));
      float plate = smoothstep(.52, .4, sc);
      vec3 tw = normalize(gWx * -sin(atan(q.y, q.x)) + gWy * cos(atan(q.y, q.x)));
      n = normalize(n + tw * fv.x * .7 * plate);
      alb = mix(vec3(.04, .055, .05), vec3(.3, .21, .11) * (.75 + .5 * (fv.x + .5)), plate);
      float belly = smoothstep(.6, .9, -cos(gSv.y));
      alb = mix(alb, vec3(.36, .27, .15) * (.6 + .4 * smoothstep(.1, .3, abs(fract(gSv.x * 160.) - .5))), belly);
      wear = max(wear, plate * smoothstep(-.1, .3, fv.x) * .5);
    } else {
      alb = vec3(.3, .205, .105) * (.8 + .3 * br);
      float sa = TAU / 7.;
      float k = floor(a / sa + .5);
      if (r > .2 && r < .97) spokeK = mod(k, 7.);
      float az = abs(q.z), al = a - k * sa;
      vec2 sp = vec2(cos(al), sin(al)) * r;
      // incised runes round the channel of the rim, a line down each spoke, rays on the hub
      if (abs(r - 1.) < .034 && az > .045){
        float cx = a * 56. / TAU, ci = floor(cx);
        vec2 g = vec2(fract(cx) - .5, (r - 1.) / .034);
        float h = h21(vec2(ci, 3.));
        float st = abs(g.x - .2 * (h - .5));
        st = min(st, h > .3 ? abs(g.x - g.y * .35 * sign(h - .65)) : 1.);
        st = min(st, h < .7 ? abs(g.y - (h - .5)) * .7 + max(abs(g.x) - .3, 0.) : 1.);
        alb = mix(vec3(.16, .11, .06), vec3(.03, .025, .02), smoothstep(.12, .06, st) * step(abs(g.y), .8));
      }
      if (r > .27 && r < .94 && abs(sp.x - .5) > .03 && az > .025) alb *= .35 + .65 * smoothstep(.003, .007, abs(sp.y));
      if (r < .2 && az > .06) alb *= .45 + .55 * smoothstep(.0, .012, abs(sin(a * 7. + 1.57)) * r);
      alb = mix(vec3(.04, .07, .065), alb, smoothstep(.15, .7, ao));
    }
    alb = mix(alb, vec3(.6, .44, .24), wear * .7);
    col = light(alb, n, rd, 1., br) + emit;
    float spec = pow(max(dot(reflect(rd, n), gL), 0.), 20.);
    col += gLc * (.35 + .6 * wear) * smoothstep(.42, .5, spec + (br - .5) * .2);
    tS = tWh;
    gDepth = gShot == 4. ? tWh * .2 : 40.;
    gHero = 1.;   // the Wheel is the hero for the morph
  } else if (tW < 1e4){
    gGround = gShot == 3. ? 0. : 1.; col = gShot == 3. ? shadeE(ro, rd, tW) : shadeWorld(ro, rd, tW);
    tS = tW; gDepth = tW;
  } else {
    col = skyCol(rd); tS = 1e5;
  }
  if (gWR > 0.){
    vec4 th = threads(ro, rd, min(tWh, tW), spokeK, 1.5 / (uRes.y * f)) * (gShot == 4. ? 1. : .75);
    col = col * (1. - th.a) + th.rgb;
  }

  // chimney smoke, on twos, leaning with the wind (in the tear, into the eye)
  if (gShot == 3.){
    vec4 sm = smoke(ro, rd, tS, vec3(4.2, 6.25, 3.75), normalize(vec3(.45, 1., -.4)), 7., 1.);
    col = col * (1. - sm.a) + sm.rgb;
  } else if (gShot < 3.){
    for (int i = 0; i < 5; i++){
      vec4 H = HS[i];
      float w = H.w, ry = w * .8 + (w > 2. ? .6 : 0.) + (w * .7 + .5) * 1.05;
      vec2 cxz = H.xy + rot(-H.z) * vec2(w * .55, -.2);
      vec4 sm = smoke(ro, rd, tS, vec3(cxz.x, ry + .72, cxz.y), normalize(vec3(.9, 1., .25)), 4. + 2. * w, float(i) * 1.7);
      col = col * (1. - sm.a) + sm.rgb;
    }
  }
  // atmosphere: fog planes, glow around the key, shafts
  float ft = min(tS, 160.) * (tWh < tW ? .3 : 1.);
  float fa = tS < 1e4 ? 1. - exp(-ft * gFogD) : 0.;
  float sd = max(dot(rd, gL), 0.);
  col = mix(col, gFog + gLc * pow(sd, 12.) * .2, fa);
  if (gShot == 5.){
    vec3 A = normalize(cross(gL, vec3(1., 0., 0.))), B = cross(gL, A);
    float ang = atan(dot(rd, A), dot(rd, B));
    float rays = smoothstep(.45, .9, noise(vec2(ang * 26., gT2 * .4)));
    col += gLc * rays * pow(sd, 6.) * min(ft, 70.) / 70. * .12;
  }
  if (gShot == 1. || gShot == 2. || gShot == 5.){
    float tg; vec4 gc = grassCards(ro, rd, min(tS, 9.), tg);
    col = col * (1. - gc.a) + gc.rgb;
    if (gc.a > .5 && tg < 1.1) gDepth = tg;   // only the nearest, widest blades take ink
  }
  return col;
}
`;
