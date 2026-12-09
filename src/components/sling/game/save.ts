// Sling 2: the save (localStorage, one versioned key). Per city: done, best stones, deaths, best time,
// and an unfinished run's last lamp (with the stones kept before it); settings (music, sfx, mute).
// Unlocking follows the journey: the first city with a pack is open, each finished city opens the next
// one that has a pack. `openAll` (a setting) opens every built city.
import { JOURNEY, PACK_BY_ID } from './cities';

export const SAVE_KEY = 'sling2-save-v1';
const MUTE_KEY = 'proto-mute';   // shared with the engine's Chip (M toggles both)

export interface LampRun { lamp: number; stones: number[]; time: number; deaths: number; sparks: number }
export interface CitySave { done: boolean; stones: number; deaths: number; bestTime: number | null; plays: number; run: LampRun | null }
export interface Settings { music: number; sfx: number; mute: boolean; openAll: boolean; openAllChosen?: boolean }
export interface SaveData { v: 1; cities: Record<string, CitySave>; settings: Settings; last: string | null; goliath: { tries: number; won: boolean } }

const blankCity = (): CitySave => ({ done: false, stones: 0, deaths: 0, bestTime: null, plays: 0, run: null });
const blank = (): SaveData => ({ v: 1, cities: {}, settings: { music: 0.7, sfx: 0.8, mute: false, openAll: true }, last: null, goliath: { tries: 0, won: false } });

export class Save {
  d: SaveData = blank();
  persist: boolean;
  constructor(persist = true) {
    this.persist = persist && typeof window !== 'undefined';
    if (!this.persist) return;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const j = JSON.parse(raw) as Partial<SaveData>;
        if (j && j.v === 1) this.d = { ...blank(), ...j, settings: { ...blank().settings, ...(j.settings || {}) }, cities: j.cities || {}, goliath: { ...blank().goliath, ...(j.goliath || {}) } } as SaveData;
      }
      this.d.settings.mute = localStorage.getItem(MUTE_KEY) === '1';
      // for now every built city is open (David tests them in any order) unless he turned it off in Settings
      if (!this.d.settings.openAllChosen) this.d.settings.openAll = true;
    } catch { /* private mode: play without saving */ }
  }
  write() {
    if (!this.persist) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); localStorage.setItem(MUTE_KEY, this.d.settings.mute ? '1' : '0'); } catch { /* */ }
  }
  city(id: string): CitySave { return (this.d.cities[id] ||= blankCity()); }
  get s() { return this.d.settings; }

  /** Cities in the journey that have a pack (the playable ones), in order. */
  built(): string[] { return JOURNEY.filter((id) => PACK_BY_ID[id]); }
  unlocked(id: string): boolean {
    if (!PACK_BY_ID[id]) return false;
    if (this.s.openAll) return true;
    const b = this.built(), i = b.indexOf(id);
    return i === 0 || (i > 0 && this.city(b[i - 1]).done) || this.city(id).done;
  }
  /** Where Continue goes: an unfinished lamp run, else the first open unfinished city, else the last played. */
  continueTo(): string | null {
    const last = this.d.last;
    if (last && this.unlocked(last) && this.city(last).run) return last;
    const open = this.built().find((id) => this.unlocked(id) && !this.city(id).done);
    return open ?? last ?? this.built()[0] ?? null;
  }
  started() { return Object.values(this.d.cities).some((c) => c.plays > 0 || c.done); }
  totalStones() { return Object.values(this.d.cities).reduce((n, c) => n + c.stones, 0); }

  finish(id: string, r: { stones: number; deaths: number; time: number }) {
    const c = this.city(id);
    c.done = true; c.stones = Math.max(c.stones, r.stones);   // deaths are counted as they happen (died)
    void r.deaths;
    c.bestTime = c.bestTime === null ? r.time : Math.min(c.bestTime, r.time);
    c.run = null; this.d.last = id; this.write();
  }
  begin(id: string) { const c = this.city(id); c.plays++; this.d.last = id; this.write(); }
  lamp(id: string, run: LampRun) { this.city(id).run = run; this.d.last = id; this.write(); }
  clearRun(id: string) { this.city(id).run = null; this.write(); }
  died(id: string) { this.city(id).deaths++; }
  reset() { const s = this.d.settings; this.d = blank(); this.d.settings = { ...s, openAll: false }; this.write(); }
}
