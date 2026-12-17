import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { addItem } from '../src/systems/inventory';
import { GEAR_BASES } from '../src/systems/loot';
import { altarOffer, altarBuy, altarExp, altarMe, ALTAR_START, ALTAR_END, ALTAR_STEPS, SCROLL_PCT } from '../src/systems/altar';
import { expToNext, derive } from '../src/systems/stats';
import { EV_EXP } from '../src/systems/evExp';

const T = ALTAR_START + 3600000;
const piece = (s: ReturnType<typeof startNewGame>, r: number, extra: object = {}) => { const b = GEAR_BASES.find(d => d.rarity === r && d.type === 'armor')!; addItem(s, b.id, 1, 0, { rar: r, aff: [], ...extra }); return s.inventory[s.inventory.length - 1].uid; };

describe('🔥 the altar of the gods (director 3 Dec)', () => {
  it('offers Rare → SL for points (+10% per +); not worn / set pieces / below Rare; only during the event', () => {
    const s = startNewGame(); s.inventory = [];
    const u = [piece(s, 2), piece(s, 3), piece(s, 4), piece(s, 5)];
    s.inventory.find(i => i.uid === u[2])!.upg = 5;
    const r = altarOffer(s, u, T) as { pts: number }; expect(r.pts).toBe(1 + 5 + 45 + 200); expect(s.inventory.length).toBe(0);
    expect(altarOffer(s, [piece(s, 1)], T)).toEqual({ refused: 'rarity' });
    expect(altarOffer(s, [piece(s, 4, { set: 'root' })], T)).toEqual({ refused: 'set' });
    expect(altarOffer(s, [piece(s, 4)], ALTAR_END + 1)).toEqual({ refused: 'closed' });
    expect(altarMe(s, T).pts).toBe(251);
  });
  it('the shop: EXP scroll = 12% of the level, 5 a day; set box of the chosen set; not enough points = nothing', () => {
    const s = startNewGame(); s.level = 50; s.exp = 0; s.inventory = []; altarMe(s, T).pts = 1000;
    const r = altarBuy(s, 'scroll', null, Math.random, T) as unknown as { exp: number }; expect(r.exp).toBe(Math.round(expToNext(50) * SCROLL_PCT / 100));
    for (let i = 0; i < 4; i++) altarBuy(s, 'scroll', null, Math.random, T);
    expect(altarBuy(s, 'scroll', null, Math.random, T)).toEqual({ refused: 'day' });
    const b = altarBuy(s, 'setbox', 'frost', Math.random, T) as unknown as { set: string; uid: number }; expect(b.set).toBe('frost'); expect(s.inventory.find(i => i.uid === b.uid)!.set).toBe('frost');
    expect(altarMe(s, T).pts).toBe(1000 - 300 - 450);
    expect(altarBuy(s, 'setbox', 'frost', Math.random, T)).toEqual({ refused: 'pts' });
  });
  it("the server bar: each step turns on its EXP bonus for its hours; the hero's EXP bonus follows", () => {
    const t0 = T, when = [t0];
    expect(altarExp(when, t0 + 1000)).toEqual({ pct: ALTAR_STEPS[0].pct, until: t0 + ALTAR_STEPS[0].hrs * 3600000 });
    expect(altarExp(when, t0 + 13 * 3600000).pct).toBe(0);
    expect(altarExp([t0, t0 + 1000, t0 + 2000], t0 + 13 * 3600000).pct).toBe(30);
    const s = startNewGame(), base = derive(s).expBonus;
    EV_EXP.pct = 20; EV_EXP.until = Date.now() + 60000; expect(derive(s).expBonus).toBeCloseTo(base + 0.2, 5); EV_EXP.pct = 0; EV_EXP.until = 0;
  });
});
