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
/** a winner waits this long before winning again (old saves: luckyAt + this) */
export const LUCKY_REST_MS = 15 * 864e5;
/** (director 28 Nov: "quietly block them from getting sets again until 10-15 days have passed — tell no one") after a win: no set
 *  pieces at all, from anything, for 10-15 days (random) — the drops still come, only without a set */
export const LUCKY_REST_MIN = 10 * 864e5, LUCKY_REST_MAX = 15 * 864e5;
const untilOf = (s: GameState) => { const v = s as { luckyUntil?: number; luckyAt?: number }; return v.luckyUntil ?? (v.luckyAt ? v.luckyAt + LUCKY_REST_MS : 0); };
/** resting after a lucky set: no set pieces now */
export const setBlocked = (s: GameState, now: number) => untilOf(s) > now;
/** the rest after a win, from now */
export const luckyRestEnd = (now: number, rnd: () => number) => now + LUCKY_REST_MIN + Math.floor(rnd() * (LUCKY_REST_MAX - LUCKY_REST_MIN));
/** (director 4 Dec: "no drop may give a whole 3-piece set at once") the lucky set gives ONE piece of the set */
export const LUCKY_PIECES = 1;
/** the chance a dungeon clear draws (the set of the 3 days may still be taken already) */
export const LUCKY_TRY = 0.02;
export const luckySlot = (now: number) => Math.floor((now + 7 * 3600000) / LUCKY_SLOT_MS);
export const luckyReady = (s: GameState, now: number) => !setBlocked(s, now);
/** the rarity: mostly Super Rare, sometimes Legend, rarely SL */
export const luckyRar = (rnd: () => number) => { const r = rnd(); return r < 0.10 ? 5 : r < 0.40 ? 4 : 3; };   // (SL ×2 — director 5 Dec)
/** three pieces of set `set`, each a different gear slot (weapons lean to the hero's class) */
export function luckyPieces(rnd: () => number, rar: number, cls: string | undefined, set: string): MailLoot[] {
  const slots = [...GEAR_SLOTS].sort(() => rnd() - 0.5).slice(0, LUCKY_PIECES);
  return slots.map(slot => { const b = pickBase(rnd, rar, cls, slot), g = makeGear(rnd, b.id, rar); return { id: b.id, qty: 1, rar, aff: g.aff, set }; });
}
