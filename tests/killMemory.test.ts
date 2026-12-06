import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem, UNKNOWN_OK } from '../src/server/handlers';
import { STAGES } from '../src/world/stages';

const ctx = { now: 1_800_000_000_000, rnd: () => 0.5, admin: false };
const mob = (n: number) => STAGES[n - 1].land.mobs[0];
const killArgs = (n: number, sid = 77, boss = false) => ({ sid, kind: mob(n).kind, key: mob(n).key, name: mob(n).name, size: mob(n).size, boss, share: 1, n });
const refused = (r: unknown) => !!r && typeof r === 'object' && 'refused' in (r as object) ? (r as { refused: string }).refused : null;

describe('a kill still counts after the server forgot this player (its object slept / the server restarted)', () => {
  it('a plain monster on a map the hero may be on: paid', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 5;
    const r = handlers.kill(s, killArgs(1), ctx);
    expect(refused(r)).toBeNull(); expect((r as { exp: number }).exp).toBeGreaterThan(0);
  });
  it('a map above the hero\'s level is not taken; a boss or an unknown map is not either', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 1;
    expect(refused(handlers.kill(s, killArgs(40), ctx))).toBe('map');
    useMem(newMem()); expect(refused(handlers.kill(s, { ...killArgs(1), boss: true }, ctx))).toBe('spawn');
    useMem(newMem()); expect(refused(handlers.kill(s, { ...killArgs(1), n: 0 }, ctx))).toBe('map');
  });
  it('a forgotten monster counts once; a number newer than the restart must have been registered', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 5;
    handlers.spawn(s, { key: mob(1).key, boss: false, sid: 500 }, ctx);   // (the first monster after the restart)
    expect(refused(handlers.kill(s, killArgs(1, 120), ctx))).toBeNull();          // spawned before: paid
    { const g = s.gold, e = s.exp, r2 = handlers.kill(s, killArgs(1, 120), ctx) as { again?: boolean };   // the same one again (a resend): the same answer, not paid again
      expect(r2.again).toBe(true); expect(s.gold).toBe(g); expect(s.exp).toBe(e); }
    expect(refused(handlers.kill(s, killArgs(1, 9999), { ...ctx, now: ctx.now + 5000 }))).toBeNull();         // never seen, newer than the restart: paid as a plain one (the first UNKNOWN_OK — director 2 Dec)
    for (let i = 0; i < UNKNOWN_OK; i++) handlers.kill(s, killArgs(1, 20000 + i * 300), { ...ctx, now: ctx.now + 10000 + i * 100 } as never);
    expect(refused(handlers.kill(s, killArgs(1, 99999), { ...ctx, now: ctx.now + 99000 }))).toBe('spawn');      // …past that, invented numbers are refused
    expect(refused(handlers.kill(s, killArgs(1, 500), { ...ctx, now: ctx.now + 99500 }))).toBeNull();          // registered: paid
  });
  it('a monster of another land on this map is refused', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 5;
    const other = STAGES[45].land.mobs[0];
    expect(refused(handlers.kill(s, { ...killArgs(1), kind: other.kind, key: other.key }, ctx))).toBe('kind');
  });
  it('gathering in the Deepwild still works after the server forgot (the energy a day still limits it)', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 5;
    expect(refused(handlers.gather(s, { node: 3, kind: 'wood', pit: -1 }, ctx))).toBe('map');
    useMem(newMem());
    expect(refused(handlers.gather(s, { node: 3, kind: 'wood', pit: -1, w: 1 }, ctx))).toBeNull();
  });
});

describe('skill casts reach the server with the kills (the "use skills 10 times" quest stuck the chain)', () => {
  it('casts since the last kill are counted (at most 10 per kill); the quest can finish on the server', async () => {
    const { tdQuest } = await import('../src/systems/tdQuests');
    useMem(newMem()); const s = startNewGame() as ReturnType<typeof startNewGame> & { tdCasts?: number; tdq?: { i: number; base: number } }; s.level = 5;
    s.tdq = { i: 6, base: 0 };   // (q5: use skills 10 times)
    expect(tdQuest(s)?.q.metric).toBe('casts');
    handlers.kill(s, { ...killArgs(1, 77), c: 4 }, ctx); expect(s.tdCasts).toBe(4);
    handlers.kill(s, { ...killArgs(1, 76), c: 999 }, ctx); expect(s.tdCasts).toBe(14);   // (capped at 10 per kill)
    expect(tdQuest(s)?.done).toBe(true);
    useMem(newMem()); const t = startNewGame() as typeof s; t.level = 1;
    handlers.kill(t, { ...killArgs(40), c: 5 }, ctx); expect(t.tdCasts ?? 0).toBe(0);   // (a refused kill counts nothing)
  });
});

