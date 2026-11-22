import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { offStart, offSettle, OFF_LV, OFF_HOURS } from '../src/systems/offFarm';

let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const hero = (lv = 30) => { const s = newGameState(); s.level = lv; s.res.food = 100000; return s; };

describe('🌙 offline farming (server rules)', () => {
  it('needs the level, one trip at a time', () => {
    expect(offStart(hero(OFF_LV - 1), 1, 0)).toEqual({ refused: 'level' });
    const s = hero(); expect(offStart(s, 1, 0)).toMatchObject({ ok: true }); expect(offStart(s, 1, 0)).toEqual({ refused: 'on' });
  });
  it('pays by time (capped at the free hours), ends the trip, and never pays twice', () => {
    const s = hero(), now = 1e12; offStart(s, 2, now);
    const r = offSettle(s, now + 20 * 3600000, rnd)!; expect(r.mins).toBe(OFF_HOURS.free * 60); expect(r.kills).toBeGreaterThan(0); expect(r.exp).toBeGreaterThan(0);
    expect(offSettle(s, now + 21 * 3600000, rnd)).toBeNull();
  });
  it('a map the hero may not enter becomes the highest open one', () => {
    const s = hero(15); const r = offStart(s, 50, 0) as { n: number }; expect(r.n).toBeLessThan(50); expect(r.n).toBeGreaterThan(0);
  });
});
