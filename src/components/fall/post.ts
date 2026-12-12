import * as THREE from 'three';

// One full-screen pass: print misregistration, halftone shadows, Ben-Day highlights,
// paper grain on twos, vignette, and impact-frame modes.
export function makePost() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: null },
      res: { value: new THREE.Vector2(1, 1) },
      dpr: { value: 1 },
      time: { value: 0 },
      misreg: { value: 0.3 },
      focus: { value: new THREE.Vector2(0.5, 0.5) },
      impact: { value: 0 },
      dotScale: { value: 1 },
      dotAmt: { value: 1 },
      transparent: { value: 0 },
      tMask: { value: null },
      bgFade: { value: 0 },
      zoom: { value: 0 },
      inkRing: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D tScene;
      uniform vec2 res; uniform float dpr; uniform float time; uniform float misreg;
      uniform vec2 focus; uniform float impact; uniform float dotScale; uniform float dotAmt; uniform float transparent; uniform sampler2D tMask; uniform float bgFade; uniform float zoom; uniform float inkRing;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
      vec3 S(vec2 uv){ vec3 c = max(texture2D(tScene, uv).rgb, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - .055, step(vec3(.0031308), c)); }
      float dots(vec2 px, float ang, float pitch, float cover){
        float c = cos(ang), s = sin(ang);
        vec2 p = mat2(c, -s, s, c) * px / pitch;
        vec2 f = fract(p) - 0.5;
        float r = sqrt(clamp(cover, 0.0, 1.0)) * 0.62;
        float aa = 1.2 / pitch;
        return 1.0 - smoothstep(r - aa, r + aa, length(f));
      }
      void main(){
        vec2 d = vUv - focus;
        // Registration error is measured in CSS pixels, never percent of the frame.
        // The old radial UV shift split every small scale into a rainbow at desktop sizes.
        vec2 off = (d * 1.6 + vec2(0.75, -0.25)) * min(misreg, 2.5) * dpr / res;
        vec3 col;
        col.r = S(vUv + off).r;
        col.g = S(vUv).g;
        col.b = S(vUv - off * 1.2).b;
        // misregistered ink fringe: pull a cyan/magenta ghost from the offset plates
        vec3 a = S(vUv + off * 2.0);
        vec3 b = S(vUv - off * 2.0);
        float La = luma(a), Lb = luma(b), L0 = luma(col);
        col += vec3(0.0, 0.55, 0.65) * clamp(L0 - La, 0.0, 1.0) * misreg * 0.9;
        col += vec3(0.75, 0.0, 0.4) * clamp(L0 - Lb, 0.0, 1.0) * misreg * 0.9;
        // Two separated ink exposures instead of photographic motion blur. The performer
        // remains sharp; only the outgoing silhouette gets a briefly displaced accent.
        if (zoom > 0.001 && transparent < 0.5) {
          vec2 smear = d * min(zoom, 1.0) * 0.025;
          float ghost = max(0.0, luma(S(vUv - smear)) - L0);
          col = mix(col, vec3(0.84, 0.35, 0.46), ghost * zoom * 0.3);
        }

        vec2 px = gl_FragCoord.xy / dpr;
        float L = luma(col);
        // shadow halftone (ink dots grow as it darkens)
        float sh = 1.0 - smoothstep(0.14, 0.58, L);
        float dk = dots(px, 0.785, 5.5 * dotScale, sh * 0.55);
        // Keep the deepest ink solid. A second black screen there only makes the face noisy.
        float screenBand = smoothstep(0.08, 0.2, L) * (1.0 - smoothstep(0.5, 0.68, L));
        col = mix(col, col * 0.6 + vec3(0.015, 0.0, 0.025), dk * screenBand * 0.52 * dotAmt);
        // second screen in midtones, magenta, rotated
        float mid = smoothstep(0.15, 0.45, L) * (1.0 - smoothstep(0.5, 0.85, L));
        float dm = dots(px + 2.0, 0.26, 5.0 * dotScale, mid * 0.35);
        col = mix(col, col * vec3(1.02, 0.91, 0.98), dm * 0.28 * dotAmt);
        // highlight Ben-Day (yellow/cyan sprinkle)
        float hi = smoothstep(0.7, 1.0, L);
        float dh = dots(px + 4.0, -0.4, 4.2 * dotScale, hi * 0.18);
        col = mix(col, col * vec3(1.0, 1.0, 0.88), dh * 0.18 * dotAmt);

        // Paper is stationary. Performance changes drawings, not every grain of the image.
        float g = hash(floor(px)) - 0.5;
        col += g * 0.013;
        float v = 1.0 - smoothstep(0.35, 1.05, length((vUv - 0.5) * vec2(res.x / res.y, 1.0) * 0.72));
        col *= mix(0.86, 1.0, v);

        // impact frames: 1 = inverted B/W, 2 = red/black, 3 = white flash
        if (impact > 0.5 && impact < 1.5) {
          float k = step(0.42, L);
          col = vec3(1.0 - k);
        } else if (impact > 1.5 && impact < 2.5) {
          float k = step(0.35, L);
          col = mix(vec3(0.02, 0.0, 0.03), vec3(1.0, 0.12, 0.3), k);
        } else if (impact > 2.5) {
          col = mix(col, vec3(1.0, 0.98, 0.9), 0.85);
        }
        if (transparent > 0.5) {
          // figure-only pass over the painted plate: keep the colour-offset fringe, drop the empty air
          float a0 = texture2D(tScene, vUv).a;
          float af = max(texture2D(tScene, vUv + off).a, texture2D(tScene, vUv - off * 1.2).a);
          float al = clamp(max(a0, af * 0.7), 0.0, 1.0);
          if (inkRing > 0.0) {
            // an inked contour round the whole figure, so he holds his shape at a distance
            float ring = 0.0;
            for (int i = 0; i < 8; i++) { float an = float(i) * 0.7854; ring = max(ring, texture2D(tScene, vUv + vec2(cos(an), sin(an)) * inkRing / res).a); }
            float ink = clamp(ring - a0, 0.0, 1.0);
            col = mix(col, vec3(0.059, 0.067, 0.114), ink);
            al = max(al, ink);
          }
          gl_FragColor = vec4(col * al, al);
        } else if (bgFade > 0.001) {
          // the world fades out around him (or back in at the landing) while he stays drawn
          float m0 = texture2D(tMask, vUv).a;
          float mf = max(texture2D(tMask, vUv + off).a, texture2D(tMask, vUv - off * 1.2).a);
          float al = mix(1.0, clamp(max(m0, mf * 0.7), 0.0, 1.0), bgFade);
          gl_FragColor = vec4(col * al, al);
        } else gl_FragColor = vec4(col, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return { mat, scene, cam };
}
