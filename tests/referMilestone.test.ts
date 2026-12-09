import { describe, expect, test } from 'vitest';
import { refStep, refStepText, REF_SKINS, REF_WING, REF_STEP_DIA, REF_STEPS, stepBit } from '../src/systems/refer';

// 🤝 (director 9 Dec) the friend's Lv15 / 25 / 35 pay both players: wings (+ fairy), the Starbond skins, diamonds
describe('🤝 invite steps', () => {
  test('the levels and the order', () => {
    expect(REF_STEPS.map(s => s.lv)).toEqual([15, 25, 35]);
    expect([0, 1, 2].map(stepBit)).toEqual([2, 4, 8]);   // (bit 1 = the old plan's payments: never mixed up)
  });
  test('looks come once, diamonds every time', () => {
    const s: Parameters<typeof refStep>[0] = { cls: 'mage', diamonds: 5 };
    expect(refStep(s, 0)).toEqual(['wing', 'fairy']); expect(s.wings).toEqual([REF_WING]); expect(s.pets).toEqual(['fairy']);
    expect(refStep(s, 0)).toEqual([]);
    expect(refStep(s, 1)).toEqual(REF_SKINS); expect(s.skinOn?.mage).toBe('sk_m_fr');
    expect(refStep(s, 1)).toEqual([]);
    expect(refStep(s, 2)).toEqual(['dia']); expect(refStep(s, 2)).toEqual(['dia']); expect(s.diamonds).toBe(5 + 2 * REF_STEP_DIA);
    expect(refStep(s, 7)).toEqual([]);
  });
  test('the note names what came', () => {
    expect(refStepText(0, ['wing', 'fairy'])).toContain('ปีกดาราสหาย');
    expect(refStepText(2, ['dia'])).toContain(String(REF_STEP_DIA));
  });
});
