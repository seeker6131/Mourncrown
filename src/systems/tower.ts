// 🗼 The Cursed Tower, 100 floors (director 27 Nov, from a player's wish: "a 100-floor tower, the days feel empty"). One small
// room a floor: the floor's monsters wait in the hall; kill them all and the stairs up open. Every 10th floor is a boss floor
// (the land's boss + 2 guards). The monsters' level follows the FLOOR, not the hero — the top floors are far above any map.
// Progress resets every week (Monday 00:00 Bangkok — director 28 Nov, it was every month). Entering from the village starts at the last boss floor passed + 1 (a
// checkpoint); going higher needs floor after floor in one run — a fall sends you out and back to the checkpoint.
// Rewards: the first time a floor is passed this month (gold, mana shards; boss floors a set piece; titles at 50 and 100);
// a floor passed again pays a little gold only (no farming the low floors). Unlimited entries, no VIP edge (director).
// The server decides everything (src/server/handlers.ts enterMap / kill / towerClear): the game only shows it.
import type { GameState } from '../core/state';
import { weekId, weekEnd } from './weekCount';
import { TOWER, isTower, TOWER_CUR, towerBossFloor, towerLandIdx, towerLand, towerLandOld, towerLevel, towerStage } from '../world/stages';
export { TOWER, isTower, TOWER_CUR, towerBossFloor, towerLandIdx, towerLand, towerLandOld, towerLevel, towerStage };

export const TOWER_TOP = 100;
/** seconds for one floor (the walk down the floor's tunnel takes time) */
export const TOWER_SECS = 420;
/** a floor's monsters are a little tougher again than a map of that level (HP and hits) */
export const towerK = (f: number) => 1 + f * 0.006;
/** (director 28 Nov: "walk forward stage by stage, then warp") the packs met down the floor's tunnel, one after another */
export const towerWaves = (f: number): number[] => { const a = 3 + Math.floor(f / 30); return [a, a + 1, a + 1]; };
/** the last fight, in the hall at the tunnel's end: a boss floor's boss + 2 guards, else a bigger pack */
export const towerHall = (f: number) => towerBossFloor(f) ? 3 : 4 + Math.floor(f / 20);
/** how many monsters a floor holds in all (every one must fall for the clear) */
export const towerCount = (f: number) => towerWaves(f).reduce((a, b) => a + b, 0) + towerHall(f);
/** the quickest believable clear (ms) */
export const towerMinMs = (f: number) => towerCount(f) * 600 + (towerBossFloor(f) ? 8000 : 0);

const BKK = 7 * 3600000;
/** (director 28 Nov: "reset every week — the ranking too") this week's id (Monday 00:00 Bangkok, the weekly boards' week) */
export const towerMonth = (now: number) => 'w' + weekId(now);
/** when this week ends (ms) */
export const towerMonthEnd = (now: number) => weekEnd(weekId(now));

export interface TowerSt { m: string; best: number; /** the floor this run may go on to (after a clear), and when */ next?: { f: number; at: number }; /** a floor being climbed now (the server's memory can be lost mid-floor) */ run?: { f: number; at: number } }
type TS = GameState & { tw?: TowerSt };
/** this month's climb (a new month starts again from floor 1) */
export function towerOf(s: GameState, now = Date.now()): TowerSt {
  const p = s as TS, m = towerMonth(now);
  if (!p.tw || p.tw.m !== m) p.tw = { m, best: 0 };
  return p.tw;
}
/** the checkpoint: the floor a climb from the village starts at */
// (director 3 Dec: every floor is saved — Theok lost 9 floors to the 10-floor checkpoint)
export const towerStart = (best: number) => Math.min(TOWER_TOP, best + 1);
/** may the hero enter floor f now? (the checkpoint or below, or the next floor right after a clear) */
export function towerMay(s: GameState, f: number, now = Date.now()): boolean {
  if (!Number.isInteger(f) || f < 1 || f > TOWER_TOP) return false;
  const t = towerOf(s, now);
  return f <= towerStart(t.best) || (!!t.next && t.next.f === f && now - t.next.at < 10 * 60000);
}

/** 🎁 the rewards (shown in the tower window; paid by the server's towerClear) */
// (director 28 Nov: "a floor's reward once only — no farming") a floor passed again this month pays nothing
export const towerGold = (f: number, first: boolean) => first ? (towerBossFloor(f) ? 600 + f * 60 : 150 + f * 30) : 0;
/** 🎁 a boss floor the first time this month: Secret Boxes (wings inside — systems/secretBox.ts); floors 50 / 100: more */
export const towerBoxes = (f: number, first: boolean) => !first || !towerBossFloor(f) ? 0 : f === 100 ? 5 : f === 50 ? 3 : 1;
export const towerShards = (f: number, first: boolean) => !first ? 0 : towerBossFloor(f) ? 3 : f % 5 === 0 ? 2 : 1;
/** the titles for the top of the tower (kept for good) */
export const TOWER_TITLES: Record<number, string> = { 50: 'tw50', 100: 'tw100' };

/** (28 Nov update) a game not refreshed since the floors became tunnels still spawns the old floor (one room, the land of 20
 *  floors at a time): accepted for a day so nobody is stuck mid-climb (then it ends by itself) */
export const TOWER_OLD_UNTIL = Date.UTC(2026, 10, 29, 12);
export const towerOldCount = (f: number) => towerBossFloor(f) ? 3 : Math.min(12, 5 + Math.floor(f / 12));

