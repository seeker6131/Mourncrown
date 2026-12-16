import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers } from '../src/server/handlers';
import { FORM_PASSIVES, FORM_PASSIVE_GOLD, fpCost, fpLv, formBonus, resetCost, resetPoints, pointsSpent, PASSIVE_MAX, PASSIVES, passiveCost } from '../src/systems/passives';
import { derive, extraPts, gainExp, calcDamage, expToNext, skillCap } from '../src/systems/stats';
import { classSkills, FORM_LEVEL, type ClassId } from '../src/data/classes';
import type { GameState } from '../src/core/state';

const hero = (cls: ClassId, tier: number, level = 100) => { const s = startNewGame(); s.cls = cls; s.tier = tier; s.level = level; s.gold = 1e6; s.skillPts = 0; return s; };

describe('🌟 form passives (one per form 2-5, gold unlock, then skill points)', () => {
  it('5 classes x 4 forms, each with a unique id and a working text', () => {
    expect(FORM_PASSIVES).toHaveLength(20);
    expect(new Set(FORM_PASSIVES.map(p => p.id)).size).toBe(20);
    for (const cls of ['sword', 'archer', 'mage', 'cleric', 'assassin'] as ClassId[]) expect(FORM_PASSIVES.filter(p => p.cls === cls).map(p => p.tier).sort()).toEqual([1, 2, 3, 4]);
    for (const p of FORM_PASSIVES) expect(p.desc(10)).toMatch(/\d/);
  });
  it('unlock: the form reached, then gold 500 / 1000 / 1500 / 2000 — refused before, refused twice', () => {
    expect(FORM_PASSIVE_GOLD.slice(1)).toEqual([500, 1000, 1500, 2000]);
    const s = hero('sword', 2), g0 = s.gold;
    expect(handlers.unlockPassive(s, { id: 'ps_bshield' })).toEqual({ refused: 'form' });   // form 4 not reached
    expect(handlers.unlockPassive(s, { id: 'pa_lock' })).toEqual({ refused: 'bad' });      // another class
    expect(handlers.unlockPassive(s, { id: 'ps_pierce' })).toMatchObject({ ok: true, gold: 1000 });
    expect(s.gold).toBe(g0 - 1000);
    expect(handlers.unlockPassive(s, { id: 'ps_pierce' })).toEqual({ refused: 'have' });
    const poor = hero('sword', 1); poor.gold = 499; expect(handlers.unlockPassive(poor, { id: 'ps_fury' })).toEqual({ refused: 'gold' });
  });
  it('levels with skill points only after the unlock; 22 points to the top', () => {
    const s = hero('mage', 4); s.skillPts = 100;
    expect(handlers.upPassive(s, { id: 'pm_rift' })).toBe(false);
    handlers.unlockPassive(s, { id: 'pm_rift' });
    for (let i = 0; i < 12; i++) handlers.upPassive(s, { id: 'pm_rift' });
    expect(fpLv(s, 'pm_rift')).toBe(PASSIVE_MAX);
    expect(s.skillPts).toBe(100 - Array.from({ length: 10 }, (_, l) => fpCost(l)).reduce((a, b) => a + b, 0));
    expect(formBonus(s).pierce).toBe(30); expect(formBonus(s).bossDmg).toBe(10);   // (director 15 Dec: 30 → 10, the mage was too strong at the boss)
    const d = derive(s); expect(d.pierce).toBeCloseTo(0.3); expect(d.bossDmg).toBeCloseTo(0.1);
  });
  it('the numbers really change: crit damage (and crit past 75% turns into crit damage), evasion, ATK below half HP', () => {
    const s = hero('sword', 4); s.skillPts = 999; s.inventory = []; s.equip = {} as GameState['equip'];
    const base = derive(s).critMul; expect(base).toBeCloseTo(1.8);
    handlers.unlockPassive(s, { id: 'ps_exec' }); for (let i = 0; i < 10; i++) handlers.upPassive(s, { id: 'ps_exec' });
    expect(derive(s).critMul).toBeCloseTo(2.2);
    // (everyone, no passive needed) crit past 75% turns into crit damage
    const c = hero('mage', 1); c.inventory = []; c.equip = {} as GameState['equip']; const m0 = derive(c).critMul;
    (c as { skillBuff?: unknown }).skillBuff = undefined; (c as { passive?: Record<string, number> }).passive = { pm_focus: 10 };
    expect(derive(c).crit).toBeLessThanOrEqual(0.75); expect(derive(c).critMul).toBeGreaterThanOrEqual(m0);
    const hit = (m: number) => calcDamage(100, 0, 1, 1, () => 0.5, 0, m).dmg;
    expect(hit(derive(s).critMul)).toBeGreaterThan(hit(1.8));
    handlers.unlockPassive(s, { id: 'ps_fury' }); for (let i = 0; i < 10; i++) handlers.upPassive(s, { id: 'ps_fury' });
    const full = derive(s); s.hp = full.maxHp; const a1 = derive(s).atk; s.hp = Math.floor(full.maxHp * 0.3); const a2 = derive(s).atk;
    expect(a2 / a1).toBeCloseTo(1.2, 1);
    const ar = hero('archer', 1); ar.skillPts = 99; const e0 = derive(ar).dr; handlers.unlockPassive(ar, { id: 'pa_windstep' }); for (let i = 0; i < 10; i++) handlers.upPassive(ar, { id: 'pa_windstep' });
    expect(derive(ar).dr - e0).toBeCloseTo(0.1);   // (16 Dec: dodge out — ฝีเท้าลม softens every hit)
  });
  it('another class / a lower form: nothing works', () => {
    const s = hero('cleric', 4); s.skillPts = 99; handlers.unlockPassive(s, { id: 'pt_judge' }); handlers.upPassive(s, { id: 'pt_judge' });
    expect(formBonus(s).judge).toBeGreaterThan(0);
    s.tier = 3; expect(formBonus(s).judge).toBe(0);
  });
});

