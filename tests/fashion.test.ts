import { describe, it, expect } from 'vitest';
import { fashionScore, fashionShow, honourGuard } from '../src/systems/fashion';

describe('👑 fashion thrones', () => {
  it('scores rarer things higher and ignores unknown ids', () => {
    expect(fashionScore({})).toBe(0);
    expect(fashionScore({ skins: ['sk_s_lt2'] })).toBeGreaterThan(fashionScore({ skins: ['sk_s_sl2'] }));
    expect(fashionScore({ wings: ['ltd'] })).toBeGreaterThan(fashionScore({ wings: ['legend'] }));
    expect(fashionScore({ mounts: ['dragon'] })).toBeGreaterThan(fashionScore({ mounts: ['horse'] }));
    expect(fashionScore({ wings: ['nope'], pets: ['nope'], mounts: ['nope'] })).toBe(0);
  });
  it('a timed aura counts only while it lasts; the free gift barely counts', () => {
    const now = 1e12;
    expect(fashionScore({ fauras: { phoenix: now + 1000 } }, now)).toBeGreaterThan(0);
    expect(fashionScore({ fauras: { phoenix: now - 1000 } }, now)).toBe(0);
    expect(fashionScore({ fauras: { phoenix: 0 } }, now)).toBeGreaterThan(fashionScore({ fauras: { xmas: 0 } }, now));
  });
  it('shows the rarest mounts first and the rarest pet', () => {
    expect(fashionShow({ mounts: ['horse', 'wolf', 'dragon'], pets: ['snake', 'cloud'] })).toEqual({ mounts: ['dragon', 'wolf', 'horse'], pet: 'cloud' });
  });
  it('the honour guard never repeats a mount and holds 4 at most', () => {
    const g = honourGuard([{ name: 'A', mounts: ['dragon', 'wolf', 'bear'] }, { name: 'B', mounts: ['dragon', 'stag'] }, { name: 'C', mounts: ['dragon'] }]);
    expect(g.map(x => x.id)).toEqual(['dragon', 'stag', 'wolf', 'bear']);
    expect(new Set(g.map(x => x.id)).size).toBe(g.length);
  });
});