describe('bounty lord pays even after a restart or the 20-minute mark (player report 14 Nov: killed it, got nothing)', () => {
  const setup = async () => {
    const { bountyOf } = await import('../src/systems/bounty');
    useMem(newMem()); const s = startNewGame(); s.level = 30; const b = bountyOf(s, ctx.now);
    handlers.enterMap(s, { n: b.n }, ctx); const r = handlers.bountySpawn(s, { n: b.n }, ctx) as { sid: number };
    const args = { sid: r.sid, kind: b.mob.kind, key: b.mob.key, name: b.name, size: b.mob.size, boss: false, share: 1, n: b.n };
    return { s, b, args };
  };
  const paid = (r: unknown) => !!(r as { bounty?: unknown }).bounty;
  it('asking again for the lord (the game reloaded) hands back the same number; that kill pays the bounty', async () => {
    const { s, b, args } = await setup();
    const again = handlers.bountySpawn(s, { n: b.n }, ctx) as { sid: number }; expect(again.sid).toBe(args.sid);
    expect(paid(handlers.kill(s, args, { ...ctx, admin: true, now: ctx.now + 30000 }))).toBe(true);
  });
  it('the server restarted mid-fight: still the bounty, once', async () => {
    const { s, args } = await setup(); useMem(newMem());
    const c2 = { ...ctx, admin: true, now: ctx.now + 60000 };
    const r = handlers.kill(s, args, c2); expect(refused(r)).toBeNull(); expect(paid(r)).toBe(true);
    const g = s.gold, r2 = handlers.kill(s, args, c2) as { again?: boolean }; expect(r2.again).toBe(true); expect(s.gold).toBe(g);   // (a resend: shown again, never paid twice)
    expect(paid(handlers.kill(s, args, { ...c2, now: c2.now + 120000 }))).toBe(false);   // (much later: never the bounty again)
  });
  it('the fight ran past the slot end: still paid', async () => {
    const { s, args } = await setup(); const c2 = { ...ctx, admin: true, now: ctx.now + 20 * 60000 };
    const r = handlers.kill(s, args, c2); expect(paid(r)).toBe(true);
  });
});

describe('🐛 28 Nov: "some monsters give no EXP / gold" (numbers reused after a reload)', () => {
  it('a number paid over a minute ago is a new monster: paid (as a plain one)', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 5;
    handlers.spawn(s, { key: mob(1).key, boss: false, sid: 5 }, ctx);
    expect(refused(handlers.kill(s, killArgs(1, 5), ctx))).toBeNull();
    // the game reloaded: its count starts again; this monster was made before the connection opened (never registered)
    const g = s.gold, r = handlers.kill(s, killArgs(1, 5), { ...ctx, now: ctx.now + 90000 });
    expect(refused(r)).toBeNull(); expect((r as { again?: boolean }).again).toBeUndefined(); expect((r as { exp: number }).exp).toBeGreaterThan(0); void g;
  });
  it('a plain monster left over under that number with another kind: paid as the kind named; a boss is not', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 5;
    const L = STAGES[0].land, other = L.mobs.find(m => m.key !== L.mobs[0].key) ?? L.mobs[0];
    handlers.spawn(s, { key: other.key, boss: false, sid: 9 }, ctx);   // (left from before the reload)
    expect(refused(handlers.kill(s, killArgs(1, 9), { ...ctx, now: ctx.now + 5000 }))).toBeNull();
    handlers.spawn(s, { key: L.boss.key, boss: true, sid: 10 }, ctx);
    expect(refused(handlers.kill(s, killArgs(1, 10), { ...ctx, now: ctx.now + 9000 }))).toBe('spawnkey');
  });
});

describe('👑 28 Nov VIP audit: the village shop is in the village', () => {
  it('away from the village only a VIP buys, and only potions; in the village everyone buys', async () => {
    const { grantVip } = await import('../src/systems/premium');
    useMem(newMem()); const s = startNewGame(); s.level = 10; s.gold = 100000;
    handlers.enterMap(s, { n: 1 }, ctx);
    expect(refused(handlers.shopBuy(s, { id: 'hp_potion', qty: 1 }, ctx))).toBe('away');
    grantVip(s, 3, ctx.now);
    expect(refused(handlers.shopBuy(s, { id: 'hp_potion', qty: 1 }, ctx))).toBeNull();
    handlers.enterMap(s, { n: 0 }, ctx);
    const s2 = startNewGame(); s2.gold = 100000; useMem(newMem()); handlers.enterMap(s2, { n: 0 }, ctx);
    expect(refused(handlers.shopBuy(s2, { id: 'hp_potion', qty: 1 }, ctx))).toBeNull();
  });
});

describe('📦 28 Nov: spawns go to the server in batches', () => {
  it('a batch registers the spawns (a boss too), bot kills drop theirs; then kills pay', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 99;
    const n = STAGES.findIndex(x => x.boss) + 1, L = STAGES[n - 1].land, mob = L.mobs[0];
    handlers.enterMap(s, { n }, ctx);
    const r = handlers.spawns(s, { list: [{ key: mob.key, boss: false, sid: 11 }, { key: L.boss.key, boss: true, sid: 12 }, { key: mob.key, boss: false, sid: 13 }], gone: [] }, ctx) as { list: { sid: number }[] };
    expect(r.list.map(x => x.sid)).toEqual([11, 12, 13]);
    handlers.spawns(s, { list: [], gone: [13] }, ctx);
    const k = (sid: number, m: typeof mob, boss: boolean) => ({ sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss, share: 1, n });
    expect(refused(handlers.kill(s, k(12, L.boss, true), { ...ctx, admin: true }))).toBeNull();   // (the boss: registered by the batch)
    expect(refused(handlers.kill(s, k(11, mob, false), { ...ctx, admin: true }))).toBeNull();
  });
});
