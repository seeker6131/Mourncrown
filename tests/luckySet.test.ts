import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { luckyPieces, luckyRar, luckyReady, luckySlot, luckyRestEnd, setBlocked, LUCKY_REST_MS, LUCKY_SLOT_MS, LUCKY_REST_MIN, LUCKY_REST_MAX } from '../src/systems/luckySet';
import { itemDef } from '../src/data/items';

describe('🍀 the lucky set of the 3 days', () => {
  it('one set piece (never a whole set at once), the rolled rarity', () => {
    let i = 0; const rnd = () => ((i++ * 0.37) % 1);
    for (const rar of [3, 4, 5]) {
      const p = luckyPieces(rnd, rar, 'sword', 'glass');
      expect(p).toHaveLength(1)   // (director 4 Dec: never a whole set at once);
      expect(new Set(p.map(q => itemDef(q.id).type)).size).toBe(1);
      expect(p.every(q => q.set === 'glass' && itemDef(q.id).rarity === rar && q.rar === rar)).toBe(true);
    }
  });
  it('rarity: Super Rare / Legend / SL only', () => {
    for (let k = 0; k < 100; k++) expect([3, 4, 5]).toContain(luckyRar(() => k / 100));
  });
  it('a winner rests 15 days; one slot per 3 days', () => {
    const s = startNewGame(), now = 1_800_000_000_000;
    expect(luckyReady(s, now)).toBe(true);
    (s as { luckyAt?: number }).luckyAt = now;
    expect(luckyReady(s, now + LUCKY_REST_MS - 1)).toBe(false);
    expect(luckyReady(s, now + LUCKY_REST_MS)).toBe(true);
    expect(luckySlot(now + LUCKY_SLOT_MS)).toBe(luckySlot(now) + 1);
  });
  it('after a win: quietly no set pieces from the dungeon chest for 10-15 days (the gear still comes, without a set)', () => {
    const now = 1_800_259_200_000;
    for (const r of [0, 0.5, 0.999]) { const e = luckyRestEnd(now, () => r); expect(e - now).toBeGreaterThanOrEqual(LUCKY_REST_MIN); expect(e - now).toBeLessThanOrEqual(LUCKY_REST_MAX); }
    const s = startNewGame(); let t = now; const c = () => ({ now: (t += 1000), rnd: () => 0.5 });
    handlers.enterMap(s, { n: 0 }, c()); (s as { luckyUntil?: number }).luckyUntil = t + 11 * 864e5;
    expect(setBlocked(s, t)).toBe(true);
    handlers.enterMap(s, { n: 200 }, c()); t += 60000; useMem(newMem());
    const r = handlers.dungeonClear(s, {}, c()) as { gear: { set?: string }[] };
    expect(r.gear.length).toBeGreaterThan(0); expect(r.gear.every(g => !g.set)).toBe(true);
    expect(s.inventory.some(i => (i as { set?: string }).set)).toBe(false);
  });
  it('a dungeon clear may ask for it (the server then asks D1) — never while resting', () => {
    const run = (rested: boolean) => {
      const s = startNewGame(); let t = 1_800_259_200_000; const c = () => ({ now: (t += 1000), rnd: () => 0.001 });
      handlers.enterMap(s, { n: 0 }, c()); if (!rested) (s as { luckyAt?: number }).luckyAt = t;
      handlers.enterMap(s, { n: 200 }, c()); t += 60000; useMem(newMem());
      return handlers.dungeonClear(s, {}, c()) as { luckyWant?: string };
    };
    expect(run(true).luckyWant).toBe('root');
    expect(run(false).luckyWant).toBeUndefined();
  });
});
