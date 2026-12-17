import { it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { derive, calcDamage } from '../src/systems/stats';
import { ITEMS } from '../src/data/items';
import { handlers } from '../src/server/handlers';

// 🧪 (director 15 Dec: "check the stats when a potion / buff is used — they really change, no bug, and the hits really
// come out bigger") every buff food / tonic / elixir / potion in the game, used the way a player uses it
const hero = (cls: 'sword' | 'mage' = 'sword') => { const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>; s.level = 60; s.cls = cls; s.tier = 2; s.useTier = 2; s.hp = 50; s.mp = 5; return s; };
const use = (s: any, id: string) => { const uid = 50000 + Math.floor(Math.random() * 1e6); s.inventory.push({ uid, id, upg: 0, qty: 1 }); return handlers.useItem(s, { uid }, { now: Date.now(), rnd: Math.random, admin: false } as never) as any; };
const hit = (atk: number) => calcDamage(atk, 50, 1, 0, () => 0.5).dmg;   // (no crit, no miss, the middle of the roll)
const BUFFS = Object.values(ITEMS).filter(d => d.buff || d.elixir);

it('there are buff items to check', () => { expect(BUFFS.length).toBeGreaterThan(3); });
for (const d of BUFFS) it(`${d.id}: the buff changes the stats it says, and the hit follows`, () => {
  for (const cls of ['sword', 'mage'] as const) {
    const s = hero(cls), d0 = derive(s), r = use(s, d.id);
    expect(r && !r.refused && !r.tired, `${d.id} used`).toBeTruthy();
    const d1 = derive(s), main = cls === 'mage' ? 'matk' : 'atk';
    if (d.buff) {
      const p = d.buff.pct / 100;
      if (d.buff.stat === 'atk') { expect(d1[main] / d0[main]).toBeCloseTo(1 + p, 1); expect(hit(d1[main])).toBeGreaterThan(hit(d0[main])); }
      if (d.buff.stat === 'def') expect(d1.def).toBeGreaterThan(d0.def);
      if (d.buff.stat === 'exp') expect(d1.expBonus - d0.expBonus).toBeCloseTo(p, 2);
    }
    if (d.elixir) {
      const e = d.elixir;
      if (e.atk) { expect(d1[main] / d0[main]).toBeCloseTo(1 + e.atk / 100, 1); expect(hit(d1[main])).toBeGreaterThan(hit(d0[main])); }
      if (e.def) expect(d1.def).toBeGreaterThan(d0.def);
      if (e.hp) expect(d1.maxHp).toBeGreaterThan(d0.maxHp);
      if (e.crit) expect(d1.crit).toBeGreaterThan(d0.crit);
      if (e.exp) expect(d1.expBonus - d0.expBonus).toBeCloseTo(e.exp / 100, 2);
      if (e.aspd) expect(d1.attackInterval).toBeLessThan(d0.attackInterval);
    }
  }
});
for (const d of Object.values(ITEMS).filter(x => x.type === 'consumable' && (x.heal || x.mana || x.healPct || x.manaPct))) it(`${d.id}: the potion really heals`, () => {
  const s = hero(), mx = derive(s), hp0 = s.hp, mp0 = s.mp, r = use(s, d.id);
  expect(r && !r.refused, d.id).toBeTruthy();
  if (d.heal || d.healPct) { expect(s.hp).toBeGreaterThan(hp0); expect(s.hp).toBeLessThanOrEqual(mx.maxHp); expect(s.hp - hp0).toBe(r.heal); }
  if (d.mana || d.manaPct) { expect(s.mp).toBeGreaterThan(mp0); expect(s.mp).toBeLessThanOrEqual(mx.maxMp); }
});
