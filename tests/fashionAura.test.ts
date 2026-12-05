import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { buyFAura, setFAura, activeFAura, fauraOwned, FAURA_PRICE } from '../src/systems/fashionAura';

describe('fashion auras', () => {
  it('120 diamonds, forever, worn at once; not twice; not without diamonds', () => {
    const s = startNewGame() as never as { diamonds: number }, now = Date.now();
    expect(FAURA_PRICE).toBe(120);
    s.diamonds = 250;
    expect(buyFAura(s as never, 'phoenix')).toBe('ok'); expect(s.diamonds).toBe(130);
    expect(activeFAura(s as never, now)).toBe('phoenix');
    expect(fauraOwned(s as never, 'phoenix', now + 9999 * 86400000)).toBe(true);
    expect(buyFAura(s as never, 'phoenix')).toBe('owned'); expect(s.diamonds).toBe(130);
    s.diamonds = 100; expect(buyFAura(s as never, 'frost')).toBe('diamonds');
    expect(buyFAura(s as never, 'nope')).toBe('item');
  });
  it('wear only what you own; take it off', () => {
    const s = startNewGame() as never as { diamonds: number }, now = Date.now(); s.diamonds = 2000;
    expect(setFAura(s as never, 'forest', now)).toBe('own');
    buyFAura(s as never, 'forest'); buyFAura(s as never, 'blossom');
    expect(activeFAura(s as never, now)).toBe('blossom');
    expect(setFAura(s as never, 'forest', now)).toBe('ok'); expect(activeFAura(s as never, now)).toBe('forest');
    expect(setFAura(s as never, null, now)).toBe('ok'); expect(activeFAura(s as never, now)).toBe(null);
  });
});
