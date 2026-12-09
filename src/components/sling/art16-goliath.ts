// Goliath in 16-bit pixels, posable: a monumental figure far off across the river at night, dull
// bronze in three or four tones with a cold rim of the city's light down his left edge, a Corinthian
// helm with a red horsehair crest, a corslet of small scallops, a kilt of leather strips, greaves,
// a round shield on his near arm and a spear in his far hand. Facing left, toward David.
//
//   drawGoliath16(g, x, y, scale, pose, haze?)   his feet at low-res (x, y) on context g
//   goliathBrow16(x, y, scale, pose)             where his brow is, for hit tests
//
// A pose is built once into a sprite (cached by a quantized key) and toppled at draw time.
import { clamp, lerp } from './core';
import { Grid, PAL16 } from './art16-pix';

export interface GoliathPose {
  lean?: number;        // radians, + leans his upper body toward David (left)
  spearArm?: number;    // 0 = spear upright, planted; 1 = levelled at David in a thrust
  shieldArm?: number;   // 0 = shield up covering his brow; 1 = lowered to his side
  helmUp?: number;      // 0 = helm closed; 1 = pushed up, the brow bare
  fall?: number;        // 0..1 the topple, backward about his heels (eased by the caller or here)
  hurt?: number;        // 0..1 a flash on the hit
}

type Ramp = [number, number, number, number];   // highlight, light, mid, dark
const BRONZE: Ramp = [31, 30, 24, 2], SKIN: Ramp = [30, 24, 2, 1], LEATHER: Ramp = [24, 2, 1, 0], IRON: Ramp = [42, 44, 2, 1], HAIR: Ramp = [27, 26, 25, 24];
const DIM = (r: Ramp): Ramp => [r[1], r[2], r[3], r[3]];
const LX = -0.62, LY = -0.78;
const tone = (r: Ramp, lit: number) => (lit > 0.55 ? r[0] : lit > 0.1 ? r[1] : lit > -0.45 ? r[2] : r[3]);

// sprite grid: units are scaled S px; feet at (FX, FY)
const S = 1.5, GW = 190, GH = 200, FX = 95, FY = 194;
const HIP: [number, number] = [0, -48];

/** The topple's angle for fall 0..1 (eased in and out). */
export const fallAngle = (fall: number) => { const u = clamp(fall); return (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2) * 1.45; };
/** The brow in sprite units for a pose (before scale and topple). */
function browUnits(pose: GoliathPose): [number, number] {
  const a = -(pose.lean ?? 0), up = clamp(pose.helmUp ?? 0);
  return rotAbout([-4.5, -90 + up * 0.5], HIP, a);
}
function rotAbout(p: [number, number], c: [number, number], a: number): [number, number] {
  const dx = p[0] - c[0], dy = p[1] - c[1], ca = Math.cos(a), sa = Math.sin(a);
  return [c[0] + dx * ca - dy * sa, c[1] + dx * sa + dy * ca];
}

/** Where his brow is, in low-res pixels, for a pose drawn with its feet at (x, y). */
export function goliathBrow16(x: number, y: number, scale: number, pose: GoliathPose): [number, number] {
  const [ux, uy] = browUnits(pose), a = Math.round(fallAngle(pose.fall ?? 0) / 0.06) * 0.06;
  const px = ux * S * scale, py = uy * S * scale, ca = Math.cos(a), sa = Math.sin(a);
  return [x + px * ca - py * sa, y + px * sa + py * ca];
}

