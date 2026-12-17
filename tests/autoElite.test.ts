import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { potOf, setPot, autoOf } from '../src/systems/potions';
it('AUTO: elites have their own setting; an old save follows the boss one (Hizeds 29 Nov)', () => {
  const s = startNewGame() as ReturnType<typeof startNewGame> & { pot?: Record<string, unknown> };
  expect(potOf(s).aElite).toBe('all');
  s.pot = { aBoss: 'skip' }; expect(potOf(s).aElite).toBe('skip');   // (saved before the split)
  s.pot = { aBoss: 'first' }; expect(potOf(s).aElite).toBe('first');
  setPot(s, { aElite: 'all' }); expect(potOf(s)).toMatchObject({ aBoss: 'first', aElite: 'all' });
  setPot(s, { aBoss: 'skip' }); expect(potOf(s)).toMatchObject({ aBoss: 'skip', aElite: 'all' });
  expect(autoOf(s, false)).toMatchObject({ aBoss: 'all', aElite: 'all' });   // (not VIP: the plain defaults)
});
