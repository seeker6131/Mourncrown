// ⭐ Glory stars → 🌳 the star tree (director 3 Dec: "a skill tree at Lv100, 300 stars, 3 ways — however strong you end up
// depends on the way you choose"). ⚔ attack / 🛡 survival / 🌾 farm: ~200 stars max one branch, 300 in all, so nobody has
// everything. Never counts in PvP ("gods vs gods" stays gear + skill). Old points (atk/hp/def/crit) come back as free stars.
// ⭐ Glory stars (docs/ENDGAME.md A — director 22 Nov: "after Lv100, go"): at Lv100 the EXP keeps working. Every PARA_EXP
// of EXP = one star = one point to put into ATK (and MATK), HP, DEF or critical. Small steps, capped at PARA_MAX stars so a
// newcomer is never left behind for ever; in PvP only half of it counts (server/worker.ts /pvpstat). Counted by the server
// (gainExp runs in the server's kill), spent through act() (the server runs it again), so nothing can be faked.
import type { GameState } from '../core/state';
import { MAX_LEVEL, expToNext } from './stats';

export type ParaKey = 'atk' | 'hp' | 'def' | 'crit';
export const PARA_KEYS: ParaKey[] = ['atk', 'hp', 'def', 'crit'];
/** most stars a hero can have */
export const PARA_MAX = 300;
/** EXP for one star (flat: the stars come at a steady pace). (a function: stats.ts and this file import each other) */
export const paraExp = () => expToNext(MAX_LEVEL - 1);
/** (old) what one point gave — kept for old saves' display only */
export const PARA_PER: Record<ParaKey, number> = { atk: 0.3, hp: 0.4, def: 0.3, crit: 0.1 };
/** the first reset is free, after that it costs diamonds */
export const TREE_RESET_DIA = 300;
/** (old name kept for imports) */
export const PARA_RESET_GOLD = 0;

export type Branch = 'atk' | 'sur' | 'farm';
export type Eff = 'atk' | 'crit' | 'critDmg' | 'boss' | 'aspd' | 'atk2' | 'hp' | 'def' | 'leech' | 'dr' | 'move' | 'body' | 'gold' | 'exp' | 'mf' | 'gold2' | 'exp2';
export interface TNode { id: string; br: Branch; eff: Eff; max: number; per: number; req: number; icon: string; name: string; unit: string }
/** req = stars already in this branch before the node opens */
export const TREE: TNode[] = [
  { id: 'a1', br: 'atk', eff: 'atk', max: 50, per: 0.4, req: 0, icon: '⚔', name: 'พลังโจมตี', unit: '%' },
  { id: 'a2', br: 'atk', eff: 'crit', max: 25, per: 0.2, req: 0, icon: '💥', name: 'โอกาสคริ', unit: '%' },
  { id: 'a3', br: 'atk', eff: 'critDmg', max: 40, per: 1, req: 25, icon: '🔥', name: 'แรงคริ', unit: '%' },
  { id: 'a4', br: 'atk', eff: 'boss', max: 40, per: 1, req: 50, icon: '👹', name: 'ดาเมจบอส', unit: '%' },
  { id: 'a5', br: 'atk', eff: 'aspd', max: 25, per: 0.4, req: 75, icon: '⚡', name: 'ความเร็วตี', unit: '%' },
  { id: 'a6', br: 'atk', eff: 'atk2', max: 20, per: 0.5, req: 150, icon: '🌟', name: 'หัตถ์เทพ (ATK)', unit: '%' },
  { id: 's1', br: 'sur', eff: 'hp', max: 50, per: 0.5, req: 0, icon: '❤', name: 'พลังชีวิต', unit: '%' },
  { id: 's2', br: 'sur', eff: 'def', max: 50, per: 0.4, req: 0, icon: '🛡', name: 'ป้องกัน', unit: '%' },
  { id: 's3', br: 'sur', eff: 'move', max: 10, per: 1, req: 25, icon: '👟', name: 'ความเร็วเดิน', unit: '%' },
  { id: 's4', br: 'sur', eff: 'leech', max: 25, per: 0.1, req: 50, icon: '🩸', name: 'ดูดเลือด', unit: '%' },
  { id: 's5', br: 'sur', eff: 'dr', max: 25, per: 0.2, req: 75, icon: '🌀', name: 'ลดดาเมจที่ได้รับ', unit: '%' },   // (director 16 Dec: dodge out of the game — the same points now soften every hit)
  { id: 's6', br: 'sur', eff: 'body', max: 40, per: 0.5, req: 125, icon: '🌟', name: 'กายเทพ (HP+DEF)', unit: '%' },
  { id: 'f1', br: 'farm', eff: 'gold', max: 50, per: 1, req: 0, icon: '💰', name: 'ทองจากมอน', unit: '%' },
  { id: 'f2', br: 'farm', eff: 'exp', max: 50, per: 1, req: 0, icon: '📘', name: 'EXP', unit: '%' },
  { id: 'f3', br: 'farm', eff: 'mf', max: 50, per: 1, req: 25, icon: '🍀', name: 'โชคดรอป', unit: '' },
  { id: 'f4', br: 'farm', eff: 'gold2', max: 25, per: 1, req: 100, icon: '🌟', name: 'ทองเทพ', unit: '%' },
  { id: 'f5', br: 'farm', eff: 'exp2', max: 25, per: 1, req: 100, icon: '🌟', name: 'EXP เทพ', unit: '%' },
];
export const TREE_BY_ID: Record<string, TNode> = Object.fromEntries(TREE.map(n => [n.id, n]));
export const BRANCHES: { id: Branch; icon: string; name: string }[] = [{ id: 'atk', icon: '⚔', name: 'สายโจมตี' }, { id: 'sur', icon: '🛡', name: 'สายอึด' }, { id: 'farm', icon: '🌾', name: 'สายฟาร์ม' }];

