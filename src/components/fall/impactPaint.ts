/** Hand-inked paint for the landing: the crater decal (1024²) and one rolling
 * dust sleeve (256²). Pure canvas, no images. The crater is drawn to sit on the
 * piazza's pietra dura rose: warm broken tesserae in the rose's own palette
 * (gold, honey, vermilion, ivory), an amethyst-shaded lip, ink fractures that
 * thin out to nothing. The dust is cel-lit cream/apricot over cool lilac
 * shadow, with its head to +x so the sprite's spin rolls it outward. */

const INK = '#07050d';
const TILE = ['#e7ab62', '#b77451', '#aa503e', '#e8d1a6', '#fff1c6', '#e7ab62'];
const TILE_DARK = ['#8a5a2f', '#6a3f2c', '#6b2f31', '#8c7a63', '#9a8a6b', '#8a5a2f'];

function makeRnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An irregular closed outline around (0,0): lumps of several sizes plus jitter. */
function lumpy(rnd: () => number, n: number, r: number, bumps: number, amp: number, jit: number): [number, number][] {
  const ph = rnd() * 6.28, ph2 = rnd() * 6.28;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + amp * Math.abs(Math.sin(a * bumps * 0.5 + ph)) + amp * 0.5 * Math.sin(a * 2.3 + ph2) + (rnd() - 0.5) * jit;
    pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]);
  }
  return pts;
}
function smoothPath(x: CanvasRenderingContext2D, p: [number, number][], ox = 0, oy = 0) {
  const n = p.length;
  x.beginPath();
  x.moveTo((p[0][0] + p[n - 1][0]) / 2 + ox, (p[0][1] + p[n - 1][1]) / 2 + oy);
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n];
    x.quadraticCurveTo(a[0] + ox, a[1] + oy, (a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oy);
  }
  x.closePath();
}
function polyPath(x: CanvasRenderingContext2D, p: [number, number][]) {
  x.beginPath();
  p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
}
function scratch(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// ---------------------------------------------------------------------------
export function paintCrater(canvas: HTMLCanvasElement): void {
  const W = 1024, C = 512;
  canvas.width = canvas.height = W;
  const rnd = makeRnd(0xc47e12);
  const x = canvas.getContext('2d')!;
  x.clearRect(0, 0, W, W);
  x.lineJoin = 'round'; x.lineCap = 'round';
  const SX = 0.8;                                   // the decal is stretched 12:15 in the world
  const N = 36;
  const base = 158;
  // rim radius per angle: broken, with a few bites taken out
  const rimR: number[] = [];
  for (let i = 0; i < N; i++) rimR.push(base + (rnd() - 0.5) * 34 + (rnd() < 0.18 ? 28 : 0) + Math.sin(i * 0.9) * 8);
  const rimAt = (a: number, k = 1): [number, number] => {
    const f = ((a / (Math.PI * 2)) % 1 + 1) % 1 * N, i = Math.floor(f), t = f - i;
    const r = (rimR[i % N] * (1 - t) + rimR[(i + 1) % N] * t) * k;
    return [Math.cos(a) * r * SX, Math.sin(a) * r];
  };
  const rim: [number, number][] = [];
  for (let i = 0; i < N; i++) rim.push(rimAt((i / N) * Math.PI * 2));
  const lightA = -2.35;                              // light from upper left
  x.translate(C, C);

  // 1. fractures, drawn solid on a scratch layer then masked to fade out to nothing
  const fx = scratch(W, W);
  {
    const f = fx.getContext('2d')!;
    f.translate(C, C); f.lineJoin = 'round'; f.lineCap = 'round';
    const crack = (x0: number, y0: number, a: number, len: number, w: number, depth: number) => {
      let px = x0, py = y0;
      const pts: [number, number][] = [[px, py]];
      const n = 7 + Math.floor(rnd() * 5);
      for (let i = 0; i < n; i++) {
        a += (rnd() - 0.5) * 0.75 + (rnd() < 0.15 ? (rnd() - 0.5) * 1.4 : 0);   // the odd hard kink
        const s = (len / n) * (0.6 + rnd() * 0.8);
        px += Math.cos(a) * s * SX; py += Math.sin(a) * s;
        pts.push([px, py]);
      }
      for (let i = 1; i < pts.length; i++) {
        const k = Math.pow(1 - i / pts.length, 0.8);
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        // lit lip of the break on the light side, then amethyst bounce, then ink
        f.strokeStyle = 'rgba(255,214,160,.75)'; f.lineWidth = w * k * 0.35 + 0.8;
        f.beginPath(); f.moveTo(ax - 2.5, ay - 2.5); f.lineTo(bx - 2.5, by - 2.5); f.stroke();
        f.strokeStyle = 'rgba(150,118,235,.7)'; f.lineWidth = w * k * 0.6 + 1;
        f.beginPath(); f.moveTo(ax + 3, ay + 3); f.lineTo(bx + 3, by + 3); f.stroke();
        f.strokeStyle = INK; f.lineWidth = w * k + 1.2;
        f.beginPath(); f.moveTo(ax, ay); f.lineTo(bx, by); f.stroke();
        if (depth > 0 && rnd() < 0.34) crack(bx, by, a + (rnd() < 0.5 ? -1 : 1) * (0.45 + rnd() * 0.6), len * 0.42, w * k * 0.75, depth - 1);
        if (rnd() < 0.1) { // a short dashed spur, like a chisel mark
          const sa = a + (rnd() - 0.5) * 2, sl = 14 + rnd() * 26;
          f.strokeStyle = INK; f.lineWidth = Math.max(1.2, w * k * 0.4);
          f.beginPath(); f.moveTo(bx, by); f.lineTo(bx + Math.cos(sa) * sl * SX, by + Math.sin(sa) * sl); f.stroke();
        }
      }
    };
    const rays = 17;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + (rnd() - 0.5) * 0.35;
      const [rx, ry] = rimAt(a, 0.92);
      crack(rx, ry, a, 250 + rnd() * 260, 13 + rnd() * 5, 2);
    }
    // a broken ring crack or two, jumping between the rays, like the inlay bands shearing
    for (let g = 0; g < 2; g++) {
      const r0 = 250 + g * 90 + rnd() * 20;
      let a = rnd() * 6.28;
      for (let seg = 0; seg < 7; seg++) {
        const span = 0.12 + rnd() * 0.22;
        f.strokeStyle = INK; f.lineWidth = 5 - g * 1.6; f.beginPath();
        for (let t = 0; t <= 6; t++) { const aa = a + (span * t) / 6; const rr = r0 + (rnd() - 0.5) * 7; const px = Math.cos(aa) * rr * SX, py = Math.sin(aa) * rr; t ? f.lineTo(px, py) : f.moveTo(px, py); }
        f.stroke();
        a += span + 0.25 + rnd() * 0.7;
      }
    }
    // mask: solid near the crater, gone before the decal's edge
    f.globalCompositeOperation = 'destination-in';
    f.setTransform(1, 0, 0, 1, 0, 0);
    const m = f.createRadialGradient(C, C, 150, C, C, 505);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.55, 'rgba(0,0,0,.85)'); m.addColorStop(0.82, 'rgba(0,0,0,.28)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    f.fillStyle = m; f.fillRect(0, 0, W, W);
  }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(fx, 0, 0); x.restore();

  // 2. scorch bloom under the lip: a soft amethyst-black stain so the tiles read as thrown out of it
  {
    const g = x.createRadialGradient(0, 0, base * 0.8, 0, 0, base * 1.9);
    g.addColorStop(0, 'rgba(24,14,40,.78)'); g.addColorStop(0.45, 'rgba(46,30,82,.34)'); g.addColorStop(1, 'rgba(46,30,82,0)');
    x.save(); x.scale(SX, 1); x.fillStyle = g; x.beginPath(); x.arc(0, 0, base * 1.9, 0, 7); x.fill(); x.restore();
  }

  // 3. scattered chips of inlay on the floor outside the lip: cut tesserae, two-tone, inked
  const shard = (cx: number, cy: number, s: number, rot: number, ci: number, alpha = 1) => {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.globalAlpha = alpha;
    const kind = Math.floor(rnd() * 3);
    const pts: [number, number][] = kind === 0
      ? [[-s, 0], [0, -s * 0.62], [s, 0], [0, s * 0.62]]                                  // diamond tessera
      : kind === 1
        ? [[-s, -s * 0.5], [s * 0.9, -s * 0.7], [s, s * 0.4], [-s * 0.5, s * 0.7]]       // chipped quad
        : [[-s, s * 0.5], [0, -s * 0.8], [s, s * 0.45]];                                 // triangle
    polyPath(x, pts); x.fillStyle = TILE_DARK[ci]; x.fill();
    x.save(); x.clip();
    x.fillStyle = TILE[ci]; x.translate(-s * 0.18, -s * 0.2); polyPath(x, pts); x.fill();
    x.fillStyle = 'rgba(255,255,235,.55)'; x.translate(-s * 0.12, -s * 0.12); x.scale(0.5, 0.5); polyPath(x, pts); x.fill();
    x.restore();
    polyPath(x, pts); x.strokeStyle = INK; x.lineWidth = Math.max(2.2, s * 0.22); x.stroke();
    x.restore();
  };
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, r = base * (1.3 + Math.pow(rnd(), 1.4) * 1.5);
    const s = 7 + rnd() * 16 * (1.1 - r / (base * 3.2));
    shard(Math.cos(a) * r * SX, Math.sin(a) * r, s, rnd() * 6.28, Math.floor(rnd() * TILE.length), 1 - Math.max(0, (r - base * 2.2) / (base * 1.1)));
  }
  // grit
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.28, r = base * (1.25 + rnd() * 2.2);
    x.fillStyle = i % 3 ? 'rgba(232,209,166,.7)' : 'rgba(7,5,13,.8)';
    x.beginPath(); x.arc(Math.cos(a) * r * SX, Math.sin(a) * r, 1.2 + rnd() * 2.4, 0, 7); x.fill();
  }

  // 4. the lip: a raised ring of broken floor, amethyst-shaded away from the light
  const LIP = 1.17;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
    const lit = Math.cos(am - lightA);                // +1 toward light, -1 away
    const o0 = rimAt(a0, LIP + (rnd() - 0.5) * 0.06), o1 = rimAt(a1, LIP + (rnd() - 0.5) * 0.06);
    const i0 = rimAt(a0, 0.99), i1 = rimAt(a1, 0.99);
    const col = lit > 0.35 ? '#cbb6ff' : lit > -0.15 ? '#9a78e6' : lit > -0.6 ? '#5d3fae' : '#37257a';
    x.beginPath(); x.moveTo(i0[0], i0[1]); x.lineTo(o0[0], o0[1]); x.lineTo(o1[0], o1[1]); x.lineTo(i1[0], i1[1]); x.closePath();
    x.fillStyle = col; x.fill();
    x.strokeStyle = col; x.lineWidth = 1.5; x.stroke();      // no seams between wedges
    // a chipped step on the lip: warm tile showing through, lit side only
    if (lit > 0.1 && i % 2 === 0) {
      const t = 0.3 + rnd() * 0.3, k = 1.0 + (LIP - 1) * 0.5;
      const p = rimAt(a0 + (a1 - a0) * t, k);
      shard(p[0], p[1], 8 + rnd() * 6, am, Math.floor(rnd() * 4), 0.95);
    }
  }
  // ink under and over the lip: heavy where it turns away from the light, thin on the lit side
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, lit = Math.cos((a0 + a1) / 2 - lightA);
    const o0 = rimAt(a0, LIP), o1 = rimAt(a1, LIP);
    x.strokeStyle = INK; x.lineWidth = 6 - lit * 2.6 + rnd() * 1.5;
    x.beginPath(); x.moveTo(o0[0], o0[1]); x.lineTo(o1[0], o1[1]); x.stroke();
    if (lit > 0.2) { x.strokeStyle = 'rgba(255,236,200,.8)'; x.lineWidth = 2.4; const q0 = rimAt(a0, LIP - 0.035), q1 = rimAt(a1, LIP - 0.035); x.beginPath(); x.moveTo(q0[0], q0[1]); x.lineTo(q1[0], q1[1]); x.stroke(); }
  }

  // 5. the bowl: near-black at the middle (the actor stands here), plum to violet toward the lip
  smoothPath(x, rim);
  const bowl = x.createRadialGradient(0, 0, 8, 0, 0, base * 1.1);
  bowl.addColorStop(0, '#04030a'); bowl.addColorStop(0.55, '#0d0816'); bowl.addColorStop(0.82, '#1e1235'); bowl.addColorStop(1, '#3a2870');
  x.fillStyle = bowl; x.fill();
  x.save(); smoothPath(x, rim); x.clip();
  // terraced broken floor inside the wall: warm tiles that go cold and dark toward the middle
  for (let ring = 0; ring < 3; ring++) {
    const k = 0.9 - ring * 0.19;
    const count = 22 - ring * 4;
    for (let i = 0; i < count; i++) {
      if (rnd() < 0.16 + ring * 0.12) continue;       // gaps where the tiles fell away
      const a = ((i + rnd() * 0.5) / count) * Math.PI * 2;
      const [px, py] = rimAt(a, k - rnd() * 0.04);
      const lit = Math.max(0.15, Math.cos(a - lightA) * 0.5 + 0.55);
      const s = 17 - ring * 3 + rnd() * 8;
      x.save(); x.translate(px, py); x.rotate(a + (rnd() - 0.5) * 0.7); x.scale(1, 0.8);
      polyPath(x, [[-s, -s * 0.55], [s * 0.85, -s * 0.7], [s, s * 0.5], [-s * 0.7, s * 0.65]]);
      const ci = Math.floor(rnd() * 4);
      x.fillStyle = TILE_DARK[ci]; x.fill();
      x.save(); x.clip(); x.fillStyle = TILE[ci]; x.globalAlpha = lit * (1 - ring * 0.3); x.translate(-s * 0.2, -s * 0.2); x.fill(); x.restore();
      x.fillStyle = `rgba(10,6,24,${0.3 + ring * 0.2})`; polyPath(x, [[-s, -s * 0.55], [s * 0.85, -s * 0.7], [s, s * 0.5], [-s * 0.7, s * 0.65]]); x.fill();
      x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
      x.restore();
    }
  }
  // halftone, bigger toward the shadowed wall; diagonal hatching in the deepest side
  x.fillStyle = 'rgba(150,118,235,.38)';
  for (let yy = -base; yy < base; yy += 12) for (let xx = -base; xx < base; xx += 12) {
    const px = xx + ((yy / 12) % 2) * 6, d = Math.hypot(px / SX, yy) / base;
    const lit = Math.cos(Math.atan2(yy, px) - lightA);
    const r = (d - 0.35) * 5.2 * (0.7 - lit * 0.4);
    if (r > 0.5) { x.beginPath(); x.arc(px, yy, Math.min(4.6, r), 0, 7); x.fill(); }
  }
  x.save(); x.beginPath(); x.moveTo(300, -260); x.lineTo(300, 300); x.lineTo(-260, 300); x.closePath(); x.clip();   // only the side turned from the light
  x.strokeStyle = 'rgba(3,2,8,.7)'; x.lineWidth = 2.2;
  for (let k = -100; k < 520; k += 11) { x.beginPath(); x.moveTo(k, -200); x.lineTo(k - 280, 200); x.stroke(); }
  x.restore();
  // the dark core, redrawn so everything near the middle stays quiet behind the actor
  const core = x.createRadialGradient(0, 0, 0, 0, 0, base * 0.72);
  core.addColorStop(0, 'rgba(3,2,8,.97)'); core.addColorStop(0.6, 'rgba(6,4,14,.85)'); core.addColorStop(1, 'rgba(6,4,14,0)');
  x.save(); x.scale(SX, 1); x.fillStyle = core; x.beginPath(); x.arc(0, 0, base * 0.8 / SX, 0, 7); x.fill(); x.restore();
  x.restore();
  // the bowl's inked edge
  smoothPath(x, rim); x.strokeStyle = INK; x.lineWidth = 8; x.stroke();

  // 6. rubble heaped on the lip: tipped slabs of inlay, amethyst on the shadow side, warm on the lit
  for (let i = 0; i < 20; i++) {
    const a = rnd() * Math.PI * 2, k = LIP + 0.04 + rnd() * 0.38;
    const [px, py] = rimAt(a, k);
    const s = 9 + rnd() * 19 * (1.2 - (k - LIP));
    const lit = Math.cos(a - lightA);
    x.save(); x.translate(px, py); x.rotate(rnd() * 6.28);
    const slab: [number, number][] = [[-s, -s * 0.6], [s * 0.8, -s * 0.85], [s, s * 0.5], [-s * 0.6, s * 0.72]];
    polyPath(x, slab); x.fillStyle = lit > 0 ? '#5d3fae' : '#2b1d5c'; x.fill();
    x.save(); x.clip();
    x.fillStyle = lit > 0 ? '#9a83c8' : '#574389'; x.translate(-s * 0.25, -s * 0.3); polyPath(x, slab); x.fill();
    if (i % 3 !== 1) {                                       // a chipped face of the inlay, showing its colour
      const ci = Math.floor(rnd() * 4);
      x.fillStyle = TILE[ci]; x.translate(s * 0.1, s * 0.12); x.scale(0.55, 0.5); polyPath(x, slab); x.fill();
      x.strokeStyle = INK; x.lineWidth = 3; x.stroke();
    }
    x.restore();
    polyPath(x, slab); x.strokeStyle = INK; x.lineWidth = 4.2; x.stroke();
    x.restore();
  }
  // Pool the darkest violet under his shoulders; the inlay catches light
  // outside the body, not through the figure's outline.
  x.save(); x.translate(0,-61); x.scale(.89,1.08);
  const shadow=x.createRadialGradient(0,0,68,0,0,255);
  shadow.addColorStop(0,'rgba(16,10,36,.64)');
  shadow.addColorStop(.55,'rgba(22,14,43,.37)');
  shadow.addColorStop(1,'rgba(27,19,62,0)');
  x.fillStyle=shadow; x.fillRect(-255,-255,510,510); x.restore();
}

