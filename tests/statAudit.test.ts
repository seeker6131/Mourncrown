import { it, expect, describe } from 'vitest';
import { newGameState, type GameState, type InvItem } from '../src/core/state';
import { derive, gearAdds, mainAtk } from '../src/systems/stats';
import { ITEMS, GEAR_SLOTS, isGearType } from '../src/data/items';
import type { ClassId } from '../src/data/classes';

// 🔎 (director 15 Dec: "the same class with the same gear on 10 IDs — the numbers must match; different gear — different numbers,
// because of the gear; heavily upgraded vs lightly upgraded must differ; every stat 100% real — a player never wonders")
const CLS: ClassId[] = ['sword', 'archer', 'mage', 'cleric', 'assassin'];
const KEYS = ['atk', 'matk', 'def', 'maxHp', 'maxMp', 'crit', 'critMul', 'evade', 'attackInterval', 'moveSpeed', 'leech', 'mleech', 'power', 'pierce', 'bossDmg'] as const;
type S = GameState & Record<string, any>;
const WEAPON: Record<string, string> = { sword: 'oblivion_blade', archer: 'tempest_bow', mage: 'abyss_staff', cleric: 'worldbreaker', assassin: 'void_kris' };
const kit = (cls: string) => [WEAPON[cls], ...['armor', 'helmet', 'boots', 'accessory'].map(sl => Object.values(ITEMS).find(d => d.type === sl && d.rarity === 5 && !d.god && !d.cls)!.id)];
/** a hero `seed` (its own id, uids, bag order, gold, name — nothing that may change its numbers) wearing `kit` at `upg` */
function hero(cls: ClassId, seed: number, upg: number[] = [10, 10, 10, 10, 10], aff = true): S {
  const s = newGameState() as S;
  s.level = 100; s.cls = cls; s.tier = 4; s.useTier = 4; s.name = 'hero' + seed; s.gold = seed * 1234; s.id = 'id' + seed;
  const ids = kit(cls);
  for (let i = 0; i < 3 + seed % 4; i++) s.inventory.push({ uid: 100 + seed * 50 + i, id: 'hp_potion', qty: 1 } as InvItem);   // (junk in the bag)
  ids.forEach((id, i) => { const uid = 1000 + seed * 37 + i; const sl = GEAR_SLOTS[i];
    s.inventory.splice(seed % (s.inventory.length + 1), 0, { uid, id, upg: upg[i], qty: 1, ...(aff ? { aff: [{ k: 'atk', v: 40 }, { k: 'matk', v: 30 }, { k: 'crit', v: 3 }] } : {}) } as InvItem);
    s.equip[sl] = uid; });
  return s;
}
const nums = (s: S) => { const d = derive(s) as unknown as Record<string, number>; return Object.fromEntries(KEYS.map(k => [k, d[k]])); };

describe('🔎 the same class + the same gear = the same numbers, on every ID', () => {
  for (const c of CLS) it(c, () => { const a = nums(hero(c, 1)); for (let i = 2; i <= 10; i++) expect(nums(hero(c, i)), `${c} id ${i}`).toEqual(a); });
});
describe('🔎 more upgrades = more power, always (5 heavy IDs above 5 light IDs)', () => {
  for (const c of CLS) it(c, () => {
    const hi = [1, 2, 3, 4, 5].map(i => derive(hero(c, i, [15, 15, 15, 15, 15]))), lo = [6, 7, 8, 9, 10].map(i => derive(hero(c, i, [i - 6, 0, 1, 2, 3])));
    const k = mainAtk(c);
    for (const h of hi) for (const l of lo) { expect(h[k]).toBeGreaterThan(l[k]); expect(h.power).toBeGreaterThan(l.power); expect(h.def).toBeGreaterThan(l.def); expect(h.maxHp).toBeGreaterThan(l.maxHp); }
    let prev = -1; for (let u = 0; u <= 15; u++) { const p = derive(hero(c, 1, [u, u, u, u, u])).power; expect(p, `${c} +${u}`).toBeGreaterThan(prev); prev = p; }
  });
});
describe('🔎 nothing on gear is wasted: every number counts for every class', () => {
  for (const c of CLS) it(c, () => {
    const base = hero(c, 1, [0, 0, 0, 0, 0], false), d0 = derive(base);
    const main = mainAtk(c), other = main === 'atk' ? 'matk' : 'atk';
    // every rolled line raises what it says (ATK / MATK → the class's own attack)
    const want: Record<string, (d: ReturnType<typeof derive>) => number> = { atk: d => d[main], matk: d => d[main], def: d => d.def, hp: d => d.maxHp, crit: d => d.crit, aspd: d => -d.attackInterval, move: d => d.moveSpeed, leech: d => c === 'mage' ? d.mleech : d.leech, mf: d => d.mf, exp: d => d.expBonus };
    for (const [k, f] of Object.entries(want)) {
      const s = hero(c, 1, [0, 0, 0, 0, 0], false); (s.inventory.find(i => i.uid === s.equip.weapon) as InvItem).aff = [{ k, v: 3 } as never];
      expect(f(derive(s)), `${c}: a ${k} line`).toBeGreaterThan(f(d0));
    }
    // the item's own numbers: every gear piece of the game adds only to the class's own attack, never the unused one
    for (const d of Object.values(ITEMS)) if (isGearType(d.type)) { const a = gearAdds(base, { uid: 1, id: d.id, upg: 5, qty: 1 } as InvItem); expect(a[other], `${c} wearing ${d.id}`).toBe(0); if ((d.atk ?? 0) + (d.matk ?? 0) > 0) expect(a[main], `${c} wearing ${d.id}`).toBeGreaterThan(0); }
    // the power counts only the attack the class uses
    const s2 = hero(c, 1, [0, 0, 0, 0, 0], false); expect(derive(s2).power).toBe(d0.power);
  });
});
it('🔎 different gear = different numbers (an SL piece vs a Legend piece, the same class)', () => {
  for (const c of CLS) { const a = hero(c, 1), b = hero(c, 1); const w = b.inventory.find(i => i.uid === b.equip.weapon)!; w.id = Object.values(ITEMS).find(d => d.type === 'weapon' && d.cls === c && d.rarity === 4)!.id;
    expect(derive(a)[mainAtk(c)], c).toBeGreaterThan(derive(b)[mainAtk(c)]); }
});
