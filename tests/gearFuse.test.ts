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
});
