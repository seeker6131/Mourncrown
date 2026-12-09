import { describe, it, expect } from 'vitest';
import { refMilestone, REF_SKINS, REF_WING } from '../src/systems/refer';

describe('🤝 invite rewards (director 9 Dec): 1 friend fairy · 3 wing · 5 every Starbond skin', () => {
  it('gives each look once, at the right count, and wears the own class skin', () => {
    const s: Parameters<typeof refMilestone>[0] = { cls: 'mage' };
    expect(refMilestone(s, 0)).toEqual([]);
    expect(refMilestone(s, 1)).toEqual(['fairy']); expect(refMilestone(s, 1)).toEqual([]);
    expect(refMilestone(s, 2)).toEqual([]);
    expect(refMilestone(s, 3)).toEqual(['wing']); expect(s.wings).toEqual([REF_WING]);
    expect(refMilestone(s, 5)).toEqual(REF_SKINS); expect(s.skinOn?.mage).toBe('sk_m_fr');
    expect(refMilestone(s, 9)).toEqual([]);
    expect(s.pets).toEqual(['fairy']); expect(s.skins).toEqual(REF_SKINS);
  });
  it('a late counter (the 6th friend paid first) still gives everything owed, once', () => {
    const s: Parameters<typeof refMilestone>[0] = { cls: 'sword', pets: ['fox'], wings: [REF_WING] };
    expect(refMilestone(s, 6)).toEqual(['fairy', ...REF_SKINS]); expect(s.pets).toEqual(['fox', 'fairy']);
  });
});
