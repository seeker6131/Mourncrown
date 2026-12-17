// 🎁 Secret Box (director 23 Nov): dropped by Fallen Heaven monsters (more by its boss), kept and opened many at once, or
// sold on the market. The wings inside come by a SERVER-WIDE count, not by luck per box: every SBOX_L-th box opened in the
// whole server holds a Legend wing, every SBOX_SL-th an SL wing, every SBOX_X-th a Limited wing (the higher tier wins when
// they meet). Every other box holds a small prize. The count is kept by the server (D1 kv 'sbox_n'); never shown in the game.
import type { GameState } from '../core/state';
import { addItem } from './inventory';
import { WINGS } from '../data/wings';
import type { WingTier } from '../data/wings';

export const SBOX = 'secret_box';
/** (director 23 Nov, second take: about 300 boxes a day in the whole server → a wing every ~3 days) */
export const SBOX_L = 900, SBOX_SL = 2700, SBOX_X = 9000;
/** 💎 bought in the shop, as many as you like (they count toward the day's total too) */
export const SBOX_PRICE = 10;
/** boxes the whole server may find a day (drops + bought): drops stop once the day's total reaches it */
export const SBOX_DAY = 450;   // (director 24 Nov: 450-500 a day, spread over the whole day)
/** at most this many boxes a press */
export const SBOX_MAX = 100;
/** drop chances (never shown): a Fallen Heaven monster; its boss gives the one who strikes it down a few, helpers maybe one */
export const SBOX_DROP = 0.003, SBOX_DROP_HEAVEN = 0.03, SBOX_BOSS_KILLER = 3, SBOX_BOSS_HELP = 0.35;   // (every monster map now — the day's total still caps it)

/** 📅 the day's total for the whole server (drops stop at it; bought boxes count in it) */
const hash = (t: string) => { let h = 2166136261; for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
/** (director 23 Nov: not exactly 300 — people would see the pattern) each day its own total, 300-500, picked from the day */
export function sboxDayCap(day: string) { return SBOX_DAY + (hash('d' + day) % 51); }
/** (director 24 Nov: "spread over the whole day" — the 386 of 24 Nov were all found before 6 am) how many of the day's boxes may
 *  have been found by now: the day's total shared out hour by hour (Thai time); an hour's unfound boxes carry on to the next */
export function sboxCapNow(day: string, now: number) { const h = new Date(now + 7 * 3600000).getUTCHours(); return Math.ceil(sboxDayCap(day) * (h + 1) / 24); }
/** the wing tiers inside the boxes numbered prev+1 .. total (server-wide numbers) */
// (no pattern either: the wing box of each block of SBOX_L boxes sits at its own random place in the block)
export const sboxWinAt = (block: number) => (block - 1) * SBOX_L + 1 + (hash('b' + block) % SBOX_L);
export function sboxMilestones(prev: number, total: number): WingTier[] {
  const out: WingTier[] = [], per = (t: number) => t / SBOX_L;
  for (let b = Math.max(1, Math.floor(prev / SBOX_L)); b <= Math.floor(total / SBOX_L) + 1; b++) {
    const at = sboxWinAt(b); if (at <= prev || at > total) continue;
    out.push(b % per(SBOX_X) === 0 ? 'X' : 'SL');   // (director 23 Nov: only SL and Limited wings in the box)
  }
  return out;
}
/** the small prizes (a mix: never ten of the same) */
const FILL: { id: string; qty: [number, number]; w: number }[] = [   // (director 23 Nov: cheap — and someone opening 10,000 at once must not get rich: ~10 gold and ~0.05 crystals a box on average)
  { id: 'slime_gel', qty: [1, 1], w: 22 }, { id: 'spore_cap', qty: [1, 1], w: 22 }, { id: 'wolf_pelt', qty: [1, 1], w: 18 },
  { id: 'hp_potion', qty: [1, 1], w: 15 }, { id: 'mp_potion', qty: [1, 1], w: 10 }, { id: 'scroll_return', qty: [1, 1], w: 4 }, { id: 'mana_shard', qty: [1, 1], w: 6 },
];
const DUP: Record<WingTier, number> = { L: 15, SL: 40, X: 80 };
export interface SboxResult { n: number; wings: { id: string; tier: WingTier; stars?: number }[]; items: { id: string; qty: number }[]; gold: number }
/** (server) give what n boxes hold: these milestone wings + small prizes for the rest */
export function sboxGive(s: GameState, n: number, tiers: WingTier[], rnd: () => number): SboxResult {
  const p = s as GameState & { wings?: string[]; stars?: number }, res: SboxResult = { n, wings: [], items: [], gold: 0 };
  for (const t of tiers) {
    // the box's own wing of this tier first; owned → another wing of the tier the hero lacks; all owned → star coins
    const own = (id: string) => (p.wings ?? []).includes(id), boxW = WINGS.filter(w => w.tier === t && w.box), pool = WINGS.filter(w => w.tier === t && !w.season && !w.promo && !w.invite && !w.wb && !w.td);   // (9 Dec: the 12.12 / invite wings are earned, never from a box)
    const fresh = boxW.some(w => !own(w.id)) ? boxW.filter(w => !own(w.id)) : pool.filter(w => !own(w.id)), w = fresh.length ? fresh[Math.floor(rnd() * fresh.length)] : (boxW[0] ?? pool[0]);
    if ((p.wings ?? []).includes(w.id)) { p.stars = (p.stars ?? 0) + DUP[t]; res.wings.push({ id: w.id, tier: t, stars: DUP[t] }); }
    else { (p.wings ??= []).push(w.id); res.wings.push({ id: w.id, tier: t }); }
  }
  const sum = new Map<string, number>(), tot = FILL.reduce((a, f) => a + f.w, 0);
  for (let i = 0; i < n - tiers.length; i++) {
    if (rnd() < 0.15) { const g = Math.round(10 + rnd() * 50); res.gold += g; continue; }   // (now and then a few coins)
    let r = rnd() * tot, f = FILL[0]; for (const q of FILL) { r -= q.w; if (r < 0) { f = q; break; } }
    const qty = f.qty[0] + Math.floor(rnd() * (f.qty[1] - f.qty[0] + 1)); sum.set(f.id, (sum.get(f.id) ?? 0) + qty);
  }
  s.gold += res.gold;
  for (const [id, qty] of sum) { if (addItem(s, id, qty)) res.items.push({ id, qty }); else { res.gold += 5 * qty; s.gold += 5 * qty; } }   // (no room: a few coins instead)
  return res;
}
