import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { addItem, tryUpgrade, countItem } from '../src/systems/inventory';
import { ITEMS, maxUpgrade, upgradeMult, upgradeCost, MAX_UPGRADE, AWAKE_MAX } from '../src/data/items';
import { buyDiamondItem } from '../src/systems/premium';
import { ABYSS_DIA, ABYSS_DIA_DAY } from '../src/systems/abyss';

const slId = Object.values(ITEMS).find(d => d.rarity === 5 && d.type === 'weapon')!.id;
const srId = Object.values(ITEMS).find(d => d.rarity === 4 && d.type === 'weapon')!.id;
function hero(lv: number, id: string, upg = MAX_UPGRADE) {
  const s = newGameState(); s.level = lv; s.gold = 1e12; addItem(s, id, 1); const it = s.inventory.find(i => i.id === id)!; it.upg = upg; return { s, it };
}
describe('💠 awakening SL gear past +10', () => {
  it('only SL gear of a Lv100 hero goes past +10, up to +15', () => {
    expect(maxUpgrade(5, 100)).toBe(AWAKE_MAX); expect(maxUpgrade(5, 99)).toBe(MAX_UPGRADE); expect(maxUpgrade(4, 100)).toBe(MAX_UPGRADE);
    expect(tryUpgrade(hero(99, slId).s, hero(99, slId).it.uid)).toBe('max');
    const a = hero(100, srId); expect(tryUpgrade(a.s, a.it.uid)).toBe('max');
  });
  it('needs abyss crystals; a failure keeps the level and uses the crystals', () => {
    const { s, it } = hero(100, slId);
    expect(tryUpgrade(s, it.uid, () => 0)).toBe('no_abyss');
    addItem(s, 'abyss_shard', 10);
    expect(tryUpgrade(s, it.uid, () => 0.99)).toBe('fail'); expect(it.upg).toBe(10); expect(countItem(s, 'abyss_shard')).toBe(9);
    expect(tryUpgrade(s, it.uid, () => 0)).toBe('ok'); expect(it.upg).toBe(11); expect(countItem(s, 'abyss_shard')).toBe(8);
    expect(upgradeCost(11, ITEMS[slId]).abyss).toBe(2);
    it.upg = AWAKE_MAX; expect(tryUpgrade(s, it.uid, () => 0)).toBe('max');
  });
  it('each step past +10 adds less than a step below', () => {
    expect(upgradeMult(10) - upgradeMult(9)).toBeCloseTo(0.12); expect(upgradeMult(11) - upgradeMult(10)).toBeCloseTo(0.04); expect(upgradeMult(15)).toBeCloseTo(1 + 1.2 + 0.2);
  });
  it(`diamond shop: ${ABYSS_DIA} diamonds each, ${ABYSS_DIA_DAY} a day`, () => {
    const s = newGameState() as ReturnType<typeof newGameState> & { diamonds?: number }; s.diamonds = 10000; const now = Date.UTC(2026, 10, 22, 5);
    for (let i = 0; i < ABYSS_DIA_DAY; i++) expect(buyDiamondItem(s, 'abyss1', now)).toBe('ok');
    expect(buyDiamondItem(s, 'abyss1', now)).toBe('max'); expect(countItem(s, 'abyss_shard')).toBe(ABYSS_DIA_DAY); expect(s.diamonds).toBe(10000 - ABYSS_DIA * ABYSS_DIA_DAY);
    expect(buyDiamondItem(s, 'abyss1', now + 86400000)).toBe('ok');
  });
});
