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

import { foxHunt, FOX_HUNT_MS, FOX_HUNT_DAY, foxMeat } from '../src/systems/foxPet';
describe('🦊 fox hunt (server)', () => {
  it('needs the fox out and a monster map; waits between hunts; a daily number', () => {
    const s = newGame() as ReturnType<typeof newGame> & { pets?: string[]; foxOff?: boolean };
    const t0 = Date.UTC(2026, 10, 22, 3);
    expect(foxHunt(s, 3, t0)).toEqual({ refused: 'fox' });
    s.pets = ['fox'];
    expect(foxHunt(s, 0, t0)).toEqual({ refused: 'map' });
    expect(foxHunt(s, 500, t0)).toEqual({ refused: 'map' });
    const f0 = s.res.food, r = foxHunt(s, 25, t0);
    expect(r).toMatchObject({ ok: true, food: foxMeat(25) }); expect(s.res.food).toBe(f0 + foxMeat(25));
    expect(foxHunt(s, 25, t0 + 60000)).toEqual({ refused: 'wait' });
    let t = t0; for (let i = 1; i < FOX_HUNT_DAY; i++) { t += FOX_HUNT_MS; expect(foxHunt(s, 25, t)).toMatchObject({ ok: true }); }
    expect(foxHunt(s, 25, t + FOX_HUNT_MS)).toEqual({ refused: 'day' });
    s.foxOff = true; expect(foxHunt(s, 25, t + 86400000)).toEqual({ refused: 'fox' });
  });
});

import { WILD } from '../src/world/stages';
import { foxMeatWild, FOX_HUNT_WILD_MS } from '../src/systems/foxPet';
describe('🦊 fox hunt in the Deepwild', () => {
  it('more meat and a shorter wait there', () => {
    const s = newGame() as ReturnType<typeof newGame> & { pets?: string[] }; s.pets = ['fox']; s.level = 40;
    const t0 = Date.UTC(2026, 10, 22, 3), f0 = s.res.food;
    expect(foxHunt(s, WILD, t0)).toMatchObject({ ok: true, food: foxMeatWild(40) }); expect(s.res.food).toBe(f0 + foxMeatWild(40));
    expect(foxMeatWild(40)).toBeGreaterThan(foxMeat(40));
    expect(foxHunt(s, WILD, t0 + FOX_HUNT_WILD_MS - 10000)).toEqual({ refused: 'wait' });
    expect(foxHunt(s, WILD, t0 + FOX_HUNT_WILD_MS)).toMatchObject({ ok: true });
  });
});
