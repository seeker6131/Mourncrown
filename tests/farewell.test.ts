// 🌅 the farewell (director 17 Dec): 3 days free, everything x10, SSL everywhere, enhancing 100% free, then the game closes
import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { newGameState } from '../src/core/state';
import { startNewGame } from '../src/core/save';
import { FW_SW, FW_START, FW_END, FW_GOLD, FW_DIA, fwOn, fwClosed, fwK, fwGift } from '../src/systems/farewell';
import { derive } from '../src/systems/stats';
import { addItem, tryUpgrade, countItem } from '../src/systems/inventory';
import { ITEMS } from '../src/data/items';
import { applyKill } from '../src/systems/rewards';
import { STAGES } from '../src/world/stages';
import { SSL } from '../src/systems/loot';
import { fuseSetChance } from '../src/systems/gearFuse';

const IN = FW_START + 3600_000;   // (inside the window — it ended 17 Dec 07:30)
beforeEach(() => { FW_SW.off = false; vi.useFakeTimers(); vi.setSystemTime(IN); });
afterEach(() => { FW_SW.off = true; vi.useRealTimers(); });

it('🌅 the window: on for 3 days from the start, then closed for good', () => {
  expect(fwOn(FW_START - 1)).toBe(false); expect(fwOn(FW_START)).toBe(true); expect(fwOn(FW_END - 1)).toBe(true);
  expect(fwOn(FW_END)).toBe(false); expect(fwClosed(FW_END)).toBe(true); expect(fwClosed(FW_END - 1)).toBe(false);
  expect(FW_END).toBeGreaterThan(IN);
  expect(fwK(IN)).toBe(10); expect(fwK(FW_END)).toBe(1);
});

it('🌅 free gold / diamonds / VIP, refilled — never lowered', () => {
  const s: { gold?: number; diamonds?: number; vipUntil?: number; vipTier?: number } = { gold: 5, diamonds: 0 };
  expect(fwGift(s, IN)).toBe(true); expect(s.gold).toBe(FW_GOLD); expect(s.diamonds).toBe(FW_DIA); expect(s.vipUntil).toBe(FW_END);
  expect(fwGift(s, IN)).toBe(false);   // (already full: nothing to send)
  s.gold = 1; expect(fwGift(s, IN)).toBe(true); expect(s.gold).toBe(FW_GOLD);
  const rich = { gold: FW_GOLD * 2, diamonds: FW_DIA * 2, vipUntil: FW_END + 1e9 }; fwGift(rich, IN);
  expect(rich).toEqual({ gold: FW_GOLD * 2, diamonds: FW_DIA * 2, vipUntil: FW_END + 1e9 });
  const after = { gold: 5 }; expect(fwGift(after, FW_END)).toBe(false); expect(after.gold).toBe(5);
});

it('🌅 hero ATK / MATK / HP / DEF and EXP / gold x10', () => {
  const s = newGameState(); s.level = 60;
  const on = derive(s); FW_SW.off = true; const off = derive(s); FW_SW.off = false;
  expect(on.atk).toBe(off.atk * 10); expect(on.matk).toBe(off.matk * 10); expect(on.maxHp).toBe(off.maxHp * 10); expect(on.def).toBe(off.def * 10);
  expect(on.expBonus).toBeCloseTo(off.expBonus * 10); expect(on.goldBonus).toBeCloseTo(off.goldBonus * 10);
  expect(on.crit).toBe(off.crit); expect(on.power).toBe(off.power);   // (the power score / leaderboards stay as they were)
});

it('🌅 enhancing always succeeds, costs nothing', () => {
  const id = Object.values(ITEMS).find(d => d.rarity === 4 && d.type === 'weapon')!.id;
  const s = newGameState(); s.level = 100; s.gold = 0; addItem(s, id, 1); const it = s.inventory.find(i => i.id === id)!; it.upg = 9;
  expect(tryUpgrade(s, it.uid, () => 0.9999)).toBe('ok'); expect(it.upg).toBe(10); expect(s.gold).toBe(0); expect(countItem(s, 'mana_shard')).toBe(0);
  FW_SW.off = true; it.upg = 9; expect(tryUpgrade(s, it.uid, () => 0.9999)).toBe('no_gold');   // (the normal game again afterwards)
});

it('🌅 the smelter always gives the set', () => {
  expect(fuseSetChance(4, 1e3)).toBe(1); expect(fuseSetChance(5, 1e3)).toBe(1);
});

it('🌅 gear drops: nearly all SSL, set and plain pieces both', () => {
  const s = startNewGame(); s.level = 100;
  let gear = 0, ssl = 0, set = 0, plain = 0;
  for (let i = 0; i < 400; i++) {
    const r = applyKill(s, 40, STAGES[39].land.mobs[0], false, false, Math.random, false, () => true);
    for (const g of r.gear) { gear++; if (g.rar === SSL) { ssl++; if (g.set) set++; else plain++; } }
  }
  expect(gear).toBeGreaterThan(100);   // (drops x10: most kills drop gear)
  expect(ssl).toBe(gear); expect(set).toBeGreaterThan(gear * 0.3); expect(plain).toBeGreaterThan(gear * 0.3);
});
