// The viewer's hand on The Library's clock.
//
// Untouched, the sequence plays itself ('auto'). A scroll, a drag or ↑/↓ takes the clock:
// time glides to where the hand sends it, holds there ('hold') and, after a few idle
// seconds, plays on from that frame. ←/→ (and a horizontal swipe) cut to the next or
// previous book, whose arrival transition carries the cut. Space, or the play control,
// pauses ('paused') until pressed again. A scrub that runs off the end of a book snaps to
// the next one's opening (or back into the previous one's last moments) and the wheel is
// held briefly so a trackpad's momentum can't skip a book.
//
// Everything advances in update(dt), so the same controller runs on the frame clock live
// and on the script's clock when filming (render mode).

import { SCENES, STARTS, TOTAL, sceneAt } from './scenes';

export type NavMode = 'auto' | 'hold' | 'paused';

const SEC_PER_PX = 0.011;      // a wheel notch (~100 px) moves about a second
const RESUME = 3.5;            // idle seconds before a scrubbed hold plays on
const SNAP_LOCK = 0.7;         // seconds the wheel is held after snapping to another book
const SWIPE_X = 140;           // accumulated horizontal wheel px that turns a page
const DETENT = 220;            // px pushed past a book's end (or start) before it turns

export class Nav {
  t: number;
  mode: NavMode;
  clock = 0;                   // monotonic seconds of update(), for the painter's transitions
  jumps = 0;                   // bumps on every discontinuity, so the music re-syncs
  touched = false;             // the viewer has driven the clock at least once
  private target: number | null = null;
  private idle = 0;
  private lock = 0;
  private accX = 0;
  private push = 0;
  // the pointer: target and eased value, -1..1 across the frame (y up), and its strength
  ptr = { x: 0, y: 0, a: 0 };
  private ptrTo = { x: 0, y: 0, a: 0 };

  constructor(t: number, public reduced = false, paused = false) {
    this.t = t;
    this.mode = paused ? 'paused' : 'auto';
  }

  get scene() { return sceneAt(Math.max(0, this.t)); }
  get scrubbing() { return this.target !== null || this.mode === 'hold'; }

  private take() {
    this.touched = true;
    this.idle = 0;
    if (this.mode === 'auto') this.mode = 'hold';
  }

  /** Scroll by dy pixels (positive = forward in time), as a wheel or a vertical drag does. */
  scroll(dy: number) {
    if (!dy || this.clock < this.lock) return;
    this.take();
    const base = this.target ?? Math.max(0, this.t);
    const i = sceneAt(base);
    const to = base + dy * SEC_PER_PX;
    const start = STARTS[i], end = i < SCENES.length - 1 ? STARTS[i + 1] : TOTAL;
    // a book's opening and ending are detents: time rests there, and only a further,
    // deliberate push turns the page
    const over = to >= end - 0.05 ? 1 : to < start + 0.02 ? -1 : 0;
    const atEdge = over > 0 ? base >= end - 0.06 : base <= start + 0.03;
    if (!over || !atEdge || Math.sign(dy) !== over) this.push = 0;
    else {
      this.push += dy;
      if (Math.abs(this.push) > DETENT) {
        this.push = 0;
        if (over > 0 && i < SCENES.length - 1) return this.cut(i + 1);
        if (over < 0 && i > 0) return this.cut(i - 1, Math.max(STARTS[i - 1] + 0.02, start - 2));
      }
    }
    this.target = Math.max(start + 0.02, Math.min(end - 0.05, to));
    if (i === 0) this.target = Math.max(0, Math.min(end - 0.05, to));
  }

  /** Horizontal wheel travel: enough of it turns to the next or previous book. */
  swipe(dx: number) {
    if (this.clock < this.lock) { this.accX = 0; return; }
    this.accX += dx;
    if (Math.abs(this.accX) > SWIPE_X) { const d = Math.sign(this.accX); this.accX = 0; this.book(d); }
  }

  /** Next (+1) or previous (-1) book; play resumes there unless paused. */
  book(d: number) {
    this.touched = true;
    const i = Math.max(0, Math.min(SCENES.length - 1, this.scene + d));
    if (i === this.scene && d !== 0) return;
    this.cut(i);
    if (this.mode === 'hold') this.mode = 'auto';
  }

  private cut(i: number, at = STARTS[i] + 0.02) {
    this.t = at;
    this.target = null;
    this.idle = 0;
    this.jumps++;
    this.lock = this.clock + SNAP_LOCK;
  }

  /** Jump to an absolute time (replay). */
  seek(t: number) { this.t = t; this.target = null; this.jumps++; this.mode = 'auto'; }

  toggle() {
    this.touched = true;
    this.mode = this.mode === 'auto' ? 'paused' : 'auto';
    this.target = null;
    this.jumps++;   // resuming from a hold or pause re-syncs the music
  }

  /** Pointer in normalised frame coordinates, -1..1, y up; a = 0 when it leaves. */
  point(x: number, y: number, a = 1) {
    this.ptrTo.x = Math.max(-1, Math.min(1, x));
    this.ptrTo.y = Math.max(-1, Math.min(1, y));
    this.ptrTo.a = this.reduced ? 0 : a;
  }

  /** Advance dt seconds. Returns the scene time that passed (>= 0, for the particle step). */
  update(dt: number): number {
    this.clock += dt;
    const e = 1 - Math.exp(-dt * 2.4);
    this.ptr.x += (this.ptrTo.x - this.ptr.x) * e;
    this.ptr.y += (this.ptrTo.y - this.ptr.y) * e;
    this.ptr.a += (this.ptrTo.a - this.ptr.a) * (1 - Math.exp(-dt * 1.2));
    if (this.target !== null) {
      const prev = this.t;
      const k = this.reduced ? 1 : 1 - Math.exp(-dt * 7);
      this.t += (this.target - this.t) * k;
      if (Math.abs(this.target - this.t) < 2e-3) { this.t = this.target; this.target = null; }
      this.idle = 0;
      return Math.abs(this.t - prev);
    }
    if (this.mode === 'hold') {
      this.idle += dt;
      if (this.idle > RESUME) { this.mode = 'auto'; this.jumps++; }
      return 0;
    }
    if (this.mode === 'auto') { this.t += dt; return dt; }
    return 0;
  }
}
