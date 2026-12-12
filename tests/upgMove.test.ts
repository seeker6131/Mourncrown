import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { addItem } from '../src/systems/inventory';
import { upgMove, moveCost } from '../src/systems/upgMove';
const T0 = Date.parse('2026-12-01T12:00:00+07:00');
function hero() { const s = newGameState() as ReturnType<typeof newGameState> & { diamonds?: number }; s.level = 90; s.gold = 1e6; s.diamonds = 1000; return s; }
const add = (s: ReturnType<typeof hero>, id: string, upg = 0) => { addItem(s, id, 1, upg); return s.inventory[s.inventory.length - 1].uid; };
it('⚒ moves the + to a piece of the same rarity and slot — across class lines too; the old one goes to +0; paid in diamonds + gold', () => {
  const s = hero(), a = add(s, 'dawn_blade', 10), b = add(s, 'phoenix_bow', 0);   // (sword Legend → bow Legend)
  const r = upgMove(s, a, b, T0) as { ok: true; upg: number; cost: { dia: number; gold: number } };
  expect(r).toMatchObject({ ok: true, upg: 10, cost: { dia: 100, gold: 30000 } });
  expect(s.inventory.find(i => i.uid === a)!.upg).toBe(0); expect(s.inventory.find(i => i.uid === b)!.upg).toBe(10);
  expect(s.diamonds).toBe(900); expect(s.gold).toBe(1e6 - 30000);
});
it('⚒ refusals: other rarity, other slot, not lower, nothing to move, past +10, once a day, not enough', () => {
  const s = hero();
  expect(upgMove(s, add(s, 'dawn_blade', 5), add(s, 'oblivion_blade'), T0)).toEqual({ refused: 'rarity' });   // (Legend → SL)
  const w = add(s, 'dawn_blade', 5);
  expect(upgMove(s, w, add(s, 'flame_saber'), T0)).toEqual({ refused: 'rarity' });
  expect(upgMove(s, add(s, 'astral_staff', 0), add(s, 'phoenix_bow'), T0)).toEqual({ refused: 'none' });
  expect(upgMove(s, w, add(s, 'phoenix_bow', 6), T0)).toEqual({ refused: 'lower' });
  expect(upgMove(s, add(s, 'oblivion_blade', 12), add(s, 'tempest_bow'), T0)).toEqual({ refused: 'max' });
  expect('ok' in upgMove(s, w, add(s, 'sun_hammer'), T0)).toBe(true);
  expect(upgMove(s, add(s, 'dawn_blade', 3), add(s, 'phoenix_bow'), T0 + 3600000)).toEqual({ refused: 'today' });
  const p = hero(); p.diamonds = 10; expect(upgMove(p, add(p, 'dawn_blade', 3), add(p, 'phoenix_bow'), T0)).toEqual({ refused: 'diamonds' });
  expect(p.diamonds).toBe(10);
});
it('⚒ the price table: SL about double', () => {
  expect(moveCost(5, 4)).toEqual({ dia: 30, gold: 2000 }); expect(moveCost(8, 3)).toEqual({ dia: 60, gold: 10000 });
  expect(moveCost(10, 5)).toEqual({ dia: 200, gold: 50000 }); expect(moveCost(1, 5)).toEqual({ dia: 60, gold: 5000 });
});
it('⚒ the server: only in the village', async () => {
  const { handlers, newMem, useMem } = await import('../src/server/handlers');
  useMem(newMem()); const c = { now: T0, rnd: () => 0.5 }, s = hero(), a = add(s, 'dawn_blade', 7), b = add(s, 'phoenix_bow');
  handlers.enterMap(s, { n: 5 }, c); expect(handlers.upgMove(s, { from: a, to: b }, c)).toEqual({ refused: 'away' });
  handlers.enterMap(s, { n: 0 }, c); expect('ok' in handlers.upgMove(s, { from: a, to: b }, c)).toBe(true);
});
it('⚒ (director 4 Dec) the + moves up to +15 at Lv100 between SL / GOD pieces of the same slot; the awakening stays', () => {
  const s = hero(); s.level = 100; const a = add(s, 'oblivion_blade', 13), b = add(s, 'tempest_bow');
  s.inventory.find(i => i.uid === a)!.dv = 3;
  const r = upgMove(s, a, b, T0) as { ok: true; upg: number };
  expect(r).toMatchObject({ ok: true, upg: 13 });
  expect(s.inventory.find(i => i.uid === b)!.upg).toBe(13); expect(s.inventory.find(i => i.uid === b)!.dv).toBeUndefined();
  expect(s.inventory.find(i => i.uid === a)!.dv).toBe(3);
});
it('⚒ (director 11 Dec — Hizeds) the + moves across kinds: weapon → helmet / armour / boots / accessory of the same rarity', () => {
  for (const to of ['dragon_helm', 'dragonscale', 'dragon_boots', 'phoenix_feather']) {
    const s = hero(), a = add(s, 'dawn_blade', 7), b = add(s, to, 0);
    const r = upgMove(s, a, b, T0); expect(r).toMatchObject({ ok: true, upg: 7 });
    expect(s.inventory.find(i => i.uid === b)!.upg).toBe(7); expect(s.inventory.find(i => i.uid === a)!.upg).toBe(0);
  }
});
