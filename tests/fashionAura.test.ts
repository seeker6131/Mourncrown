import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { buyFAura, setFAura, activeFAura, fauraOwned, FAURA_PRICE_30, FAURA_PRICE_X, FAURA_DAYS } from '../src/systems/fashionAura';

const D = 86400000;
describe('fashion auras', () => {
  it('30 days: paid, worn at once, more days stack, gone after', () => {
    const s = startNewGame() as never as { diamonds: number }, now = Date.UTC(2026, 10, 23);
    s.diamonds = 1000;
    expect(buyFAura(s as never, 'phoenix', false, now)).toBe('ok');
    expect(s.diamonds).toBe(1000 - FAURA_PRICE_30);
    expect(activeFAura(s as never, now)).toBe('phoenix');
    expect(buyFAura(s as never, 'phoenix', false, now + 10 * D)).toBe('ok');   // (+30 on what is left: 50 days in all)
    expect(fauraOwned(s as never, 'phoenix', now + (2 * FAURA_DAYS - 1) * D)).toBe(true);
    expect(activeFAura(s as never, now + 2 * FAURA_DAYS * D + 1)).toBe(null);
  });
  it('forever; cannot buy forever twice; not enough diamonds', () => {
    const s = startNewGame() as never as { diamonds: number }, now = Date.now();
    s.diamonds = FAURA_PRICE_X;
    expect(buyFAura(s as never, 'storm', true, now)).toBe('ok'); expect(s.diamonds).toBe(0);
    expect(fauraOwned(s as never, 'storm', now + 9999 * D)).toBe(true);
    s.diamonds = 9999; expect(buyFAura(s as never, 'storm', true, now)).toBe('owned');
    s.diamonds = 10; expect(buyFAura(s as never, 'frost', false, now)).toBe('diamonds');
    expect(buyFAura(s as never, 'nope', false, now)).toBe('item');
  });
  it('wear only what you own; take it off', () => {
    const s = startNewGame() as never as { diamonds: number }, now = Date.now(); s.diamonds = 2000;
    expect(setFAura(s as never, 'forest', now)).toBe('own');
    buyFAura(s as never, 'forest', false, now); buyFAura(s as never, 'blossom', false, now);
    expect(activeFAura(s as never, now)).toBe('blossom');
    expect(setFAura(s as never, 'forest', now)).toBe('ok'); expect(activeFAura(s as never, now)).toBe('forest');
    expect(setFAura(s as never, null, now)).toBe('ok'); expect(activeFAura(s as never, now)).toBe(null);
  });
});
