import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { addItem } from '../src/systems/inventory';
import { FUSE_NEED, FUSE_GOLD, FUSE_MAX, fuseSetChance } from '../src/systems/gearFuse';
import { GEAR_BASES } from '../src/systems/loot';
import { itemDef } from '../src/data/items';

const ctx = { now: 1, rnd: () => 0.3, admin: false };
const base = (r: number) => GEAR_BASES.find(d => d.rarity === r && d.type === 'armor')!;
const fill = (s: ReturnType<typeof startNewGame>, r: number, n: number, extra: object = {}) => { const out: number[] = []; for (let i = 0; i < n; i++) { addItem(s, base(r).id, 1, 0, { rar: r, aff: [], ...extra }); out.push(s.inventory[s.inventory.length - 1].uid); } return out; };
const go = (s: ReturnType<typeof startNewGame>, uids: number[], slot = 'weapon') => handlers.gearFuse(s, { uids, slot }, ctx as never) as { refused?: string; id?: string; rar?: number };

describe('🔥 gear fusion — the smelter (director 7 Dec): 10 → 1 at every step, set pieces go in, more pieces = more set chance', () => {
  it('each step: the pieces and the gold go, one piece of the next rarity comes, in the slot asked, of the hero\'s class', () => {
    for (const [r, n] of [[2, 10], [3, 10], [4, 10]]) {
      useMem(newMem()); const s = startNewGame(); s.cls = 'archer' as never; s.gold = 1e6; s.inventory = []; const uids = fill(s, r, n);
      expect(FUSE_NEED[r]).toBe(n);
      const out = go(s, uids);
      expect(out.refused).toBeUndefined(); expect(out.rar).toBe(r + 1);
      const d = itemDef(out.id!); expect(d.rarity).toBe(r + 1); expect(d.type).toBe('weapon'); expect(!d.cls || d.cls === 'archer').toBe(true);
      expect(s.inventory.length).toBe(1); expect(s.gold).toBe(1e6 - FUSE_GOLD[r]);
    }
  });
  it('refused: too few / too many / mixed rarities / SL / blessed / not enough gold / away from the village — nothing lost', () => {
    useMem(newMem()); const s = startNewGame(); s.gold = 1e6; s.inventory = [];
    const r = fill(s, 2, 9); expect(go(s, r).refused).toBe('count');
    const sr = fill(s, 3, 1); expect(go(s, [...r, ...sr]).refused).toBe('mixed');
    const sl = fill(s, 5, 10); expect(go(s, sl).refused).toBe('count');   // (💠 SL: at most 6)
    const sls = fill(s, 5, 3, { set: 'x' }); expect(go(s, sls).refused).toBe('count');   // (15 Dec: SL set pieces are their own fusion: exactly 10)
    expect(go(s, [...sl.slice(0, 6), sls[0]]).refused).toBe('mixed');   // (never with plain SL)
    const bl = fill(s, 2, 1, { dv: 1 }); expect(go(s, [...r, ...bl]).refused).toBe('blessed');
    const one = fill(s, 2, 1); s.gold = 10; expect(go(s, [...r, ...one]).refused).toBe('gold');
    s.gold = 1e6; expect(go(s, [...r, ...one], 'wings').refused).toBe('slot');
    expect(go(s, [...r, r[0]]).refused).toBe('count');   // (the same piece twice counts once)
    expect(s.inventory.length).toBe(9 + 1 + 10 + 3 + 1 + 1);
    handlers.enterMap(s, { n: 1 }, ctx as never); expect(go(s, [...r, ...one]).refused).toBe('away');
    useMem(newMem()); const s3 = startNewGame(); s3.gold = 1e6; s3.inventory = []; (s3 as { bagPlus?: number }).bagPlus = 60;
    const many = fill(s3, 2, FUSE_MAX + 1); expect(s3.inventory.length).toBe(FUSE_MAX + 1); expect(go(s3, many).refused).toBe('count');
  });
  it('set pieces go in; the set chance grows with every piece past 10 (most at FUSE_MAX)', () => {
    useMem(newMem()); const s = startNewGame(); s.gold = 1e6; s.inventory = [];
    const out = go(s, fill(s, 4, 10, { set: 'root' })); expect(out.refused).toBeUndefined(); expect(out.rar).toBe(5);
    for (const r of [2, 3, 4]) { expect(fuseSetChance(r, 10)).toBeLessThan(fuseSetChance(r, 20)); expect(fuseSetChance(r, 20)).toBeLessThan(fuseSetChance(r, FUSE_MAX)); expect(fuseSetChance(r, FUSE_MAX)).toBeLessThan(1); }
    const lucky = { ...ctx, rnd: () => 0 }; useMem(newMem()); const s2 = startNewGame(); s2.gold = 1e6; s2.inventory = [];
    const o2 = handlers.gearFuse(s2, { uids: fill(s2, 3, FUSE_MAX), slot: 'armor' }, lucky as never) as { set?: string; uid: number };
    expect(o2.set).toBeTruthy(); expect(s2.inventory.find(i => i.uid === o2.uid)?.set).toBe(o2.set); expect(s2.inventory.length).toBe(1);
  });
});

