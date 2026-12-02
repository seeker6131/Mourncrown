// 🔥 Gear fusion (director 2 Dec: "a fusion system — less inflation"): many spare pieces of one rarity become ONE piece of the
// next: 20 Rare → 1 Super Rare, 10 Super Rare → 1 Legend, 8 Legend → 1 SL. The pieces put in are gone (their +, rolls) — the
// game ends up with fewer pieces. The new one: the slot the player picks, the hero's own class line, fresh rolls, +0, no set.
// Only pieces not worn and not set pieces; in the village; the server alone decides (server/handlers.ts gearFuse).
import type { GameState } from '../core/state';
import { itemDef, isGearType, GEAR_SLOTS, type EquipSlot } from '../data/items';
import { isEquipped, addItem } from './inventory';
import { GEAR_BASES, makeGear } from './loot';
import { SETS } from '../data/sets';

/** pieces needed, by the rarity put in (Rare / Super Rare / Legend) */
export const FUSE_NEED: Record<number, number> = { 2: 20, 3: 10, 4: 8, 5: 4 };
/** gold for one fusion, by the rarity put in */
export const FUSE_GOLD: Record<number, number> = { 2: 5000, 3: 20000, 4: 100000, 5: 300000 };
/** (director 2 Dec, from a player's idea: "a % for a set on the fusion page — the set is random") the chance the new piece is a
 *  set piece, by the rarity put in; 4 SL → 1 SL set piece, always (the set is random — never the one you want for sure) */
export const FUSE_SET: Record<number, number> = { 2: 0.05, 3: 0.08, 4: 0.12, 5: 1 };
/** the rarity a fusion gives: one up — SL stays SL (and becomes a set piece) */
export const fuseTo = (r: number) => Math.min(5, r + 1);
export type FuseFail = 'count' | 'item' | 'equipped' | 'set' | 'rarity' | 'mixed' | 'slot' | 'gold';
/** can this piece go in: gear of Rare / Super Rare / Legend / SL, not worn, not a set piece */
export function fuseOk(s: GameState, uid: number): FuseFail | null {
  const it = s.inventory.find(i => i.uid === uid); if (!it) return 'item';
  const d = itemDef(it.id); if (!isGearType(d.type)) return 'item';
  if (isEquipped(s, uid)) return 'equipped';
  if (it.set) return 'set';
  return FUSE_NEED[d.rarity] === undefined ? 'rarity' : null;
}
export function fuseCheck(s: GameState, uids: number[], slot: string): FuseFail | null {
  if (!uids.length) return 'count';
  for (const u of uids) { const f = fuseOk(s, u); if (f) return f; }
  const r = itemDef(s.inventory.find(i => i.uid === uids[0])!.id).rarity;
  if (uids.some(u => itemDef(s.inventory.find(i => i.uid === u)!.id).rarity !== r)) return 'mixed';
  if (uids.length !== FUSE_NEED[r]) return 'count';
  if (!(GEAR_SLOTS as string[]).includes(slot)) return 'slot';
  if (s.gold < FUSE_GOLD[r]) return 'gold';
  return null;
}
/** the bases a fusion can give: next rarity, that slot, the hero's own class line (or for every class) */
export const fusePool = (rar: number, slot: string, cls: string) => GEAR_BASES.filter(d => d.rarity === rar && d.type === slot && (!d.cls || cls === 'novice' || d.cls === cls));
/** (server) fuse: the pieces and the gold go, one new piece of the next rarity comes */
export function gearFuse(s: GameState, uidsIn: unknown, slotIn: unknown, rnd: () => number) {
  const uids = Array.isArray(uidsIn) ? [...new Set(uidsIn.map(Number))] : [], slot = String(slotIn ?? '');
  const f = fuseCheck(s, uids, slot); if (f) return { refused: f };
  const r = itemDef(s.inventory.find(i => i.uid === uids[0])!.id).rarity, to = fuseTo(r), pool = fusePool(to, slot, s.cls);
  if (!pool.length) return { refused: 'slot' as FuseFail };
  const b = pool[Math.floor(rnd() * pool.length)], g = makeGear(rnd, b.id), sets = Object.keys(SETS);
  const set = rnd() < FUSE_SET[r] ? sets[Math.floor(rnd() * sets.length)] : undefined;
  s.inventory = s.inventory.filter(i => !uids.includes(i.uid)); s.gold -= FUSE_GOLD[r];
  addItem(s, b.id, 1, 0, { ...g, ...(set ? { set } : {}) });   // (room is there: the pieces just left)
  const it = s.inventory[s.inventory.length - 1];
  return { ok: true as const, id: b.id, uid: it.uid, rar: to, gold: FUSE_GOLD[r], used: uids.length, slot: slot as EquipSlot, ...(set ? { set } : {}) };
}