describe('🌟 skill points: everything full at Lv100, not before', () => {
  it('one extra point a level, once — old heroes get theirs at once', () => {
    const s = startNewGame(); s.level = 50; s.skillPts = 3;
    expect(extraPts(s)).toBe(49); expect(s.skillPts).toBe(52); expect(extraPts(s)).toBe(0);
    s.exp = expToNext(50); gainExp(s, 0); s.exp += expToNext(s.level); gainExp(s, 1);
    expect(s.skillPts).toBe(52 + (s.level - 50) * 2);
  });
  it('Lv100: the points cover form 5 skills + the passives + the form passives (and Lv99 does not)', () => {
    const need = (cls: ClassId) => classSkills(cls, 4).filter(id => skillCap(id) > 1).length * 9 + PASSIVES.filter(p => p.cls === cls).length * Array.from({ length: 10 }, (_, l) => passiveCost(l)).reduce((a, b) => a + b, 0) + 4 * Array.from({ length: 10 }, (_, l) => fpCost(l)).reduce((a, b) => a + b, 0);
    const bonus = 5 + 6;   // (the first kill of each land's boss + every 4th main quest)
    for (const cls of ['sword', 'archer', 'mage', 'cleric'] as ClassId[]) {
      expect(99 * 2 + 5 + bonus).toBeGreaterThanOrEqual(need(cls));   // Lv100 (+5 there)
      expect(98 * 2 + bonus).toBeLessThan(need(cls));                  // Lv99
    }
    const s = startNewGame(); s.level = 100; expect(extraPts(s)).toBe(99 + 5);
    expect(FORM_LEVEL[4]).toBe(100);
  });
});

describe('🔄 one free reset for everyone after the update', () => {
  it('free once even after an old paid / free reset, then gold; form passive points come back, the unlock stays', () => {
    const s = hero('archer', 2, 60); (s as { spReset?: number }).spReset = 3; s.skillPts = 50;
    handlers.unlockPassive(s, { id: 'pa_lock' }); for (let i = 0; i < 5; i++) handlers.upPassive(s, { id: 'pa_lock' });
    expect(pointsSpent(s)).toBe(7);
    expect(resetCost(s)).toBe(0);
    const g = s.gold, r = resetPoints(s) as { ok: true; back: number; gold: number };
    expect(r.back).toBe(7); expect(s.gold).toBe(g); expect(s.skillPts).toBe(50);
    expect(fpLv(s, 'pa_lock')).toBe(0); expect(handlers.unlockPassive(s, { id: 'pa_lock' })).toEqual({ refused: 'have' });
    expect(resetCost(s)).toBeGreaterThan(0);
  });
});

import { disNet, disBagList } from '../src/systems/inventory';
import { addItem } from '../src/systems/inventory';
import { setLootState, toggleDisSet } from '../src/systems/lootOpt';
describe('🛡 VIP dismantle safety net (Prx 29 Nov)', () => {
  it('gear that came in during an action and matches the setting is dismantled — set pieces too when ticked; older gear, upgraded gear, SR kept', () => {
    const s = startNewGame() as GameState & { vipUntil?: number; nextUid: number }; const now = Date.now(); s.vipUntil = now + 864e5;
    for (const r of [0, 1, 2]) setLootState(s, r, 'dis'); toggleDisSet(s);
    addItem(s, 'oak_staff', 1, 0, { rar: 1, aff: [], set: 'soul' });   // (before the action: left alone by the net)
    const from = s.nextUid;
    addItem(s, 'oak_staff', 1, 0, { rar: 1, aff: [], set: 'soul' });
    addItem(s, 'iron_sword', 1, 0, { rar: 2, aff: [] });
    addItem(s, 'iron_sword', 1, 0, { rar: 3, aff: [] });
    addItem(s, 'iron_sword', 1, 3, { rar: 1, aff: [] });
    const r = disNet(s, from, now);
    expect(r.n).toBe(2);
    expect(s.inventory.filter(i => i.id === 'oak_staff')).toHaveLength(1);
    expect(s.inventory.some(i => i.id === 'iron_sword' && i.rar === 3)).toBe(true);
    expect(s.inventory.some(i => i.id === 'iron_sword' && (i.upg ?? 0) === 3)).toBe(true);
    expect(disBagList(s, now).length).toBe(1);   // (the old staff: the ♻ bag button takes it)
  });
  it('not VIP: nothing', () => { const s = startNewGame() as GameState & { nextUid: number }; for (const r of [0, 1, 2]) setLootState(s, r, 'dis'); const f = s.nextUid; addItem(s, 'iron_sword', 1, 0, { rar: 1, aff: [] }); expect(disNet(s, f).n).toBe(0); });
});
