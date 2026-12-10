// 🧪 How many potions the village shop sells a hero a day (director 23 Nov: potions were far too plentiful — CBT heroes held
// up to 10,000 — make them scarcer so the market sells them). Shared by the shop, the VIP remote buy and the VIP auto-buy;
// counted on the server per Thai day, in the same `shopDay` record as the daily mana shards.
import type { GameState } from '../core/state';
import { dayKey } from './daily';

export const SHOP_POT_DAILY: Record<string, number> = { hp_potion: 40, hp_potion_l: 15, hp_potion_x: 15, mp_potion: 30, mp_potion_l: 15, hp_potion_g: 20, mp_potion_g: 20 };   // (✦ divine potions: director 4 Dec)
type SD = GameState & { shopDay?: { d: string; shards: number; pots?: Record<string, number> } };
function day(s: GameState, now: number) { const p = s as SD, d = dayKey(now); if (p.shopDay?.d !== d) p.shopDay = { d, shards: 0 }; p.shopDay.pots ??= {}; return p.shopDay; }
/** how many more of this potion the shop sells today (Infinity: not a capped potion) */
export function potLeft(s: GameState, id: string, now = Date.now()) { const cap = SHOP_POT_DAILY[id]; return cap === undefined ? Infinity : Math.max(0, cap - (day(s, now).pots![id] ?? 0)); }
/** (server) count n bought */
export function potBought(s: GameState, id: string, n: number, now = Date.now()) { if (SHOP_POT_DAILY[id] === undefined) return; const sd = day(s, now); sd.pots![id] = (sd.pots![id] ?? 0) + n; }