const cache = new Map<string, HTMLCanvasElement>();
function sprite(pose: GoliathPose): HTMLCanvasElement {
  const q = (v: number | undefined, k: number) => Math.round((v ?? 0) / k) * k;
  const lean = q(pose.lean, 0.04), sp = clamp(q(pose.spearArm, 0.05)), shd = clamp(q(pose.shieldArm, 0.05)), up = clamp(q(pose.helmUp, 0.25));
  const key = `${lean},${sp},${shd},${up}`;
  let cv = cache.get(key);
  if (cv) return cv;
  const G = new Grid(GW, GH);
  // body space -> grid; the upper body turns about the hip with the lean
  const U = (u: number, v: number): [number, number] => { const [a, b] = v < -46 ? rotAbout([u, v], HIP, -lean) : [u, v]; return [FX + a * S, FY + b * S]; };
  const capsule = (a: [number, number], b: [number, number], rad: number, r: Ramp) => {
    const [ax, ay] = U(a[0], a[1]), [bx, by] = U(b[0], b[1]); rad *= S * 0.66;
    const x0 = Math.floor(Math.min(ax, bx) - rad), x1 = Math.ceil(Math.max(ax, bx) + rad), y0 = Math.floor(Math.min(ay, by) - rad), y1 = Math.ceil(Math.max(ay, by) + rad);
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = clamp(((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / L2), qx = ax + dx * u, qy = ay + dy * u;
      const nx = (x + 0.5 - qx) / rad, ny = (y + 0.5 - qy) / rad;
      if (nx * nx + ny * ny > 1) continue;
      G.set(x, y, tone(r, nx * LX + ny * LY + 0.15));
    }
  };
  const blob = (c: [number, number], rx: number, ry: number, r: Ramp, bias = 0.15, pat?: (x: number, y: number, col: number) => number) => {
    const [cx, cy] = U(c[0], c[1]); rx *= S * 0.66; ry *= S * 0.66;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1) continue;
      let col = tone(r, nx * LX + ny * LY + bias);
      if (pat) col = pat(x - cx, y - cy, col);
      G.set(x, y, col);
    }
  };
  // ── the spear, in his far (right) hand
  const shR: [number, number] = [13, -77];
  const armB = 0.3 - sp * 1.75;                               // the arm swings forward to level the spear
  const elR: [number, number] = [shR[0] + Math.sin(armB) * 12, shR[1] + Math.cos(armB) * 12];
  const handR: [number, number] = [elR[0] + Math.sin(armB - 0.5 + sp * 0.4) * 11, elR[1] + Math.cos(armB - 0.5 + sp * 0.4) * 11];
  const spA = sp * 1.45;                                      // the spear's tilt toward David
  const dir: [number, number] = [-Math.sin(spA), -Math.cos(spA)];
  const butt: [number, number] = [handR[0] - dir[0] * 48, handR[1] - dir[1] * 48], tip: [number, number] = [handR[0] + dir[0] * 74, handR[1] + dir[1] * 74];
  capsule(butt, tip, 1.3, [43, 31, 30, 30]);
  for (let i = 0; i < 12; i++) {               // the iron head
    const wd = (i < 8 ? i * 0.45 : (12 - i) * 0.9) * 0.66;
    const cx = tip[0] + dir[0] * (12 - i), cy = tip[1] + dir[1] * (12 - i);
    capsule([cx - dir[1] * wd, cy + dir[0] * wd], [cx + dir[1] * wd, cy - dir[0] * wd], 0.8, i < 6 ? IRON : DIM(IRON));
  }
  capsule(shR, elR, 4.2, DIM(SKIN)); capsule(elR, handR, 3.8, DIM(BRONZE)); blob(handR, 3.6, 3.6, DIM(SKIN));
  // ── far leg (in shadow), near leg (lit), greaves, sandals
  capsule([5, -45], [8, -24], 5, DIM(SKIN)); capsule([8, -24], [9.5, -4], 4.6, DIM(BRONZE));
  { const [a, b] = U(4.5, -1), [c] = U(14, -1); G.line(a, b, c, b, 1, 3); }
  capsule([-5, -45], [-8, -24], 5.4, SKIN); capsule([-8, -24], [-8, -4], 4.8, BRONZE);
  { const [a, b] = U(-14, -1), [c] = U(-3, -1); G.line(a, b, c, b, 1, 3); }
  // ── kilt of leather strips
  for (let i = 0; i < 9; i++) { const sx = -12 + i * 3; capsule([sx, -56], [sx + 0.3, -43 + (i % 2) * 2], 1.9, i % 2 ? DIM(LEATHER) : LEATHER); }
  // ── the corslet: rows of small scallops, each lit along its top
  {
    const top = -80, bot = -56;
    for (let v = top; v <= bot; v += 0.5) {
      const u0 = lerp(15.5, 10.5, (v - top) / (bot - top)) * 0.66;
      for (let u = -u0; u <= u0; u += 0.5) {
        const [x, y] = U(u + 0.6, v); const nx = u / u0;
        let c = tone(BRONZE, nx * LX * 1.2 + 0.2 - ((v - top) / (bot - top)) * 0.15);
        const yy = Math.round((v - top) * S), row = Math.floor(yy / 3), cy = ((yy % 3) + 3) % 3, cx = ((Math.round(x) + (row % 2) * 2) % 4 + 4) % 4;
        if (c !== BRONZE[3]) { if (cy === 2 && (cx === 1 || cx === 2)) c = BRONZE[3]; else if (cy === 1 && (cx === 0 || cx === 3)) c = BRONZE[3]; else if (cy === 0 && (cx === 1 || cx === 2) && c !== BRONZE[2]) c = BRONZE[0]; }
        G.set(x, y, c);
      }
    }
    const [a, b] = U(-11, -56), [c, d] = U(11, -56); G.line(a, b, c, d, 30, 2);
  }
  blob([-12, -77], 6.2 / 0.66 * 0.62, 5 / 0.66 * 0.62, BRONZE, 0.3); blob([13, -77], 6 / 0.66 * 0.62, 4.6 / 0.66 * 0.62, BRONZE, -0.1);
  capsule([0, -84], [0, -79], 4.4, SKIN);
  // ── the head: a Corinthian helm; pushed up, it bares the brow
  const hy = -90 - up * 5;
  if (up > 0) { blob([-0.5, -88], 7.4, 8, SKIN, 0.2); { const [a, b] = U(-6, -88.5); G.set(a, b, 0); G.set(a + 1, b, 0); } }
  blob([0, hy], 10, 11 - up * 2, BRONZE, 0.25);
  if (up < 0.5) {
    { const [a, b] = U(-6.6, -89), [c] = U(-2.2, -89); G.line(a, b, c, b, 0, 2); }
    { const [a, b] = U(-5.2, -88), [, d] = U(-5.2, -83); G.line(a, b, a, d, 0, 1); }
    capsule([-5, -85], [-5.8, -80], 2.2, BRONZE);
  }
  capsule([6.5, -85 - up * 4], [10.5, -79 - up * 4], 2.4, DIM(BRONZE));
  for (let i = 0; i < 4; i++) { const [a, b] = U(-4 + i, hy - 7.5 + i * 0.4); G.set(a, b, 10); }
  for (let i = 0; i <= 34; i++) {                // the crest
    const u = i / 34, cx = -7 + u * 19, cy = hy - 6.5 - Math.sin(u * Math.PI * 0.85) * 3.5 + (u > 0.7 ? (u - 0.7) * 48 : 0);
    capsule([cx, cy - 2.2], [cx + 0.4, cy + 1.2], 1.8, HAIR);
  }
  // ── the shield on his near (left) arm: 0 = up before his brow, 1 = down at his side
  const shL: [number, number] = [-13, -76];
  const shieldC: [number, number] = [lerp(-8, -21, shd), lerp(-90, -56, shd)];
  const elL: [number, number] = [lerp(-20, -18, shd), lerp(-80, -64, shd)];
  capsule(shL, elL, 4.4, SKIN); capsule(elL, shieldC, 4, BRONZE);
  blob(shieldC, 13, 15, BRONZE, 0.05);
  blob(shieldC, 11, 13, [31, 30, 30, 1], 0.0);
  blob(shieldC, 2.6, 2.6, [43, 31, 30, 24], 0.5);
  {
    const [cx, cy] = U(shieldC[0], shieldC[1]);
    for (let a = 0; a < Math.PI * 2; a += 0.2) G.set(cx + Math.cos(a) * 11.5 * S * 0.66 * 0.94, cy + Math.sin(a) * 13.5 * S * 0.66 * 0.94, a > 2.2 && a < 4.4 ? 31 : 24);
  }
  G.outline(0);
  // a cold rim down his left edge, where the city's light catches him
  for (let y = 0; y < G.h; y++) for (let x = 1; x < G.w; x++) {
    const v = G.get(x, y), l = G.get(x - 1, y);
    if (v > 0 && l <= 0) G.a[y * G.w + x] = y < G.h * 0.55 ? 35 : 34;
  }
  cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
  G.blit(cv.getContext('2d')!, 0, 0);
  if (cache.size > 160) cache.clear();
  cache.set(key, cv);
  return cv;
}

