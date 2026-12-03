import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { BUILDINGS, GOD_BLD_LV, GOD_BLD_REQ, mealPower, forgeRecipe } from '../src/data/buildings';
import { upgrade, buildTime } from '../src/systems/settlement';
import { addItem } from '../src/systems/inventory';
import { stageFood } from '../src/systems/supplies';

describe('🏛 god building levels (Lv6–10)', () => {
  it('every building (not the home) has a cost per level, never above the Lv8 warehouse hold, with feathers', () => {
    for (const d of Object.values(BUILDINGS)) {
      expect(d.costs.length).toBe(d.maxLevel);
      if (d.id === 'home') { expect(d.maxLevel).toBe(5); continue; }
      for (const c of d.costs.slice(GOD_BLD_LV)) { expect(c.items?.mat_feather).toBeGreaterThan(0); expect(c.food).toBeGreaterThan(0); for (const k of ['wood', 'stone', 'food'] as const) expect(c[k] ?? 0).toBeLessThanOrEqual(27000); }
    }
    for (let l = 1; l <= 10; l++) expect(buildTime(l)).toBeGreaterThan(0);
  });
  it('Lv6+ needs a Lv100 hero; then it pays and goes up', () => {
    const s = newGameState(); s.gold = 1e9; s.res = { wood: 27000, stone: 27000, food: 27000 }; addItem(s, 'mat_feather', 50);
    s.buildings.push({ plot: 1, type: 'tavern', level: GOD_BLD_LV, stored: 0, last: 0 });
    s.level = 99; expect(upgrade(s, 1)).toBe(false);
    s.level = GOD_BLD_REQ; expect(upgrade(s, 1)).toBe(true); expect(s.buildings[0].level).toBe(GOD_BLD_LV + 1);
  });
  it('the kitchen and forge grow gently past Lv5; gods eat more in the divine lands', () => {
    expect(mealPower(10).pct).toBe(38); expect(forgeRecipe(10, 'weapon').mf).toBe(250);
    expect(stageFood(510)).toBe(8); expect(stageFood(550)).toBe(8); expect(stageFood(40)).toBe(5);
  });
});

import { godWeekTake, godWeekLeft, GOD_WEEK_MAX } from '../src/systems/divine';
import { weekId, weekEnd } from '../src/systems/weekCount';
describe('⚜ GOD pieces: a weekly cap per character', () => {
  it('one a week, back next Monday', () => {
    const s = newGameState(), now = Date.UTC(2026, 11, 4, 5);
    expect(godWeekLeft(s, now)).toBe(GOD_WEEK_MAX);
    expect(godWeekTake(s, now)).toBe(true); expect(godWeekTake(s, now + 3600000)).toBe(false);
    const next = weekEnd(weekId(now)) + 1000; expect(godWeekTake(s, next)).toBe(true);
  });
});
