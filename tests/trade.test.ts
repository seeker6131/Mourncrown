import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { addItem, countItem } from '../src/systems/inventory';
import { checkOffer, takeOffer, giveOffer, tradeFee, roomFor, TRADE_SLOTS } from '../src/systems/trade';

const hero = () => { const s = startNewGame(); s.gold = 1000; addItem(s, 'hp_potion_l', 10); addItem(s, 'iron_sword'); return s; };
describe('trade rules', () => {
  it('an offer is checked against the bag; the fee is 5% of the gold + 20 an item', () => {
    const s = hero(), pot = s.inventory.find(i => i.id === 'hp_potion_l')!;
    const o = checkOffer(s, { items: [{ uid: pot.uid, qty: 4 }], gold: 200 });
    expect(typeof o).toBe('object');
    expect(tradeFee(o as never)).toBe(10 + 20);
    expect(checkOffer(s, { items: [{ uid: 99999, qty: 1 }] })).toBe('item');
    expect(checkOffer(s, { items: [], gold: 999 })).toBe('gold');   // (999 + its fee > 1000)
    expect(checkOffer(s, { items: Array.from({ length: TRADE_SLOTS + 1 }, (_, i) => ({ uid: i, qty: 1 })) })).toBe('slots');
  });
  it('equipped gear cannot go on the table', () => {
    const s = hero(), w = s.inventory.find(i => i.id === 'iron_sword')!; s.equip.weapon = w.uid;
    expect(checkOffer(s, { items: [{ uid: w.uid, qty: 1 }] })).toBe('item');
  });
  it('lock takes the offer + fee; the swap gives the other side exactly that; a cancel gives it all back', () => {
    const a = hero(), b = hero(), pot = a.inventory.find(i => i.id === 'hp_potion_l')!;
    const o = checkOffer(a, { items: [{ uid: pot.uid, qty: 4 }], gold: 200 }) as never;
    expect(takeOffer(a, o)).toBe(true);
    expect(countItem(a, 'hp_potion_l')).toBe(6); expect(a.gold).toBe(1000 - 200 - 30);
    expect(takeOffer(a, { items: [Object.assign({}, (o as { items: object[] }).items[0], { qty: 99 })], gold: 0 } as never)).toBe(false);   // (no longer in the bag)
    expect(roomFor(b, o)).toBe(true);
    giveOffer(b, o); expect(countItem(b, 'hp_potion_l')).toBe(14); expect(b.gold).toBe(1200);
    giveOffer(a, o, true); expect(countItem(a, 'hp_potion_l')).toBe(10); expect(a.gold).toBe(1000);   // (cancelled: all back, fee too)
  });
});
