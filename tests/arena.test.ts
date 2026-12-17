import { describe, it, expect } from 'vitest';
import { arenaResult, arenaRows, arenaPhase, arenaEnds, ARENA_POT, ARENA_PREP_MS, ARENA_FIGHT_MS } from '../src/systems/arena';

describe('👑 Golden Temple free-for-all (director 29 Nov)', () => {
  const base = () => ({ kills: {}, deaths: {}, names: {}, first: {}, last: {} });
  it('opened by the admin: 5 min to get ready, 5 min to fight, then closed', () => {
    const a = { start: 1000 };
    expect(arenaPhase(null, 5000)).toBe('closed'); expect(arenaPhase(a, 999)).toBe('closed');
    expect(arenaPhase(a, 1000 + ARENA_PREP_MS - 1)).toBe('prep'); expect(arenaPhase(a, 1000 + ARENA_PREP_MS)).toBe('fight');
    expect(arenaPhase(a, arenaEnds(a))).toBe('closed'); expect(arenaEnds(a)).toBe(1000 + ARENA_PREP_MS + ARENA_FIGHT_MS);
  });
  it('most knock-outs wins; a tie goes to fewer falls; the pot is shared by everyone who took part', () => {
    const a = { kills: { a: 5, b: 5, c: 1 }, deaths: { a: 3, b: 1, c: 0 }, names: { a: 'A', b: 'B', c: 'C', d: 'D' }, first: { a: 0, b: 0, c: 0, d: 0 }, last: { a: 120000, b: 120000, c: 30000, d: 90000 } };
    const r = arenaResult(a);
    expect(r.champ?.id).toBe('b');
    expect(r.payees).toEqual(['b', 'a', 'c', 'd']);   // (the table: c stayed 30 s but scored: in; d stayed 90 s: in)
    expect(Object.values(r.pay).reduce((x, y) => x + y, 0)).toBe(ARENA_POT);   // (exactly the pot)
    expect(r.pay.b).toBeGreaterThan(r.pay.a); expect(r.pay.a).toBeGreaterThan(r.pay.c); expect(r.pay.c).toBeGreaterThan(r.pay.d);
    expect(arenaRows(a)[0].id).toBe('b');
  });
  it('a walk-in, walk-out without a knock-out does not share; no knock-outs = no champion', () => {
    const a = { ...base(), names: { x: 'X', y: 'Y' }, first: { x: 0, y: 0 }, last: { x: 10000, y: 70000 } } as never;
    const r = arenaResult(a); expect(r.champ).toBeNull(); expect(r.payees).toEqual(['y']); expect(r.pay.y).toBe(ARENA_POT);
  });
});
