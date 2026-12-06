import { describe, it, expect } from 'vitest';
import { abNote, abDied, abClear, abTake, abRead } from '../src/systems/autoBack';
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
describe('AUTO comeback', () => {
  it('after a drop: same map; after a death: one map lower (or the same, or off)', () => {
    const s = mem(); abNote(12, 'A', 1000, s);
    expect(abTake('A', 'down', 2000, s)).toEqual({ stage: 12, died: false });
    expect(abTake('A', 'down', 2000, s)).toBeNull();   // (taken once)
    abNote(12, 'A', 1000, s); abDied('A', 1500, s); expect(abTake('A', 'down', 2000, s)).toEqual({ stage: 11, died: true });
    const s2 = mem(); abNote(12, 'A', 1000, s2); abDied('A', 1500, s2); expect(abTake('A', 'same', 2000, s2)).toEqual({ stage: 12, died: true });
    const s3 = mem(); abNote(1, 'A', 1000, s3); abDied('A', 1500, s3); expect(abTake('A', 'down', 2000, s3)).toEqual({ stage: 1, died: true });
    abNote(12, 'A', 1000, s); expect(abTake('A', 'off', 2000, s)).toBeNull();
  });
  it('no comeback when the map was left by hand, when old, or for another hero', () => {
    const s = mem(); abNote(12, 'A', 1000, s); abClear(s); expect(abTake('A', 'down', 2000, s)).toBeNull();
    abNote(12, 'A', 1000, s); expect(abTake('A', 'down', 1000 + 11 * 60000, s)).toBeNull();
    abNote(12, 'A', 1000, s); expect(abTake('B', 'down', 2000, s)).toBeNull();
  });
  it('three deaths in 15 minutes: stop coming back', () => {
    const s = mem(); let t = 0;
    for (let i = 0; i < 2; i++) { abNote(12, 'A', t, s); abDied('A', t + 10, s); expect(abTake('A', 'down', t + 20, s)).not.toBe('tired'); t += 60000; }
    abNote(12, 'A', t, s); abDied('A', t + 10, s); expect(abTake('A', 'down', t + 20, s)).toBe('tired');
    expect(abRead(s)!.deaths.length).toBe(3);
    abNote(12, 'A', t + 20 * 60000, s); abDied('A', t + 20 * 60000 + 10, s); expect(abTake('A', 'down', t + 20 * 60000 + 20, s)).toEqual({ stage: 11, died: true });
  });
});
