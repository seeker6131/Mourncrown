import { describe, expect, test } from 'vitest';
import { dngFloor, DNG_GOLD_K } from '../src/server/handlers';

// 🕳 (director 9 Dec, player report "the daily dungeon drops are poor") the chest's floor follows the hero's level
describe('🕳 the dungeon chest by level', () => {
  const hi = () => 0.999, lo = () => 0;
  test('the floor', () => {
    expect(dngFloor(10, hi)).toBe(3); expect(dngFloor(29, lo)).toBe(3);
    expect(dngFloor(30, hi)).toBe(3); expect(dngFloor(45, lo)).toBe(4);
    expect(dngFloor(60, hi)).toBe(4); expect(dngFloor(90, lo)).toBe(5);
    expect(DNG_GOLD_K).toBeGreaterThan(1);
  });
});
