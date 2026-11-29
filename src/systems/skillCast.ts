// Skill rules for the top-down game — pure (no Phaser). The scene only draws the effects.
// Online later: the server runs these (MP, cooldown, heal/shield amounts, damage) and the client just shows them.
import type { GameState } from '../core/state';
import { SKILL_BY_ID, type SkillDef } from '../data/skills';
import { derive, skillMult, calcDamage, currentSkills, skillCd } from './stats';
import { raidFlag } from './townRaid';

export type CastFail = 'cooldown' | 'mp' | 'locked';
/** (device) skills cast since the last kill sent to the server — the server counts casts from the kill (quest "use skills
 *  10 times": casting runs on the device only, so the server never saw them and the quest chain stuck there) */
export const castQ = { n: 0 };
/** Check and pay for a skill. `readyAt` = per-skill cooldown end times (ms, scene clock). */
export function beginCast(s: GameState, id: string, now: number, readyAt: Record<string, number>): SkillDef | CastFail {
  if (!currentSkills(s).includes(id)) return 'locked';
  const sk = SKILL_BY_ID[id];
  if ((readyAt[id] ?? 0) > now) return 'cooldown';
  if (!raidFlag.on) { if ((s.mp ?? 0) < sk.mp) return 'mp'; s.mp -= sk.mp; }   // (⚔ the village raid: endless mana)
  readyAt[id] = now + skillCd(s, sk);
  (s as GameState & { tdCasts?: number }).tdCasts = ((s as GameState & { tdCasts?: number }).tdCasts ?? 0) + 1;
  return sk;
}
/** a buff skill at a level (player report 24 Nov: levels did nothing for buffs — "Lv1 30%, Lv10 30%"): each level after the
 *  first makes its numbers BUFF_GROWTH stronger and it lasts BUFF_DUR_STEP longer (Lv10: x1.45, +4.5 s) */
export const BUFF_GROWTH = 0.05, BUFF_DUR_STEP = 500;
export function buffAt(sk: SkillDef, lv: number): { atk?: number; def?: number; aspd?: number; dur: number } {
  const b = sk.buff ?? { dur: 10000 }, k = 1 + BUFF_GROWTH * (Math.max(1, lv) - 1), out: { atk?: number; def?: number; aspd?: number; dur: number } = { dur: (b.dur ?? 10000) + BUFF_DUR_STEP * (Math.max(1, lv) - 1) };
  for (const key of ['atk', 'def', 'aspd'] as const) { const v = (b as Record<string, number | undefined>)[key]; if (v) out[key] = Math.round(v * k); }
  return out;
}
/** Self effects: buff (stored on the save like the old game), heal amount, shield amount. */
export function selfEffect(s: GameState, sk: SkillDef, nowMs = Date.now()): { heal?: number; shield?: number } {
  const d = derive(s), m = skillMult(s, sk.id);
  if (sk.kind === 'buff') { const b = buffAt(sk, s.skillLv?.[sk.id] ?? 1); (s as GameState & { skillBuff?: unknown }).skillBuff = { ...b, until: nowMs + b.dur }; return {}; }
  if (sk.kind === 'heal') {
    const amt = Math.round((d.maxHp * sk.power + (sk.stat === 'matk' ? d.matk * 0.8 : 0)) * m);
    const real = Math.max(0, Math.min(amt, d.maxHp - s.hp)); s.hp += real; return { heal: real };
  }
  if (sk.kind === 'shield') return { shield: Math.round(d.maxHp * sk.power * m) };
  return {};
}
/** Damage of one skill hit on a monster with `def`. */
export function skillHit(s: GameState, sk: SkillDef, def: number, rnd: () => number = Math.random, boss = false) {
  const d = derive(s);   // (🌟 the form passives: DEF ignored, crit damage, the extra on bosses)
  return calcDamage(sk.stat === 'matk' ? d.matk : d.atk, def * (1 - d.pierce), sk.power * skillMult(s, sk.id) * (boss ? 1 + d.bossDmg : 1), d.crit, rnd, 0, d.critMul);
}
