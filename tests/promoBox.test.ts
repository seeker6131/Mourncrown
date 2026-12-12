import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { addItem, countItem, useItem } from '../src/systems/inventory';
import { promoGive, promoRoll, PROMO_RATES, PROMO } from '../src/systems/promoBox';
import { tradable } from '../src/systems/trade';
import { listItem } from '../src/systems/market';
import { itemDef } from '../src/data/items';
import { mailOf } from '../src/systems/mail';

const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };
it('📣 the shown odds add up to 100% and match what is rolled', () => {
  expect(PROMO_RATES.reduce((a, x) => a + x.pct, 0)).toBe(100);
  let r = 0, n = 200000; const got: Record<string, number> = {};
  const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  for (let i = 0; i < n; i++) { const k = promoRoll(rnd).k; got[k] = (got[k] ?? 0) + 1; }
  for (const x of PROMO_RATES) expect(Math.abs(got[x.k] / n * 100 - x.pct)).toBeLessThan(1);
});
it('📣 SL and a full Legend set go to the mailbox (with the set name); a full bag loses nothing', () => {
  const s = newGameState(); s.cls = 'sword';
  while (s.inventory.length < 200 && addItem(s, 'iron_sword', 1)) { /* fill the bag */ }
  let r = 7; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  const res = promoGive(s, 300, rnd, 1);
  expect(res.sl.length).toBeGreaterThan(0); expect(res.sets.length).toBeGreaterThan(0);
  const loot = mailOf(s).flatMap(m => m.loot ?? []);
  expect(loot.filter(l => l.rar === 5 && !l.set).length).toBe(res.sl.length);
  const setLoot = loot.filter(l => l.set); expect(setLoot.length).toBe(res.sets.length);   // (director 4 Dec: one set piece, never a whole set)
  expect(setLoot.every(l => itemDef(l.id).rarity === 4)).toBe(true);
  expect(loot.some(l => !itemDef(l.id).type.match(/weapon|armor|helmet|boots|accessory/))).toBe(true);   // (small prizes that did not fit: in the letter too)
});
it('📣 the box is bound: no trade, no market; useItem does not open it (only the server)', () => {
  const s = newGameState(); addItem(s, PROMO, 10); const it0 = s.inventory.find(i => i.id === PROMO)!;
  expect(tradable(s, it0)).toBe(false);
  expect(listItem(s, it0.uid, 1, 1)).toBe('missing');
  expect(useItem(s, it0.uid)).toBeNull(); expect(countItem(s, PROMO)).toBe(10);
});
it('📣 gold and small prizes land in the bag', () => {
  const s = newGameState(), g0 = s.gold;
  const res = promoGive(s, 3, seq([0.8, 0.5]), 1);   // (62-97 → gold)
  expect(res.gold).toBe(105000); expect(s.gold - g0).toBe(res.gold);
});
