// ⭐ (director 23 Nov) class passives spend skill points: own class only, rising cost, stats go up
import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { derive } from '../src/systems/stats';
import { upPassive, passiveLv, passiveCost, PASSIVE_MAX } from '../src/systems/passives';
import { handlers } from '../src/server/handlers';
it('passives cost points, cap at 10, own class only', () => {
  const s = startNewGame(); s.cls = 'sword'; s.level = 40; s.skillPts = 30;
  const a0 = derive(s).atk;
  expect(upPassive(s, 'pa_eye')).toBe(false);   // (an archer's)
  let spent = 0; while (passiveLv(s, 'ps_might') < PASSIVE_MAX) { const c = passiveCost(passiveLv(s, 'ps_might')); expect(handlers.upPassive(s, { id: 'ps_might' })).toBe(true); spent += c; }
  expect(spent).toBe(22); expect(s.skillPts).toBe(8); expect(handlers.upPassive(s, { id: 'ps_might' })).toBe(false);
  expect(derive(s).atk).toBeGreaterThan(a0 * 1.14);
  s.skillPts = 0; expect(upPassive(s, 'ps_edge')).toBe(false);
});
