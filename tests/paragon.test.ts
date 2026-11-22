import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { gainExp, derive, MAX_LEVEL, expToNext } from '../src/systems/stats';
import { paraView, paraSpend, paraReset, paraExp, PARA_MAX, PARA_RESET_GOLD } from '../src/systems/paragon';

const top = () => { const s = newGameState(); s.level = MAX_LEVEL; s.exp = 0; return s; };
describe('⭐ glory stars', () => {
  it('below Lv100 EXP levels up as before; at Lv100 it fills stars (saved-up EXP counts)', () => {
    const s = newGameState(); s.level = 99; s.exp = 0;
    expect(gainExp(s, expToNext(99))).toBe(1); expect(s.level).toBe(100); expect(paraView(s).lv).toBe(0);
    s.exp = Math.floor(paraExp() / 2);
    gainExp(s, Math.ceil(paraExp() / 2) + paraExp() * 2);
    expect(paraView(s).lv).toBe(3); expect(s.exp).toBe(0); expect(s.level).toBe(100);
  });
  it(`stops at ${PARA_MAX} stars`, () => {
    const s = top(); gainExp(s, paraExp() * (PARA_MAX + 50));
    expect(paraView(s).lv).toBe(PARA_MAX); expect(paraView(s).exp).toBe(0);
  });
  it('spending: only free points; it raises the stat; PvP counts half', () => {
    const s = top(); gainExp(s, paraExp() * 10);
    const a0 = derive(s).atk, h0 = derive(s).maxHp;
    expect(paraSpend(s, 'atk', 11)).toEqual({ refused: 'points' });
    expect(paraSpend(s, 'atk', 10)).toEqual({ ok: true, free: 0 });
    expect(paraSpend(s, 'hp', 1)).toEqual({ refused: 'points' });
    expect(paraSpend(s, 'gold' as never, 1)).toEqual({ refused: 'kind' });
    const a1 = derive(s).atk, ah = derive(s, 0.5).atk;
    expect(a1).toBeGreaterThan(a0); expect(ah).toBeGreaterThan(a0); expect(ah).toBeLessThan(a1);
    expect(derive(s).maxHp).toBe(h0);
  });
  it('reset costs gold and gives every point back', () => {
    const s = top(); gainExp(s, paraExp() * 4); paraSpend(s, 'def', 4);
    s.gold = PARA_RESET_GOLD - 1; expect(paraReset(s)).toEqual({ refused: 'gold' });
    s.gold = PARA_RESET_GOLD; expect(paraReset(s)).toEqual({ ok: true }); expect(s.gold).toBe(0);
    expect(paraView(s).free).toBe(4); expect(paraReset(s)).toEqual({ refused: 'none' });
  });
});
