// (director 23 Nov) a failed upgrade makes the next try at the same + easier, until it succeeds — nobody gets stuck
import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { addItem, tryUpgrade } from '../src/systems/inventory';
import { upgradeChance, upgradeChanceOf, UPG_PITY } from '../src/data/items';
it('each failure adds to the next try, success resets it', () => {
  const s = startNewGame(); s.gold = 1e9; addItem(s, 'mana_shard', 999);
  addItem(s, 'wood_sword', 1); const it0 = s.inventory.find(i => i.id === 'wood_sword')!; it0.upg = 9;
  expect(upgradeChanceOf(it0)).toBeCloseTo(upgradeChance(9));
  expect(tryUpgrade(s, it0.uid, () => 0.99)).toBe('fail'); expect(tryUpgrade(s, it0.uid, () => 0.99)).toBe('fail');
  expect(it0.upg).toBe(9); expect(upgradeChanceOf(it0)).toBeCloseTo(upgradeChance(9) + 2 * UPG_PITY / 100);
  let n = 0; while (tryUpgrade(s, it0.uid, () => 0.99) === 'fail') n++;   // (0.99 every time: only the bonus gets it there)
  expect(it0.upg).toBe(10); expect(it0.fl).toBeUndefined(); expect(n).toBeLessThan(20);
});
