import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { podiumLook } from '../src/systems/podium';

describe('🏆 podium look (what places 1-3 wear)', () => {
  it('the fighting form, nothing that is not owned', () => {
    const s = startNewGame(); s.cls = 'archer'; s.tier = 3; s.useTier = 2; s.outfit = 'gather' as never;
    (s as { wingOn?: string }).wingOn = 'legend';   // (worn but not owned: not shown)
    const l = podiumLook(s);
    expect(l.cls).toBe('archer'); expect(l.t).toBe(2); expect(l.wg).toBeUndefined(); expect(l.sk).toBeUndefined();
  });
});
