import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { ensureDaily, dailyToasts } from '../src/systems/daily';
import { tdQuest, TD_QUESTS } from '../src/systems/tdQuests';

const ctx = (now = Date.now()) => ({ now, rnd: Math.random, admin: false });
describe('23 Nov audit: what the main quest / daily tasks count happens on the server', () => {
  it('skills cast reach the server count (the "use skills" quest can finish there)', () => {
    useMem(newMem()); const s = newGameState() as ReturnType<typeof newGameState> & { tdCasts?: number }, now = Date.now();
    expect(handlers.casts(s, { n: 7 }, ctx(now))).toEqual({ ok: true }); expect(s.tdCasts).toBe(7);
    expect(handlers.casts(s, { n: 999 }, ctx(now + 2000))).toEqual({ ok: true }); expect(s.tdCasts).toBe(27);   // (at most 20 a call)
    const q5 = TD_QUESTS.findIndex(q => q.metric === 'casts'); (s as { tdq?: unknown }).tdq = { i: q5, base: 0 }; expect(tdQuest(s)?.done).toBe(true);
  });
  it('a craft on the server counts toward a craft daily task, and says so', () => {
    useMem(newMem()); const s = newGameState(); const d = ensureDaily(s); d.tasks = [{ kind: 'craft', need: 1, got: 0, done: false, gold: 200, shards: 2 }];
    s.gold = 1e7; s.res.wood = s.res.stone = s.res.food = 1e5; s.buildings.push({ plot: 0, type: 'forge', level: 5, stored: 0, last: 0 }); s.inventory.push({ uid: 777, id: 'mana_shard', qty: 99, upg: 0 } as never);
    const r = handlers.craft(s, { slot: 'weapon' }, ctx()) as { ok?: boolean; daily?: unknown };
    expect(r.ok).toBe(true); expect(dailyToasts(r.daily).length).toBe(1); expect(d.tasks[0].done).toBe(true);
  });
});
