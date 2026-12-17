// 📣 The post-to-promote event (director 30 Nov): a player posts about the game and sends the post to the admins; the admins
// check it in the back office and send 10 event boxes a post (no limit on posts — the admins check and pay by hand). The box
// is opened by the server only, with the shown odds (plain %, director 30 Nov: rates as % only). SL gear and a full Legend set can come
// out — gear goes to the mailbox (a full bag never loses it). The box cannot be traded or sold on the market (bound).
// The back office can switch the event off (D1 kv 'promo_on'): the glowing button disappears; boxes already owned still open.
import type { GameState } from '../core/state';
import { addItem } from './inventory';
import { GEAR_SLOTS } from '../data/items';
import { DROP_SETS } from '../data/sets';
import { pickBase, makeGear } from './loot';
import { addLootMail, type MailLoot } from './mail';

export const PROMO = 'promo_box';
/** boxes for one checked post */
export const PROMO_PER_POST = 10;
/** at most this many a press */
export const PROMO_MAX = 100;
/** a player's posts waiting for an admin at once / sent in a day (no limit on posts — this only stops a flood of pictures) */
export const PROMO_WAIT_MAX = 5, PROMO_DAY_MAX = 20;

export type PromoKind = 'sl' | 'set' | 'pick_sr' | 'pick_rare' | 'secret_box' | 'hp_potion_l' | 'mana_shard' | 'gold' | 'tonic_exp';
/** the odds, shown in the game exactly as they are (sum 100) */
export const PROMO_RATES: { k: PromoKind; pct: number; qty?: number; gold?: [number, number] }[] = [
  { k: 'sl', pct: 3 },   // (director 1 Dec: the Legend set comes more often than SL)
  { k: 'set', pct: 8 },
  { k: 'pick_sr', pct: 5, qty: 1 },
  { k: 'pick_rare', pct: 8, qty: 1 },
  { k: 'secret_box', pct: 10, qty: 1 },
  { k: 'hp_potion_l', pct: 12, qty: 10 },
  { k: 'mana_shard', pct: 20, qty: 10 },
  { k: 'gold', pct: 31, gold: [20000, 50000] },
  { k: 'tonic_exp', pct: 3, qty: 1 },
];

export function promoRoll(rnd: () => number): (typeof PROMO_RATES)[number] {
  let r = rnd() * 100;
  for (const x of PROMO_RATES) { r -= x.pct; if (r < 0) return x; }
  return PROMO_RATES[PROMO_RATES.length - 1];
}

export interface PromoResult { n: number; sl: { id: string }[]; sets: { set: string }[]; items: { id: string; qty: number }[]; gold: number; mailed: boolean }

/** (server) open n boxes already taken out of the bag */
export function promoGive(s: GameState, n: number, rnd: () => number, now = Date.now()): PromoResult {
  const res: PromoResult = { n, sl: [], sets: [], items: [], gold: 0, mailed: false }, cls = (s as { cls?: string }).cls, loot: MailLoot[] = [], sum = new Map<string, number>();
  const setIds = [...DROP_SETS];
  for (let i = 0; i < n; i++) {
    const x = promoRoll(rnd);
    if (x.k === 'sl') { const b = pickBase(rnd, 5, cls), g = makeGear(rnd, b.id); loot.push({ id: b.id, qty: 1, rar: g.rar, aff: g.aff }); res.sl.push({ id: b.id }); continue; }
    if (x.k === 'set') {
      const set = setIds[Math.floor(rnd() * setIds.length)], slots = [...GEAR_SLOTS].sort(() => rnd() - 0.5).slice(0, 1);   // (director 4 Dec: never a whole set at once — one piece)
      for (const slot of slots) { const b = pickBase(rnd, 4, cls, slot), g = makeGear(rnd, b.id); loot.push({ id: b.id, qty: 1, rar: g.rar, aff: g.aff, set }); }
      res.sets.push({ set }); continue;
    }
    if (x.k === 'gold') { res.gold += Math.round((x.gold![0] + rnd() * (x.gold![1] - x.gold![0])) / 100) * 100; continue; }
    sum.set(x.k, (sum.get(x.k) ?? 0) + (x.qty ?? 1));
  }
  s.gold += res.gold;
  for (const [id, qty] of sum) { if (addItem(s, id, qty)) res.items.push({ id, qty }); else loot.push({ id, qty }); }   // (no room: into the letter too)
  if (loot.length) {
    // (a letter holds the gear: never lost on a full bag)
    for (let i = 0; i < loot.length; i += 12) addLootMail(s, { from: '📣 อีเวนต์โพสต์ชวนเพื่อน', title: '🎁 ของจากกล่องอีเวนต์', text: 'ของรางวัลจากกล่องอีเวนต์โพสต์ — กดรับได้เลย' }, loot.slice(i, i + 12), now);
    res.mailed = true;
  }
  return res;
}
