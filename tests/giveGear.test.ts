import { describe, it, expect } from 'vitest';
import { makeGearFor, makeGear } from '../src/systems/loot';
import { addLootMail, claimMail, mailOf } from '../src/systems/mail';
import { startNewGame } from '../src/core/save';

describe('⚔ admin gear gift with real affixes (24 Nov)', () => {
  it('SL: 6 affixes; "max" rolls every one at the top — never below a real drop', () => {
    const g = makeGearFor('oblivion_blade', true);
    expect(g.rar).toBe(5); expect(g.aff!.length).toBe(6);
    for (let n = 0; n < 50; n++) {
      const real = makeGear(Math.random, 'oblivion_blade');
      for (const a of real.aff!) { const m = makeGearFor('oblivion_blade', true).aff!.find(x => x.k === a.k); if (m) expect(m.v).toBeGreaterThanOrEqual(a.v); }
    }
    expect(makeGearFor('dawn_blade', true).aff!.length).toBe(4);   // (Legend: 4)
  });
  it('into the mailbox with its upgrade; claimed as it is', () => {
    const s = startNewGame(); const g = makeGearFor('celestial_crown', true);
    const m = addLootMail(s, { from: 'แอดมิน', title: 't', text: 'x' }, [{ ...g, qty: 1, upg: 12 }])!;
    expect(claimMail(s, m.id)).toMatchObject({ got: expect.stringContaining('+12') });
    const it = s.inventory.find(i => i.id === 'celestial_crown')!; expect(it.upg).toBe(12); expect(it.aff).toEqual(g.aff);
    expect(mailOf(s)[0].claimed).toBeTruthy();
  });
});
