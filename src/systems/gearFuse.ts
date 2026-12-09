// 🔥 Gear fusion — the smelter (director 2 Dec: "a fusion system — less inflation"; 7 Dec: a permanent building of its own,
// with the players' ideas: hyaii "10 → 1 at every step, it may come out a set piece", Tom / KY "let set pieces go in").
// 10 or more spare pieces of one rarity become ONE piece of the next: Rare → Super Rare → Legend → SL; plain SL → an SL set piece (9 Dec; never SSL: SSL
// stays rare). Set pieces go in too. Every piece past 10 (up to FUSE_MAX) raises the chance the new piece is a set piece
// (director 7 Dec: "the more you put in, the higher the %") — the numbers are never shown, only a luck bar.
// The pieces put in are gone (their +, rolls) — the game ends up with fewer pieces. The new one: the slot the player picks,
// the hero's own class line, fresh rolls, +0. Not worn, not blessed; in the village; the server alone decides
// (server/handlers.ts gearFuse; the back office switch kv 'fuse_on').
import type { GameState } from '../core/state';
import { itemDef, isGearType, GEAR_SLOTS, type EquipSlot } from '../data/items';
import { DROP_SETS } from '../data/sets';
import { isEquipped, addItem } from './inventory';
import { GEAR_BASES, makeGear, rarOf } from './loot';
import { GOD_IDS } from './divine';
import { weekEvFuseK } from './weekEv';
/** the gold of one fusion now (🎉 the smelter weekend: half price) */
export const fuseGold = (r: number, now = Date.now()) => Math.round((FUSE_GOLD[r] ?? 0) * weekEvFuseK(now));

/** pieces needed at least, by the rarity put in (Rare / Super Rare / Legend) */
export const FUSE_NEED: Record<number, number> = { 2: 10, 3: 10, 4: 10, 5: 6 };
/** 💠 (director 9 Dec, player hyaii: "SL → SL set") SL pieces that are not set pieces: 3–6 of them become ONE SL set piece
 *  (director 9 Dec, later: "100% — exactly 6, fewer does not work") exactly 6 plain SL → one SL set piece, always — the rarity stays SL, SSL is never made here */
export const FUSE_SL = 5;
/** at most this many pieces in one fusion (the extra ones only raise the set chance) */
export const FUSE_MAX = 30;
/** the most pieces for one fusion of this rarity (SL: 6 = a sure set piece) */
export const fuseMax = (r: number) => r === FUSE_SL ? 6 : FUSE_MAX;
/** what a fusion of this rarity gives: the next rarity — SL stays SL */
export const fuseOut = (r: number) => r === FUSE_SL ? FUSE_SL : r + 1;
/** gold for one fusion, by the rarity put in */
export const FUSE_GOLD: Record<number, number> = { 2: 5000, 3: 20000, 4: 100000, 5: 300000 };
/** (secret) the chance the new piece is a set piece: with the fewest pieces → with FUSE_MAX pieces, by the rarity put in */
const SET_LO: Record<number, number> = { 2: 0.05, 3: 0.08, 4: 0.1, 5: 1 }, SET_HI: Record<number, number> = { 2: 0.4, 3: 0.5, 4: 0.6, 5: 1 };
export const fuseSetChance = (r: number, n: number) => SET_LO[r] === undefined ? 0 : SET_LO[r] + (SET_HI[r] - SET_LO[r]) * Math.max(0, Math.min(1, (n - FUSE_NEED[r]) / Math.max(1, fuseMax(r) - FUSE_NEED[r])));
/** the luck bar (0–1) shown in the smelter — how far from the fewest to the most pieces */
export const fuseLuck = (r: number, n: number) => FUSE_NEED[r] ? (fuseMax(r) === FUSE_NEED[r] ? 1 : Math.max(0, Math.min(1, (n - FUSE_NEED[r]) / (fuseMax(r) - FUSE_NEED[r])))) : 0;
export type FuseFail = 'count' | 'item' | 'equipped' | 'blessed' | 'rarity' | 'mixed' | 'slot' | 'gold';
/** can this piece go in: gear of Rare / Super Rare / Legend (set pieces too), not worn, not blessed, not GOD */
export function fuseOk(s: GameState, uid: number): FuseFail | null {
  const it = s.inventory.find(i => i.uid === uid); if (!it) return 'item';
  const d = itemDef(it.id); if (!isGearType(d.type) || GOD_IDS.has(it.id)) return 'item';
  if (isEquipped(s, uid)) return 'equipped';
  if ((it.dv ?? 0) > 0) return 'blessed';
  if (FUSE_NEED[rarOf(it)] === undefined) return 'rarity';
  return rarOf(it) === FUSE_SL && it.set ? 'rarity' : null;   // (an SL set piece stays: only the plain SL go in)
}
const rOf = (s: GameState, u: number) => rarOf(s.inventory.find(i => i.uid === u)!);
export function fuseCheck(s: GameState, uids: number[], slot: string): FuseFail | null {
  if (!uids.length) return 'count';
  for (const u of uids) { const f = fuseOk(s, u); if (f) return f; }
  const r = rOf(s, uids[0]);
  if (uids.some(u => rOf(s, u) !== r)) return 'mixed';
  if (uids.length < FUSE_NEED[r] || uids.length > fuseMax(r)) return 'count';
  if (!(GEAR_SLOTS as string[]).includes(slot)) return 'slot';
  if (s.gold < fuseGold(r)) return 'gold';
  return null;
}
/** the bases a fusion can give: next rarity, that slot, the hero's own class line (or for every class) */
export const fusePool = (rar: number, slot: string, cls: string) => GEAR_BASES.filter(d => d.rarity === rar && d.type === slot && (!d.cls || cls === 'novice' || d.cls === cls));
/** (server) fuse: the pieces and the gold go, one new piece of the next rarity comes (maybe a set piece) */
export function gearFuse(s: GameState, uidsIn: unknown, slotIn: unknown, rnd: () => number) {
  const uids = Array.isArray(uidsIn) ? [...new Set(uidsIn.map(Number))] : [], slot = String(slotIn ?? '');
  const f = fuseCheck(s, uids, slot); if (f) return { refused: f };
  const r = rOf(s, uids[0]), pool = fusePool(fuseOut(r), slot, s.cls);
  if (!pool.length) return { refused: 'slot' as FuseFail };
  const b = pool[Math.floor(rnd() * pool.length)], g = makeGear(rnd, b.id);
  const set = rnd() < fuseSetChance(r, uids.length) ? DROP_SETS[Math.floor(rnd() * DROP_SETS.length) % DROP_SETS.length] : undefined;
  s.inventory = s.inventory.filter(i => !uids.includes(i.uid)); const cost = fuseGold(r); s.gold -= cost;
  addItem(s, b.id, 1, 0, { ...g, ...(set ? { set } : {}) });   // (room is there: the pieces just left)
  const it = s.inventory[s.inventory.length - 1];
  return { ok: true as const, id: b.id, uid: it.uid, rar: fuseOut(r), gold: cost, used: uids.length, slot: slot as EquipSlot, ...(set ? { set } : {}) };
}
