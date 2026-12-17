import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { addItem, equip } from '../src/systems/inventory';
import { wpnConvert, cvCost, cvTarget } from '../src/systems/wpnConvert';
import { handlers } from '../src/server/handlers';

function hero() { const s = newGameState() as ReturnType<typeof newGameState> & { diamonds?: number }; s.level = 90; s.gold = 1e6; s.diamonds = 1000; s.cls = 'sword'; return s; }
const add = (s: ReturnType<typeof hero>, id: string, upg = 0) => { addItem(s, id, 1, upg); return s.inventory[s.inventory.length - 1]; };

it('🗡 a weapon becomes the same-rarity weapon of another line, keeping +, rolls and set; ATK rolls turn into MATK for a staff', () => {
  const s = hero(), w = add(s, 'oblivion_blade', 10); w.aff = [{ k: 'atk', v: 50 }, { k: 'crit', v: 4 }]; w.set = 'soul';
  const r = wpnConvert(s, w.uid, 'mage') as { ok: true; to: string; cost: { dia: number; gold: number } };
  expect(r.ok).toBe(true); expect(r.to).toBe('abyss_staff');
  const it2 = s.inventory.find(i => i.uid === w.uid)!;
  expect(it2.id).toBe('abyss_staff'); expect(it2.upg).toBe(10); expect(it2.set).toBe('soul');
  expect(it2.aff).toEqual([{ k: 'matk', v: 50 }, { k: 'crit', v: 4 }]);
  expect(s.diamonds).toBe(1000 - 250); expect(s.gold).toBe(1e6 - 90000);
  wpnConvert(s, w.uid, 'archer'); expect(s.inventory.find(i => i.uid === w.uid)!.aff![0]).toEqual({ k: 'atk', v: 50 });   // (and back)
});
it('🗡 prices by rarity; every line has a weapon of every rarity it can turn into', () => {
  expect(cvCost(2)).toEqual({ dia: 30, gold: 30000 }); expect(cvCost(3)).toEqual({ dia: 60, gold: 50000 });
  expect(cvCost(4)).toEqual({ dia: 120, gold: 70000 }); expect(cvCost(5)).toEqual({ dia: 250, gold: 90000 });
  for (const r of [1, 2, 3, 4, 5]) for (const l of ['sword', 'archer', 'mage', 'cleric']) expect(cvTarget(r, l)?.cls).toBe(l);
});
it('🗡 refusals: same line, not a weapon, worn into another line, not enough diamonds / gold; only in the village', () => {
  const s = hero(), w = add(s, 'dawn_blade', 5);
  expect(wpnConvert(s, w.uid, 'sword')).toEqual({ refused: 'same' });
  expect(wpnConvert(s, add(s, 'knight_plate').uid, 'mage')).toEqual({ refused: 'weapon' });
  equip(s, w.uid); expect(wpnConvert(s, w.uid, 'mage')).toEqual({ refused: 'equipped' });
  const w2 = add(s, 'dawn_blade'); s.diamonds = 10; expect(wpnConvert(s, w2.uid, 'mage')).toEqual({ refused: 'diamonds' });
  s.diamonds = 1000; s.gold = 5; expect(wpnConvert(s, w2.uid, 'mage')).toEqual({ refused: 'gold' });
  s.gold = 1e6;
  handlers.enterMap(s, { n: 1 }, { now: Date.now(), rnd: Math.random } as never);
  expect(handlers.wpnConvert(s, { uid: w2.uid, to: 'mage' })).toEqual({ refused: 'away' });
});
