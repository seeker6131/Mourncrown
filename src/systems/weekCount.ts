// 🏆 The weekly counters (systems/weekly.ts has the boards and the payout). Kept apart so the kill pay / gainExp can count
// without pulling in the mailbox.
import type { GameState } from '../core/state';

const DAY = 86400000, WEEK = 7 * DAY, BKK = 7 * 3600000;
/** the week number: weeks start Monday 00:00 Bangkok time (1 Jan 1970 was a Thursday: +3 days) */
export const weekId = (now: number) => Math.floor((now + BKK + 3 * DAY) / WEEK);
/** when week w ends (ms) */
export const weekEnd = (w: number) => (w + 1) * WEEK - BKK - 3 * DAY;

export type WkBoard = 'kills' | 'lv' | 'pvp' | 'tower';
export interface Wk { w: number; kills: number; lv: number; pvp: number; /** 🗼 the highest tower floor cleared this week */ tower?: number }
type WS = GameState & { wk?: Wk; wkPrev?: Wk };

/** this week's counters (a new week: last week's are kept in wkPrev for the payout, the new ones start at 0) */
export function wkOf(s: GameState, now = Date.now()): Wk {
  const p = s as WS, w = weekId(now);
  if (!p.wk || p.wk.w !== w) { if (p.wk && p.wk.w < w) p.wkPrev = p.wk; p.wk = { w, kills: 0, lv: 0, pvp: 0 }; }
  return p.wk;
}
export function wkAdd(s: GameState, k: WkBoard, n: number, now = Date.now()) { if (n > 0) { const w = wkOf(s, now); w[k] = (w[k] ?? 0) + n; } }
/** (🗼) a board that keeps the best, not a sum */
export function wkMax(s: GameState, k: WkBoard, n: number, now = Date.now()) { const w = wkOf(s, now); if (n > (w[k] ?? 0)) w[k] = n; }
/** a hero's number on a board for week w (this week's or the one kept from last week) */
export function wkValue(s: GameState, w: number, k: WkBoard) { const p = s as WS; return (p.wk?.w === w ? p.wk[k] : p.wkPrev?.w === w ? p.wkPrev[k] : 0) ?? 0; }

