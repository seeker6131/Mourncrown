// 🎄 The Christmas tree event (director 13 Dec): 14 Dec 00:00 → 17 Dec 00:00 Thai time. Every monster on every map may drop a
// Christmas tree (often — the rate is never shown); players give the trees to the village elder: each tree pays the giver some
// EXP, and the whole server's count climbs a ladder of EXP bonuses for everyone — x1.2 → x1.5 → x1.8 → x2.0 → x2.2
// (director: "the more trees, the more EXP — the whole server helps"). A step reached stays until the event ends.
// The server decides everything (server/worker.ts xmasDo): the drop (handlers.ts kill), the count (D1 kv), the EXP.
import type { GameState } from '../core/state';
import { countItem, removeItem } from './inventory';
import { gainExp, expToNext } from './stats';

export const XMAS_FROM = Date.UTC(2026, 11, 13, 17, 0), XMAS_UNTIL = Date.UTC(2026, 11, 16, 17, 0);   // (the old XMAS_FROM in fashionAura.ts is the aura gift — another thing)
export const XMAS_ID = XMAS_FROM;
export const xmasOpen = (now = Date.now()) => now >= XMAS_FROM && now < XMAS_UNTIL;
export const XMAS_ITEM = 'xmas_tree';
/** (never shown) a tree on a monster kill */
export const XMAS_DROP = 1;   // (director 13 Dec: "drops easily — goals in the hundreds of thousands", "few players — make it easy to farm": every monster)
/** (never shown) how many trees one monster gives: 2, sometimes 3; a golden monster / a boss ×5 */
export const xmasQty = (rnd: () => number, big: boolean) => (2 + (rnd() < 0.5 ? 1 : 0)) * (big ? 5 : 1);
/** the whole server's trees → the EXP bonus for everyone (pct added to the EXP bonus: +20% = x1.2) */
export const XMAS_STEPS = [{ at: 100000, pct: 20 }, { at: 200000, pct: 50 }, { at: 300000, pct: 80 }, { at: 450000, pct: 100 }, { at: 600000, pct: 120 }];
/** each tree given: this share of the hero's level's EXP */
export const XMAS_EXP_K = 0.0001;   // (many trees now: 10,000 given = one level)
/** the server's count as the server / the game last read it (server/worker.ts xmasState, ui xmasFetch) */
export const XMAS = { total: 0 };
export const xmasStep = (total: number) => { let i = -1; XMAS_STEPS.forEach((s, j) => { if (total >= s.at) i = j; }); return i; };
export const xmasPct = (total: number) => { const i = xmasStep(total); return i < 0 ? 0 : XMAS_STEPS[i].pct; };
/** the EXP bonus in force now (systems/weekEv.ts weekEvExp adds it) */
export const xmasExpNow = (now = Date.now()) => (xmasOpen(now) ? xmasPct(XMAS.total) : 0);

export interface XmasMe { ev: number; given: number }
export function xmasMe(s: GameState): XmasMe {
  const v = s as GameState & { xmas?: XmasMe };
  if (!v.xmas || v.xmas.ev !== XMAS_ID) v.xmas = { ev: XMAS_ID, given: 0 };
  return v.xmas;
}
/** (server) give n trees to the elder (all checks before anything is taken) */
export function xmasGive(s: GameState, nIn: unknown, now = Date.now()) {
  if (!xmasOpen(now)) return { refused: 'closed' as const };
  const have = countItem(s, XMAS_ITEM), n = Math.min(have, Math.max(0, Math.floor(Number(nIn) || 0)));
  if (n < 1) return { refused: 'none' as const };
  removeItem(s, XMAS_ITEM, n);
  const exp = Math.max(1, Math.round(expToNext(Math.min(s.level, 99)) * XMAS_EXP_K * n)), levels = gainExp(s, exp);
  const me = xmasMe(s); me.given += n;
  return { ok: true as const, n, exp, levels, given: me.given, left: countItem(s, XMAS_ITEM) };
}
