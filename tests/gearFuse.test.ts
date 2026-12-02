import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { addItem } from '../src/systems/inventory';
import { FUSE_NEED, FUSE_GOLD } from '../src/systems/gearFuse';
import { GEAR_BASES } from '../src/systems/loot';
import { itemDef } from '../src/data/items';

const ctx = { now: 1, rnd: () => 0.3, admin: false };
const base = (r: number) => GEAR_BASES.find(d => d.rarity === r && d.type === 'armor')!;
const fill = (s: ReturnType<typeof startNewGame>, r: number, n: number, extra: object = {}) => { const out: number[] = []; for (let i = 0; i < n; i++) { addItem(s, base(r).id, 1, 0, { rar: r, aff: [], ...extra }); out.push(s.inventory[s.inventory.length - 1].uid); } return out; };
const go = (s: ReturnType<typeof startNewGame>, uids: number[], slot = 'weapon') => handlers.gearFuse(s, { uids, slot }, ctx as never) as { refused?: string; id?: string; rar?: number };

describe('🔥 gear fusion (director 2 Dec): 20 Rare → SR, 10 SR → Legend, 8 Legend → SL', () => {
  it('each step: the pieces and the gold go, one piece of the next rarity comes, in the slot asked, of the hero\'s class', () => {
    for (const [r, n] of [[2, 20], [3, 10], [4, 8]]) {
      useMem(newMem()); const s = startNewGame(); s.cls = 'archer' as never; s.gold = 1e6; s.inventory = []; const uids = fill(s, r, n);
      expect(FUSE_NEED[r]).toBe(n);
      const out = go(s, uids);
      expect(out.refused).toBeUndefined(); expect(out.rar).toBe(r + 1);
      const d = itemDef(out.id!); expect(d.rarity).toBe(r + 1); expect(d.type).toBe('weapon'); expect(!d.cls || d.cls === 'archer').toBe(true);
      expect(s.inventory.length).toBe(1); expect(s.gold).toBe(1e6 - FUSE_GOLD[r]);
    }
  });
  it('refused: too few / mixed rarities / a set piece / worn / not enough gold / away from the village — nothing lost', () => {
    useMem(newMem()); const s = startNewGame(); s.gold = 1e6; s.inventory = [];
    const r = fill(s, 2, 19); expect(go(s, r).refused).toBe('count');
    const sr = fill(s, 3, 1); expect(go(s, [...r, ...sr]).refused).toBe('mixed');
    const set = fill(s, 2, 1, { set: 'x' }); expect(go(s, [...r, ...set]).refused).toBe('set');
    const one = fill(s, 2, 1); s.gold = 10; expect(go(s, [...r, ...one]).refused).toBe('gold');
    s.gold = 1e6; expect(go(s, [...r, ...one], 'wings').refused).toBe('slot');
    expect(go(s, [...r, r[0]]).refused).toBe('count');   // (the same piece twice counts once)
    expect(s.inventory.length).toBe(22);
    handlers.enterMap(s, { n: 1 }, ctx as never); expect(go(s, [...r, ...one]).refused).toBe('away');
  });
  it('✨ set chance (director 2 Dec): a lucky roll makes the new piece a random set piece; 4 SL → 1 SL set piece, always', async () => {
    const { FUSE_SET } = await import('../src/systems/gearFuse');
    const { SETS } = await import('../src/data/sets');
    useMem(newMem()); const s = startNewGame(); s.cls = 'archer' as never; s.gold = 1e7; s.inventory = [];
    const lo = { now: 1, rnd: () => 0.01, admin: false };
    const r1 = handlers.gearFuse(s, { uids: fill(s, 2, 20), slot: 'armor' }, lo as never) as { set?: string; uid: number };
    expect(r1.set && SETS[r1.set]).toBeTruthy(); expect(s.inventory.find(i => i.uid === r1.uid)!.set).toBe(r1.set);
    const r2 = go(s, fill(s, 2, 20)) as { set?: string }; expect(r2.set).toBeUndefined();   // (0.3 > 5%: plain)
    expect(FUSE_NEED[5]).toBe(4); expect(FUSE_SET[5]).toBe(1);
    const r3 = go(s, fill(s, 5, 4)) as { set?: string; rar?: number; id?: string }; expect(r3.rar).toBe(5); expect(itemDef(r3.id!).rarity).toBe(5); expect(r3.set && SETS[r3.set]).toBeTruthy();
  });
});

