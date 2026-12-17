// 🛍 (director 8 Dec) the 12.12 promotion: diamond packs paid on 12 Dec (Bangkok) get +12% of the pack's diamonds — not VIP,
// not the pass or a skin; by the time it was PAID
import { it, expect } from 'vitest';
import { packOf, packDiamonds, promoOn, promoVip, promoWing, slipTime, PROMO_WING, PROMO_START, PROMO_END } from '../src/systems/topup';
import { DIAMOND_PACKS, VIP_CARDS } from '../src/systems/premium';

it('12.12: +12% on diamond packs, 8–12 Dec Bangkok', () => {
  expect(new Date(PROMO_START + 7 * 3600e3).toISOString()).toBe('2026-12-08T00:00:00.000Z');
  expect(PROMO_END - PROMO_START).toBe(5 * 864e5); expect(PROMO_END).toBe(Date.UTC(2026, 11, 12, 17, 0));
  const p = packOf(DIAMOND_PACKS[DIAMOND_PACKS.length - 1].id)!, base = packDiamonds(p, false, PROMO_START - 1);
  expect(packDiamonds(p, false, PROMO_START)).toBe(base + Math.round(p.diamonds * 0.12));
  expect(packDiamonds(p, true, PROMO_START + 1000)).toBe(base + p.diamonds + Math.round(p.diamonds * 0.12));
  expect(packDiamonds(p, false, PROMO_END)).toBe(base);
  expect(packDiamonds(packOf(VIP_CARDS[0].id)!, false, PROMO_START)).toBe(0);
  expect(packDiamonds(packOf('pass')!, false, PROMO_START)).toBe(0);
  expect(packDiamonds(packOf('skin_dm')!, false, PROMO_START)).toBe(0);
  expect(promoOn(PROMO_START - 1)).toBe(false); expect(promoOn(PROMO_START)).toBe(true);
  // VIP +1 day: diamond packs and VIP cards paid on the day; not the pass, not a skin, not another day
  expect(promoVip(p, PROMO_START)).toBe(1); expect(promoVip(packOf(VIP_CARDS[0].id), PROMO_START)).toBe(1);
  expect(promoVip(packOf('pass'), PROMO_START)).toBe(0); expect(promoVip(packOf('skin_dm'), PROMO_START)).toBe(0);
  expect(promoVip(p, PROMO_END)).toBe(0); expect(promoVip(undefined, PROMO_START)).toBe(0);
});

it('12.12 wing: ฿299+ in the day (summed), once, only on the day', () => {
  const st: { promo1212Thb?: number; wings?: string[] } = {};
  expect(promoWing(st, 149, PROMO_START)).toBe(false); expect(promoWing(st, 149, PROMO_START + 1000)).toBe(false);   // (298)
  expect(promoWing(st, 29, PROMO_START + 2000)).toBe(true); expect(st.wings).toEqual([PROMO_WING]);
  expect(promoWing(st, 599, PROMO_START + 3000)).toBe(false); expect(st.wings).toEqual([PROMO_WING]);   // (never twice)
  expect(promoWing({}, 299, PROMO_START)).toBe(true);
  const late: { promo1212Thb?: number; wings?: string[] } = {};
  expect(promoWing(late, 1190, PROMO_END)).toBe(false); expect(promoWing(late, 1190, PROMO_START - 1)).toBe(false); expect(late.wings).toBeUndefined();
});

it('slip time: a time without a zone is Bangkok time', () => {
  const now = Date.UTC(2026, 11, 13, 0, 0);
  expect(slipTime('2026-12-12T23:30:00', now)).toBe(Date.UTC(2026, 11, 12, 16, 30)); expect(promoOn(slipTime('2026-12-12T23:30:00', now))).toBe(true);
  expect(slipTime('2026-12-12T23:30:00+07:00', now)).toBe(Date.UTC(2026, 11, 12, 16, 30));
  expect(slipTime('2026-12-12T16:30:00Z', now)).toBe(Date.UTC(2026, 11, 12, 16, 30));
  expect(slipTime('', now)).toBe(now); expect(slipTime('junk', now)).toBe(now); expect(slipTime('2027-01-01T00:00:00Z', now)).toBe(now);   // (none / bad / in the future: the time it came in)
});
