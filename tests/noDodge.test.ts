import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { derive } from '../src/systems/stats';
import { PASSIVES, FORM_PASSIVES, FORM_PASSIVE_BY_ID, PASSIVE_BY_ID } from '../src/systems/passives';
import { TREE_BY_ID } from '../src/systems/paragon';
import { pvpDamage, pvpEvade } from '../src/systems/pvp';

// (director 16 Dec: "take dodge out of the game — put in something that really helps, that shows") no hero ever dodges now;
// กายเงา → crit damage, ฝีเท้าลม → hits land softer, ก้าวเงา → เงาอมตะ (a cheat-death), the star tree's หลบหลีก → damage taken −%
const full = (cls: any) => { const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>;
  s.level = 100; s.cls = cls; s.tier = 4; s.useTier = 4; s.passive = {}; s.pUnl = [];
  for (const p of PASSIVES) if (p.cls === cls) s.passive[p.id] = 10;
  for (const p of FORM_PASSIVES) if (p.cls === cls) { s.passive[p.id] = 10; s.pUnl.push(p.id); }
  return s; };
it('only the assassin dodges (director 16 Dec evening)', () => { for (const c of ['novice', 'sword', 'archer', 'mage', 'cleric']) expect(derive(full(c)).evade).toBe(0);
  const s = full('assassin'); expect(derive(s).evade).toBeCloseTo(0.18); s.passive.pn_step = 0; expect(derive(s).evade).toBeCloseTo(0.08); });   // (class 2% × 4 forms + ก้าวเงา 10%)
it('PvP: dodge makes a swing miss, at most 40%, skills half', () => { expect(pvpEvade({ ev: 0.18 }, false)).toBeCloseTo(0.18); expect(pvpEvade({ ev: 0.18 }, true)).toBeCloseTo(0.09); expect(pvpEvade({ ev: 0.9 }, false)).toBe(0.4); });
it('กายเงา gives crit damage +10% at Lv10 (director 16 Dec: damage only)', () => {
  const s = full('assassin'), a = derive(s).critMul; s.passive.pn_shadow = 0; expect(a - derive(s).critMul).toBeCloseTo(0.1, 5);
  expect(PASSIVE_BY_ID.pn_shadow.stat).toBe('critDmg');
});
it('ฝีเท้าลม: hits land 10% softer at Lv10 — in PvP too', () => {
  const s = full('archer'); expect(derive(s).dr).toBeCloseTo(0.1); s.passive.pa_windstep = 0; expect(derive(s).dr).toBe(0);
  const b = { pw: 1000, hp: 1200, cls: 'archer' }, a = { pw: 1000, cls: 'sword' }, o = { skill: false, dist: 30, crit: false };
  expect(pvpDamage(a, { ...b, dr: 0.1 }, o)).toBe(Math.round(pvpDamage(a, b, o) * 0.9));
  expect(FORM_PASSIVE_BY_ID.pa_windstep.desc(10)).toContain('10%');
});
it('เงาอมตะ is gone: nothing gives it', () => { expect(derive(full('assassin')).undying).toBe(0); expect(FORM_PASSIVE_BY_ID.pn_step.eff[0][0]).toBe('evade'); });
it('the star tree node softens hits instead', () => {
  expect(TREE_BY_ID.s5.eff).toBe('dr');
  const s = full('sword') as any; s.para = { lv: 300, exp: 0, pts: {}, tree: { s5: 25 } };
  expect(derive(s).dr).toBeGreaterThan(0);
});
