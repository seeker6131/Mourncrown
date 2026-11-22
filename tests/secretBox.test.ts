import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { sboxMilestones, sboxGive, SBOX_L, SBOX_SL, SBOX_X } from '../src/systems/secretBox';
import { WING_BY_ID } from '../src/data/wings';

let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
describe('🎁 Secret Box: wings by the server-wide count (director 23 Nov)', () => {
  it('every 10,000th box a Legend wing, every 30,000th SL, every 100,000th Limited — the higher tier wins', () => {
    expect(sboxMilestones(0, SBOX_L - 1)).toEqual([]);
    expect(sboxMilestones(SBOX_L - 10, SBOX_L + 10)).toEqual(['L']);
    expect(sboxMilestones(SBOX_SL - 1, SBOX_SL)).toEqual(['SL']);
    expect(sboxMilestones(SBOX_X - 1, SBOX_X)).toEqual(['X']);
    const all = sboxMilestones(0, SBOX_X * 3);
    expect(all.length).toBe(SBOX_X * 3 / SBOX_L); expect(all.filter(t => t === 'X').length).toBe(3);
    expect(SBOX_L).toBeLessThanOrEqual(900);   // (director: ~300 boxes a day → a wing at least every 3 days)
  });
  it('a batch that crosses a milestone gives the wing to whoever opened it; the rest are small prizes', () => {
    const s = newGameState() as ReturnType<typeof newGameState> & { wings?: string[] }; const r = sboxGive(s, 50, ['L'], rnd);
    expect(r.wings.length).toBe(1); expect(WING_BY_ID[r.wings[0].id].tier).toBe('L'); expect(s.wings).toContain(r.wings[0].id);
    expect(r.items.length + (r.gold > 0 ? 1 : 0)).toBeGreaterThan(1);
  });
});

import { sboxDayCap } from '../src/systems/secretBox';
describe('📅 the day\'s total (director 23 Nov)', () => {
  it('the whole server: 300 a day (drops + bought)', () => { expect(sboxDayCap('2026-11-23')).toBe(300); });
});

describe('⚖ hoarding does not pay (director 23 Nov)', () => {
  it('10,000 boxes at once: little gold, few crystals', () => {
    const s = newGameState(); s.inventory = []; const g0 = s.gold; const r = sboxGive(s, 10000, [], rnd);
    const shards = r.items.find(i => i.id === 'mana_shard')?.qty ?? 0;
    expect(r.gold).toBeLessThan(200000); expect(s.gold - g0).toBe(r.gold); expect(shards).toBeLessThan(800);
  });
});
