// 🔄 (director 23 Nov) every skill point back: first time free, then gold by level; the server's rule
import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers } from '../src/server/handlers';
import { RESET_GOLD_PER_LV } from '../src/systems/passives';
it('reset gives every point back, free once then gold', () => {
  const s = startNewGame(); s.cls = 'sword'; s.level = 40; s.skillPts = 0; s.gold = 0;
  s.skillLv = { s3_charge: 10, s3_crusade: 4 }; (s as { passive?: Record<string, number> }).passive = { ps_might: 4 };   // 9 + 3 + (1+1+1+2)
  expect(handlers.resetPoints(s)).toMatchObject({ ok: true, back: 17, gold: 0 });
  expect(s.skillPts).toBe(17); expect(s.skillLv).toEqual({});
  s.skillLv = { s3_charge: 2 };
  expect(handlers.resetPoints(s)).toMatchObject({ refused: 'gold' });
  s.gold = 40 * RESET_GOLD_PER_LV;
  expect(handlers.resetPoints(s)).toMatchObject({ ok: true, back: 1, gold: 40 * RESET_GOLD_PER_LV }); expect(s.gold).toBe(0);
});
