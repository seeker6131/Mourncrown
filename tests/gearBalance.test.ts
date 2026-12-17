import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { derive, skillCd, skillMult } from '../src/systems/stats';
import { classSkills, type ClassId } from '../src/data/classes';
import { SKILL_BY_ID } from '../src/data/skills';
import { PASSIVES, FORM_PASSIVES, formBonus, passiveBonus } from '../src/systems/passives';
import { ASN_EXTRA_DPS } from '../src/systems/assassin';

// ⚖ (director 15 Dec: "the mage is too strong at the boss — many faults, many of them the AI's") the balance measured the way
// players really play: Lv100 form 5, the class's own SL weapon +15, every passive full, the star tree's crit damage / boss
// damage full (+40% / +40%), one boss with DEF 150. The assassin leads; the archer / mage within 0.85-1.15x the sword, the hammer (the tank:
// the most HP and DEF) 0.7-1.15x.
const WEAPON: Record<string, string> = { sword: 'oblivion_blade', archer: 'tempest_bow', mage: 'abyss_staff', cleric: 'worldbreaker', assassin: 'void_kris' };
export function bossDps(cls: ClassId, defOn = true) {
  const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>;
  s.level = 100; s.cls = cls; s.tier = 4; s.useTier = 4; s.passive = {}; s.pUnl = [];
  for (const p of PASSIVES) if (p.cls === cls) s.passive[p.id] = 10;
  for (const p of FORM_PASSIVES) if (p.cls === cls) { s.passive[p.id] = 10; s.pUnl.push(p.id); }
  s.skillLv = {}; for (const id of classSkills(cls, 4)) s.skillLv[id] = 10;
  s.inventory.push({ uid: 9001, id: WEAPON[cls], upg: 15, qty: 1 }); s.equip.weapon = 9001;
  const d = derive(s), fb = formBonus(s), pb = passiveBonus(s);
  const stat = cls === 'mage' ? d.matk : d.atk, critK = 1 + d.crit * (d.critMul + 0.4 - 1), defK = defOn ? 100 / (100 + 150 * (1 - d.pierce) * 3) : 1, bk = 1 + d.bossDmg + 0.4;
  const basic = stat * critK * defK * bk * d.hitMul * 1000 / d.attackInterval * (1 + (pb.dbl ?? 0) / 100) * (1 + fb.judge * 1.5 / 100);
  let sk = 0, buffK = 1;
  for (const id of classSkills(cls, 4)) { const k = SKILL_BY_ID[id]; const cd = skillCd(s, k) / 1000;
    if (k.kind === 'buff') { const b = k.buff!; buffK *= 1 + (b.dur / 1000 / cd) * ((b.atk ?? 0) / 100 + (b.aspd ?? 0) / 200); continue; }
    if (!(k.power > 0) || k.kind === 'heal' || k.kind === 'shield') continue;
    sk += k.power * skillMult(s, id) * stat * critK * defK * bk * (k.kind === 'spin' ? (k.count ?? 1) : 1) / cd * (1 + fb.echo / 100); }
  return { s, stat, dps: (basic + sk) * buffK * (cls === 'assassin' ? 1 + ASN_EXTRA_DPS * 0.6 : 1) };
}
it('with real gear at the boss: the assassin leads, the others close to the sword', () => {
  const r: Record<string, { stat: number; dps: number }> = {};
  for (const c of ['sword', 'archer', 'mage', 'cleric', 'assassin'] as ClassId[]) r[c] = bossDps(c);
  if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SHOW) for (const c in r) console.log('GEAR', c.padEnd(8), 'stat', Math.round(r[c].stat), 'boss', (r[c].dps / r.sword.dps).toFixed(2));
  for (const c of ['archer', 'mage', 'cleric']) { const k = r[c].dps / r.sword.dps; expect(k, c).toBeGreaterThan(c === 'cleric' ? 0.7 : 0.85); expect(k, c).toBeLessThan(1.15); expect(r.assassin.dps, c).toBeGreaterThan(r[c].dps * 1.15); }
});
