import { describe, it, expect, afterEach } from 'vitest';
import { startNewGame } from '../src/core/save';
import { addItem } from '../src/systems/inventory';
import { GEAR_BASES, SSL } from '../src/systems/loot';
import { EGG_START, EGG_END, EGG_DAY_CAP, EGG_MELT, EGG_SW, eggDrop, eggMe, eggMelt, eggBuyCheck, eggPay, eggGive, eggSlPiece, eggKillWant, eggWbWant } from '../src/systems/eggEvent';

const T = EGG_START + 3600000;
const piece = (s: ReturnType<typeof startNewGame>, r: number, extra: object = {}) => { const b = GEAR_BASES.find(d => d.rarity === Math.min(5, r) && d.type === 'armor')!; addItem(s, b.id, 1, 0, { rar: r, aff: [], ...extra }); return s.inventory[s.inventory.length - 1].uid; };
afterEach(() => { EGG_SW.off = false; });

describe('🥚 the egg event (director 7 Dec)', () => {
  it('monsters drop eggs only during the event, no daily limit (director 8 Dec)', () => {
    const s = startNewGame();
    expect(eggDrop(s, 5, EGG_START - 1000)).toBe(0);
    expect(eggDrop(s, 5, T)).toBe(5);
    expect(eggDrop(s, 10000, T)).toBe(10000); expect(EGG_DAY_CAP).toBeGreaterThanOrEqual(1e9);
    expect(eggDrop(s, 3, T)).toBe(3);
    expect(eggDrop(s, 3, T + 864e5)).toBe(3);
    expect(eggMe(s, T + 864e5).n).toBe(10011);
    expect(eggDrop(s, 3, EGG_END)).toBe(0);
    EGG_SW.off = true; expect(eggDrop(s, 3, T + 864e5)).toBe(0);
  });
  it('a common kill sometimes, golden / boss kills always; a roaming boss pays its striker and real helpers', () => {
    let n = 0; for (let i = 0; i < 2000; i++) n += eggKillWant(Math.random, false, false);
    expect(n).toBeGreaterThan(40); expect(n).toBeLessThan(200);
    expect(eggKillWant(() => 0.99, true, false)).toBeGreaterThan(eggKillWant(() => 0.99, false, true));
    expect(eggWbWant(true, 0)).toBeGreaterThan(eggWbWant(false, 0.5)); expect(eggWbWant(false, 0.01)).toBe(0);
  });
  it('melts Legend / SL (set pieces too, +10% per +); not worn, not lower, not SSL, not blessed', () => {
    const s = startNewGame(); s.inventory = [];
    const l = piece(s, 4), sl = piece(s, 5, { upg: 5, set: 'root' }), r = piece(s, 2), ss = piece(s, SSL), bl = piece(s, 5, { dv: 2 });
    expect(eggMelt(s, [r], T)).toEqual({ refused: 'rarity' });
    expect(eggMelt(s, [ss], T)).toEqual({ refused: 'rarity' });
    expect(eggMelt(s, [bl], T)).toEqual({ refused: 'blessed' });
    expect(eggMelt(s, [l], EGG_END + 1)).toEqual({ refused: 'closed' });
    const o = eggMelt(s, [l, sl], T) as { eggs: number; mine: number };
    expect(o.eggs).toBe(EGG_MELT[4] + Math.round(EGG_MELT[5] * 1.5)); expect(o.mine).toBe(o.eggs);
    expect(s.inventory.map(i => i.uid).sort()).toEqual([r, ss, bl].sort());
  });
  it('the shop: costs, limits a day / for the event, the aura is worn, gold given', () => {
    const s = startNewGame(); const me = eggMe(s, T); me.n = 20000; const g0 = s.gold;
    expect(eggBuyCheck(s, 'nope', T)).toBe('item');
    for (let i = 0; i < 5; i++) { expect(eggBuyCheck(s, 'gold', T)).toBeNull(); eggGive(s, 'gold'); eggPay(s, 'gold', T); }
    expect(eggBuyCheck(s, 'gold', T)).toBe('day'); expect(s.gold).toBe(g0 + 150000); expect(me.n).toBe(19500);
    expect(eggBuyCheck(s, 'gold', T + 864e5)).toBeNull();
    eggGive(s, 'aura'); eggPay(s, 'aura', T); expect((s as { fauraOn?: string }).fauraOn).toBe('darkbolt'); expect(eggBuyCheck(s, 'aura', T)).toBe('ever');
    eggPay(s, 'sl', T); eggPay(s, 'sl', T); expect(eggBuyCheck(s, 'sl', T)).toBe('ever');
    me.n = 100; expect(eggBuyCheck(s, 'ssl', T)).toBe('eggs');
  });
  it('an SL piece from the shop: SL, a set, the hero\'s own class line', () => {
    const s = startNewGame(); const p = eggSlPiece(s, Math.random);
    expect(p.base.rarity).toBe(5); expect(p.loot.rar).toBe(5); expect(p.loot.set).toBeTruthy();
  });
});
