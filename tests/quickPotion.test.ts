import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { addItem, useItem } from '../src/systems/inventory';
import { pickPotion, potCdOf, POT_CD, setPot } from '../src/systems/potions';
import { derive } from '../src/systems/stats';
import { SHOP_STOCK, itemDef } from '../src/data/items';
import { SHOP_POT_DAILY } from '../src/systems/shopCap';

// ⚡ (player feedback + director 10 Dec: "a potion that heals a lot, and fast")
it('⚡ quick potion: heals 800 + 35%, sold in the shop without a daily limit, drunk first on "big first", shorter wait', () => {
  const s = startNewGame(); s.level = 60;
  const d = derive(s); s.hp = 1;
  addItem(s, 'hp_potion_x', 2); addItem(s, 'hp_potion_l', 2); addItem(s, 'hp_potion', 2);
  setPot(s, { big: true }); expect(pickPotion(s, 'hp')?.id).toBe('hp_potion_x');
  setPot(s, { big: false }); expect(pickPotion(s, 'hp')?.id).toBe('hp_potion');
  const uid = s.inventory.find(i => i.id === 'hp_potion_x')!.uid;
  const r = useItem(s, uid)!; expect(r.heal).toBe(Math.min(800 + Math.round(d.maxHp * 0.35), d.maxHp - 1));
  expect(potCdOf('hp_potion_x')).toBeLessThan(POT_CD); expect(potCdOf('hp_potion_l')).toBe(POT_CD);
  expect(SHOP_STOCK).toContain('hp_potion_x'); expect(SHOP_POT_DAILY.hp_potion_x).toBeUndefined();   // (director 10 Dec: no daily limit, like the big games)
  expect(itemDef('hp_potion_x').price).toBeGreaterThan(itemDef('hp_potion_l').price * 3);   // (never a cheaper way to heal than the big one)
});
