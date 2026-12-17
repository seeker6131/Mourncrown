// @ts-nocheck — (23 Nov) a hero far above a roaming boss (map hopping for the low maps' bosses) gets little from it
import { it, expect } from 'vitest';
import { handlers, newMem, useMem, WB_OVER } from '../src/server/handlers';
import { startNewGame } from '../src/core/save';
import { LANDS } from '../src/world/stages';
const pay = (lv: number) => {
  const s = startNewGame('x', 'warrior'); s.level = lv; s.gold = 0; useMem(newMem());
  const c = { now: Date.now(), rnd: () => 0.5, admin: true };
  handlers.enterMap(s, { n: 2 }, c);
  const L = LANDS[0], r = handlers.wbKill(s, { sid: 1, key: L.boss.key, kind: L.boss.kind, lv: 13, share: 1, killer: true }, c);
  return { gold: r.gold, gear: r.gear?.length ?? 0, rar: Math.max(0, ...(r.gear ?? []).map(g => g.rar)) };
};
it('a hero far above the boss is paid far less', () => {
  const near = pay(13 + WB_OVER - 1), far = pay(13 + WB_OVER);
  expect(far.gold).toBeLessThan(near.gold * 0.5);
  expect(far.rar).toBeLessThanOrEqual(2);
});
it("past the day's share of roaming bosses the pay is small", async () => {
  const { WB_DAY } = await import('../src/server/handlers');
  const s = startNewGame('x', 'warrior'); s.level = 15; useMem(newMem());
  const c = { now: Date.UTC(2026, 10, 23, 5), rnd: () => 0.5, admin: true }, L = LANDS[0];   // (a fixed noon: the day must not turn during the test)
  handlers.enterMap(s, { n: 2 }, c);
  const golds = [];
  for (let i = 0; i < WB_DAY + 1; i++) { c.now += 60000; golds.push(handlers.wbKill(s, { sid: i, key: L.boss.key, kind: L.boss.kind, lv: 13, share: 1, killer: true }, c).gold); }
  expect(golds[WB_DAY]).toBeLessThan(golds[0] * 0.5);
});
