import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { sboxMilestones, sboxGive, SBOX_L, SBOX_SL, SBOX_X } from '../src/systems/secretBox';
import { WING_BY_ID } from '../src/data/wings';

let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
describe('🎁 Secret Box: wings by the server-wide count (director 23 Nov)', () => {
  it('every 10,000th box a Legend wing, every 30,000th SL, every 100,000th Limited — the higher tier wins', () => {
    expect(sboxMilestones(0, 9999)).toEqual([]);
    expect(sboxMilestones(9990, 10010)).toEqual(['L']);
    expect(sboxMilestones(29999, 30000)).toEqual(['SL']);
    expect(sboxMilestones(99999, 100000)).toEqual(['X']);
    const all = sboxMilestones(0, 300000);
    expect(all.length).toBe(300000 / SBOX_L); expect(all.filter(t => t === 'X').length).toBe(300000 / SBOX_X);
    expect(all.filter(t => t === 'SL').length).toBe(300000 / SBOX_SL - 1);   // (box 300,000 is Limited)
  });
  it('a batch that crosses a milestone gives the wing to whoever opened it; the rest are small prizes', () => {
    const s = newGameState() as ReturnType<typeof newGameState> & { wings?: string[] }; const r = sboxGive(s, 50, ['L'], rnd);
    expect(r.wings.length).toBe(1); expect(WING_BY_ID[r.wings[0].id].tier).toBe('L'); expect(s.wings).toContain(r.wings[0].id);
    expect(r.items.length + (r.gold > 0 ? 1 : 0)).toBeGreaterThan(1);
  });
});

import { sboxDayCap } from '../src/systems/secretBox';
describe('📅 the whole server finds 100-200 boxes a day (director 23 Nov)', () => {
  it('each day has its own number between 100 and 200, the same all day', () => {
    const caps = Array.from({ length: 60 }, (_, i) => sboxDayCap(`2026-12-${i}`));
    for (const c of caps) { expect(c).toBeGreaterThanOrEqual(100); expect(c).toBeLessThanOrEqual(200); }
    expect(new Set(caps).size).toBeGreaterThan(10); expect(sboxDayCap('2026-11-23')).toBe(sboxDayCap('2026-11-23'));
  });
});
