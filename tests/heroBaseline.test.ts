// @ts-nocheck — (node:fs: this test runs in Node only)
import { it, expect } from 'vitest';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { newGameState } from '../src/core/state';
import { derive, skillCd, skillMult } from '../src/systems/stats';
import { classSkills, type ClassId } from '../src/data/classes';
import { SKILL_BY_ID } from '../src/data/skills';
import { PASSIVES, FORM_PASSIVES, formBonus, passiveBonus } from '../src/systems/passives';
import { ASN_EXTRA_DPS } from '../src/systems/assassin';
import { bossDps } from './gearBalance.test';

// ⚖ (director 15 Dec: "every class gets the base in the picture (docs/hero_balance_15dec.png); whoever asks for a buff later,
// work it out from the latest base, with reasons") the hero balance base, as numbers vs the sword: boss damage, pack farming,
// HP — per form, with each class's starter weapon, skills / passives at 5 (forms 2-4) and the real-gear model at Lv100.
// A change that moves any number more than 3% fails here: on purpose? Re-write the base with BASE_WRITE=1 and say why in HANDOFF.
const W: Record<string, string> = { sword: 'wood_sword', archer: 'short_bow', mage: 'apprentice_wand', cleric: 'iron_mace', assassin: 'twin_shiv' };
const CLS: ClassId[] = ['sword', 'archer', 'mage', 'cleric', 'assassin'];
function model(cls: ClassId, t: number, lv: number) {
  const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>; s.level = lv; s.cls = cls; s.tier = t; s.useTier = t; s.passive = {}; s.pUnl = [];
  for (const p of PASSIVES) if (p.cls === cls) s.passive[p.id] = 5;
  for (const p of FORM_PASSIVES) if (p.cls === cls && (p.tier ?? 1) <= t) { s.passive[p.id] = 5; s.pUnl.push(p.id); }
  s.skillLv = {}; const ids = classSkills(cls, t); for (const id of ids) s.skillLv[id] = 5;
  s.inventory.push({ uid: 9001, id: W[cls], upg: 0, qty: 1 }); s.equip.weapon = 9001;
  const d = derive(s), fb = formBonus(s), pb = passiveBonus(s);
  const stat = cls === 'mage' ? d.matk : d.atk, critK = 1 + d.crit * (d.critMul - 1), bk = 1 + d.bossDmg;
  const basic = stat * critK * d.hitMul * 1000 / d.attackInterval * (1 + (pb.dbl ?? 0) / 100) * (1 + fb.judge * 1.5 / 100);
  let sk = 0, aoe = 0, buffK = 1;
  for (const id of ids) { const k = SKILL_BY_ID[id]; const cd = skillCd(s, k) / 1000;
    if (k.kind === 'buff') { const b = k.buff!; buffK *= 1 + (b.dur / 1000 / cd) * ((b.atk ?? 0) / 100 + (b.aspd ?? 0) / 200); continue; }
    if (!(k.power > 0) || k.kind === 'heal' || k.kind === 'shield') continue;
    const one = k.power * skillMult(s, id) * stat * critK * (k.kind === 'spin' ? (k.count ?? 1) : 1) / cd * (1 + fb.echo / 100);
    sk += one; aoe += one * (k.radius ? Math.min(5, (k.radius / 60) ** 2 * 3) : k.kind === 'pierce' ? 3 : 1) * (k.kind === 'rain' ? (k.count ?? 1) / 3 : 1); }
  return { boss: (basic + sk) * buffK * bk * (cls === 'assassin' ? 1 + ASN_EXTRA_DPS * 0.6 : 1), aoe: (basic + aoe) * buffK, hp: d.maxHp };
}
export function heroBase() {
  const o: Record<string, Record<string, { boss: number; aoe: number; hp: number }>> = {}, r2 = (v: number) => Math.round(v * 100) / 100;
  for (const [t, lv] of [[1, 10], [2, 40], [3, 80]]) { const m = Object.fromEntries(CLS.map(c => [c, model(c, t, lv)])); o[`form${t + 1}_lv${lv}`] = Object.fromEntries(CLS.map(c => [c, { boss: r2(m[c].boss / m.sword.boss), aoe: r2(m[c].aoe / m.sword.aoe), hp: r2(m[c].hp / m.sword.hp) }])); }
  const g = Object.fromEntries(CLS.map(c => { const b = bossDps(c); return [c, { b: b.dps, hp: derive(b.s).maxHp }]; }));
  o.form5_lv100_gear = Object.fromEntries(CLS.map(c => [c, { boss: r2(g[c].b / g.sword.b), aoe: 0, hp: r2(g[c].hp / g.sword.hp) }]));
  return o;
}
const FILE = 'docs/hero_base.json';
it('⚖ the hero base (docs/hero_balance_15dec.png) holds', () => {
  const now = heroBase();
  if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.BASE_WRITE || !existsSync(FILE)) writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
  const base = JSON.parse(readFileSync(FILE, 'utf8')) as typeof now;
  for (const band in base) for (const c in base[band]) for (const k of ['boss', 'aoe', 'hp'] as const) {
    const a = base[band][c][k], b = now[band][c][k]; if (!a) continue;
    expect(Math.abs(b / a - 1), `${band} ${c} ${k}: base ${a} → now ${b}`).toBeLessThan(0.03);
  }
});
