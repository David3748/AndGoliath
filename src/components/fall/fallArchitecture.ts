import { SCENE_START, sceneAt } from './fallScenes';
import { SCENES } from './story';

type Pen = CanvasRenderingContext2D;
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
const ease = (a: number,b: number,x: number) => {const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const poly = (c: Pen, points: number[][]) => {c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};

// ---- the New York canyon ----
// A pitched one-point camera looks down the avenue while it drops. The façades are real planes in
// a tiny world (metres: X across the avenue, Y up from the street, Z down the avenue), projected
// every frame, so floor lines converge on the horizon, corners lean gently toward a nadir far below,
// and near floors rush up past him far faster than the far street. Everything is a pure function of
// scene progress: scrubbing back replays the same frames.
//
// Values, not detail density: façades are the dark mass, setback faces and cornices the mid value,
// a few lit windows and the skyward edges the light. The street plate (nycStreet.ts) stays in front:
// the walls are clipped at its back edge, so little David's ground is never painted over.

type Mat = 'masonry' | 'glass' | 'deco' | 'brick';
interface Side { kind: 'side'; id: number; X: number; z0: number; z1: number; y1: number; mat: Mat; }
interface Front { kind: 'front'; id: number; Z: number; x0: number; x1: number; y1: number; mat: Mat; }
type Face = Side | Front;

const FLOOR = 3.7, BAY = 4.2;
// Left: a tall pre-war masonry slab, then a deco block stepping out toward the avenue (its return
// face catches the sky), with a water tower on its roof. Right: a glass tower, a cross street, then
// a lower brick loft with a heavy cornice. Never mirror images of each other.
// (far to near: the painter's order)
const FACES: Face[] = [
  { kind: 'front', id: 2, Z: 47, x0: -26, x1: -20, y1: 74, mat: 'deco' },
  { kind: 'side', id: 3, X: -20, z0: 47, z1: 84, y1: 74, mat: 'deco' },
  { kind: 'side', id: 4, X: -26, z0: 2, z1: 47, y1: 400, mat: 'masonry' },
  { kind: 'side', id: 5, X: 19, z0: 63, z1: 101, y1: 52, mat: 'brick' },
  { kind: 'front', id: 6, Z: 63, x0: 19, x1: 34, y1: 52, mat: 'brick' },
  { kind: 'side', id: 7, X: 23, z0: 2, z1: 53, y1: 400, mat: 'glass' },
];
const BASE: Record<Mat, string> = { masonry: '#17131f', glass: '#0c1726', deco: '#141b2a', brick: '#1d1520' };
const FRONT: Record<Mat, string> = { masonry: '#2c2f42', glass: '#243247', deco: '#2a3549', brick: '#352a36' };
const RIM: Record<Mat, string> = { masonry: '#6f7f97', glass: '#8fb2c4', deco: '#7d93a8', brick: '#9a7f8c' };
const hash = (a: number, b: number, c: number) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function drawNewYorkCanyon(c: Pen, w: number, ground: number, local: number) {
  const baseAlpha = c.globalAlpha;
  const strength = ease(-.02, .18, local) * (1 - ease(.84, 1.07, local));
  if (strength < .001) return;
  // the camera: drops ~46 m through the chapter and creeps forward; pitched 12.5° down
  const lc = Math.max(-.3, Math.min(1.3, local));
  const Hc = 88 - 46 * lc, dolly = 7 * lc, th = .22, sn = Math.sin(th), cs = Math.cos(th), F = 930;
  const horizon = Math.max(250, Math.min(640, ground - 300));
  const cx = w * .515, cy = horizon + F * Math.tan(th);
  // narrow frames bring the walls in; as the chapter opens and closes they part to the sides
  const k = Math.max(.42, Math.min(1.15, w / 1500)) * (1 + (1 - strength) * 1.4);
  const P = (X: number, Y: number, Z: number): [number, number] => {
    const dy = Y - Hc, dz = Z - dolly, zc = Math.max(.6, -dy * sn + dz * cs), yc = dy * cs + dz * sn;
    return [cx + F * X * k / zc, cy - F * yc / zc];
  };
  const quad = (a: [number, number], b: [number, number], d: [number, number], e: [number, number]) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); };
  const line = (a: [number, number], b: [number, number]) => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); };
  // the highest Y a face can reach at depth z and still sit in front of the lens
  const yCap = (z: number) => Hc + ((z - dolly) * cs - 1.2) / sn;
  const onScreen = (ys: number[]) => Math.max(...ys) > -60 && Math.min(...ys) < ground + 4;

  c.save();
  c.globalAlpha = baseAlpha * Math.min(1, strength * 1.6);
  c.beginPath(); c.rect(-20, -200, w + 40, ground + 4 + 200); c.clip();   // behind the street plate
  const glow = c.createLinearGradient(0, ground - 300, 0, ground);           // the avenue's sodium glow on the lower floors
  glow.addColorStop(0, 'rgba(255,150,96,0)'); glow.addColorStop(1, 'rgba(255,150,96,.2)');

  for (const f of FACES) {
    if (f.kind === 'side') {
      const z0 = Math.max(f.z0, dolly + 2.2), z1 = f.z1; if (z1 <= z0) continue;
      const top0 = Math.min(f.y1, yCap(z0)), top1 = f.y1;
      const A = P(f.X, 0, z0), B = P(f.X, top0, z0), C = P(f.X, top1, z1), D = P(f.X, 0, z1);
      const out = Math.sign(f.X);
      // a low block's roof, seen from above while he is still higher than it (the deco block keeps a water tower)
      if (f.y1 < 300 && Hc > f.y1 - 2) {
        quad(B, C, P(f.X + out * 26, f.y1, z1), P(f.X + out * 26, f.y1, z0)); c.fillStyle = '#1e2536'; c.fill();
      }
      if (f.mat === 'deco') {
        const tx = f.X + out * 7, tz = z0 + 12, y = f.y1;
        const leg = (dx: number) => line(P(tx + dx, y, tz), P(tx + dx, y + 3.4, tz));
        c.beginPath(); leg(-1.7); leg(1.7); leg(0); c.strokeStyle = '#090b14'; c.lineWidth = 1.3; c.stroke();
        const t0 = P(tx - 2.3, y + 3.4, tz), t1 = P(tx - 2.3, y + 7.6, tz), cap = P(tx, y + 9.8, tz), t2 = P(tx + 2.3, y + 7.6, tz), t3 = P(tx + 2.3, y + 3.4, tz);
        c.beginPath(); c.moveTo(t0[0], t0[1]); c.lineTo(t1[0], t1[1]); c.lineTo(cap[0], cap[1]); c.lineTo(t2[0], t2[1]); c.lineTo(t3[0], t3[1]); c.closePath();
        c.fillStyle = '#090b14'; c.fill();
        c.beginPath(); line(t1, cap); c.strokeStyle = '#6d7f96'; c.lineWidth = .8; c.stroke();   // its lid catches the sky
      }
      quad(A, B, C, D); c.fillStyle = BASE[f.mat]; c.fill();
      // floors: recessed window bands (masonry/brick/deco) or spandrels (glass), converging on the horizon
      const nF = Math.ceil(Math.min(top0, top1) / FLOOR), nB = Math.floor((z1 - z0) / BAY);
      c.fillStyle = f.mat === 'glass' ? 'rgba(120,160,190,.07)' : 'rgba(0,0,0,.34)';
      for (let fl = 0; fl < nF; fl++) {
        const ya = fl * FLOOR + (f.mat === 'glass' ? FLOOR * .82 : FLOOR * .32), yb = fl * FLOOR + (f.mat === 'glass' ? FLOOR : FLOOR * .84);
        const a = P(f.X, ya, z0), b = P(f.X, yb, z0), d = P(f.X, yb, z1), e = P(f.X, ya, z1);
        if (!onScreen([a[1], b[1], d[1], e[1]])) continue;
        quad(a, b, d, e); c.fill();
      }
      // piers / mullions: true verticals, leaning gently toward the nadir
      c.beginPath();
      for (let bi = 1; bi <= nB; bi++) { const z = z0 + bi * BAY; if (z >= z1) break; line(P(f.X, 0, z), P(f.X, Math.min(top0, yCap(z), f.y1), z)); }
      c.strokeStyle = f.mat === 'glass' ? 'rgba(120,160,190,.28)' : BASE[f.mat]; c.lineWidth = f.mat === 'glass' ? .7 : 2.2; c.stroke();
      // belt courses and the cornice: the mid value, with a lit top edge
      const belts: number[] = f.mat === 'masonry' ? [FLOOR * 3, FLOOR * 18, FLOOR * 33] : f.mat === 'deco' ? [FLOOR * 3, f.y1 - FLOOR * 2.2] : f.mat === 'brick' ? [FLOOR * 2.4] : [];
      if (f.y1 < 300) belts.push(f.y1 - .9);
      for (const yb of belts) {
        if (yb > Math.min(top0, top1)) continue;
        const a = P(f.X, yb, z0), b = P(f.X, yb + .9, z0), d = P(f.X, yb + .9, z1), e = P(f.X, yb, z1);
        if (!onScreen([a[1], d[1]])) continue;
        quad(a, b, d, e); c.fillStyle = FRONT[f.mat]; c.fill();
        c.beginPath(); line(b, d); c.strokeStyle = RIM[f.mat]; c.globalAlpha *= .55; c.lineWidth = .9; c.stroke(); c.globalAlpha /= .55;
      }
      // the glass tower's sky reflection: two authored diagonal strokes riding the façade
      if (f.mat === 'glass') {
        const yr = Hc + 14;
        for (const [o, wd, al] of [[0, 7, .16], [11, 2.5, .12]] as const) {
          const a = P(f.X, yr + o + 16, z0 + 3), b = P(f.X, yr + o + 16 + wd, z0 + 3), d = P(f.X, yr + o - 12 + wd, z1), e = P(f.X, yr + o - 12, z1);
          quad(a, b, d, e); c.fillStyle = `rgba(150,184,206,${al})`; c.fill();
        }
      }
      // lit windows: few, clustered by floor, warm; a lamp's top highlight
      for (let fl = 1; fl < nF; fl++) for (let bi = 0; bi < nB; bi++) {
        const q = hash(f.id, fl, bi), floorLit = hash(f.id, fl, 999) < .14;
        if (q > (floorLit ? .3 : .028)) continue;
        const za = z0 + bi * BAY + .7, zb = za + BAY - 1.4, ya = fl * FLOOR + FLOOR * .34, yb = fl * FLOOR + FLOOR * .8;
        if (zb > z1 || yb > Math.min(top0, yCap(za))) continue;
        const a = P(f.X, ya, za), b = P(f.X, yb, za), d = P(f.X, yb, zb), e = P(f.X, ya, zb);
        if (!onScreen([a[1], d[1]])) continue;
        quad(a, b, d, e); c.fillStyle = q < .009 ? '#efc38c' : '#b9835c'; c.fill();
      }
      quad(A, B, C, D); c.fillStyle = glow; c.fill();
      // the far corner, where the block turns away from the avenue, catches the sky; so does a low roof's edge
      c.beginPath(); line(D, C); if (f.y1 < 300) line(B, C); c.strokeStyle = RIM[f.mat]; c.lineWidth = 1.3; c.stroke();
    } else {
      // a setback / return face toward the lens: the mid value, lit from the sky, a few windows
      const Z = f.Z; if (Z - dolly < 2.5) continue;
      const A = P(f.x0, 0, Z), B = P(f.x0, f.y1, Z), C = P(f.x1, f.y1, Z), D = P(f.x1, 0, Z);
      quad(A, B, C, D); c.fillStyle = FRONT[f.mat]; c.fill();
      c.fillStyle = 'rgba(0,0,0,.28)';
      const nF = Math.ceil(f.y1 / FLOOR);
      for (let fl = 0; fl < nF; fl++) {
        const ya = fl * FLOOR + FLOOR * .32, yb = fl * FLOOR + FLOOR * .84;
        quad(P(f.x0 + 1.2, ya, Z), P(f.x0 + 1.2, yb, Z), P(f.x1 - 1.2, yb, Z), P(f.x1 - 1.2, ya, Z)); c.fill();
      }
      quad(A, B, C, D); c.fillStyle = glow; c.fill();
      c.beginPath(); line(B, C); c.strokeStyle = RIM[f.mat]; c.lineWidth = 1.4; c.stroke();
    }
  }
  c.restore();
}

