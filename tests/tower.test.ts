import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { handlers, useMem, newMem, type Mem } from '../src/server/handlers';
import { TOWER, towerCount, towerOf, towerStart, towerMinMs, TOWER_SECS, towerOldCount } from '../src/systems/tower';

const T0 = Date.parse('2026-11-28T12:00:00+07:00');
const ctx = (now: number) => ({ now, rnd: () => 0.5 });
/** enter floor f, fake its kills, wait, clear */
function climb(s: ReturnType<typeof newGameState>, mem: Mem, f: number, at: number, ms = 20000) {
  const e = handlers.enterMap(s, { n: TOWER, f }, ctx(at)); if ('refused' in e) return e;
  mem.tower!.kills = towerCount(f);
  return handlers.towerClear(s, {}, ctx(at + ms));
}
describe('🗼 the tower', () => {
  it('starts at floor 1; a floor above the checkpoint needs the floor below cleared in the same run', () => {
    const s = newGameState(); s.level = 60; const mem = newMem(); useMem(mem);
    expect(handlers.enterMap(s, { n: TOWER, f: 2 }, ctx(T0))).toEqual({ refused: 'floor' });
    const r1 = climb(s, mem, 1, T0) as { first: boolean; gold: number; next: number };
    expect(r1.first).toBe(true); expect(r1.gold).toBeGreaterThan(0); expect(r1.next).toBe(2);
    expect(handlers.enterMap(s, { n: TOWER, f: 3 }, ctx(T0 + 30000))).toEqual({ refused: 'floor' });
    const r2 = climb(s, mem, 2, T0 + 30000) as { first: boolean };
    expect(r2.first).toBe(true); expect(towerOf(s, T0).best).toBe(2);
    expect((s as unknown as { wk?: { tower?: number } }).wk?.tower).toBe(2);   // (🏆 the weekly tower board)
  });
  it('a clear needs every monster and a believable time; a second clear pays a little', () => {
    const s = newGameState(); s.level = 60; const mem = newMem(); useMem(mem);
    handlers.enterMap(s, { n: TOWER, f: 1 }, ctx(T0)); mem.tower!.kills = Math.min(towerCount(1), towerOldCount(1)) - 2;   // (short of both the new floor and an old game's — by two: one short is let through since 29 Nov)
    expect(handlers.towerClear(s, {}, ctx(T0 + 20000))).toMatchObject({ refused: 'kills', got: mem.tower!.kills, need: towerCount(1) });
    mem.tower!.kills = towerCount(1);
    expect(handlers.towerClear(s, {}, ctx(T0 + towerMinMs(1) - 500))).toEqual({ refused: 'fast' });
    expect(handlers.towerClear(s, {}, ctx(T0 + (TOWER_SECS + 40) * 1000))).toEqual({ refused: 'time' });
    const ok = climb(s, mem, 1, T0 + 400000) as { first: boolean; gold: number };
    expect(ok.first).toBe(true);
    const again = climb(s, mem, 1, T0 + 500000) as { first: boolean; gold: number };
    expect(again.first).toBe(false); expect(again.gold).toBeLessThan(ok.gold);
  });
  it('the checkpoint: after floor 10, a new climb starts at 11; a boss floor gives a set piece; a new month starts again', () => {
    const s = newGameState(); s.level = 60; const mem = newMem(); useMem(mem);
    let t = T0; let last: { gear: unknown[] } | null = null;
    for (let f = 1; f <= 10; f++) { last = climb(s, mem, f, t) as { gear: unknown[] }; t += 30000; }
    expect(last!.gear.length).toBe(1);
    expect(towerStart(towerOf(s, t).best)).toBe(11);
    handlers.enterMap(s, { n: 0 }, ctx(t));   // (went home)
    expect('refused' in handlers.enterMap(s, { n: TOWER, f: 11 }, ctx(t + 1000))).toBe(false);
    const next = Date.parse('2026-12-01T00:30:00+07:00');
    expect(towerOf(s, next).best).toBe(0);
    expect(handlers.enterMap(s, { n: TOWER, f: 11 }, ctx(next))).toEqual({ refused: 'floor' });
  });
});

describe('🗼 28 Nov: rewards always arrive', () => {
  it('a full bag sends the shards / set piece to the mailbox; a resent clear gets the same answer, paid once', async () => {
    const { invSize } = await import('../src/core/state');
    const { addItem } = await import('../src/systems/inventory');
    const s = newGameState(); s.level = 60; const mem = newMem(); useMem(mem);
    const tw = towerOf(s, T0); tw.best = 9; tw.next = { f: 10, at: T0 };
    while (s.inventory.length < invSize(s)) addItem(s, 'iron_sword', 1);   // (a full bag)
    handlers.enterMap(s, { n: TOWER, f: 10 }, ctx(T0)); mem.tower!.kills = towerCount(10);
    const r = handlers.towerClear(s, {}, ctx(T0 + 20000)) as { mailed: boolean; shards: number; gear: unknown[]; gold: number };
    expect(r.mailed).toBe(true);
    const box = (s as unknown as { mail?: { loot?: { id: string }[] }[] }).mail ?? [];
    expect(box[0]?.loot?.some(l => l.id === 'mana_shard')).toBe(true);
    expect(box[0]?.loot?.length).toBe(3);   // (the shards + the set piece + the Secret Box)
    expect(box[0]?.loot?.some(l => l.id === 'secret_box')).toBe(true);
    const g = s.gold, again = handlers.towerClear(s, {}, ctx(T0 + 25000)) as { again?: boolean; gold: number };
    expect(again.again).toBe(true); expect(again.gold).toBe(r.gold); expect(s.gold).toBe(g);
  });
});