export interface Para { lv: number; exp: number; pts: Record<ParaKey, number>; tree?: Record<string, number>; resets?: number }
type PS = GameState & { para?: Para; diamonds?: number };
export function paraOf(s: GameState): Para {
  const p = s as PS;
  p.para ??= { lv: 0, exp: 0, pts: { atk: 0, hp: 0, def: 0, crit: 0 } };
  for (const k of PARA_KEYS) p.para.pts[k] = 0;   // (old points: every one back as a free star)
  p.para.tree ??= {};
  return p.para;
}
const treeOf = (s: GameState) => (s as PS).para?.tree ?? {};
export const rankOf = (s: GameState, id: string) => Math.max(0, Math.min(TREE_BY_ID[id]?.max ?? 0, Math.floor(treeOf(s)[id] ?? 0)));
export const branchUsed = (s: GameState, br: Branch) => TREE.filter(n => n.br === br).reduce((a, n) => a + rankOf(s, n.id), 0);
/** read only (no state written): stars, points used / free */
export function paraView(s: GameState) {
  const p = (s as PS).para, lv = p?.lv ?? 0, used = TREE.reduce((a, n) => a + rankOf(s, n.id), 0);
  return { lv, exp: p?.exp ?? 0, used, free: Math.max(0, lv - used), resets: p?.resets ?? 0 };
}
/** (stats) the bonus from the tree; k < 1 = PvP: nothing counts */
export function treeBonus(s: GameState, k = 1) {
  const o: Record<Eff, number> = { atk: 0, crit: 0, critDmg: 0, boss: 0, aspd: 0, atk2: 0, hp: 0, def: 0, leech: 0, dr: 0, move: 0, body: 0, gold: 0, exp: 0, mf: 0, gold2: 0, exp2: 0 };
  if (k < 1) return o;
  for (const n of TREE) o[n.eff] += rankOf(s, n.id) * n.per;
  return o;
}
/** (old name) ATK / HP / DEF / crit % from the tree */
export function paraBonus(s: GameState, k = 1) {
  const t = treeBonus(s, k);
  return { atk: t.atk, hp: t.hp + t.body, def: t.def + t.body, crit: t.crit };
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
/** (server) put n free stars into one node of the tree */
export function treeSpend(s: GameState, id: string, n = 1): { ok: true; free: number } | { refused: string } {
  const node = TREE_BY_ID[String(id)]; if (!node) return { refused: 'kind' };
  if (s.level < MAX_LEVEL) return { refused: 'level' };
  if (branchUsed(s, node.br) < node.req) return { refused: 'locked' };
  const want = Math.max(1, Math.min(PARA_MAX, Math.floor(Number(n) || 1)));
  if (rankOf(s, id) + want > node.max) return { refused: 'max' };
  if (paraView(s).free < want) return { refused: 'points' };
  const p = paraOf(s); p.tree![id] = rankOf(s, id) + want;
  return { ok: true, free: paraView(s).free };
}
/** the price of the next reset (0 = free) */
export const treeResetCost = (s: GameState) => (paraView(s).resets ? TREE_RESET_DIA : 0);
/** (server) every star back: the first time free, then diamonds */
export function treeReset(s: GameState): { ok: true; cost: number } | { refused: string } {
  if (!paraView(s).used) return { refused: 'none' };
  const cost = treeResetCost(s), p = s as PS;
  if ((p.diamonds ?? 0) < cost) return { refused: 'diamonds' };
  p.diamonds = (p.diamonds ?? 0) - cost; const q = paraOf(s); q.tree = {}; q.resets = (q.resets ?? 0) + 1;
  return { ok: true, cost };
}
/** (old names: the server still answers old clients) */
export const paraSpend = (_s: GameState, _k: ParaKey, _n = 1): { refused: string } => ({ refused: 'kind' });
export const paraReset = (s: GameState) => treeReset(s);
