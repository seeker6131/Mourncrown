import { it, expect, vi, beforeAll, afterAll } from 'vitest';
import { startNewGame } from '../src/core/save';
import { applyKill } from '../src/systems/rewards';
import { STAGES } from '../src/world/stages';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { homeOf } from '../src/systems/guild';
import { questExp } from '../src/systems/quests';
import { QUESTS } from '../src/data/quests';
import type { GameState } from '../src/core/state';

// (director 2 Dec: "every item that adds gold / EXP must really work — this is the players' due") each source, alone, on the
//  same kill (the same dice): the EXP / gold must grow by exactly what it promises
// (a plain weekday, no event: the weekend / EXP x2 events add their own EXP / gold and would change the ratios — 12 Dec, a Saturday)
beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T05:00:00Z')); });
afterAll(() => { vi.useRealTimers(); });
const mob = STAGES[39].land.mobs[0], bossM = STAGES[39].land.boss;
const hero = () => { const s = startNewGame(); s.level = 80; return s; };
const kill = (s: GameState) => applyKill(s, 40, bossM, true, false, () => 0.1, false, () => true);
const gear = (s: GameState, slot: string, id: string, extra: Record<string, unknown>) => { const uid = 9000 + Object.keys(s.equip).length; s.inventory.push({ uid, id, qty: 1, rarity: 2, ...extra } as never); (s.equip as Record<string, number>)[slot] = uid; };

it('💰✨ every EXP / gold bonus is paid on a kill', () => {
  const b = kill(hero()); expect(b.exp).toBeGreaterThan(0); expect(b.gold).toBeGreaterThan(0);
  const ratio = (f: (s: GameState) => void) => { const s = hero(); f(s); const r = kill(s); return { exp: r.exp / b.exp, gold: r.gold / b.gold }; };
  const far = Date.now() + 1e9;
  const vip = ratio(s => { (s as { vipUntil?: number }).vipUntil = far; });
  expect(vip.exp).toBeCloseTo(1.5, 1); expect(vip.gold).toBeCloseTo(1.3, 1);   // (👑 EXP x1.5, gold +30%)
  expect(ratio(s => { s.buff = { stat: 'exp', pct: 10, until: far } as never; }).exp).toBeCloseTo(1.1, 1);   // (ยาปัญญา)
  expect(ratio(s => { (s as { elixir?: unknown }).elixir = { exp: 100, until: far }; }).exp).toBeCloseTo(2, 1);   // (ยาสุดยอด)
  expect(ratio(s => gear(s, 'armor', 'leather_armor', { aff: [{ k: 'exp', v: 12 }] })).exp).toBeCloseTo(1.12, 1);   // (an EXP % line on gear)
  expect(ratio(s => { for (const sl of ['helmet', 'armor', 'boots']) gear(s, sl, sl === 'helmet' ? 'leather_cap' : sl === 'armor' ? 'leather_armor' : 'leather_boots', { set: 'crown' }); }).exp).toBeCloseTo(1.1, 1);   // (the crown set, 3 pieces)
  expect(ratio(s => { s.buildings = [...(s.buildings ?? []), { type: 'tavern', level: 3 } as never]; }).exp).toBeCloseTo(1.12, 1);   // (the tavern, 4% a level)
});

it('🛏 rest and 👥 party EXP are paid and sent back for the screen to show', () => {
  useMem(newMem()); let t = 1_800_000_000_000; const c = () => ({ now: (t += 1000), rnd: () => 0.1 });
  const s = hero(); handlers.enterMap(s, { n: 40 }, c()); homeOf(s).rest = 5;
  const sid = handlers.spawn(s, { key: mob.key, boss: false }, c()).sid;
  const r = handlers.kill(s, { sid, kind: mob.kind, key: mob.key, name: mob.name, size: mob.size, boss: false }, c()) as { exp: number; restExp: number };
  expect(r.restExp).toBeGreaterThan(0); expect(homeOf(s).rest).toBe(4);
});

it('📜 a quest pays the EXP bonus too (VIP: "EXP x1.5 from everything")', () => {
  const s = hero(), q = QUESTS[0]; const plain = questExp(s, q.id);
  (s as { vipUntil?: number }).vipUntil = Date.now() + 1e9; expect(questExp(s, q.id)).toBe(Math.round(q.reward.exp * 1.5)); expect(plain).toBe(q.reward.exp);
});
