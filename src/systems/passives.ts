// ⭐ Passive skills (director 23 Nov: "add passive skills to spend skill points on — points pile up"). Four for each class,
// always on, 10 levels each; a level costs more points the higher it goes (1,1,1,2,2,2,3,3,3,4 = 22 a passive, 88 for all
// four) — a real use for the points the active skills (max 10) leave over. They stay through a form change (the active
// skills' points come back then, these do not need to). Only fighting stats: no gold / EXP / drop bonus (no inflation).
import type { GameState } from '../core/state';
import type { ClassId } from '../data/classes';

export type PStat = 'atk' | 'matk' | 'def' | 'hp' | 'mp' | 'crit' | 'aspd' | 'leech' | 'evade' | 'dbl';
export interface PassiveDef { id: string; cls: ClassId; icon: string; name: string; stat: PStat; /** per level: % (atk/matk/def/hp/mp/aspd), points of % (crit/leech/evade/dbl) */ per: number; desc: string }
export const PASSIVE_MAX = 10;
/** points for the level after `lv` (lv 0 → 1 costs 1 … lv 9 → 10 costs 4) */
export const passiveCost = (lv: number) => lv < 3 ? 1 : lv < 6 ? 2 : lv < 9 ? 3 : 4;

export const PASSIVES: PassiveDef[] = [
  { id: 'ps_might', cls: 'sword', icon: '⚔', name: 'พลังดาบ', stat: 'atk', per: 1.5, desc: 'พลังโจมตี' },
  { id: 'ps_edge', cls: 'sword', icon: '🗡', name: 'คมดาบ', stat: 'crit', per: 0.8, desc: 'โอกาสคริติคอล' },
  { id: 'ps_blood', cls: 'sword', icon: '🩸', name: 'กระหายเลือด', stat: 'leech', per: 0.6, desc: 'ดูดเลือด' },
  { id: 'ps_body', cls: 'sword', icon: '💪', name: 'ร่างเหล็ก', stat: 'hp', per: 2, desc: 'เลือดสูงสุด' },
  { id: 'pa_eye', cls: 'archer', icon: '🎯', name: 'ตาเหยี่ยว', stat: 'crit', per: 1, desc: 'โอกาสคริติคอล' },
  { id: 'pa_quick', cls: 'archer', icon: '🏹', name: 'ปล่อยลูกไว', stat: 'aspd', per: 1.5, desc: 'ความเร็วโจมตี' },
  { id: 'pa_draw', cls: 'archer', icon: '💥', name: 'แรงน้าว', stat: 'atk', per: 1.2, desc: 'พลังโจมตี' },
  { id: 'pa_wind', cls: 'archer', icon: '🏹', name: 'ยิงเบิ้ล', stat: 'dbl', per: 1.5, desc: 'โอกาสยิงเบิ้ล' },   // (director 27 Nov: was ฝีเท้าลม / dodge — a second arrow on a normal shot; same id so the points stay)
  { id: 'pm_arcane', cls: 'mage', icon: '🔮', name: 'พลังเวท', stat: 'matk', per: 1.5, desc: 'พลังเวท' },
  { id: 'pm_focus', cls: 'mage', icon: '✨', name: 'สมาธิ', stat: 'crit', per: 0.8, desc: 'โอกาสคริติคอล' },
  { id: 'pm_mana', cls: 'mage', icon: '💧', name: 'ธารมานา', stat: 'mp', per: 4, desc: 'มานาสูงสุด' },
  { id: 'pm_ward', cls: 'mage', icon: '🛡', name: 'เกราะเวท', stat: 'def', per: 1.5, desc: 'พลังป้องกัน' },
  { id: 'pt_iron', cls: 'cleric', icon: '🛡', name: 'ผิวเหล็ก', stat: 'def', per: 2, desc: 'พลังป้องกัน' },
  { id: 'pt_vital', cls: 'cleric', icon: '❤', name: 'พลังชีวิต', stat: 'hp', per: 2.5, desc: 'เลือดสูงสุด' },
  { id: 'pt_wrath', cls: 'cleric', icon: '🔨', name: 'โทสะ', stat: 'atk', per: 1, desc: 'พลังโจมตี' },
  { id: 'pt_drain', cls: 'cleric', icon: '🩸', name: 'เลือดลม', stat: 'leech', per: 0.5, desc: 'ดูดเลือด' },
];
export const PASSIVE_BY_ID: Record<string, PassiveDef> = Object.fromEntries(PASSIVES.map(p => [p.id, p]));
export const classPassives = (cls: ClassId) => PASSIVES.filter(p => p.cls === cls);

type PS = GameState & { passive?: Record<string, number> };
export const passiveLv = (s: GameState, id: string) => Math.max(0, Math.min(PASSIVE_MAX, Math.floor((s as PS).passive?.[id] ?? 0)));
/** what the hero's passives add (only its own class's count) */
export function passiveBonus(s: GameState): Record<PStat, number> {
  const out: Record<PStat, number> = { atk: 0, matk: 0, def: 0, hp: 0, mp: 0, crit: 0, aspd: 0, leech: 0, evade: 0, dbl: 0 };
  for (const p of classPassives(s.cls)) out[p.stat] += passiveLv(s, p.id) * p.per;
  return out;
}
/** (server) one level up: its own class, below the top, enough points */
export function upPassive(s: GameState, id: string): boolean {
  const p = PASSIVE_BY_ID[id]; if (!p || p.cls !== s.cls) return false;
  const lv = passiveLv(s, id), cost = passiveCost(lv);
  if (lv >= PASSIVE_MAX || (s.skillPts ?? 0) < cost) return false;
  s.skillPts -= cost; ((s as PS).passive ??= {})[id] = lv + 1;
  return true;
}
/** 🔄 (director 23 Nov) every point back — the form's skills and the passives: the first time free (the skill balance
 *  change of 23 Nov), then gold by level (a gold sink, never diamonds) */
export const RESET_GOLD_PER_LV = 300;
export const resetCost = (s: GameState) => ((s as PS & { spReset?: number }).spReset ?? 0) > 0 ? s.level * RESET_GOLD_PER_LV : 0;
export function pointsSpent(s: GameState) {
  const act = Object.values(s.skillLv ?? {}).reduce((a, lv) => a + Math.max(0, (Number(lv) || 1) - 1), 0);
  let pas = 0; for (const [id, lv0] of Object.entries((s as PS).passive ?? {})) { if (!PASSIVE_BY_ID[id]) continue; for (let l = 0; l < Math.min(PASSIVE_MAX, Number(lv0) || 0); l++) pas += passiveCost(l); }
  return act + pas;
}
export function resetPoints(s: GameState): { ok: true; back: number; gold: number } | { refused: string } {
  const back = pointsSpent(s); if (!back) return { refused: 'none' };
  const gold = resetCost(s); if (s.gold < gold) return { refused: 'gold' };
  s.gold -= gold; s.skillLv = {}; (s as PS).passive = {}; /* (an empty field, not a deleted one: a deleted field never reached the game, which kept showing MAX — 24 Nov) */ s.skillPts = (s.skillPts ?? 0) + back;
  const r = s as PS & { spReset?: number }; r.spReset = (r.spReset ?? 0) + 1;
  return { ok: true, back, gold };
}
/** the text of one passive's effect at a level */
export const passiveText = (p: PassiveDef, lv: number) => `${p.desc} +${Math.round(lv * p.per * 10) / 10}%`;
