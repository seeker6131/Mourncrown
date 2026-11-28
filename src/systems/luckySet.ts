// 🍀 The lucky set (director 28 Nov: "every 3 days a set comes out — Super Rare / Legend / SL — a full 3 pieces for one person;
// whoever gets it rests that ID for 15 days"). One per 3 days for the whole server: a daily-dungeon clear may draw it (the
// server's D1 decides who is first — server/worker.ts luckyGrant). The pieces are the dungeon land's set, mailed to the winner.
// The odds are never shown.
import type { GameState } from '../core/state';
import { GEAR_SLOTS } from '../data/items';
import { pickBase, makeGear } from './loot';
import type { MailLoot } from './mail';

/** one lucky set per this long (Bangkok time) */
export const LUCKY_SLOT_MS = 3 * 864e5;
/** a winner waits this long before winning again */
export const LUCKY_REST_MS = 15 * 864e5;
/** the chance a dungeon clear draws (the set of the 3 days may still be taken already) */
export const LUCKY_TRY = 0.02;
export const luckySlot = (now: number) => Math.floor((now + 7 * 3600000) / LUCKY_SLOT_MS);
export const luckyReady = (s: GameState, now: number) => ((s as { luckyAt?: number }).luckyAt ?? 0) + LUCKY_REST_MS <= now;
/** the rarity: mostly Super Rare, sometimes Legend, rarely SL */
export const luckyRar = (rnd: () => number) => { const r = rnd(); return r < 0.05 ? 5 : r < 0.35 ? 4 : 3; };
/** three pieces of set `set`, each a different gear slot (weapons lean to the hero's class) */
export function luckyPieces(rnd: () => number, rar: number, cls: string | undefined, set: string): MailLoot[] {
  const slots = [...GEAR_SLOTS].sort(() => rnd() - 0.5).slice(0, 3);
  return slots.map(slot => { const b = pickBase(rnd, rar, cls, slot), g = makeGear(rnd, b.id, rar); return { id: b.id, qty: 1, rar, aff: g.aff, set }; });
}
