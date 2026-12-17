import { describe, expect, test, it } from 'vitest';
import { weekEvNow, weekEvNext, weekEvExp, weekEvGoldK, weekEvFuseK, WEEK_EV_START } from '../src/systems/weekEv';
import { fuseGold, FUSE_GOLD } from '../src/systems/gearFuse';

const H = 3600000, D = 24 * H, at = (d: number, h = 12) => WEEK_EV_START + d * D + h * H;   // (day 0 = Saturday 12 Dec 2026, Thai time)
describe('🎉 the weekend event (director 9 Dec)', () => {
  test('Saturday + Sunday only, in turn: EXP → gold → smelter → EXP', () => {
    expect(weekEvNow(WEEK_EV_START - 1)).toBeNull();
    expect(weekEvNow(at(0))?.kind).toBe('exp'); expect(weekEvNow(at(1, 23))?.kind).toBe('exp');
    expect(weekEvNow(at(2, 0))?.kind).toBe('xmas'); expect(weekEvNow(at(4, 23))?.kind).toBe('xmas'); expect(weekEvNow(at(5, 0))).toBeNull();   // (🎄 the Christmas tree days Mon 14 – Wed 16 Dec) expect(weekEvNow(at(6))).toBeNull();   // (Monday … Friday)
    expect(weekEvNow(at(7))?.kind).toBe('gold'); expect(weekEvNow(at(14))?.kind).toBe('fuse'); expect(weekEvNow(at(21))?.kind).toBe('exp');
    expect(weekEvNow(at(0))?.end).toBe(WEEK_EV_START + 2 * D);
  });
  test('the next one', () => {
    expect(weekEvNext(WEEK_EV_START - D)).toEqual({ kind: 'exp', at: WEEK_EV_START });
    expect(weekEvNext(at(3))).toEqual({ kind: 'gold', at: WEEK_EV_START + 7 * D });
  });
  test('the bonuses only in their weekend', () => {
    expect(weekEvExp(at(0))).toBe(50); expect(weekEvExp(at(7))).toBe(0);
    expect(weekEvGoldK(at(7))).toBe(1.5); expect(weekEvGoldK(at(0))).toBe(1);
    expect(weekEvFuseK(at(14))).toBe(0.5); expect(fuseGold(5, at(14))).toBe(FUSE_GOLD[5] / 2); expect(fuseGold(5, at(3))).toBe(FUSE_GOLD[5]);
  });
});

describe('🎄 the Christmas tree days (director 13 Dec)', () => {
  it('the EXP ladder x1.2 → x2.2 by the server\'s trees, only in its days, never stacked on the weekend +50%', async () => {
    const { weekEvExp, weekEvNow } = await import('../src/systems/weekEv');
    const X = await import('../src/systems/xmasTree');
    X.XMAS.total = 0;
    expect(weekEvExp(X.XMAS_FROM - 1)).toBe(50);   // (the Sunday weekend event before it)
    expect(weekEvNow(X.XMAS_FROM)?.kind).toBe('xmas'); expect(weekEvExp(X.XMAS_FROM)).toBe(0);
    expect(X.XMAS_STEPS.map(s => 1 + s.pct / 100)).toEqual([1.2, 1.5, 1.8, 2.0, 2.2]);
    X.XMAS.total = X.XMAS_STEPS[0].at; expect(weekEvExp(X.XMAS_FROM)).toBe(20);
    X.XMAS.total = X.XMAS_STEPS[4].at * 9; expect(weekEvExp(X.XMAS_UNTIL - 1)).toBe(120); expect(weekEvExp(X.XMAS_UNTIL)).toBe(0);
    expect(X.XMAS_UNTIL - X.XMAS_FROM).toBe(3 * 86400000);
    X.XMAS.total = 0;
  });
  it('giving trees: all checked first, EXP to the giver, the trees gone', async () => {
    const X = await import('../src/systems/xmasTree'); const { newGameState } = await import('../src/core/state'); const { addItem, countItem } = await import('../src/systems/inventory');
    const s = newGameState(); s.level = 50; const t = X.XMAS_FROM + 1000;
    expect(X.xmasGive(s, 5, t)).toEqual({ refused: 'none' });
    addItem(s, X.XMAS_ITEM, 10); expect(X.xmasGive(s, 3, X.XMAS_FROM - 1)).toEqual({ refused: 'closed' }); expect(countItem(s, X.XMAS_ITEM)).toBe(10);
    const e0 = s.exp, r = X.xmasGive(s, 99, t) as { n: number; exp: number; given: number };
    expect(r.n).toBe(10); expect(r.exp).toBeGreaterThan(0); expect(countItem(s, X.XMAS_ITEM)).toBe(0); expect(r.given).toBe(10); expect(s.exp !== e0 || s.level > 50).toBe(true);
  });
});
