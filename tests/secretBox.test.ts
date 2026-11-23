import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { sboxMilestones, sboxGive, sboxWinAt, SBOX_L, SBOX_X } from '../src/systems/secretBox';
import { WING_BY_ID } from '../src/data/wings';

let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
describe('🎁 Secret Box: wings by the server-wide count (director 23 Nov)', () => {
  it('one wing in every block of SBOX_L boxes, at a random place in it; every 3rd block SL, every 10th Limited', () => {
    const all = sboxMilestones(0, SBOX_X * 3);
    expect(all.length).toBe(SBOX_X * 3 / SBOX_L); expect(all.filter(t => t === 'X').length).toBe(3); expect(all.filter(t => t === 'SL').length).toBe(27); expect(all.includes('L')).toBe(false);
    expect(sboxMilestones(0, SBOX_L * 2).length).toBeLessThanOrEqual(2);
    const at = [1, 2, 3, 4, 5].map(b => sboxWinAt(b) - (b - 1) * SBOX_L); expect(new Set(at).size).toBeGreaterThan(2);   // (not the same place every block)
    for (let b = 1; b < 50; b++) { const w = sboxWinAt(b); expect(sboxMilestones(w - 1, w).length).toBe(1); expect(sboxMilestones(w, w + 1).length).toBe(0); }
    expect(SBOX_L).toBeLessThanOrEqual(900);   // (director: ~300+ boxes a day → a wing at least every 3 days)
  });
  it('a batch that crosses a milestone gives the wing to whoever opened it; the rest are small prizes', () => {
    const s = newGameState() as ReturnType<typeof newGameState> & { wings?: string[] }; const r = sboxGive(s, 50, ['SL'], rnd);
    expect(r.wings.length).toBe(1); expect(WING_BY_ID[r.wings[0].id].tier).toBe('SL'); expect(s.wings).toContain(r.wings[0].id);
    expect(r.items.length + (r.gold > 0 ? 1 : 0)).toBeGreaterThan(1);
  });
});

import { sboxDayCap, sboxCapNow } from '../src/systems/secretBox';
describe('📅 the day\'s total (director 24 Nov: 450-500, spread over the day)', () => {
  it('each day its own total between 450 and 500 (no fixed number to spot)', () => {
    const caps = Array.from({ length: 60 }, (_, i) => sboxDayCap(`2026-12-${i}`));
    for (const c of caps) { expect(c).toBeGreaterThanOrEqual(450); expect(c).toBeLessThanOrEqual(500); }
    expect(new Set(caps).size).toBeGreaterThan(15);
  });
  it('shared out hour by hour (Thai time): 1/24 by 1 am, half by noon, all by the last hour', () => {
    const day = '2026-12-5', cap = sboxDayCap(day), at = (h: number) => Date.UTC(2026, 11, 5, h - 7, 30);   // (h o'clock Thai)
    expect(sboxCapNow(day, at(0))).toBe(Math.ceil(cap / 24));
    expect(sboxCapNow(day, at(11))).toBe(Math.ceil(cap / 2));
    expect(sboxCapNow(day, at(23))).toBe(cap);
  });
});

describe('⚖ hoarding does not pay (director 23 Nov)', () => {
  it('10,000 boxes at once: little gold, few crystals', () => {
    const s = newGameState(); s.inventory = []; const g0 = s.gold; const r = sboxGive(s, 10000, [], rnd);
    const shards = r.items.find(i => i.id === 'mana_shard')?.qty ?? 0;
    expect(r.gold).toBeLessThan(200000); expect(s.gold - g0).toBe(r.gold); expect(shards).toBeLessThan(800);
  });
});
