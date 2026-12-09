import { describe, expect, test } from 'vitest';
import { weekEvNow, weekEvNext, weekEvExp, weekEvGoldK, weekEvFuseK, WEEK_EV_START } from '../src/systems/weekEv';
import { fuseGold, FUSE_GOLD } from '../src/systems/gearFuse';

const H = 3600000, D = 24 * H, at = (d: number, h = 12) => WEEK_EV_START + d * D + h * H;   // (day 0 = Saturday 12 Dec 2026, Thai time)
describe('🎉 the weekend event (director 9 Dec)', () => {
  test('Saturday + Sunday only, in turn: EXP → gold → smelter → EXP', () => {
    expect(weekEvNow(WEEK_EV_START - 1)).toBeNull();
    expect(weekEvNow(at(0))?.kind).toBe('exp'); expect(weekEvNow(at(1, 23))?.kind).toBe('exp');
    expect(weekEvNow(at(2, 0))).toBeNull(); expect(weekEvNow(at(6))).toBeNull();   // (Monday … Friday)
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
