// 🏛 the all-time boards (src/systems/allTime.ts)
import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { atBuild, atSnap, atRows, atMine, atHot, AT_BOARDS } from '../src/systems/allTime';
import type { GameState } from '../src/core/state';

const save = (name: string, lv: number, gold: number, extra: Record<string, unknown> = {}) => { const s = startNewGame(); s.name = name; s.level = lv; s.gold = gold; Object.assign(s, extra); return s; };
describe('🏛 all-time boards', () => {
  it('ranks gold per account, levels per character (alts too), tower ever; no diamonds board', () => {
    const a = save('A', 90, 3_000_000, { twTop: 60, diamonds: 99999 }), b = save('B', 95, 100, { alts: { 2: { name: 'B2', level: 99, exp: 5, cls: 'mage' } } }), c = save('C', 95, 50_000, { tw: { m: 'x', best: 12 } });
    const L = atBuild([{ id: 'a', name: 'A', s: a }, { id: 'b', name: 'B', s: b as GameState }, { id: 'c', name: 'C', s: c }]);
    expect(AT_BOARDS.map(x => x.k)).not.toContain('dia');
    expect(L.gold.map(e => e.id)).toEqual(['a', 'c', 'b']);
    expect(L.lv[0]).toMatchObject({ name: 'B2', v: 99 });
    expect(L.tw.map(e => [e.id, e.v])).toEqual([['a', 60], ['c', 12]]);
    expect(atMine(L, 'lv', 'b').rank).toBe(1); expect(atMine(L, 'gold', 'zz').rank).toBe(0);
    expect(L.pw.length).toBeGreaterThan(0);
  });
  it('24-hour growth and the red 🔺 only for jumps far past normal play', () => {
    const a = save('A', 90, 3_000_000), b = save('B', 90, 900_000);
    const L = atBuild([{ id: 'a', name: 'A', s: a }, { id: 'b', name: 'B', s: b }]), old = atSnap(L);
    a.gold = 3_200_000; b.gold = 4_000_000;
    const rows = atRows(atBuild([{ id: 'a', name: 'A', s: a }, { id: 'b', name: 'B', s: b }]), 'gold', old, 20);
    expect(rows[0]).toMatchObject({ name: 'B', up: 3_100_000, hot: 1 }); expect(rows[1].hot).toBeUndefined(); expect(rows[1].up).toBe(200_000);
    expect(atRows(L, 'gold', null, 20)[0].up).toBeUndefined();   // (no snapshot yet: no growth shown)
    expect(atHot('lv', 80, 70, 5)).toBe(false); expect(atHot('lv', 90, 70, 5)).toBe(true);
  });
});
