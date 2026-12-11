// ⚒ Moving the + (director 30 Nov, players llSJllSJ / BaNaNa: "a better-rolled piece dropped — move my +10 to it, don't make me
// upgrade again"). The + of one piece goes to another of the SAME rarity — any kind (11 Dec: weapon → armour / helmet / ring …); the old piece goes back to +0. Up to +15 (director 4 Dec; past +10: SL / GOD at Lv100). The divine awakening ✦ never moves. Once a day a
// character, in the village. Paid with diamonds + a little gold; SL costs about double (an SL piece sells for real money —
// director). The server alone decides (server/handlers.ts upgMove).
import type { GameState } from '../core/state';
import { itemDef, isGearType, maxUpgrade } from '../data/items';
import { dayKey } from './daily';
import { clampVitals } from './inventory';
import { isSsl } from './loot';
import type { InvItem } from '../core/state';
/** 🌈 the + a move lands with: SL → SSL always one less (director's plan), otherwise the same */
export const sslLand = (a: InvItem, b: InvItem) => !isSsl(a) && isSsl(b) ? Math.max(0, a.upg - 1) : a.upg;

export interface MoveCost { dia: number; gold: number }
/** [Legend or below, SL] for +1~5 / +6~8 / +9~10 */
const TABLE: [MoveCost, MoveCost][] = [
  [{ dia: 30, gold: 2000 }, { dia: 60, gold: 5000 }],
  [{ dia: 60, gold: 10000 }, { dia: 120, gold: 20000 }],
  [{ dia: 100, gold: 30000 }, { dia: 200, gold: 50000 }],
];
/** the price of moving +n of a piece of this rarity */
export const moveCost = (upg: number, rarity: number): MoveCost => TABLE[upg >= 9 ? 2 : upg >= 6 ? 1 : 0][rarity >= 5 ? 1 : 0];

type MS = GameState & { diamonds?: number; umv?: string };
/** already moved today (this character) */
export const movedToday = (s: GameState, now = Date.now()) => (s as MS).umv === dayKey(now);

export type MoveFail = 'down' | 'item' | 'same' | 'rarity' | 'slot' | 'none' | 'lower' | 'max' | 'today' | 'diamonds' | 'gold';
/** can the + of `from` go to `to` (null = yes) */
export function moveCheck(s: GameState, from: number, to: number, now = Date.now()): MoveFail | null {
  const a = s.inventory.find(i => i.uid === from), b = s.inventory.find(i => i.uid === to);
  if (!a || !b) return 'item';
  if (from === to) return 'same';
  const da = itemDef(a.id), db = itemDef(b.id);
  if (!isGearType(da.type) || !isGearType(db.type)) return 'item';
  // (director 11 Dec — Hizeds: "the + costs and gives the same on every piece, don't lock it to one kind") any gear piece to any other
  if (da.rarity !== db.rarity) return 'rarity';
  if (isSsl(a) && !isSsl(b)) return 'down';   // (🌈 an SSL's + never goes down to an SL — HANDOFF plan)
  if (!a.upg) return 'none';
  if (a.upg > maxUpgrade(db.rarity, s.level)) return 'max';   // (director 4 Dec: "moving goes to +15" — past +10 only SL / GOD at Lv100, as the upgrades)
  if ((b.upg ?? 0) >= sslLand(a, b)) return 'lower';
  if (movedToday(s, now)) return 'today';
  const c = moveCost(a.upg, da.rarity);
  if (((s as MS).diamonds ?? 0) < c.dia) return 'diamonds';
  if (s.gold < c.gold) return 'gold';
  return null;
}
/** (server) move it */
export function upgMove(s: GameState, from: number, to: number, now = Date.now()): { ok: true; upg: number; cost: MoveCost } | { refused: MoveFail } {
  const f = moveCheck(s, from, to, now); if (f) return { refused: f };
  const a = s.inventory.find(i => i.uid === from)!, b = s.inventory.find(i => i.uid === to)!, upg = a.upg, c = moveCost(upg, itemDef(a.id).rarity);
  (s as MS).diamonds = ((s as MS).diamonds ?? 0) - c.dia; s.gold -= c.gold;
  b.upg = sslLand(a, b); b.fl = 0; a.upg = 0; a.fl = 0;
  (s as MS).umv = dayKey(now);
  clampVitals(s);
  return { ok: true, upg, cost: c };
}