// ---------------------------------------------------------------------------
export function paintDust(canvas: HTMLCanvasElement): void {
  const S = 256;
  canvas.width = canvas.height = S;
  const rnd = makeRnd(0x5eaf00d);
  const x = canvas.getContext('2d')!;
  x.clearRect(0, 0, S, S);
  x.lineJoin = 'round'; x.lineCap = 'round';
  const COOL = '#7d76b8', COOL2 = '#9a93cc', APRICOT = '#f7c493', CREAM = '#fff2d8', PLUM = 'rgba(58,44,110,.55)';

  // a tapered brush stroke: a thin sliver wide at its root, ending in a point
  const brush = (x0: number, y0: number, ang: number, len: number, w: number, fill: string, bend = 0) => {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const mx = x0 + dx * len * 0.5 + nx * bend, my = y0 + dy * len * 0.5 + ny * bend;
    x.beginPath(); x.moveTo(x0 + nx * w / 2, y0 + ny * w / 2);
    x.quadraticCurveTo(mx + nx * w * 0.35, my + ny * w * 0.35, x0 + dx * len + nx * bend * 0.4, y0 + dy * len + ny * bend * 0.4);
    x.quadraticCurveTo(mx - nx * w * 0.35, my - ny * w * 0.35, x0 - nx * w / 2, y0 - ny * w / 2);
    x.closePath(); x.fillStyle = fill; x.fill();
  };

  // trailing fringe: dry-brush streaks dragged back from the body, toward -x, in ink and warm cream
  const fringe = (x0: number, y0: number, count: number, spread: number, lenMin: number, lenMax: number) => {
    for (let i = 0; i < count; i++) {
      const y = y0 + (rnd() - 0.5) * spread, xx = x0 - rnd() * 20;
      const ang = Math.PI + (rnd() - 0.5) * 0.22 + (y - y0) * 0.004;
      const len = lenMin + rnd() * (lenMax - lenMin);
      brush(xx, y + 2, ang, len, 2.2 + rnd() * 2, INK, (rnd() - 0.5) * 6);
      brush(xx + 2, y - 1, ang, len * 0.8, 1.6 + rnd() * 2.2, i % 3 ? 'rgba(255,214,160,.9)' : 'rgba(255,242,216,.95)', (rnd() - 0.5) * 6);
    }
  };

  // the puffs, back to front. The head (largest) is to the right.
  type Puff = [number, number, number];
  const puffs: Puff[] = [[66, 150, 26], [92, 130, 33], [122, 160, 36], [112, 112, 38], [152, 138, 44], [170, 105, 30], [186, 160, 32], [199, 128, 24]];
  // pale underlayer of trailing mist and fringes first
  fringe(78, 150, 11, 54, 24, 62);
  fringe(116, 176, 8, 22, 22, 50);

  const drawPuff = ([cx, cy, r]: Puff, idx: number) => {
    const pts = lumpy(rnd, 26, r, 6 + (idx % 3), 0.15, 0.1);
    x.save(); x.translate(cx, cy);
    // ink shape, offset down-right so the line sits heavier on the shadow side
    smoothPath(x, pts, 1.5, 2.5); x.fillStyle = INK; x.fill();
    smoothPath(x, pts); x.strokeStyle = INK; x.lineWidth = 6.5; x.stroke();
    smoothPath(x, pts); x.save(); x.clip();
    x.fillStyle = COOL; x.fill();
    // shadow: halftone where it turns, diagonal hatching deep in the underside
    x.fillStyle = PLUM;
    for (let yy = -r * 1.2; yy < r * 1.2; yy += 7) for (let xx = -r * 1.2; xx < r * 1.2; xx += 7) {
      const px = xx + ((yy / 7) % 2) * 3.5, d = (px + yy) / (r * 1.6);
      const rr = d * 3.3;
      if (rr > 0.5) { x.beginPath(); x.arc(px, yy, Math.min(2.6, rr), 0, 7); x.fill(); }
    }
    x.strokeStyle = 'rgba(30,22,70,.7)'; x.lineWidth = 1.3;
    for (let k = -r; k < r * 1.6; k += 5) { x.beginPath(); x.moveTo(k + r * 0.2, r * 0.25); x.lineTo(k - r * 0.5, r * 1.1); x.stroke(); }
    // lit planes, each a shifted copy of the outline: apricot mid, cream key
    smoothPath(x, pts, -r * 0.1, -r * 0.14); x.fillStyle = COOL2; x.fill();
    smoothPath(x, pts, -r * 0.2, -r * 0.24); x.fillStyle = APRICOT; x.fill();
    smoothPath(x, pts.map(([a, b]) => [a * 0.82, b * 0.8] as [number, number]), -r * 0.32, -r * 0.34); x.fillStyle = CREAM; x.fill();
    // brush marks across the lit plane, following the roll (toward +x, curved up)
    for (let i = 0; i < 4; i++) {
      const bx = -r * 0.5 + rnd() * r * 0.5, by = -r * 0.55 + rnd() * r * 0.7;
      brush(bx, by, -0.3 + (rnd() - 0.5) * 0.4, r * (0.5 + rnd() * 0.4), 2 + rnd() * 2, 'rgba(255,255,240,.8)', -3);
    }
    // inked inner contour: a line that comes and goes on the shadow terminator
    x.strokeStyle = 'rgba(30,22,70,.8)'; x.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const a0 = 0.2 + i * 0.9 + rnd() * 0.2, a1 = a0 + 0.35 + rnd() * 0.3;
      x.beginPath(); for (let t = 0; t <= 8; t++) { const a = a0 + (a1 - a0) * t / 8; t ? x.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.74) : x.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.74); }
      x.stroke();
    }
    x.restore();
    // outer rim of light catching the lit edges, broken
    x.strokeStyle = 'rgba(255,240,208,.85)'; x.lineWidth = 2.2;
    for (let i = 0; i < 2; i++) {
      const a0 = Math.PI * (1.05 + i * 0.28) + rnd() * 0.15, a1 = a0 + 0.55;
      x.beginPath(); for (let t = 0; t <= 8; t++) { const a = a0 + (a1 - a0) * t / 8; t ? x.lineTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * 0.98) : x.moveTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * 0.98); }
      x.stroke();
    }
    x.restore();
  };
  puffs.forEach(drawPuff);

  // sheared scraps of dust splitting off the leading edge, drawn flat and inked
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.5 + rnd() * 0.2, r0 = 40 + rnd() * 8;
    const cx = 168 + Math.cos(a) * (r0 + 22), cy = 135 + Math.sin(a) * (r0 + 18), r = 5 + rnd() * 6;
    const pts = lumpy(rnd, 12, r, 4, 0.2, 0.15);
    x.save(); x.translate(Math.min(cx, 236), cy);
    smoothPath(x, pts, 1, 1.5); x.fillStyle = INK; x.fill();
    smoothPath(x, pts); x.strokeStyle = INK; x.lineWidth = 3.2; x.stroke();
    smoothPath(x, pts); x.fillStyle = i % 2 ? CREAM : APRICOT; x.fill();
    smoothPath(x, pts, 2, 2); x.save(); smoothPath(x, pts); x.clip(); smoothPath(x, pts, 2.5, 2.5); x.fillStyle = COOL; x.fill(); x.restore();
    x.restore();
  }

  // fringes in front: ground-hugging drag along the base, and a few lashes over the top
  fringe(100, 188, 7, 12, 18, 46);
  fringe(150, 74, 6, 14, 16, 40);
  // inked speed hatch around the head, a few parallel lines, tapered
  for (let i = 0; i < 7; i++) {
    const y = 78 + i * 15 + rnd() * 6, x0 = 210 + rnd() * 10;
    brush(x0, y, rnd() * 0.3 - 0.15, 14 + rnd() * 18, 2, INK, 0);
  }

  // debris: ink-edged chips, some warm tesserae, some stone, flung ahead of the sleeve
  const chips = [[222, 90, 5, 0], [233, 132, 4, 1], [218, 178, 6, 2], [205, 62, 3.5, 1], [238, 160, 3, 3], [196, 190, 4, 0], [226, 112, 2.6, 3]];
  chips.forEach(([cx, cy, s, ci]) => {
    x.save(); x.translate(cx, cy); x.rotate(rnd() * 6.28);
    polyPath(x, [[-s, -s * 0.5], [s * 0.9, -s * 0.8], [s, s * 0.6], [-s * 0.5, s * 0.8]]);
    x.fillStyle = ci === 3 ? '#8a85c2' : TILE[ci]; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.2; x.stroke(); x.restore();
  });
  // grit
  for (let i = 0; i < 40; i++) {
    const px = 60 + rnd() * 180, py = 70 + rnd() * 130;
    x.fillStyle = i % 3 ? 'rgba(255,230,190,.9)' : 'rgba(7,5,13,.85)';
    x.beginPath(); x.arc(px, py, 0.8 + rnd() * 1.4, 0, 7); x.fill();
  }

  // melt the extremes to nothing so a sprite edge never shows
  x.save(); x.globalCompositeOperation = 'destination-in'; x.setTransform(1, 0, 0, 1, 0, 0);
  x.translate(128, 130); x.scale(1, 0.92);
  const m = x.createRadialGradient(0, 0, 92, 0, 0, 127);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = m; x.fillRect(-140, -140, 280, 280);
  x.restore();
}
