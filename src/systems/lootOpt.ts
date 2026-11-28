// VIP loot settings (players asked, director: VIP only, tick up to 3 rarities each): which GEAR rarities to pick up (the
// rest stays on the ground) and which to dismantle into mana shards on pickup. Materials, potions and other items are
// always picked up. Safety ("อย่าให้เสีย"): Legend / SL are always picked up and never dismantled; set gear is never dismantled.
import type { GameState } from '../core/state';
import { vipActive } from './premium';

/** the rarities the settings can tick: Common, Uncommon, Rare, Super Rare (Legend / SL: always kept) */
export const LOOT_RARS = [0, 1, 2, 3];
export const LOOT_MAX = 3;
export const LOOT_DIS_MAX = 4;
/** the rarities "dismantle on pickup" can tick: up to Legend (director 28 Nov — VIP asked; SL is never dismantled) */
export const DIS_RARS = [0, 1, 2, 3, 4];
export const DIS_MAX = 4;
export interface LootOpt { /** gear rarities picked up ([] = all) */ keep: number[]; /** gear rarities dismantled on pickup ([] = none) */ dis: number[]; /** set pieces of those rarities too (player report 18 Nov: the bag filled with Rare set pieces) */ disSet: boolean }
const list = (v: unknown, old: (n: number) => number[], rars = LOOT_RARS, max = LOOT_MAX): number[] => {
  if (typeof v === 'number') return old(v);   // (the first version kept one number: "this rarity and up" / "this and lower")
  return Array.isArray(v) ? [...new Set(v.map(Number).filter(n => rars.includes(n)))].sort().slice(0, max) : [];
};
export const lootOpt = (s: GameState): LootOpt => {
  const o = (s as GameState & { lootOpt?: { keep?: unknown; dis?: unknown; disSet?: unknown } }).lootOpt ?? {};
  return { keep: list(o.keep, k => k <= 0 ? [] : LOOT_RARS.filter(r => r >= k)), dis: list(o.dis, d => LOOT_RARS.filter(r => r <= d), DIS_RARS, DIS_MAX), disSet: !!o.disSet };
};
/** tick / untick one rarity; false = already 3 ticked */
export function toggleLoot(s: GameState, which: 'keep' | 'dis', rar: number): boolean {
  const o = lootOpt(s), l = o[which], i = l.indexOf(rar);
  const rars = which === 'dis' ? DIS_RARS : LOOT_RARS, max = which === 'dis' ? DIS_MAX : LOOT_MAX;
  if (i >= 0) l.splice(i, 1); else { if (l.length >= max || !rars.includes(rar)) return false; l.push(rar); l.sort(); }
  (s as GameState & { lootOpt?: LootOpt }).lootOpt = o; return true;
}
/** set pieces: dismantle them too, or keep them (default) */
export function toggleDisSet(s: GameState) { const o = lootOpt(s); o.disSet = !o.disSet; (s as GameState & { lootOpt?: LootOpt }).lootOpt = o; return o.disSet; }
/** (device) send with a pickup: set pieces may be dismantled too */
export const lootDisSet = (s: GameState, now = Date.now()) => vipActive(s, now) && lootOpt(s).disSet;
/** (device) leave this drop on the ground: VIP, gear, a rarity not ticked and not to be dismantled — a set piece of a dismantle
 *  rarity counts as "not to be dismantled" unless set pieces are ticked too (player report 25 Nov: "keeps picking up everything":
 *  low set pieces were picked up, then kept because sets are not dismantled) */
export const lootSkip = (s: GameState, gear: boolean, rar: number, now = Date.now(), set = false) => {
  if (!gear || rar > 3 || !vipActive(s, now)) return false;
  const o = lootOpt(s); return o.keep.length > 0 && !o.keep.includes(rar) && !(o.dis.includes(rar) && (!set || o.disSet));
};
/** (device) the rarities to dismantle, sent with a pickup — undefined when not VIP / none ticked */
export const lootDis = (s: GameState, now = Date.now()) => { const d = lootOpt(s).dis; return vipActive(s, now) && d.length ? d : undefined; };
/** (server) dismantle a drop of rarity `rar`? `dis` = a list (or the first version's "this and lower" number) */
export const disMatch = (dis: unknown, rar: number) => rar <= LOOT_DIS_MAX && (Array.isArray(dis) ? dis.map(Number).includes(rar) : typeof dis === 'number' && dis >= 0 && rar <= Math.floor(dis));
/** what dismantling gives (the same as the bag's dismantle button: by the item's own rarity) */
export const dismantleYield = (defRarity: number, upg = 0) => ({ shards: ([1, 1, 2, 4, 8, 20][defRarity] ?? 1) + upg, cores: defRarity >= 4 ? 2 : defRarity >= 3 ? 1 : 0 });
/** (server) gear put straight into the bag — the dungeon chest, a tower boss floor: the VIP dismantle setting holds there too
 *  (player report 28 Nov: "my things still don't dismantle" — set pieces from those chests skipped it). null = keep it */
export function autoDis(s: GameState, defRarity: number, rar: number, set: boolean, now: number) {
  if (!vipActive(s, now)) return null;
  const o = lootOpt(s); if (set && !o.disSet) return null;
  return disMatch(o.dis, rar) ? dismantleYield(defRarity) : null;
}
