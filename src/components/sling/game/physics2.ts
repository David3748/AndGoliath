// Sling 2: tile physics. Pure (no DOM), so the demo planner can simulate it. A body is an AABB with its
// feet at (x, y) (bottom centre). Tiles: blocks (full, bump, break, hazard) stop it on every side; one-way
// tops (oneway, bouncy) and platform entities only from above; 45° slopes carry it at the foot centre.
// Hazards don't block: the engine tests their kill boxes (lower 10 px of the cell, inset 3 px).
import { T } from './api';
import type { Solid } from './api';

export const S_NONE = 0, S_FULL = 1, S_ONEWAY = 2, S_SLOPER = 3, S_SLOPEL = 4, S_HAZARD = 5, S_WATER = 6, S_CLIMB = 7, S_BUMP = 8, S_BREAK = 9, S_BOUNCY = 10;
export const SOLID_CODE: Record<Solid, number> = { none: 0, full: 1, oneway: 2, slopeR: 3, slopeL: 4, hazard: 5, water: 6, climb: 7, bump: 8, break: 9, bouncy: 10 };
export const isBlock = (c: number) => c === S_FULL || c === S_BUMP || c === S_BREAK;
export const isTop = (c: number) => isBlock(c) || c === S_ONEWAY || c === S_BOUNCY;
export const isSlope = (c: number) => c === S_SLOPER || c === S_SLOPEL;

/** What the physics needs of a level: its grid and its platforms. */
export interface Grid {
  w: number; h: number;     // tiles
  code: Uint8Array;         // solid codes
  plats: Plat[];
}
export const cell = (G: Grid, tx: number, ty: number) => (tx < 0 || tx >= G.w ? S_FULL : ty < 0 || ty >= G.h ? S_NONE : G.code[ty * G.w + tx]);

/** A one-way platform top (movers, boats, trains, fallers, blinking letters, conveyors, a planted Y). */
export interface Plat {
  x: number; y: number; w: number;   // px: top-left of its top surface, width
  dx: number; dy: number;            // how far it moved this step (riders move with it)
  carry: number;                     // a conveyor's push, px/s
  on: boolean;                       // solid now (a blinking letter is off part of the time)
  kind: string;
  ridden: boolean;                   // someone stood on it this step
}

export interface Body {
  x: number; y: number; w: number; h: number; vx: number; vy: number;
  ground: boolean; plat: Plat | null; slope: boolean;
}
export interface Hit {
  wall: number;               // -1 / +1 if stopped by a wall this step
  wallTile: [number, number] | null;
  head: [number, number][];   // tiles bonked from below
  landed: boolean;            // touched down this step (was in the air)
  landTile: number;           // solid code under the feet (or -1 for a platform)
  landCell: [number, number] | null;
  vyBefore: number;           // the speed at which it landed / bonked
  hazard: boolean;            // touched a hazard block
}
export const newHit = (): Hit => ({ wall: 0, wallTile: null, head: [], landed: false, landTile: 0, landCell: null, vyBefore: 0, hazard: false });

export function slopeSurface(c: number, tx: number, ty: number, x: number) {
  const lx = Math.max(0, Math.min(T, x - tx * T));
  return c === S_SLOPER ? ty * T + (T - lx) : ty * T + lx;
}

