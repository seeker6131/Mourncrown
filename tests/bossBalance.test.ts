import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { derive, skillCd, skillMult } from '../src/systems/stats';
import { classSkills, FORM_LEVEL, type ClassId } from '../src/data/classes';
import { SKILL_BY_ID } from '../src/data/skills';
import { PASSIVES, FORM_PASSIVES, formBonus, passiveBonus } from '../src/systems/passives';
import { ASN_EXTRA_DPS } from '../src/systems/assassin';
// ⚖ (director 15 Dec: "the mage is too strong at the boss" / "the assassin must be the best at the boss") damage a second on one
// boss (DEF 150), every passive full: at form 5 the assassin leads, the other four within 0.75-1.3x the sword
it('boss damage stays even, the assassin leads', () => {
  for (const tier of [2, 3, 4]) { const out: string[] = []; let base = 0; const r: Record<string, number> = {};
  for (const cls of ['sword', 'archer', 'mage', 'cleric', 'assassin'] as ClassId[]) {
    const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>; s.level = FORM_LEVEL[tier]; s.cls = cls; s.tier = tier; s.useTier = tier; s.passive = {}; s.pUnl = [];
    for (const p of PASSIVES) if (p.cls === cls) s.passive[p.id] = 10;
    for (const p of FORM_PASSIVES) if (p.cls === cls && p.tier <= tier) { s.passive[p.id] = 10; s.pUnl.push(p.id); }
    s.skillLv = {}; for (const id of classSkills(cls, tier)) s.skillLv[id] = 10;
    const d = derive(s), fb = formBonus(s), pb = passiveBonus(s);
    const stat = cls === 'mage' ? d.matk : d.atk, critK = 1 + d.crit * (d.critMul - 1), defK = 100 / (100 + 150 * (1 - d.pierce) * 3), bk = 1 + d.bossDmg;
    const basic = stat * critK * defK * bk * d.hitMul * 1000 / d.attackInterval * (1 + (pb.dbl ?? 0) / 100) * (1 + fb.judge * 1.5 / 100);
    let sk = 0, buffK = 1;
    for (const id of classSkills(cls, tier)) { const k = SKILL_BY_ID[id]; const cd = skillCd(s, k) / 1000;
      if (k.kind === 'buff') { const b = k.buff!; buffK *= 1 + (b.dur / 1000 / cd) * ((b.atk ?? 0) / 100 + (b.aspd ?? 0) / 200); continue; }
      if (!(k.power > 0) || k.kind === 'heal' || k.kind === 'shield') continue;
      sk += k.power * skillMult(s, id) * stat * critK * defK * bk * (k.kind === 'spin' ? (k.count ?? 1) : 1) / cd * (1 + fb.echo / 100); }
    const tot = (basic + sk) * buffK * (cls === 'assassin' ? 1 + ASN_EXTRA_DPS * 0.6 : 1); if (cls === 'sword') base = tot;
    r[cls] = tot / base; out.push(`${cls}:${(tot / base).toFixed(2)}`); }
  if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SHOW) console.log(`BOSS F${tier + 1} ` + out.join('  '));
  if (tier < 4) continue;
  for (const c of ['archer', 'mage', 'cleric']) { expect(r[c], c).toBeGreaterThan(0.75); expect(r[c], c).toBeLessThan(1.3); expect(r.assassin, c).toBeGreaterThan(r[c]); } }
});
