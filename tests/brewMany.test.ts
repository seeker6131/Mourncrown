import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { RECIPES } from '../src/data/alchemy';
import { brewMany, brewMax, brew } from '../src/systems/alchemy';
import { addItem, countItem } from '../src/systems/inventory';
it('⚗ brew many: the same ingredients as single brews, stops at the first thing that runs out (ผัดไข่เค็ม 30 Nov)', () => {
  const r = RECIPES.find(q => q.kitchen <= 0 || q.kitchen === undefined) ?? RECIPES[0];
  const s = newGameState(); s.gold = 1e9; s.res.food = 1e9;
  (s.buildings as { plot: number; type: string; level: number; stored: number; last: number }[]).push({ plot: 99, type: 'kitchen', level: 5, stored: 0, last: 0 });
  for (const [id, n] of Object.entries(r.need)) addItem(s, id, n * 7);
  expect(brewMax(s, r)).toBe(7);
  const g0 = s.gold, out0 = countItem(s, r.out);
  const res = brewMany(s, r.out, 10);
  expect(res).toEqual({ made: 7, stop: 'items' });
  expect(countItem(s, r.out) - out0).toBe(7 * r.qty); expect(g0 - s.gold).toBe(7 * r.gold);
  expect(brewMany(s, r.out, 500).made).toBe(0);
  expect(brew(s, 'nope')).toBe('items');   // (an unknown recipe: refused, never a crash)
});
