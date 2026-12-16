import { it, expect, describe } from 'vitest';
import { newGameState, type GameState, type InvItem } from '../src/core/state';
import { derive, gearAdds, mainAtk } from '../src/systems/stats';
import { ITEMS, GEAR_SLOTS, isGearType, type ItemDef } from '../src/data/items';
import { SETS } from '../src/data/sets';
import type { ClassId } from '../src/data/classes';

// 🔎 (director 15 Dec: "do GOD items really feel godly, does every item and every set really give its stats, any bugs?")
const CLS: ClassId[] = ['sword', 'archer', 'mage', 'cleric', 'assassin'];
type S = GameState & Record<string, any>;
const hero = (cls: ClassId): S => { const s = newGameState() as S; s.level = 100; s.cls = cls; s.tier = 4; s.useTier = 4; return s; };
const gear = Object.values(ITEMS).filter(d => isGearType(d.type));
const slotOf = (d: ItemDef) => d.type === 'weapon' ? 'weapon' : d.type;
/** the sum a piece gives the class, by what matters for that slot */
const worth = (s: S, d: ItemDef, upg = 10, extra: Partial<InvItem> = {}) => { const a = gearAdds(s, { uid: 1, id: d.id, upg, qty: 1, ...extra } as InvItem); return a[mainAtk(s.cls)] * 3 + a.def * 3 + a.hp / 5; };

describe('🔎 every gear piece gives something real to its own class', () => {
  for (const c of CLS) it(c, () => { const s = hero(c); for (const d of gear) { if (d.cls && d.cls !== c) continue; expect(worth(s, d), `${c} ${d.id}`).toBeGreaterThan(0); } });
});
describe('🔎 a rarer piece of the same slot is always stronger (Common → SL → GOD)', () => {
  for (const c of CLS) it(c, () => {
    const s = hero(c);
    for (const sl of GEAR_SLOTS) {
      const own = gear.filter(d => slotOf(d) === sl && (sl === 'weapon' ? d.cls === c : !d.cls));
      for (const a of own) for (const b of own) if (a.rarity > b.rarity || (a.god && !b.god)) expect(worth(s, a), `${c} ${a.id} > ${b.id}`).toBeGreaterThan(worth(s, b));
    }
  });
});
describe('⚜ GOD gear is truly above SL — even above SSL, at the same upgrade', () => {
  for (const c of CLS) it(c, () => {
    const s = hero(c);
    for (const g of gear.filter(d => d.god)) {
      if (g.cls && g.cls !== c) continue;
      const sl = gear.filter(d => slotOf(d) === slotOf(g) && d.rarity === 5 && !d.god && (g.cls ? d.cls === c : !d.cls));
      for (const d of sl) { expect(worth(s, g), `${g.id} vs ${d.id}`).toBeGreaterThan(worth(s, d) * 1.4); expect(worth(s, g), `${g.id} vs SSL ${d.id}`).toBeGreaterThan(worth(s, d, 10, { rar: 6 } as never)); }
    }
  });
});
describe('◆ every set gives every number it promises (2 pieces, then 3), in the hero\'s real stats', () => {
  const field: Record<string, (d: ReturnType<typeof derive>, c: ClassId) => number> = { atk: (d, c) => d[mainAtk(c)], def: d => d.def, hp: d => d.maxHp, crit: d => d.crit, aspd: d => -d.attackInterval, exp: d => d.expBonus, mf: d => d.mf, dr: d => d.dr };
  for (const set of Object.values(SETS)) it(set.name, () => {
    for (const c of CLS) {
      const pieces = (n: number) => { const s = hero(c); const ids = ['armor', 'helmet', 'boots'].map(sl => gear.find(d => d.type === sl && d.rarity === 4)!.id);
        ids.forEach((id, i) => { s.inventory.push({ uid: 50 + i, id, upg: 0, qty: 1, ...(i < n ? { set: set.id } : {}) } as InvItem); s.equip[['armor', 'helmet', 'boots'][i] as 'armor'] = 50 + i; }); return derive(s); };
      const d0 = pieces(0), d1 = pieces(1), d2 = pieces(2), d3 = pieces(3);
      for (const k of Object.keys(field)) expect(field[k](d1, c), `${set.id} 1 piece ${k} (no bonus yet)`).toBeCloseTo(field[k](d0, c), 5);
      for (const k of Object.keys(set.b2)) expect(field[k](d2, c), `${c} ${set.id} 2 pieces ${k}`).toBeGreaterThan(field[k](d0, c));
      for (const k of Object.keys(set.b3)) expect(field[k](d3, c), `${c} ${set.id} 3 pieces ${k}`).toBeGreaterThan(field[k](d0, c));
      for (const k of Object.keys(set.b2)) expect((set.b3 as Record<string, number>)[k] ?? 0, `${set.id} 3 pieces keep ${k}`).toBeGreaterThanOrEqual((set.b2 as Record<string, number>)[k]);
    }
  });
});

// 🌳 every node of the star tree and every class passive really changes the hero's numbers
import { TREE } from '../src/systems/paragon';
import { PASSIVES } from '../src/systems/passives';
describe('🌳 every star-tree node works, for every class', () => {
  const f: Record<string, (d: ReturnType<typeof derive>, c: ClassId) => number> = { atk: (d, c) => d[mainAtk(c)], atk2: (d, c) => d[mainAtk(c)], crit: d => d.crit, critDmg: d => d.critMul, boss: d => d.bossDmg, aspd: d => -d.attackInterval, hp: d => d.maxHp, def: d => d.def, body: d => d.maxHp + d.def, leech: (d, c) => c === 'mage' ? d.mleech : d.leech, dr: d => d.dr, move: d => d.moveSpeed, gold: d => d.goldBonus, gold2: d => d.goldBonus, exp: d => d.expBonus, exp2: d => d.expBonus, mf: d => d.mf };
  for (const c of CLS) it(c, () => {
    const d0 = derive(hero(c));
    for (const n of TREE) { const s = hero(c); s.para = { lv: 300, exp: 0, pts: {}, tree: { [n.id]: n.max } }; expect(f[n.eff](derive(s), c), `${c} ${n.id} ${n.eff}`).toBeGreaterThan(f[n.eff](d0, c)); }
  });
});
describe('⭐ every class passive works', () => {
  const f: Record<string, (d: ReturnType<typeof derive>, c: ClassId) => number> = { atk: (d, c) => d[mainAtk(c)], matk: (d, c) => d[mainAtk(c)], def: d => d.def, hp: d => d.maxHp, mp: d => d.maxMp, crit: d => d.crit, aspd: d => -d.attackInterval, leech: (d, c) => c === 'mage' ? d.mleech : d.leech, evade: d => d.evade, dbl: () => 0, critDmg: d => d.critMul };
  for (const p of PASSIVES) it(p.id, () => {
    if (p.stat === 'dbl') return;   // (🏹 a second arrow: in the combat, not a number — tdCombat)
    const c = p.cls as ClassId, d0 = derive(hero(c)), s = hero(c); s.passive = { [p.id]: 10 };
    expect(f[p.stat](derive(s), c), `${p.id} ${p.stat}`).toBeGreaterThan(f[p.stat](d0, c));
  });
});
