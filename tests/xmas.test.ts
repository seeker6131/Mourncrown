import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { xmasGift } from '../src/systems/xmas';
import { claimMail, mailOf } from '../src/systems/mail';
import { buyFAura, activeFAura, fauraOwned, XMAS_FROM, XMAS_TO, XMAS_MAIL_ID } from '../src/systems/fashionAura';

describe('🎄 Christmas aura gift', () => {
  it('one letter in the window, none outside it', () => {
    const s = newGameState();
    expect(xmasGift(s, XMAS_FROM - 1000)).toBe(false);
    expect(xmasGift(s, XMAS_TO + 1000)).toBe(false);
    expect(xmasGift(s, XMAS_FROM + 3600000)).toBe(true);
    expect(xmasGift(s, XMAS_FROM + 7200000)).toBe(false);   // (only once)
    expect(mailOf(s).filter(m => m.id === XMAS_MAIL_ID).length).toBe(1);
  });
  it('claiming gives the aura for good and wears it; it is never for sale', () => {
    const s = newGameState() as ReturnType<typeof newGameState> & { diamonds?: number };
    s.diamonds = 9999;
    expect(buyFAura(s, 'xmas')).toBe('item');
    expect(s.diamonds).toBe(9999);
    xmasGift(s, XMAS_FROM + 1000);
    const r = claimMail(s, XMAS_MAIL_ID, XMAS_FROM + 2000);
    expect('got' in (r as object)).toBe(true);
    expect(fauraOwned(s, 'xmas', XMAS_TO + 365 * 86400000)).toBe(true);
    expect(activeFAura(s)).toBe('xmas');
    expect(claimMail(s, XMAS_MAIL_ID, XMAS_FROM + 3000)).not.toHaveProperty('got');
  });
});
