// ⭐ Glory stars (docs/ENDGAME.md A — director 22 Nov: "after Lv100, go"): at Lv100 the EXP keeps working. Every PARA_EXP
// of EXP = one star = one point to put into ATK (and MATK), HP, DEF or critical. Small steps, capped at PARA_MAX stars so a
// newcomer is never left behind for ever; in PvP only half of it counts (server/worker.ts /pvpstat). Counted by the server
// (gainExp runs in the server's kill), spent through act() (the server runs it again), so nothing can be faked.
import type { GameState } from '../core/state';
import { MAX_LEVEL, expToNext } from './stats';

export type ParaKey = 'atk' | 'hp' | 'def' | 'crit';
export const PARA_KEYS: ParaKey[] = ['atk', 'hp', 'def', 'crit'];
/** most stars a hero can have */
export const PARA_MAX = 200;
/** EXP for one star (flat: the stars come at a steady pace). (a function: stats.ts and this file import each other) */
export const paraExp = () => expToNext(MAX_LEVEL - 1);
/** what one point gives: % of ATK and MATK / % of HP / % of DEF / crit points (percentage points) */
export const PARA_PER: Record<ParaKey, number> = { atk: 0.3, hp: 0.4, def: 0.3, crit: 0.1 };
/** gold to take every point back (to spend them again) */
export const PARA_RESET_GOLD = 50000;

export interface Para { lv: number; exp: number; pts: Record<ParaKey, number> }
type PS = GameState & { para?: Para };
export function paraOf(s: GameState): Para {
  const p = s as PS;
  p.para ??= { lv: 0, exp: 0, pts: { atk: 0, hp: 0, def: 0, crit: 0 } };
  for (const k of PARA_KEYS) p.para.pts[k] ??= 0;
  return p.para;
}
/** read only (no state written): stars, points used / free */
export function paraView(s: GameState) {
  const p = (s as PS).para, lv = p?.lv ?? 0, used = PARA_KEYS.reduce((a, k) => a + (p?.pts[k] ?? 0), 0);
  return { lv, exp: p?.exp ?? 0, used, free: Math.max(0, lv - used), pts: { atk: p?.pts.atk ?? 0, hp: p?.pts.hp ?? 0, def: p?.pts.def ?? 0, crit: p?.pts.crit ?? 0 } };
}
/** (stats) the bonus from spent points; k = how much of it counts (PvP: half) */
export function paraBonus(s: GameState, k = 1) {
  const v = paraView(s).pts;
  return { atk: v.atk * PARA_PER.atk * k, hp: v.hp * PARA_PER.hp * k, def: v.def * PARA_PER.def * k, crit: v.crit * PARA_PER.crit * k };
}
/** (gainExp at Lv100) EXP into stars; returns the stars gained */
export function paraGain(s: GameState, amount: number) {
  const p = paraOf(s); if (p.lv >= PARA_MAX) { p.exp = 0; return 0; }
  p.exp += Math.max(0, Math.round(amount)); let n = 0;
  const need = paraExp();
  while (p.exp >= need && p.lv < PARA_MAX) { p.exp -= need; p.lv++; n++; }
  if (p.lv >= PARA_MAX) p.exp = 0;
  return n;
}
/** (server) put n free points into one stat */
export function paraSpend(s: GameState, k: ParaKey, n = 1): { ok: true; free: number } | { refused: string } {
  if (!PARA_KEYS.includes(k)) return { refused: 'kind' };
  const want = Math.max(1, Math.min(PARA_MAX, Math.floor(Number(n) || 1)));
  if (paraView(s).free < want) return { refused: 'points' };
  paraOf(s).pts[k] += want;
  return { ok: true, free: paraView(s).free };
}
/** (server) every point back for gold */
export function paraReset(s: GameState): { ok: true } | { refused: string } {
  if (!paraView(s).used) return { refused: 'none' };
  if (s.gold < PARA_RESET_GOLD) return { refused: 'gold' };
  s.gold -= PARA_RESET_GOLD; const p = paraOf(s); for (const k of PARA_KEYS) p.pts[k] = 0;
  return { ok: true };
}
