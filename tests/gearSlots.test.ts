import { describe, it, expect } from 'vitest';
import { ITEMS, GEAR_SLOTS, GEAR_D, GEAR_H, isGearType } from '../src/data/items';
import { pickBase } from '../src/systems/loot';
import { startNewGame } from '../src/core/save';
import { addItem, equip, isEquipped } from '../src/systems/inventory';
import { derive } from '../src/systems/stats';

describe('🛡 gear slots 3 → 5 (helmet + boots, director 22 Nov)', () => {
  it('every rarity has one helmet and one pair of boots', () => {
    for (const t of ['helmet', 'boots']) for (let r = 0; r <= 5; r++) expect(Object.values(ITEMS).filter(d => d.type === t && d.rarity === r && !d.god).length).toBe(1);   // (⚜ GOD Set pieces are forge-only extras)
    expect(GEAR_SLOTS).toEqual(['weapon', 'armor', 'helmet', 'boots', 'accessory']);
    expect(isGearType('helmet') && isGearType('boots') && !isGearType('material')).toBe(true);
  });
  it('armour + helmet + boots together give ~115% of what the armour alone gave (the monsters stay balanced)', () => {
    for (let r = 0; r <= 5; r++) {
      const of = (t: string) => Object.values(ITEMS).find(d => d.type === t && d.rarity === r)!;
      const def = (of('armor').def ?? 0) + (of('helmet').def ?? 0) + (of('boots').def ?? 0), hp = (of('armor').hp ?? 0) + (of('helmet').hp ?? 0) + (of('boots').hp ?? 0);
      expect(def / GEAR_D[r]).toBeGreaterThan(1.0); expect(def / GEAR_D[r]).toBeLessThan(r ? 1.3 : 1.4);   // (Common: 3 DEF rounds up to 4)
      expect(hp / GEAR_H[r]).toBeGreaterThan(1.0); expect(hp / GEAR_H[r]).toBeLessThan(1.3);
    }
  });
  it('helmets and boots drop, wear and count in the stats', () => {
    let rr = 0.37; const rnd = () => (rr = (rr * 9301 + 49297) % 233280 / 233280);
    expect(pickBase(rnd, 3, 'sword', 'helmet').type).toBe('helmet');
    const s = startNewGame(), d0 = derive(s).def;
    addItem(s, 'knight_helm', 1); addItem(s, 'knight_sabatons', 1);
    const h = s.inventory.find(i => i.id === 'knight_helm')!, b = s.inventory.find(i => i.id === 'knight_sabatons')!;
    expect(equip(s, h.uid)).toBeTruthy(); expect(equip(s, b.uid)).toBeTruthy();
    expect(isEquipped(s, h.uid) && isEquipped(s, b.uid)).toBe(true);
    expect(derive(s).def).toBeGreaterThan(d0);
  });
});
