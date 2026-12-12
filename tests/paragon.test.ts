import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { gainExp, derive, MAX_LEVEL, expToNext } from '../src/systems/stats';
import { paraView, paraExp, PARA_MAX, treeSpend, treeReset, TREE, TREE_RESET_DIA, branchUsed, BRANCHES } from '../src/systems/paragon';

const top = () => { const s = newGameState(); s.level = MAX_LEVEL; s.exp = 0; return s; };
describe('🌳 star tree', () => {
  it('below Lv100 EXP levels up as before; at Lv100 it fills stars (saved-up EXP counts)', () => {
    const s = newGameState(); s.level = 99; s.exp = 0;
    expect(gainExp(s, expToNext(99))).toBe(1); expect(s.level).toBe(100); expect(paraView(s).lv).toBe(0);
    s.exp = Math.floor(paraExp() / 2);
    gainExp(s, Math.ceil(paraExp() / 2) + paraExp() * 2);
    expect(paraView(s).lv).toBe(3); expect(s.exp).toBe(0); expect(s.level).toBe(100);
  });
  it(`stops at ${PARA_MAX} stars; one branch takes ~200, so nobody maxes all three`, () => {
    const s = top(); gainExp(s, paraExp() * (PARA_MAX + 50));
    expect(paraView(s).lv).toBe(PARA_MAX); expect(paraView(s).exp).toBe(0);
    for (const b of BRANCHES) { const sum = TREE.filter(n => n.br === b.id).reduce((a, n) => a + n.max, 0); expect(sum).toBe(200); }
  });
  it('spending: only free stars, locked nodes need stars in their branch, max rank', () => {
    const s = top(); gainExp(s, paraExp() * 60);
    const a0 = derive(s).atk;
    expect(treeSpend(s, 'a3', 1)).toEqual({ refused: 'locked' });
    expect(treeSpend(s, 'a2', 26)).toEqual({ refused: 'max' });
    expect(treeSpend(s, 'zz', 1)).toEqual({ refused: 'kind' });
    expect(treeSpend(s, 'a1', 25)).toEqual({ ok: true, free: 35 });
    expect(branchUsed(s, 'atk')).toBe(25);
    expect(treeSpend(s, 'a3', 10)).toEqual({ ok: true, free: 25 });
    expect(treeSpend(s, 'f1', 26)).toEqual({ refused: 'points' });
    expect(derive(s).atk).toBeGreaterThan(a0);
    expect(derive(s, 0.5).atk).toBe(a0);   // (PvP: the tree never counts)
    expect(derive(s).critMul).toBeGreaterThan(derive(s, 0.5).critMul);
  });
  it('farm branch: more gold and EXP', () => {
    const s = top(); gainExp(s, paraExp() * 20); const e0 = derive(s).expBonus;
    treeSpend(s, 'f1', 10); treeSpend(s, 'f2', 10);
    expect(derive(s).goldBonus).toBeCloseTo(1.1); expect(derive(s).expBonus).toBeGreaterThan(e0);
  });
  it('reset: first free, then diamonds', () => {
    const s = top() as ReturnType<typeof top> & { diamonds?: number }; gainExp(s, paraExp() * 4); treeSpend(s, 's1', 4);
    expect(treeReset(s)).toEqual({ ok: true, cost: 0 }); expect(paraView(s).free).toBe(4);
    expect(treeReset(s)).toEqual({ refused: 'none' });
    treeSpend(s, 's1', 4); s.diamonds = TREE_RESET_DIA - 1; expect(treeReset(s)).toEqual({ refused: 'diamonds' });
    s.diamonds = TREE_RESET_DIA; expect(treeReset(s)).toEqual({ ok: true, cost: TREE_RESET_DIA }); expect(s.diamonds).toBe(0);
  });
  it('old points (atk/hp/def/crit) come back as free stars', () => {
    const s = top() as ReturnType<typeof top> & { para?: unknown }; s.para = { lv: 50, exp: 0, pts: { atk: 20, hp: 10, def: 0, crit: 0 } };
    expect(paraView(s).free).toBe(50); const a0 = derive(s).atk; gainExp(s, 1); expect(derive(s).atk).toBe(a0);
  });
});
