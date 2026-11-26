import { describe, it, expect } from 'vitest';
import { newGameState as newGame } from '../src/core/state';
import { spinWings, spinMounts, setWing, activeWing, ownsWing, WSLOT_PRICE, WSLOT_PRICE10, WS_PITY } from '../src/systems/wings';
import { WINGS } from '../src/data/wings';

let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rich = () => { const s = newGame() as ReturnType<typeof newGame> & { stars?: number; wings?: string[]; diamonds?: number }; s.gold = 1e12; s.diamonds = 1e12; return s; };

describe('🪽 wing slot machine (director 14 Nov)', () => {
  it('costs diamonds again (22 Nov: the old price 30 / 270), refuses without them, 10 spins = 10 prizes, never gold back', () => {
    const s = rich() as ReturnType<typeof rich> & { diamonds?: number }; s.diamonds = 10; expect(spinWings(s, 1, rnd)).toBe('diamonds');
    s.diamonds = WSLOT_PRICE10; const r = spinWings(s, 10, rnd); expect(typeof r).toBe('object');
    if (typeof r === 'object') { expect(r.prizes.length).toBe(10); expect(s.diamonds).toBe(0); expect(r.prizes.some(p => p.gold)).toBe(false); }
    s.diamonds = WSLOT_PRICE; expect(typeof spinWings(s, 1, rnd)).toBe('object'); expect(spinWings(s, 3, rnd)).toBe('n'); expect(WSLOT_PRICE).toBe(30);
  });
  it('wings come out rarely, Limited never while closed, a second copy turns into stars', () => {
    const s = rich(); let wings = 0, ltd = 0;
    for (let i = 0; i < 3000; i++) { const r = spinWings(s, 10, rnd, false); if (typeof r !== 'object') { s.inventory.length = 0; continue; } for (const p of r.prizes) if (p.wing) { wings++; if (p.wing.startsWith('x_') || p.wing === 'ltd') ltd++; } s.inventory.length = 0; }
    expect(ltd).toBe(0);
    expect(wings / 30000).toBeGreaterThan(0.028); expect(wings / 30000).toBeLessThan(0.05);   // (26 Nov evening: ~1 spin in 27 with the hidden guarantee — was ~1 in 100 this morning)
    expect(s.wings!.length).toBeLessThanOrEqual(WINGS.length); expect((s.stars ?? 0)).toBeGreaterThan(0);
  });
  it('the hidden guarantee: never more than WS_PITY spins without a wing (or a mount), and never a Limited from it', () => {
    const s = rich(); let gap = 0, worst = 0;
    for (let i = 0; i < 600; i++) { const r = spinWings(s, 10, () => 0.9999, true); s.inventory.length = 0; if (typeof r !== 'object') continue; for (const p of r.prizes) { if (p.wing) { expect(p.wing.startsWith('x_') || p.wing === 'ltd').toBe(false); worst = Math.max(worst, gap); gap = 0; } else gap++; } }
    expect(worst).toBe(WS_PITY - 1);
    const m = rich(); let mg = 0, mw = 0;
    for (let i = 0; i < 300; i++) { const r = spinMounts(m, 10, () => 0.9999); m.inventory.length = 0; if (typeof r !== 'object') continue; for (const p of r.prizes) { if (p.mount) { expect(p.mount).not.toBe('gdragon'); mw = Math.max(mw, mg); mg = 0; } else mg++; } }
    expect(mw).toBe(WS_PITY - 1);
  });
  it('Limited wings can come out once the director opens them (CBT, kept for OBT)', () => {
    const s = rich(); let ltd = 0;
    for (let i = 0; i < 3000 && !ltd; i++) { const r = spinWings(s, 10, rnd, true); s.inventory.length = 0; if (typeof r === 'object') ltd += r.prizes.filter(p => p.wing && ['ltd', 'x_cosmos', 'x_fallen'].includes(p.wing)).length; }
    expect(ltd).toBeGreaterThan(0);
  });
  it('only owned wings can be worn', () => {
    const s = rich(); expect(setWing(s, 'legend')).toBe(false); expect(activeWing(s)).toBeNull();
    s.wings = ['legend']; expect(ownsWing(s, 'legend')).toBe(true); setWing(s, 'legend'); expect(activeWing(s)?.id).toBe('legend');
    setWing(s, null); expect(activeWing(s)).toBeNull();
  });
});

import { WINGS as ALL_WINGS, wingSpeed } from '../src/data/wings';
describe('🪽 hourglass wing speed', () => {
  it('is faster than every other wing (director 22 Nov) and slower than mounts', () => {
    const t = ALL_WINGS.find(w => w.id === 'x_time')!;
    for (const w of ALL_WINGS) if (w.id !== 'x_time') expect(wingSpeed(t)).toBeGreaterThan(wingSpeed(w));
    expect(wingSpeed(t)).toBeLessThan(1.3);
  });
});