let tmp: HTMLCanvasElement | null = null;
/**
 * Draw Goliath with his feet at low-res (x, y) on g. scale: 1 = about 150 low-res px tall.
 * haze: a palette index the night tints him toward (alpha hazeA), so he sits across the water.
 */
export function drawGoliath16(g: CanvasRenderingContext2D, x: number, y: number, scale: number, pose: GoliathPose, haze = -1, hazeA = 0.28) {
  const spr = sprite(pose);
  if (!tmp) tmp = document.createElement('canvas');
  const W = g.canvas.width, H = g.canvas.height;
  if (tmp.width !== W || tmp.height !== H) { tmp.width = W; tmp.height = H; }
  const t = tmp.getContext('2d')!;
  t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H); t.imageSmoothingEnabled = false;
  const ang = Math.round(fallAngle(pose.fall ?? 0) / 0.06) * 0.06;      // the topple, in steps
  t.translate(Math.round(x), Math.round(y)); t.rotate(ang); t.scale(scale, scale);
  t.drawImage(spr, -FX, -FY);
  t.setTransform(1, 0, 0, 1, 0, 0);
  if (haze >= 0) { t.globalCompositeOperation = 'source-atop'; t.fillStyle = '#' + PAL16[haze]; t.globalAlpha = hazeA; t.fillRect(0, 0, W, H); }
  if ((pose.hurt ?? 0) > 0) { t.globalCompositeOperation = 'source-atop'; t.fillStyle = '#ffd2e8'; t.globalAlpha = 0.65 * clamp(pose.hurt ?? 0); t.fillRect(0, 0, W, H); }
  t.globalAlpha = 1; t.globalCompositeOperation = 'source-over';
  g.drawImage(tmp, 0, 0);
}
