// 🎁 Secret Box (director 23 Nov): dropped by Fallen Heaven monsters (more by its boss), kept and opened many at once, or
// sold on the market. The wings inside come by a SERVER-WIDE count, not by luck per box: every SBOX_L-th box opened in the
// whole server holds a Legend wing, every SBOX_SL-th an SL wing, every SBOX_X-th a Limited wing (the higher tier wins when
// they meet). Every other box holds a small prize. The count is kept by the server (D1 kv 'sbox_n'); never shown in the game.
import type { GameState } from '../core/state';
import { addItem } from './inventory';
import { WINGS } from '../data/wings';
import type { WingTier } from '../data/wings';

export const SBOX = 'secret_box';
export const SBOX_L = 10000, SBOX_SL = 30000, SBOX_X = 100000;
/** at most this many boxes a press */
export const SBOX_MAX = 100;
/** drop chances (never shown): a Fallen Heaven monster; its boss gives the one who strikes it down a few, helpers maybe one */
export const SBOX_DROP = 0.02, SBOX_BOSS_KILLER = 3, SBOX_BOSS_HELP = 0.35;

/** 📅 (director 23 Nov) the whole server finds only 100-200 boxes a day — the day's number is picked from the day itself */
export function sboxDayCap(day: string) { let h = 2166136261; for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return 100 + (h % 101); }
/** the wing tiers inside the boxes numbered prev+1 .. total (server-wide numbers) */
export function sboxMilestones(prev: number, total: number): WingTier[] {
  const out: WingTier[] = [];
  for (let m = (Math.floor(prev / SBOX_L) + 1) * SBOX_L; m <= total; m += SBOX_L) out.push(m % SBOX_X === 0 ? 'X' : m % SBOX_SL === 0 ? 'SL' : 'L');
  return out;
}
/** the small prizes (a mix: never ten of the same) */
const FILL: { id: string; qty: [number, number]; w: number }[] = [
  { id: 'mana_shard', qty: [1, 3], w: 30 }, { id: 'hp_potion_l', qty: [1, 3], w: 16 }, { id: 'mp_potion', qty: [2, 4], w: 12 }, { id: 'scroll_return', qty: [1, 2], w: 10 },
  { id: 'tonic_stamina', qty: [1, 1], w: 6 }, { id: 'tonic_exp', qty: [1, 1], w: 8 }, { id: 'abyss_shard', qty: [1, 1], w: 6 }, { id: 'ancient_core', qty: [1, 1], w: 4 }, { id: 'pick_rare', qty: [1, 1], w: 5 }, { id: 'pick_sr', qty: [1, 1], w: 1 },
];
const DUP: Record<WingTier, number> = { L: 15, SL: 40, X: 80 };
export interface SboxResult { n: number; wings: { id: string; tier: WingTier; stars?: number }[]; items: { id: string; qty: number }[]; gold: number }
/** (server) give what n boxes hold: these milestone wings + small prizes for the rest */
export function sboxGive(s: GameState, n: number, tiers: WingTier[], rnd: () => number): SboxResult {
  const p = s as GameState & { wings?: string[]; stars?: number }, res: SboxResult = { n, wings: [], items: [], gold: 0 };
  for (const t of tiers) {
    const pool = WINGS.filter(w => w.tier === t && !w.season), fresh = pool.filter(w => !(p.wings ?? []).includes(w.id)), w = (fresh.length ? fresh : pool)[Math.floor(rnd() * (fresh.length ? fresh : pool).length)];
    if ((p.wings ?? []).includes(w.id)) { p.stars = (p.stars ?? 0) + DUP[t]; res.wings.push({ id: w.id, tier: t, stars: DUP[t] }); }
    else { (p.wings ??= []).push(w.id); res.wings.push({ id: w.id, tier: t }); }
  }
  const sum = new Map<string, number>(), tot = FILL.reduce((a, f) => a + f.w, 0);
  for (let i = 0; i < n - tiers.length; i++) {
    if (rnd() < 0.3) { const g = Math.round(150 + rnd() * 350); res.gold += g; continue; }
    let r = rnd() * tot, f = FILL[0]; for (const q of FILL) { r -= q.w; if (r < 0) { f = q; break; } }
    const qty = f.qty[0] + Math.floor(rnd() * (f.qty[1] - f.qty[0] + 1)); sum.set(f.id, (sum.get(f.id) ?? 0) + qty);
  }
  s.gold += res.gold;
  for (const [id, qty] of sum) { if (addItem(s, id, qty)) res.items.push({ id, qty }); else { res.gold += 300 * qty; s.gold += 300 * qty; } }   // (no room: gold instead)
  return res;
}
