// VIP loot settings (players asked, director: VIP only): for each GEAR rarity, pick it up / dismantle it into mana shards on
// pickup / leave it on the ground (29 Nov: one choice per rarity, no limits). Materials, potions and other items are
// always picked up. Safety ("อย่าให้เสีย"): Legend / SL are always picked up and never dismantled; set gear is never dismantled.
import type { GameState } from '../core/state';
import { vipActive } from './premium';

/** the rarities "pick up" can name: Common, Uncommon, Rare, Super Rare — and 5 (SL) alone = "none of those" (Legend / SL: always kept) */
export const LOOT_RARS = [0, 1, 2, 3];
export const LOOT_DIS_MAX = 4;
/** the rarities "dismantle on pickup" can name: up to Legend (director 28 Nov — VIP asked; SL is never dismantled) */
export const DIS_RARS = [0, 1, 2, 3, 4];
export interface LootOpt { /** gear rarities picked up ([] = all; [5] = only Legend / SL) */ keep: number[]; /** gear rarities dismantled on pickup ([] = none) */ dis: number[]; /** gear rarities sold to the shop on pickup ([] = none — director 13 Dec: VIP auto-sell) */ sell: number[]; /** set pieces of those rarities too (player report 18 Nov: the bag filled with Rare set pieces) */ disSet: boolean }
const list = (v: unknown, old: (n: number) => number[], rars: number[]): number[] => {
  if (typeof v === 'number') return old(v);   // (the first version kept one number: "this rarity and up" / "this and lower")
  return Array.isArray(v) ? [...new Set(v.map(Number).filter(n => rars.includes(n)))].sort() : [];
};
export const lootOpt = (s: GameState): LootOpt => {
  const o = (s as GameState & { lootOpt?: { keep?: unknown; dis?: unknown; sell?: unknown; disSet?: unknown } }).lootOpt ?? {};
  const dis = list(o.dis, d => LOOT_RARS.filter(r => r <= d), DIS_RARS);
  return { keep: list(o.keep, k => k <= 0 ? [] : LOOT_RARS.filter(r => r >= k), [...LOOT_RARS, 5]), dis, sell: list(o.sell, () => [], DIS_RARS).filter(r => !dis.includes(r)), disSet: !!o.disSet };
};
/** 🧭 what happens to dropped gear of one rarity (director 29 Nov: one clear choice per rarity instead of two tick lists) */
/** 🛡 (player ผัดไข่เค็ม 15 Dec: "pressed sell, nothing sold — only after reopening the game") the settings ride WITH the bag
 *  sell / dismantle action: the save that carries them may reach the server after it. A player's own setting (lootOpt is one
 *  of the save's client keys anyway), read back through lootOpt() so a junk value comes out clean. */
export function lootOptFrom(s: GameState, lo: unknown) {
  if (!lo || typeof lo !== 'object') return;
  (s as GameState & { lootOpt?: LootOpt }).lootOpt = lootOpt({ lootOpt: lo } as unknown as GameState);
}
export type LootSt = 'keep' | 'dis' | 'sell' | 'skip';
export function lootState(s: GameState, rar: number): LootSt {
  if (rar >= 5) return 'keep';
  const o = lootOpt(s);
  if (o.dis.includes(rar)) return 'dis';
  if (o.sell.includes(rar)) return 'sell';
  if (rar === 4) return 'keep';
  return o.keep.length && !o.keep.includes(rar) ? 'skip' : 'keep';
}
/** write the two lists back from one choice per rarity. Set pieces of a "dismantle" rarity: dismantled too (disSet), else
 *  picked up and kept (they are on the pick-up list) — never quietly left on the ground */
function writeOpt(s: GameState, sts: LootSt[], disSet: boolean) {
  const dis = DIS_RARS.filter(r => sts[r] === 'dis'), sell = DIS_RARS.filter(r => sts[r] === 'sell');
  const kl = LOOT_RARS.filter(r => sts[r] === 'keep' || ((sts[r] === 'dis' || sts[r] === 'sell') && !disSet));
  (s as GameState & { lootOpt?: LootOpt }).lootOpt = { keep: kl.length === LOOT_RARS.length ? [] : kl.length ? kl : [5], dis, sell, disSet };
}
/** set one rarity's choice; false = not allowed (SL is always kept; Legend is never left on the ground) */
export function setLootState(s: GameState, rar: number, st: LootSt): boolean {
  if (rar >= 5 || rar < 0 || (rar === 4 && st === 'skip')) return false;
  const sts = DIS_RARS.map(r => r === rar ? st : lootState(s, r));
  writeOpt(s, sts, lootOpt(s).disSet); return true;
}
/** set pieces: dismantle them too, or keep them (default) */
export function toggleDisSet(s: GameState) { const on = !lootOpt(s).disSet; writeOpt(s, DIS_RARS.map(r => lootState(s, r)), on); return on; }
/** (device) send with a pickup: set pieces may be dismantled too */
export const lootDisSet = (s: GameState, now = Date.now()) => vipActive(s, now) && lootOpt(s).disSet;
/** (device) leave this drop on the ground: VIP, gear, a rarity not ticked and not to be dismantled — a set piece of a dismantle
 *  rarity counts as "not to be dismantled" unless set pieces are ticked too (player report 25 Nov: "keeps picking up everything":
 *  low set pieces were picked up, then kept because sets are not dismantled) */
export const lootSkip = (s: GameState, gear: boolean, rar: number, now = Date.now(), set = false) => {
  if (!gear || rar > 3) return false;   // (player request 15 Dec: "leave low gear on the ground" for everyone — VIP keeps dismantle / sell)
  const o = lootOpt(s), ds = o.dis.includes(rar) || o.sell.includes(rar); if (ds && !vipActive(s, now)) return false;   // (a VIP dismantle / sell choice after VIP ran out: picked up and kept, as the panel shows)
  return o.keep.length > 0 && !o.keep.includes(rar) && !(ds && (!set || o.disSet));
};
/** (device) the rarities to dismantle, sent with a pickup — undefined when not VIP / none ticked */
export const lootDis = (s: GameState, now = Date.now()) => { const d = lootOpt(s).dis; return vipActive(s, now) && d.length ? d : undefined; };
/** (device) the rarities to sell, sent with a pickup — undefined when not VIP / none ticked */
export const lootSell = (s: GameState, now = Date.now()) => { const d = lootOpt(s).sell; return vipActive(s, now) && d.length ? d : undefined; };
/** (server) sell a drop of rarity `rar`? (SL never) */
export const sellMatch = (sell: unknown, rar: number) => rar <= LOOT_DIS_MAX && Array.isArray(sell) && sell.map(Number).includes(rar);
/** (device) the pickup arguments: what the VIP setting does with this drop */
export function pickArgs(s: GameState, did: number) {
  const dis = lootDis(s), sell = lootSell(s), a: { did: number; dis?: number[]; sell?: number[]; dset?: boolean } = { did };
  if (dis) a.dis = dis; if (sell) a.sell = sell; if ((dis || sell) && lootDisSet(s)) a.dset = true;
  return a;
}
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
