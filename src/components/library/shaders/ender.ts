// Painted scene: ender. Defines vec3 scene(vec2 p) on top of PRELUDE in ../gl.ts.
// The Battle School battle room, raymarched: a zero-g cube whose walls are relief panels
// with glowing grid seams, bevelled "stars", soldiers in flash suits, and the enemy gate as
// an emissive portal spilling volumetric light. The camera rolls 180 degrees (8.5-12.5 s)
// so the gate is down, then falls toward it and through into light (13.5-20.5 s).
export const shader = /* glsl */ `
const vec3 EG_G = vec3(0., .25, 1.);     // enemy gate centre (far wall z = 1)
const float EG_GH = .13;                 // gate half size
const vec3 EG_C0 = vec3(.12, -.18, -.75);
const float EG_F = .85;

const vec4 EG_ST[7] = vec4[7](
  vec4(-.56, .38, .3, .15),
  vec4(.6, -.32, .2, .13),
  vec4(.48, .5, .68, .1),
  vec4(-.52, -.46, .58, .13),
  vec4(.26, .04, -.02, .065),
  vec4(-.34, .05, .78, .08),
  vec4(.74, .16, -.3, .11)
);

float egFall(){ float m = smoothstep(13.5, 21., uT); return mix(m, m * m, .55); }

float egCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float egRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
mat3 egRot(vec3 a){
  float cx = cos(a.x), sx = sin(a.x), cy = cos(a.y), sy = sin(a.y), cz = cos(a.z), sz = sin(a.z);
  mat3 X = mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx);
  mat3 Y = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy);
  mat3 Z = mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.);
  return Z * Y * X;
}

// soldier in a flash suit, zero-g pose, height 1, feet at origin
float egSoldier(vec3 p, float k){
  float sw = .5 + .5 * sin(uT * .7 + k * 3.);
  float d = egCap(p, vec3(0., .48, 0.), vec3(0., .72, .02), .11);
  d = smin(d, length(p - vec3(0., .89, .03)) - .085, .03);
  vec3 q = vec3(abs(p.x), p.yz);
  float sgn = p.x > 0. ? 1. : -1.;
  vec3 el = vec3(.3, .8 + .06 * sw * sgn, .06), ha = vec3(.44, .95 - .08 * sw * sgn, .0);
  d = smin(d, egCap(q, vec3(.12, .72, 0.), el, .045), .03);
  d = min(d, egCap(q, el, ha, .038));
  vec3 kn = vec3(.13, .24, .1 + .05 * sw * sgn), ft = vec3(.2, .02, -.02);
  d = smin(d, egCap(q, vec3(.06, .46, 0.), kn, .06), .03);
  d = min(d, egCap(q, kn, ft, .05));
  return d;
}

vec3 egSoldierPos(int i, out float H, out vec3 ang){
  float fi = float(i);
  if (i < 3) {
    vec3 P = i == 0 ? vec3(-.05, -.27, -.5) : (i == 1 ? vec3(.3, -.05, -.3) : vec3(.42, -.24, -.12));
    P.y += .02 * sin(uT * .3 + fi);
    H = .07;
    ang = vec3(uT * (.2 + .07 * fi) + fi, uT * .13 + fi * 2., uT * (.11 + .05 * fi) + fi * 4.);
    return P;
  }
  float k = fi - 3.;
  vec3 off = vec3(mod(k, 3.) - 1., floor(k / 3.) - 1., 0.) * vec3(.085, .075, 0.) + vec3(sin(k * 3.7), cos(k * 2.9), 0.) * .012;
  vec3 P = vec3(.02, .06, .38) + off + vec3(0., 0., .03 * sin(k * 2.3));
  P = mix(P, EG_G - vec3(0., 0., .12) + off * .6, smoothstep(2., 24., uT) * .55);
  H = .05;
  ang = vec3(-1.3 + .2 * sin(uT * .3 + k), .3 * sin(k), .2 * sin(uT * .2 + k * 2.));
  return P;
}

// wall relief: panels separated by recessed glowing seams
float egWallUV(vec3 p, out vec2 uv, out vec3 n){
  vec3 a = abs(p);
  if (a.z >= a.x && a.z >= a.y) { uv = p.xy; n = vec3(0., 0., -sign(p.z)); return 1. - a.z; }
  if (a.x >= a.y) { uv = p.zy; n = vec3(-sign(p.x), 0., 0.); return 1. - a.x; }
  uv = p.xz; n = vec3(0., -sign(p.y), 0.); return 1. - a.y;
}
float egSeam(vec2 uv){ vec2 g = abs(fract(uv / .125 + .5) - .5) * .125; return min(g.x, g.y); }

float egMap(vec3 p, out float mat){
  vec2 uv; vec3 n;
  egWallUV(p, uv, n);
  float sm = egSeam(uv);
  float hole = EG_GH - max(abs(p.x - EG_G.x), abs(p.y - EG_G.y));
  float dw = min(min(1. - abs(p.x), 1. - abs(p.y)), min(1. + p.z, max(1. - p.z, hole)));
  dw += .006 * (1. - smoothstep(.002, .007, sm));         // recessed glowing seams
  mat = 0.;
  float d = dw;
  for (int i = 0; i < 7; i++) {
    vec4 s = EG_ST[i];
    float ds = egRBox(p - s.xyz, vec3(s.w), s.w * .14);
    if (ds < d) { d = ds; mat = 1.; }
  }
  for (int i = 0; i < 12; i++) {
    float H; vec3 ang;
    vec3 P = egSoldierPos(i, H, ang);
    vec3 q = p - P;
    float bs = length(q) - H * .75;
    if (bs > d) continue;
    q = egRot(ang) * q / H + vec3(0., .5, 0.);
    float dsl = egSoldier(q, float(i)) * H;
    if (dsl < d) { d = dsl; mat = 2.; }
  }
  return d;
}
float egMapS(vec3 p){ float m; return egMap(p, m); }

vec3 egNormal(vec3 p){
  vec2 e = vec2(.0015, -.0015);
  return normalize(e.xyy * egMapS(p + e.xyy) + e.yyx * egMapS(p + e.yyx) + e.yxy * egMapS(p + e.yxy) + e.xxx * egMapS(p + e.xxx));
}

float egShadow(vec3 ro, vec3 rd, float tmax){
  float res = 1., t = .02;
  for (int i = 0; i < 28; i++) {
    float h = egMapS(ro + rd * t);
    res = min(res, 9. * h / t);
    t += clamp(h, .01, .15);
    if (res < .01 || t > tmax) break;
  }
  return clamp(res, 0., 1.);
}

float egAO(vec3 p, vec3 n){
  float o = 0., w = 1.;
  for (int i = 1; i <= 5; i++) {
    float h = .025 * float(i);
    o += (h - egMapS(p + n * h)) * w; w *= .7;
  }
  return clamp(1. - o * 6., 0., 1.);
}

// analytic visibility of the gate from a point (stars only), for the light shafts
float egVis(vec3 p){
  vec3 d = EG_G - p; float L = length(d); d /= L;
  vec3 inv = 1. / d;
  float v = 1.;
  for (int i = 0; i < 7; i++) {
    vec4 s = EG_ST[i];
    vec3 t0 = (s.xyz - s.w - p) * inv, t1 = (s.xyz + s.w - p) * inv;
    vec3 tn = min(t0, t1), tf = max(t0, t1);
    float a = max(max(tn.x, tn.y), tn.z), b = min(min(tf.x, tf.y), tf.z);
    if (a < b && b > 0. && a < L) v = 0.;
  }
  return v;
}

vec3 egLight(vec2 p){
  float n = fbm3(p * 3. + uT * .1);
  float r = length(p);
  float rays = fbm3(vec2(atan(p.y, p.x) * 4., uT * .2));
  return mix(vec3(2.7, 2.6, 2.95), vec3(1.9, 1.65, 2.5), smoothstep(0., .8, r)) * (.85 + .2 * n + .15 * rays);
}

vec3 scene(vec2 p){
  float th = PI * smoothstep(8.5, 12.5, uT);
  vec2 pr = rot(th) * p;
  pr += vec2(sin(uT * .23), cos(uT * .19)) * .006;

  float fall = egFall();
  vec3 ro = mix(EG_C0, EG_G + vec3(0., 0., .16), fall);
  float aim = smoothstep(13.3, 19.6, uT);
  vec3 fwd = normalize(mix(normalize(vec3(-.05, -.08, 1.)), normalize(EG_G - EG_C0), aim));
  vec3 rgt = normalize(cross(vec3(0., 1., 0.), fwd));
  vec3 up = cross(fwd, rgt);
  vec3 rd = normalize(rgt * pr.x + up * pr.y + fwd * EG_F);

  vec3 light = egLight(p);
  float through = smoothstep(19.6, 20.8, uT);
  if (ro.z > 1.) { gDepth = 50.; return mix(light, light * 1.15, through); }

  // march
  float t = .01, mat = 0.;
  bool gate = false;
  for (int i = 0; i < 88; i++) {
    vec3 q = ro + rd * t;
    if (q.z > 1.015) { gate = true; break; }
    float d = egMap(q, mat);
    if (d < .0006 * (1. + t * 2.)) break;
    t += d * .85;
    if (t > 4.) break;
  }
  vec3 h = ro + rd * t;
  vec3 warm = vec3(1.1, 1., 1.3) * (.8 + 1.3 * fall);
  vec3 cyan = vec3(.3, .9, 1.08);
  vec3 lav = vec3(.5, .38, 1.1);
  vec3 haze = vec3(.018, .02, .045);
  vec3 col;
  if (gate) {
    col = light * (1. + fall);
    gDepth = 50.;
  } else {
    vec3 n = egNormal(h);
    vec3 Lv = EG_G - h; float Ld = length(Lv); Lv /= Ld;
    float sh = egShadow(h + n * .003, Lv, Ld - .02);
    float ao = egAO(h, n);
    float att = 4. / (1. + Ld * Ld * 1.5);
    float dif = max(dot(n, Lv), 0.);
    float fres = pow(1. - max(dot(n, -rd), 0.), 4.);
    if (mat < .5) {
      // wall panels: deep blue-black, painterly mottling, glowing seams
      vec2 uv; vec3 wn;
      egWallUV(h, uv, wn);
      float sm = egSeam(uv);
      float mott = fbm3(uv * 3.1 + wn.xy * 7. + wn.z * 3.);
      float big = smoothstep(.25, .75, fbm3(uv * .9 + wn.xz * 3. + 11.));
      vec3 alb = vec3(.03, .034, .07) * (.6 + .6 * mott) * (.7 + .5 * big);
      col = alb * warm * dif * sh * att * 2.2;
      col += alb * vec3(.5, .55, 1.) * ao * 1.1;
      float seam = 1. - smoothstep(.0015, .0045, sm);
      float fw = fwidth(uv.x) + fwidth(uv.y);
      float major = 1. - smoothstep(.003, .006 + fw, min(abs(fract(uv.x / .5 + .5) - .5), abs(fract(uv.y / .5 + .5) - .5)) * .5);
      float dgw = length(uv - (wn.z < -.5 ? EG_G.xy : vec2(9.)));
      vec3 gcol = mix(cyan, vec3(1.2, 1.1, 1.4), exp(-dgw / .3) * .7);
      col += (gcol * seam * .7 + mix(gcol, lav, .6) * major * seam * .9) * (.4 + .6 * big) * (.55 + .5 * mott);
      col += gcol * exp(-sm / .012) * .08;
      // the frame around the gate burns white
      float gd = max(abs(h.x - EG_G.x), abs(h.y - EG_G.y)) - EG_GH;
      if (wn.z < -.5) col += warm * (exp(-max(gd, 0.) / .015) * .6 + exp(-max(gd, 0.) / .15) * .25 + exp(-max(gd, 0.) / .5) * .06);
    } else if (mat < 1.5) {
      // stars: dark bevelled blocks with lit edges
      vec3 alb = vec3(.03, .035, .075);
      col = alb * warm * dif * sh * att * 3.;
      col += alb * vec3(.5, .55, 1.) * ao * (.7 + .3 * n.y);
      float bev = 1. - max(max(abs(n.x), abs(n.y)), abs(n.z));
      col += cyan * smoothstep(.03, .15, bev) * (.45 + .8 * dif * sh) * 1.2;
      col += warm * smoothstep(.04, .2, bev) * dif * sh * att * .8;
      col += lav * fres * .35;
      col *= .8 + .35 * fbm3(h.xy * 9. + h.z * 5.);
    } else {
      // flash suits: near-black with a cyan rim and warm backlight from the gate
      vec3 alb = vec3(.02, .022, .045);
      col = alb * warm * dif * sh * att * 2.;
      col += alb * vec3(.45, .4, .9) * ao;
      col += lav * fres * (1. - ao) * .3;
      col += cyan * fres * (.5 + .8 * (1. - dif)) * ao;
      col += warm * pow(max(dot(rd, Lv), 0.), 3.) * fres * 1.2;
    }
    col = mix(col, haze, 1. - exp(-t * .45));
    gDepth = t * dot(rd, fwd);
  }

  // volumetric light pouring from the gate, broken by the stars
  {
    float tEnd = gate ? t : min(t, 3.5);
    float acc = 0.;
    float dt = tEnd / 12.;
    float tt = dt * h21(p * 300. + uT);
    for (int i = 0; i < 12; i++) {
      vec3 q = ro + rd * tt;
      vec3 d = EG_G - q;
      float L = length(d);
      // light leaves the doorway as a widening cone
      float cone = smoothstep(.0, .1, d.z) * exp(-pow(length(d.xy) / (EG_GH + max(d.z, 0.) * .32), 2.) * 1.5);
      cone *= .5 + .9 * smoothstep(.35, .7, fbm3(vec2(atan(d.y, d.x) * 2.5, d.z * 1.5 - uT * .05)));
      acc += cone * egVis(q) / (1. + L * L * 3.);
      tt += dt;
    }
    float ph = .4 + .6 * pow(max(dot(rd, normalize(EG_G - ro)), 0.), 4.);
    col += warm * acc * dt * (.45 + .6 * fall) * ph;
    col += vec3(.35, .33, .7) * dt * 18. * .008;
  }

  col = mix(col, light, through * .95);
  return col;
}
`;