/** Move a body one step (dt) through the grid. Riding a platform is applied by the caller before this. */
export function moveBody(G: Grid, b: Body, dt: number, h: Hit = newHit(), opts: { noPlats?: boolean; corner?: boolean } = {}): Hit {
  const hw = b.w / 2;
  const wasGround = b.ground;
  // ── x ──
  let nx = b.x + b.vx * dt;
  const top = b.y - b.h + 1, bot = b.y - 1 - (b.ground ? 6 : 0);
  if (b.vx !== 0) {
    const edge = b.vx > 0 ? nx + hw - 0.001 : nx - hw;
    const tx = Math.floor(edge / T);
    for (let ty = Math.floor(top / T); ty <= Math.floor(bot / T); ty++) {
      const c = cell(G, tx, ty);
      if (isBlock(c)) {
        // a block whose top is near his feet while he's on a slope: step onto it instead
        if (b.ground && ty * T >= b.y - 6) continue;
        // corner correction: clipping a ledge's top corner by a few px in the air lifts him onto it
        if (opts.corner && !b.ground && b.y - ty * T <= 5 && b.vy > -120 && !isBlock(cell(G, tx, ty - 1)) && !headBlocked(G, nx, ty * T - b.h, hw)) { b.y = ty * T; b.vy = Math.min(b.vy, 0); continue; }
        nx = b.vx > 0 ? tx * T - hw : (tx + 1) * T + hw;
        h.wall = b.vx > 0 ? 1 : -1; h.wallTile = [tx, ty];
        b.vx = 0;
        break;
      }
    }
  }
  nx = Math.max(hw, Math.min(G.w * T - hw, nx));
  b.x = nx;
  // ── y ──
  let ny = b.y + b.vy * dt;
  const l = b.x - hw + 1, r = b.x + hw - 1;
  if (b.vy < 0) {
    const head = ny - b.h;
    const ty = Math.floor(head / T);
    let hit = false;
    for (let tx = Math.floor(l / T); tx <= Math.floor(r / T); tx++) {
      const c = cell(G, tx, ty);
      if (isBlock(c)) { hit = true; h.head.push([tx, ty]); }
    }
    // corner correction: a head that clips a block's corner by up to 4 px slides past it
    if (hit && opts.corner) {
      for (const d of [1, -1, 2, -2, 3, -3, 4, -4]) {
        if (!headBlocked(G, b.x + d, head, hw) && !sideBlocked(G, b.x + d, b.y, b.h, hw)) { b.x += d; hit = false; h.head.length = 0; break; }
      }
    }
    if (hit) { h.vyBefore = b.vy; ny = (ty + 1) * T + b.h; b.vy = 0; }
    b.ground = false; b.plat = null; b.slope = false;
    b.y = ny;
    return h;
  }
  // falling or standing: find the highest floor crossed this step
  const py = b.y;
  let floor = Infinity, fcode = 0, fcell: [number, number] | null = null, fplat: Plat | null = null, onSlope = false;
  // slopes at the foot centre take precedence
  const cx = Math.floor(b.x / T);
  for (let ty = Math.floor((py - 8) / T); ty <= Math.floor((ny + 8) / T); ty++) {
    const c = cell(G, cx, ty);
    if (!isSlope(c)) continue;
    const s = slopeSurface(c, cx, ty, b.x);
    if (py <= s + 8 && (ny >= s || (wasGround && ny >= s - 8))) { if (s < floor) { floor = s; fcode = c; fcell = [cx, ty]; onSlope = true; } }
  }
  if (!onSlope) {
    for (let tx = Math.floor(l / T); tx <= Math.floor(r / T); tx++) {
      for (let ty = Math.floor(py / T); ty <= Math.floor(ny / T); ty++) {
        const c = cell(G, tx, ty);
        if (!isTop(c)) continue;
        const s = ty * T;
        // off the top of a slope onto a one-way ledge at the same height he may arrive a few px below its top
        const ok = isBlock(c) ? py <= s + 4 : py <= s + (wasGround ? 6 : 0.5);
        if (ok && ny >= s && s < floor) { floor = s; fcode = c; fcell = [tx, ty]; }
      }
    }
    // the base of a slope seen from the side: the flat block under a slope's low end counts as floor
  }
  if (!opts.noPlats) for (const p of G.plats) {
    if (!p.on) continue;
    if (b.x + hw <= p.x || b.x - hw >= p.x + p.w) continue;
    const s = p.y;
    const up = wasGround ? 6 : 0;   // step-up: walk onto a platform a few px higher (a bobbing boat, a bascule leaf)
    if (py <= s + 1 + Math.max(0, p.dy) + up && ny >= s && s < floor) { floor = s; fcode = -1; fcell = null; fplat = p; onSlope = false; }
  }
  if (floor < Infinity) {
    h.vyBefore = b.vy;
    ny = floor; b.vy = 0;
    if (!wasGround) h.landed = true;
    h.landTile = fcode; h.landCell = fcell;
    b.ground = true; b.plat = fplat; b.slope = onSlope;
    if (fplat) fplat.ridden = true;
  } else { b.ground = false; b.plat = null; b.slope = false; }
  b.y = ny;
  return h;
}

/** Overlap tests at points (water, climb, hazards). */
export function codeAt(G: Grid, x: number, y: number) { return cell(G, Math.floor(x / T), Math.floor(y / T)); }

function headBlocked(G: Grid, x: number, headY: number, hw: number) {
  const ty = Math.floor(headY / T);
  for (let tx = Math.floor((x - hw + 1) / T); tx <= Math.floor((x + hw - 1) / T); tx++) if (isBlock(cell(G, tx, ty))) return true;
  return false;
}
function sideBlocked(G: Grid, x: number, y: number, h: number, hw: number) {
  for (let ty = Math.floor((y - h + 1) / T); ty <= Math.floor((y - 1) / T); ty++) for (let tx = Math.floor((x - hw) / T); tx <= Math.floor((x + hw - 0.001) / T); tx++) if (isBlock(cell(G, tx, ty))) return true;
  return false;
}