/** A near fire-escape bracket briefly crosses the actor's plane. Fixed geometry,
 * scroll-driven travel: one occlusion establishes depth better than a particle field. */
export function makeNearArchitecture(canvas: HTMLCanvasElement) {
  const c=canvas.getContext('2d')!;let w=0,h=0,dpr=1,last=-1;
  function resize(pixelRatio?:number){w=innerWidth;h=innerHeight;dpr=pixelRatio??Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);last=-1;}
  function render(fp:number,reduced=false){
    if(!w)return;
    if(fp===last)return;last=fp;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    if(reduced)return;
    const i=sceneAt(fp);if(SCENES[i].city!=='New York')return;
    const local=(fp-SCENE_START[i])/(SCENE_START[i+1]-SCENE_START[i]);
    const alpha=ease(.20,.28,local)*(1-ease(.68,.78,local));if(alpha<.001)return;
    c.scale(dpr,dpr);c.globalAlpha=alpha;
    const y=mix(-h*.25,h*1.25,(local-.2)/.58),span=Math.min(w*.25,260),x=w+12;
    c.save();c.translate(x,y);c.rotate(-.08);
    c.fillStyle='#071220';c.strokeStyle='#071220';c.lineWidth=7;
    poly(c,[[0,-100],[-23,-95],[-span,22],[-span,34],[0,9]]);c.fill();
    c.beginPath();c.moveTo(-span,24);c.lineTo(-span+12,92);c.lineTo(0,0);c.stroke();
    c.lineWidth=3;
    for(let k=1;k<7;k++){const xx=-span*k/7;c.beginPath();c.moveTo(xx,20*(k/7));c.lineTo(xx+2,-32+20*(k/7));c.stroke();}
    c.beginPath();c.moveTo(-span,-12);c.lineTo(0,-35);c.stroke();
    c.strokeStyle='#647685';c.lineWidth=1.3;c.beginPath();c.moveTo(-span,21);c.lineTo(0,-4);c.stroke();
    c.restore();c.globalAlpha=1;
  }
  return {resize,render};
}