// 💠 (director 9 Dec, player hyaii) plain SL pieces → an SL set piece: 3–6 in, 6 = a sure set piece, the rarity stays SL
import { fuseMax, fuseOut, FUSE_SL } from '../src/systems/gearFuse';
import { describe as d2, it as it2, expect as ex2 } from 'vitest';
d2('💠 SL → SL set', () => {
  it2('the rules', () => {
    ex2(FUSE_NEED[FUSE_SL]).toBe(6); ex2(fuseMax(FUSE_SL)).toBe(6); ex2(fuseOut(FUSE_SL)).toBe(FUSE_SL); ex2(fuseOut(4)).toBe(5);
    ex2(fuseSetChance(FUSE_SL, 6)).toBe(1);
    { useMem(newMem()); const s = startNewGame(); s.gold = 1e6; s.inventory = []; ex2(go(s, fill(s, 5, 5), 'armor').refused).toBe('count'); ex2(s.inventory.length).toBe(5); }   // (5 = nothing happens, nothing lost)
    ex2(fuseMax(2)).toBe(FUSE_MAX);
  });
  it2('6 plain SL → one SL set piece, the gold goes', () => {
    useMem(newMem()); const s = startNewGame(); s.cls = 'mage' as never; s.gold = 1e6; s.inventory = []; const u = fill(s, 5, 6);
    const o = go(s, u, 'armor') as { rar?: number; id?: string; set?: string; refused?: string };
    ex2(o.refused).toBeUndefined(); ex2(o.rar).toBe(5); ex2(itemDef(o.id!).rarity).toBe(5); ex2(o.set).toBeTruthy();
    ex2(s.inventory.length).toBe(1); ex2(s.gold).toBe(1e6 - FUSE_GOLD[5]);
  });
});

// 🌈 (players hyaii / Hizeds 15 Dec) 10 SL set pieces → one piece: random set, random slot, a small chance of SSL
import { FUSE_SLSET, SLSET_SSL } from '../src/systems/gearFuse';
d2('🌈 SL set → SL set / SSL', () => {
  const run = (rv: number) => { useMem(newMem()); const s = startNewGame(); s.cls = 'mage' as never; s.gold = 1e6; s.inventory = []; const u = fill(s, 5, 10, { set: 'root' });
    let i = 0; const c = { now: 1, admin: false, rnd: () => (i++ === 1 ? rv : 0.3) };   // (the 2nd roll is the SSL one)
    const o = handlers.gearFuse(s, { uids: u, slot: 'nonsense' }, c as never) as { rar?: number; set?: string; refused?: string; slot?: string };
    return { s, o }; };
  it2('the rules: exactly 10, 500k gold, the slot asked does not matter', () => {
    ex2(FUSE_NEED[FUSE_SLSET]).toBe(10); ex2(fuseMax(FUSE_SLSET)).toBe(10); ex2(SLSET_SSL).toBeLessThan(0.05);
    useMem(newMem()); const s = startNewGame(); s.gold = 1e6; s.inventory = []; ex2(go(s, fill(s, 5, 9, { set: 'root' })).refused).toBe('count'); ex2(s.inventory.length).toBe(9); ex2(s.gold).toBe(1e6);
  });
  it2('a lost roll: an SL set piece; a won roll: SSL set piece — the pieces and the gold go', () => {
    const a = run(0.9); ex2(a.o.refused).toBeUndefined(); ex2(a.o.rar).toBe(5); ex2(a.o.set).toBeTruthy(); ex2(a.s.inventory.length).toBe(1); ex2(a.s.gold).toBe(1e6 - FUSE_GOLD[FUSE_SLSET]);
    const b = run(0.001); ex2(b.o.rar).toBe(6); ex2(b.s.inventory[0].rar).toBe(6); ex2(b.o.set).toBeTruthy(); ex2(b.s.inventory.length).toBe(1);
  });
});
