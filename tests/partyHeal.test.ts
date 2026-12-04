import { describe, it, expect } from 'vitest';
import { newGameState as newGame } from '../src/core/state';
import { classSkills } from '../src/data/classes';
import { SKILL_BY_ID } from '../src/data/skills';
import { phealPct, PHEAL_ID, PHEAL_MAX } from '../src/systems/partyHeal';

describe('✚ Tank party heal', () => {
  it('the Tank line has it as the 5th skill in forms 3-5 only', () => {
    expect(classSkills('cleric', 1)).not.toContain(PHEAL_ID);
    for (const t of [2, 3, 4]) expect(classSkills('cleric', t)[4]).toBe(PHEAL_ID);
    for (const c of ['sword', 'archer', 'mage']) for (const t of [0, 1, 2, 3, 4]) expect(classSkills(c as never, t)).not.toContain(PHEAL_ID);
    expect(SKILL_BY_ID[PHEAL_ID].kind).toBe('heal');
    expect(SKILL_BY_ID[PHEAL_ID].party).toBeGreaterThan(0);
  });
  it('the share given to friends is never above the cap', () => {
    const s = newGame(); s.cls = 'cleric';
    const base = phealPct(s); expect(base).toBeGreaterThan(0); expect(base).toBeLessThanOrEqual(PHEAL_MAX);
    s.skillLv = { ...(s.skillLv ?? {}), [PHEAL_ID]: 50 }; expect(phealPct(s)).toBeLessThanOrEqual(PHEAL_MAX);
  });
});