describe('🗼 28 Nov: the tower is for racing, not farming levels', () => {
  it('a tower monster gives no EXP, no gold, no drops', async () => {
    const { TOWER_CUR, towerLand } = await import('../src/world/stages');
    const s = newGameState(); s.level = 40; const mem = newMem(); useMem(mem);
    const tw = towerOf(s, T0); tw.best = 39; tw.next = { f: 40, at: T0 };
    handlers.enterMap(s, { n: TOWER, f: 40 }, ctx(T0)); TOWER_CUR.f = 40;
    const m = towerLand(40).mobs[0], sp = handlers.spawn(s, { key: m.key, boss: false, sid: 7 }, ctx(T0 + 100)) as { sid: number; elite: boolean };
    expect(sp.elite).toBe(false);
    const exp0 = s.exp, g0 = s.gold;
    const r = handlers.kill(s, { sid: 7, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: TOWER }, { ...ctx(T0 + 20000), admin: true }) as { exp: number; drops: unknown[]; gold: number };
    expect(r.exp).toBe(0); expect(s.exp).toBe(exp0); expect(r.drops.length).toBe(0); expect(s.gold).toBe(g0); expect(r.gold).toBe(0);
  });
});
describe('🗼🕳 kills lost while the connection was down (llSJllSJ 30 Nov: "the tower is still bugged")', () => {
  const T0 = Date.parse('2026-12-08T12:00:00+07:00');   // (after the old-game allowance)
  it('a floor the game says is clear is taken when the server saw at least half of it (time checks still hold)', () => {
    const s = newGameState(); s.level = 30; const mem = newMem(); useMem(mem);
    const need = towerCount(1), half = Math.ceil(need / 2);
    handlers.enterMap(s, { n: TOWER, f: 1 }, ctx(T0)); mem.tower!.kills = half - 1;
    expect(handlers.towerClear(s, {}, ctx(T0 + 20000))).toMatchObject({ refused: 'kills', got: half - 1, need });
    mem.tower!.kills = half;
    expect(handlers.towerClear(s, {}, ctx(T0 + towerMinMs(1) - 500))).toEqual({ refused: 'fast' });
    const r = handlers.towerClear(s, {}, ctx(T0 + 20000)) as { f: number; short?: number };
    expect(r.f).toBe(1); expect(r.short).toBe(need - half);
  });
  it('the dungeon too: half of its monsters seen by the server is enough, under half is not', async () => {
    const { DUNGEON, DUNGEON_NEED } = await import('../src/world/stages');
    const s = newGameState(); s.level = 30; const mem = newMem(); useMem(mem);
    const at = Date.parse('2026-11-29T12:00:00+07:00');   // (a Sunday: any land)
    expect('ok' in handlers.enterMap(s, { n: DUNGEON, f: 0 } as never, ctx(at))).toBe(true);
    mem.dungeon!.kills = Math.ceil(DUNGEON_NEED / 2) - 1;
    expect(handlers.dungeonClear(s, {}, ctx(at + 60000))).toMatchObject({ refused: 'waves' });
    mem.dungeon!.kills = Math.ceil(DUNGEON_NEED / 2);
    const r = handlers.dungeonClear(s, {}, ctx(at + 60000)) as { gold: number; short?: number };
    expect(r.gold).toBeGreaterThan(0); expect(r.short).toBe(DUNGEON_NEED - Math.ceil(DUNGEON_NEED / 2));
  });
  it('the server forgot (restart / sleep) mid-floor: a kill there is not refused as "not on a map"; the clear counts on trust', async () => {
    const { towerLand, TOWER_CUR } = await import('../src/world/stages');
    const s = newGameState(); s.level = 30; useMem(newMem());
    handlers.enterMap(s, { n: TOWER, f: 1 }, ctx(T0)); TOWER_CUR.f = 1;
    useMem(newMem());   // (memory lost)
    const m = towerLand(1).mobs[0];
    handlers.spawn(s, { key: m.key, boss: false, sid: 9 }, ctx(T0 + 5000));
    const k = handlers.kill(s, { sid: 9, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: TOWER }, { ...ctx(T0 + 15000), admin: true });
    expect((k as { refused?: string }).refused).toBeUndefined();
    expect((handlers.towerClear(s, {}, ctx(T0 + 20000)) as { f: number }).f).toBe(1);
  });
});
