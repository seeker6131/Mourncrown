// ⚔ A hero's PvP numbers, worked out by the hero's server object from its own save (server/worker.ts /pvpstat) — the same
// numbers the character page shows (derive), the attack skills in its 4 slots at their level, and the passives that change
// a hit. PvP counts the ⭐ glory stars half (paraK 0.5), as before.
import type { GameState } from '../core/state';
import { derive, currentSkills, skillMult, skillCd } from './stats';
import { passiveBonus, formBonus } from './passives';
import { SKILL_BY_ID } from '../data/skills';
import { pvpHitsOf, type PvStat, type PvSkill } from './pvp';

export function pvpStatOf(st: GameState): PvStat {
  const d = derive(st, 0.5), cls = st.cls ?? 'novice', sk: Record<string, PvSkill> = {};
  for (const id of currentSkills(st).slice(0, 4)) {
    const k = id ? SKILL_BY_ID[id] : null; if (!k || !k.power || k.kind === 'heal' || k.kind === 'shield' || k.kind === 'buff') continue;
    sk[k.id] = { p: k.power * skillMult(st, k.id), n: pvpHitsOf(k.kind, k.count, k.spread), m: k.stat === 'matk', cd: skillCd(st, k) };
  }
  return { pw: d.power, atk: d.atk, matk: d.matk, def: d.def, hp: d.maxHp, crit: d.crit, critMul: d.critMul, pierce: d.pierce, hitMul: d.hitMul, iv: d.attackInterval, cls, lv: st.level,
    dbl: cls === 'archer' ? Math.min(1, passiveBonus(st).dbl / 100) : 0, echo: Math.min(1, formBonus(st).echo / 100), sk };
}
