import { describe, it, expect } from 'vitest';
import { arenaResult, arenaRows, arenaRound, arenaEnds, ARENA_POT, ARENA_ROUND_MS } from '../src/systems/arena';

describe('👑 Golden Temple free-for-all (director 29 Nov)', () => {
  const base = () => ({ kills: {}, deaths: {}, names: {}, first: {}, last: {} });
  it('rounds are 10 minutes on the clock', () => {
    const r = arenaRound(ARENA_ROUND_MS * 5 + 1234); expect(r).toBe(5); expect(arenaEnds(r)).toBe(ARENA_ROUND_MS * 6);
  });
  it('most knock-outs wins; a tie goes to fewer falls; the pot is shared by everyone who took part', () => {
    const a = { kills: { a: 5, b: 5, c: 1 }, deaths: { a: 3, b: 1, c: 0 }, names: { a: 'A', b: 'B', c: 'C', d: 'D' }, first: { a: 0, b: 0, c: 0, d: 0 }, last: { a: 120000, b: 120000, c: 30000, d: 90000 } };
    const r = arenaResult(a);
    expect(r.champ?.id).toBe('b');
    expect(r.payees.sort()).toEqual(['a', 'b', 'c', 'd']);   // (c stayed 30 s but scored: in; d stayed 90 s: in)
    expect(r.share).toBe(Math.floor(ARENA_POT / 4));
    expect(arenaRows(a)[0].id).toBe('b');
  });
  it('a walk-in, walk-out without a knock-out does not share; no knock-outs = no champion', () => {
    const a = { ...base(), names: { x: 'X', y: 'Y' }, first: { x: 0, y: 0 }, last: { x: 10000, y: 70000 } } as never;
    const r = arenaResult(a); expect(r.champ).toBeNull(); expect(r.payees).toEqual(['y']); expect(r.share).toBe(ARENA_POT);
  });
});
