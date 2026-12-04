import { describe, it, expect } from 'vitest';
import { newGameState, type InvItem } from '../src/core/state';
import { divinePower, divineParts, divK, takeK, divMob, divBoss, skyMaxTier, skyMob, skyBoss, skyLoot, canBless, blessDp, DIV_MAP } from '../src/systems/divine';
import { ITEMS } from '../src/data/items';
import { derive } from '../src/systems/stats';
import { divStage, skyLand, isDivine, DIV_MAPS } from '../src/world/stages';
import { MONSTERS } from '../src/data/monsters';

const gearOf = (type: string, rar: number) => Object.values(ITEMS).find(d => d.type === type && d.rarity === rar)!.id;
function hero() { const s = newGameState(); s.level = 100; s.cls = 'mage'; s.tier = 4; s.useTier = 4; return s; }
function wear(s: ReturnType<typeof hero>, items: Partial<InvItem>[]) {
  const slots = ['weapon', 'armor', 'helmet', 'boots', 'accessory'] as const;
  items.forEach((x, i) => { const it = { uid: 900 + i, id: gearOf(slots[i], x.rar ?? 4), qty: 1, upg: 0, ...x } as InvItem; s.inventory.push(it); s.equip[slots[i]] = it.uid; });
}

describe('🌑 divine power', () => {
  it('⚜ GOD pieces upgraded above +10: +2 divine power a level while worn (+15 on all 5 = +50)', () => {
    const s = hero(), slots = ['weapon', 'armor', 'helmet', 'boots', 'accessory'] as const, ids = ['god_staff', 'god_armor', 'god_helm', 'god_boots', 'god_amulet'];
    ids.forEach((id, i) => { const it = { uid: 950 + i, id, qty: 1, upg: 15, rar: 5, set: 'divine' } as InvItem; s.inventory.push(it); s.equip[slots[i]] = it.uid; });
    expect(divineParts(s).gup).toBe(50); expect(divineParts(s).total).toBe(50 + 50 + 50 + 50);
    s.inventory.find(i => i.uid === 950)!.upg = 10; expect(divineParts(s).gup).toBe(40);
    s.equip.armor = undefined as never; expect(divineParts(s).gup).toBe(30);   // (in the bag: nothing)
  });
  it('level (Lv90 30 … Lv100 50) + god form 50 + 1 per star', () => {
    const s = hero(); (s as any).para = { lv: 120, exp: 0, pts: { atk: 0, hp: 0, def: 0, crit: 0 } };
    expect(divinePower(s)).toBe(220);
    s.useTier = 3; expect(divinePower(s)).toBe(170);
    s.level = 90; expect(divineParts(s).lv).toBe(30); s.level = 89; expect(divineParts(s).lv).toBe(0);
  });
  it('divine set 2/3 pieces, ×2 in god form; other sets give none', () => {
    const s = hero(); wear(s, [{ set: 'divine' }, { set: 'divine' }, { set: 'crown' }]);
    expect(divineParts(s).set).toBe(20);
    s.inventory.find(i => i.uid === 902)!.set = 'divine'; expect(divineParts(s).set).toBe(50);
    s.useTier = 2; expect(divineParts(s).set).toBe(25);
  });
  it('awakened L/SL: 6 per stage (Legend 4) + 2 per upgrade above +10; 5 stages; GOD and lower never', () => {
    const s = hero(); wear(s, [{ rar: 5, dv: 2, upg: 13 }, { rar: 5, upg: 15 }, { rar: 4, dv: 1, upg: 15 }, { rar: 3 }, { rar: 5, dv: 5 }]);
    expect(divineParts(s).bless).toBe(12 + 6 + 4 + 10 + 30);
    expect(canBless(s.inventory[1])).toBe(true); expect(canBless(s.inventory[0])).toBe(true); expect(canBless(s.inventory[2])).toBe(true);
    expect(canBless(s.inventory[3])).toBe(false); expect(canBless(s.inventory[4])).toBe(false);
    expect(canBless({ uid: 1, id: 'god_sword', qty: 1, upg: 0 })).toBe(false);
  });
  it('awakening raises the piece\'s numbers 6% a stage on top of its upgrades', () => {
    const s = hero(); wear(s, [{ rar: 5, upg: 10 }]); const a0 = derive(s).atk + derive(s).matk;
    s.inventory[0].dv = 5; const a5 = derive(s).atk + derive(s).matk; expect(a5).toBeGreaterThan(a0 * 1.05);
  });
  it('divK: real growth at the requirement, fades far below it', () => {
    expect(divK(200, 200)).toBe(3); expect(divK(300, 120)).toBe(4);
    expect(divK(60, 120)).toBeCloseTo(1.6 * 0.25); expect(divK(0, 200)).toBeCloseTo(0.05);
    expect(takeK(0, 200)).toBe(2); expect(takeK(100, 200)).toBe(1.5); expect(takeK(250, 200)).toBe(1);
  });
});

describe('🌑 maps & dungeon numbers', () => {
  it('three maps, each tougher; boss HP one fixed number per map (never by the heroes)', () => {
    const hp = DIV_MAP.map(m => divMob(m.n)!.hp); expect(hp[0] < hp[1] && hp[1] < hp[2]).toBe(true);
    expect(divMob(510, true)!.hp).toBe(480_000);
    expect(divBoss(510, 20)!.hp).toBe(divBoss(510, 1)!.hp); expect(divBoss(510)!.hp).toBeLessThan(divBoss(520)!.hp);
    expect(divMob(999)).toBeNull();
  });
  it('every divine monster and boss is a real monster kind', () => {
    for (const n of DIV_MAPS) { const st = divStage(n); expect(isDivine(n)).toBe(true);
      for (const m of [...st.land.mobs, st.land.boss!]) expect(MONSTERS[m.kind as keyof typeof MONSTERS], m.kind).toBeTruthy(); }
    for (let t = 1; t <= 20; t++) { const L = skyLand(t); for (const m of [...L.mobs, L.boss!]) expect(MONSTERS[m.kind as keyof typeof MONSTERS], m.kind).toBeTruthy(); }
  });
  it('tiers unlock every 10 stars up to 20; loot by tier', () => {
    expect(skyMaxTier(0)).toBe(1); expect(skyMaxTier(95)).toBe(10); expect(skyMaxTier(200)).toBe(20); expect(skyMaxTier(999)).toBe(20);
    expect(skyMob(20).hp).toBeGreaterThan(skyMob(1).hp * 10); expect(skyBoss(5).hp).toBe(skyMob(5).hp * 20);
    expect(skyLoot(3, () => 0)).toEqual({ mat_skylight: 3 });
    expect(skyLoot(16, () => 0)).toEqual({ mat_skylight: 10, mat_godheart: 1, mat_crown: 1 });
    expect(skyLoot(16, () => 0.99)).toEqual({ mat_skylight: 10 });
  });
});
