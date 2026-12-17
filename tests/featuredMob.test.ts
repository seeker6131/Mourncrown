import { describe, it, expect } from 'vitest';
import { STAGES, mobFor, featuredMob, FEATURED_SHARE } from '../src/world/stages';

describe('🐾 the monster on a map\'s card is that map\'s own (24 Nov: map 6 shows a slime, slimes were 1 in 5)', () => {
  it('map 6: the slime is about 40%, the four others about 15% each; every map\'s featured one leads', () => {
    expect(featuredMob(STAGES[5]).kind).toBe('slime');
    for (const st of [STAGES[5], STAGES[0], STAGES[12], STAGES[37]]) {
      const n = new Map<string, number>(), N = 20000;
      for (let i = 0; i < N; i++) { const m = mobFor(st, (i + 0.5) / N); n.set(m.key, (n.get(m.key) ?? 0) + 1); }
      expect(n.get(featuredMob(st).key)! / N).toBeCloseTo(FEATURED_SHARE, 2);
      for (const m of st.land.mobs) if (m !== featuredMob(st)) expect(n.get(m.key)! / N).toBeCloseTo((1 - FEATURED_SHARE) / (st.land.mobs.length - 1), 2);
    }
  });
});
