// 🗡 Changing a weapon to another class line (director 30 Nov, player Hizeds: "I changed class — my weapon is useless now").
// One weapon becomes the weapon of the SAME rarity of another class line, keeping its +, its rolls and its set (ATK rolls turn
// into MATK when it becomes a mage's weapon, and back). Paid with diamonds + gold by rarity — an SL weapon sells for real money,
// so its price stays near a new one's (director). No lock after: free to trade (director: free). In the village; the
// server alone decides (server/handlers.ts wpnConvert).
import type { GameState } from '../core/state';
import { ITEMS, itemDef, type ItemDef } from '../data/items';
import { isEquipped, clampVitals } from './inventory';

export interface CvCost { dia: number; gold: number }
/** price by rarity: Rare or lower / Super Rare / Legend / SL */
export function cvCost(rarity: number): CvCost {
  return rarity >= 5 ? { dia: 250, gold: 90000 } : rarity >= 4 ? { dia: 120, gold: 70000 } : rarity >= 3 ? { dia: 60, gold: 50000 } : { dia: 30, gold: 30000 };
}
export const CV_LINES = ['sword', 'archer', 'mage', 'cleric', 'assassin'] as const;
/** the weapon of class line `cls` with this rarity (each line has one per rarity) */
export function cvTarget(rarity: number, cls: string): ItemDef | undefined {
  return Object.values(ITEMS).find(d => d.type === 'weapon' && d.cls === cls && d.rarity === rarity && !d.god);
}
type CS = GameState & { diamonds?: number; freeCv?: number };
/** (director 4 Dec: one free weapon change for everyone — systems/compGift.ts) the price this hero pays now */
export const cvFree = (s: GameState) => ((s as CS).freeCv ?? 0) > 0;
export const cvCostOf = (s: GameState, rarity: number): CvCost => cvFree(s) ? { dia: 0, gold: 0 } : cvCost(rarity);
export type CvFail = 'item' | 'weapon' | 'same' | 'none' | 'equipped' | 'diamonds' | 'gold';
export function cvCheck(s: GameState, uid: number, to: string): CvFail | null {
  const it = s.inventory.find(i => i.uid === uid); if (!it) return 'item';
  const d = itemDef(it.id); if (d.type !== 'weapon' || !d.cls) return 'weapon';
  if (!(CV_LINES as readonly string[]).includes(to) || d.cls === to) return 'same';
  if (!cvTarget(d.rarity, to)) return 'none';
  if (isEquipped(s, uid) && to !== s.cls) return 'equipped';   // (worn: only into the hero's own class — or take it off first)
  const c = cvCostOf(s, d.rarity);
  if (((s as CS).diamonds ?? 0) < c.dia) return 'diamonds';
  if (s.gold < c.gold) return 'gold';
  return null;
}
/** (server) change the weapon; the same uid keeps its +, rolls, set, place */
export function wpnConvert(s: GameState, uid: number, to: string) {
  const f = cvCheck(s, uid, String(to)); if (f) return { refused: f };
  const it = s.inventory.find(i => i.uid === uid)!, d = itemDef(it.id), nd = cvTarget(d.rarity, to)!, cost = cvCostOf(s, d.rarity), free = cvFree(s);
  const from = it.id;
  it.id = nd.id;
  if (it.aff) { const toMage = to === 'mage', wasMage = d.cls === 'mage'; if (toMage !== wasMage) it.aff = it.aff.map(a => (toMage && a.k === 'atk' ? { ...a, k: 'matk' } : !toMage && a.k === 'matk' ? { ...a, k: 'atk' } : a)); }
  (s as CS).diamonds = ((s as CS).diamonds ?? 0) - cost.dia; s.gold -= cost.gold; if (free) (s as CS).freeCv = Math.max(0, ((s as CS).freeCv ?? 1) - 1);
  clampVitals(s);
  return { ok: true as const, from, to: nd.id, cost };
}
