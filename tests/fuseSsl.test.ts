import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { addItem } from '../src/systems/inventory';
import { FUSE_GOLD, FUSE_SSL, fuseSetChance } from '../src/systems/gearFuse';
import { GEAR_BASES, rarOf } from '../src/systems/loot';
import { itemDef } from '../src/data/items';

// 🌈 (player Hizeds 16 Dec, director: "as in the picture") 3–5 plain SSL → one SSL piece of a random set
const base = GEAR_BASES.find(d => d.rarity === 5 && d.type === 'armor')!;
const mk = () => { useMem(newMem()); const s = startNewGame(); s.cls = 'sword' as never; s.gold = 5e6; s.inventory = []; return s; };
const fill = (s: ReturnType<typeof startNewGame>, n: number, extra: object = {}) => { const o: number[] = []; for (let i = 0; i < n; i++) { addItem(s, base.id, 1, 0, { rar: 6, aff: [], ...extra }); o.push(s.inventory[s.inventory.length - 1].uid); } return o; };
const go = (s: ReturnType<typeof startNewGame>, uids: number[], rnd: () => number, slot = 'weapon') => handlers.gearFuse(s, { uids, slot }, { now: 1, rnd, admin: false } as never) as { refused?: string; id?: string; rar?: number; set?: string; uid?: number };

it('the set chance shown: 3 → 60%, 4 → 80%, 5 → 100%', () => {
  expect(fuseSetChance(FUSE_SSL, 3)).toBeCloseTo(0.6); expect(fuseSetChance(FUSE_SSL, 4)).toBeCloseTo(0.8); expect(fuseSetChance(FUSE_SSL, 5)).toBe(1);
});
it('5 SSL → one SSL set piece, the slot asked, the hero\'s class; pieces and gold go', () => {
  const s = mk(); const out = go(s, fill(s, 5), () => 0.99);
  expect(out.refused).toBeUndefined(); expect(out.rar).toBe(6); expect(out.set).toBeTruthy();
  const it2 = s.inventory.find(i => i.uid === out.uid)!; expect(rarOf(it2)).toBe(6); expect(it2.set).toBe(out.set);
  const d = itemDef(out.id!); expect(d.type).toBe('weapon'); expect(!d.cls || d.cls === 'sword').toBe(true);
  expect(s.inventory.length).toBe(1); expect(s.gold).toBe(5e6 - FUSE_GOLD[FUSE_SSL]);
});
it('3 SSL and a miss → a plain SSL (never lower)', () => {
  const s = mk(); const out = go(s, fill(s, 3), () => 0.99);
  expect(out.rar).toBe(6); expect(out.set).toBeUndefined(); expect(s.inventory.length).toBe(1);
});
it('refused, nothing lost: 2 / 6 pieces, SSL set pieces, mixed with SL, not enough gold', () => {
  const s = mk(); const a = fill(s, 2); const n0 = s.inventory.length;
  expect(go(s, a, () => 0.5).refused).toBe('count');
  const b = fill(s, 4); expect(go(s, [...a, ...b], () => 0.5).refused).toBe('count');
  const st = fill(s, 3, { set: 'x' }); expect(go(s, st, () => 0.5).refused).toBe('rarity');
  addItem(s, base.id, 1, 0, { rar: 5, aff: [] }); const sl = s.inventory[s.inventory.length - 1].uid;
  expect(go(s, [...a, sl], () => 0.5).refused).toBe('mixed');
  s.gold = FUSE_GOLD[FUSE_SSL] - 1; expect(go(s, b.slice(0, 3), () => 0.5).refused).toBe('gold');
  expect(s.inventory.length).toBe(n0 + 4 + 3 + 1); expect(s.gold).toBe(FUSE_GOLD[FUSE_SSL] - 1);
});
