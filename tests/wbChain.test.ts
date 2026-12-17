import { describe, it, expect } from 'vitest';
import { WB_EV_NEXT, WB_EV_3, WB_CHAIN } from '../src/systems/worldBoss';

describe('🌋 world boss round 3 (director 14 Dec)', () => {
  it('3 days after round 2 ends, 5 days, harder HP; chained after round 2', () => {
    expect(WB_EV_3.from - WB_EV_NEXT.to).toBe(3 * 864e5);
    expect(WB_EV_3.to - WB_EV_3.from).toBe(5 * 864e5);
    expect(WB_EV_3.hp).toBeGreaterThan(WB_EV_NEXT.hp);
    expect(WB_CHAIN.map(e => e.id)).toEqual(['wb2', 'wb3']);
  });
});
