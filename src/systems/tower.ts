// 🗼 The Cursed Tower, 100 floors (director 27 Nov, from a player's wish: "a 100-floor tower, the days feel empty"). One small
// room a floor: the floor's monsters wait in the hall; kill them all and the stairs up open. Every 10th floor is a boss floor
// (the land's boss + 2 guards). The monsters' level follows the FLOOR, not the hero — the top floors are far above any map.
// Progress resets every month (Bangkok time). Entering from the village starts at the last boss floor passed + 1 (a
// checkpoint); going higher needs floor after floor in one run — a fall sends you out and back to the checkpoint.
// Rewards: the first time a floor is passed this month (gold, mana shards; boss floors a set piece; titles at 50 and 100);
// a floor passed again pays a little gold only (no farming the low floors). Unlimited entries, no VIP edge (director).
// The server decides everything (src/server/handlers.ts enterMap / kill / towerClear): the game only shows it.
import type { GameState } from '../core/state';
import { TOWER, isTower, TOWER_CUR, towerBossFloor, towerLandIdx, towerLand, towerLevel, towerStage } from '../world/stages';
export { TOWER, isTower, TOWER_CUR, towerBossFloor, towerLandIdx, towerLand, towerLevel, towerStage };

export const TOWER_TOP = 100;
/** seconds for one floor */
export const TOWER_SECS = 300;
/** a floor's monsters are a little tougher again than a map of that level (HP and hits) */
export const towerK = (f: number) => 1 + f * 0.006;
/** how many monsters wait on a floor (a boss floor: the boss + 2 guards) */
export const towerCount = (f: number) => towerBossFloor(f) ? 3 : Math.min(12, 5 + Math.floor(f / 12));
/** the quickest believable clear (ms) */
export const towerMinMs = (f: number) => towerBossFloor(f) ? 8000 : towerCount(f) * 700;

const BKK = 7 * 3600000;
/** this month's id (Bangkok): '2026-11' */
export const towerMonth = (now: number) => new Date(now + BKK).toISOString().slice(0, 7);
/** when this month ends (ms) */
export function towerMonthEnd(now: number) { const d = new Date(now + BKK); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - BKK; }

export interface TowerSt { m: string; best: number; /** the floor this run may go on to (after a clear), and when */ next?: { f: number; at: number }; /** a floor being climbed now (the server's memory can be lost mid-floor) */ run?: { f: number; at: number } }
type TS = GameState & { tw?: TowerSt };
/** this month's climb (a new month starts again from floor 1) */
export function towerOf(s: GameState, now = Date.now()): TowerSt {
  const p = s as TS, m = towerMonth(now);
  if (!p.tw || p.tw.m !== m) p.tw = { m, best: 0 };
  return p.tw;
}
/** the checkpoint: the floor a climb from the village starts at */
export const towerStart = (best: number) => Math.min(TOWER_TOP, Math.floor(best / 10) * 10 + 1);
/** may the hero enter floor f now? (the checkpoint or below, or the next floor right after a clear) */
export function towerMay(s: GameState, f: number, now = Date.now()): boolean {
  if (!Number.isInteger(f) || f < 1 || f > TOWER_TOP) return false;
  const t = towerOf(s, now);
  return f <= towerStart(t.best) || (!!t.next && t.next.f === f && now - t.next.at < 10 * 60000);
}

/** 🎁 the rewards (shown in the tower window; paid by the server's towerClear) */
export const towerGold = (f: number, first: boolean) => first ? (towerBossFloor(f) ? 600 + f * 60 : 150 + f * 30) : 20 * f;
export const towerShards = (f: number, first: boolean) => !first ? 0 : towerBossFloor(f) ? 3 : f % 5 === 0 ? 2 : 1;
/** the titles for the top of the tower (kept for good) */
export const TOWER_TITLES: Record<number, string> = { 50: 'tw50', 100: 'tw100' };
