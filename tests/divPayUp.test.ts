// 🌑 director 14 Dec: the harder divine maps pay more per ordinary kill (EXP / gold / feathers grow with the map)
import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { applyKill } from '../src/systems/rewards';
import { DIV_LANDS } from '../src/world/stages';
import { divUp, DIV_MAP } from '../src/systems/divine';
describe('divine pay grows with the map', () => {
  it('multipliers rise but stay under the HP step', () => {
    expect(divUp(510)).toBe(1); expect(divUp(999)).toBe(1);
    for (let i = 1; i < 4; i++) { expect(divUp(DIV_MAP[i].n)).toBeGreaterThan(divUp(DIV_MAP[i - 1].n)); expect(divUp(DIV_MAP[i].n)).toBeLessThan(DIV_MAP[i].hp / DIV_MAP[0].hp); }
  });
  it('a 540 kill pays more EXP than a 510 kill for the same hero', () => {
    const run = (n: number, i: number) => { const s = startNewGame(); s.level = 120; s.gold = 0; const r = applyKill(s, n, DIV_LANDS[i].mobs[0], false, false, () => 0.1, false, () => true); return r.exp; };
    expect(run(540, 3)).toBeGreaterThan(run(510, 0) * 4);
  });
});
