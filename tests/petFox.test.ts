import { describe, it, expect } from 'vitest';
import { newGameState as newGame } from '../src/core/state';
import { activeFox, setFox, activePet } from '../src/systems/cosmetics';
import { grantAdminKit } from '../src/systems/adminKit';

describe('🦊 season fox', () => {
  it('only an owner can take it out; on by default once owned; looks only (not the cloud)', () => {
    const s = newGame() as ReturnType<typeof newGame> & { pets?: string[] };
    expect(activeFox(s)).toBe(false);
    expect(setFox(s, true)).toEqual({ refused: 'owned' });
    s.pets = ['fox'];
    expect(activeFox(s)).toBe(true);
    expect(activePet(s)).toBe(null);   // (no storm-cloud speed / boss guide from the fox)
    expect(setFox(s, false)).toEqual({ ok: true }); expect(activeFox(s)).toBe(false);
    expect(setFox(s, true)).toEqual({ ok: true }); expect(activeFox(s)).toBe(true);
  });
  it('the admin account gets the fox once, even after the kit was given', () => {
    const s = newGame() as ReturnType<typeof newGame> & { pets?: string[] };
    expect(grantAdminKit(s)).toBe(true); expect(s.pets).toContain('fox');
    expect(grantAdminKit(s)).toBe(false);
    s.pets = []; expect(grantAdminKit(s)).toBe(true); expect(s.pets).toEqual(['fox']);
  });
});
