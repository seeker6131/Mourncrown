// 🤝 Player trade (director 23 Nov): two heroes put items and gold on the table, both lock, both confirm, the server swaps.
// The server holds what each side locked (escrow, D1 table `trades`) — the swap can never make or lose an item:
//   lock    → the offer leaves the bag (and its fee) and is written to the trade in ONE database step with the save
//   done    → each side takes the OTHER side's locked offer into its bag (once — a flag in the same database step)
//   cancel  → each side takes its OWN locked offer back (fee too)
// What can be traded: what the market sells (bag items, not equipped, not the selector chests) and gold. Diamonds, VIP, wings,
// mounts, pets, titles and plates are not bag items, so they never leave their owner.
import type { GameState, InvItem } from '../core/state';
import { itemDef, ITEMS } from '../data/items';
import { addItem, isEquipped, removeUid } from './inventory';
import { invSize } from '../core/state';

export const TRADE_LV = 10, TRADE_AGE_DAYS = 0,   // (director 11 Dec: no account-age wait — Lv10 is enough)
  TRADE_DAILY = 10, TRADE_SLOTS = 6;
/** the fee (director: "not too dear") — 5% of the gold you give + 20 gold an item; burned (a gold sink), given back on a cancel */
export const TRADE_FEE_PCT = 0.05, TRADE_FEE_ITEM = 20;
/** an unanswered or unfinished trade ends by itself after this long */
export const TRADE_TTL = 10 * 60000;

export type TItem = Omit<InvItem, 'uid'> & { uid: number };
export interface Offer { items: TItem[]; gold: number }
export const EMPTY: Offer = { items: [], gold: 0 };
/** 📜 a trade with a wing / mount deed in it: 10% of the gold (director 26 Nov) */
export const TRADE_FEE_TOK = 0.1;
export const tradeFee = (o: Offer) => Math.ceil(Math.max(0, o.gold) * (o.items.some(t => ITEMS[t.id]?.tok) ? TRADE_FEE_TOK : TRADE_FEE_PCT)) + TRADE_FEE_ITEM * o.items.length;
/** can this bag item go on the table */
export const tradable = (s: GameState, it: InvItem) => !isEquipped(s, it.uid) && itemDef(it.id).pick === undefined && !itemDef(it.id).bound && !!ITEMS[it.id];

/** the hero's wish (uids + quantities + gold) checked against the bag: the offer, or why not */
export function checkOffer(s: GameState, raw: { items?: { uid: number; qty: number }[]; gold?: number }): Offer | 'item' | 'slots' | 'gold' {
  const list = Array.isArray(raw.items) ? raw.items : [], out: TItem[] = [], seen = new Set<number>();
  if (list.length > TRADE_SLOTS) return 'slots';
  for (const w of list) {
    const uid = Math.floor(Number(w?.uid)), it = s.inventory.find(i => i.uid === uid);
    if (!it || seen.has(uid) || !tradable(s, it)) return 'item';
    seen.add(uid);
    const q = Math.floor(Number(w?.qty)), qty = Math.max(1, Math.min(Number.isFinite(q) ? q : 1, it.qty));
    out.push({ uid, id: it.id, qty, upg: it.upg, ...(it.rar !== undefined ? { rar: it.rar } : {}), ...(it.aff ? { aff: it.aff } : {}), ...(it.set ? { set: it.set } : {}) });
  }
  const g = Math.floor(Number(raw.gold)), gold = Number.isFinite(g) ? Math.max(0, g) : 0, o: Offer = { items: out, gold };
  if (gold + tradeFee(o) > s.gold) return 'gold';
  return o;
}
/** (lock) take the offer and its fee out of the bag — false (and nothing taken) if the bag no longer holds it */
export function takeOffer(s: GameState, o: Offer): boolean {
  const fee = tradeFee(o);
  if (s.gold < o.gold + fee) return false;
  for (const t of o.items) { const it = s.inventory.find(i => i.uid === t.uid); if (!it || it.id !== t.id || it.qty < t.qty || !tradable(s, it)) return false; }
  for (const t of o.items) removeUid(s, t.uid, t.qty);
  s.gold -= o.gold + fee;
  return true;
}
/** the bag spaces an offer needs (a stack already in the bag needs none) */
export function slotsFor(s: GameState, o: Offer) { return o.items.filter(t => !(itemDef(t.id).stack && s.inventory.some(i => i.id === t.id))).length; }
export const roomFor = (s: GameState, o: Offer) => invSize(s) - s.inventory.length >= slotsFor(s, o);
/** put an offer into the bag (+ its gold, + the fee back when it is one's own offer coming home) */
export function giveOffer(s: GameState, o: Offer, feeBack = false) {
  for (const t of o.items) addItem(s, t.id, t.qty, t.upg, { rar: t.rar, aff: t.aff, set: t.set });
  s.gold += o.gold + (feeBack ? tradeFee(o) : 0);
}
/** the Thai day a time falls in (for the daily limit) */
export const tradeDayStart = (now: number) => Math.floor((now + 7 * 3600000) / 86400000) * 86400000 - 7 * 3600000;
