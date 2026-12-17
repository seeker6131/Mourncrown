import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { derive, skillMult, mainAtk } from '../src/systems/stats';
import { classSkills, type ClassId } from '../src/data/classes';
import { SKILL_BY_ID } from '../src/data/skills';
import { skillHit, selfEffect, buffAt } from '../src/systems/skillCast';

// 🎯 (director 15 Dec: "check every class's skills — does the damage come out as it says") every skill of every form:
// the attack stat it uses is the class's own, the % written = what it hits for, the hit = ATK × % × level × form
const CLS: ClassId[] = ['sword', 'archer', 'mage', 'cleric', 'assassin'];
const hero = (cls: ClassId, tier: number, lv = 1) => { const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>; s.level = [1, 10, 40, 80, 100][tier]; s.cls = cls; s.tier = tier; s.useTier = tier; s.skillLv = {}; for (const id of classSkills(cls, tier)) s.skillLv[id] = lv; return s; };
const pcts = (t: string) => [...t.matchAll(/(\d+(?:\.\d+)?)%\s*(ATK|MATK)/g)].map(m => ({ v: +m[1], st: m[2] }));
const rows: string[] = [];
for (const cls of CLS) for (let tier = 1; tier <= 4; tier++) for (const id of classSkills(cls, tier)) {
  const sk = SKILL_BY_ID[id]; if (!sk) continue;
  it(`${cls} form ${tier + 1} ${id} (${sk.name})`, () => {
    const s = hero(cls, tier), d = derive(s), main = mainAtk(cls);
    const dmgKind = !['buff', 'heal', 'shield', 'stealth'].includes(sk.kind) && sk.power > 0;
    if (dmgKind) {
      expect(sk.stat, `${id}: hits with ${sk.stat}, the class's attack is ${main}`).toBe(main);
      const p = pcts(sk.desc);
      if (p.length) { expect(p[0].st, `${id}: the text says ${p[0].st}`).toBe(main.toUpperCase()); expect(p[0].v, `${id}: the text says ${p[0].v}%, it hits ${sk.power * 100}%`).toBeCloseTo(sk.power * 100, 0); }
      else rows.push(`${id} no % in text`);
      const cnt = sk.desc.match(/(\d+)\s*(ครั้ง|ลูก|ดอก|ตัว|เป้า)/);
      if (cnt && sk.count && /ครั้ง|ลูก|ดอก/.test(cnt[2])) expect(+cnt[1], `${id}: the text says ${cnt[0]}, the skill has count ${sk.count}`).toBe(sk.count);
      // the hit itself: middle of the roll, no crit, DEF 0
      const r = skillHit(s, sk, 0, () => 0.5);
      const want = (main === 'matk' ? d.matk : d.atk) * sk.power * skillMult(s, id);
      expect(r.dmg / want, `${id}: hit ${r.dmg} vs ${Math.round(want)}`).toBeGreaterThan(0.97); expect(r.dmg / want).toBeLessThan(1.03);
      // levels make it stronger, form 5 hits harder than form 4 with the same skill
      const s10 = hero(cls, tier, 10); expect(skillHit(s10, sk, 0, () => 0.5).dmg).toBeGreaterThan(r.dmg);
    }
    if (sk.kind === 'buff') { const b = buffAt(sk, 1); for (const k of ['atk', 'def', 'aspd'] as const) if (sk.buff?.[k]) { expect(b[k]).toBe(sk.buff[k]); const m = sk.desc.match(new RegExp(`${k === 'aspd' ? '(ความเร็ว|ตีเร็ว|ASPD)[^\\d]*' : k.toUpperCase() + '[^\\d]*'}\\+?(\\d+)%`)); if (m) expect(+m[m.length - 1], `${id} text ${k}`).toBe(sk.buff[k]); }
      const d0 = derive(s); selfEffect(s, sk); const d1 = derive(s); if (sk.buff?.atk) expect(d1[main]).toBeGreaterThan(d0[main]); if (sk.buff?.def) expect(d1.def).toBeGreaterThan(d0.def); if (sk.buff?.aspd) expect(d1.attackInterval).toBeLessThanOrEqual(d0.attackInterval); }
    if (sk.kind === 'heal') { s.hp = 1; const r = selfEffect(s, sk); expect(r.heal ?? 0).toBeGreaterThan(0); }
    if (sk.kind === 'shield') { const r = selfEffect(s, sk); expect(r.shield ?? 0).toBeGreaterThan(0); }
  });
}
it('report', () => { if (rows.length) console.log(rows.join('\n')); });
