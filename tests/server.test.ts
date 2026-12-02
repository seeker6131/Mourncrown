import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SET_DROP } from '../src/systems/rewards';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem, UNKNOWN_OK } from '../src/server/handlers';
import { WILD, STAGES } from '../src/world/stages';
import type { GameState } from '../src/core/state';

let s: GameState; let t = 1_800_000_000_000;
const c = () => ({ now: (t += 1000), rnd: () => 0.5 });
beforeEach(() => { s = startNewGame(); handlers.enterMap(s, { n: 0 }, c()); });
const deerB = { kind: 'deer' as const, key: 'mo16', name: 'กวางป่า', size: 48, boss: false };
const sp = <T extends { key: string; boss: boolean }>(m: T) => ({ ...m, sid: handlers.spawn(s, { key: m.key, boss: m.boss }, c()).sid });

describe('server checks', () => {
  it('refuses a map above your level', () => {
    expect(handlers.enterMap(s, { n: 30 }, c())).toEqual({ refused: 'level' });
  });
  it('monsters only count on their own map; animals only in the Deepwild', () => {
    handlers.enterMap(s, { n: 1 }, c());
    expect(handlers.kill(s, sp(deerB), c())).toEqual({ refused: 'kind' });
    const other = STAGES[20].land.mobs[0];
    expect(handlers.kill(s, sp({ kind: other.kind, key: other.key, name: other.name, size: other.size, boss: false }), c())).toEqual({ refused: 'kind' });
    const mine = STAGES[0].land.mobs[0];
    expect('gold' in handlers.kill(s, sp({ kind: mine.kind, key: mine.key, name: mine.name, size: mine.size, boss: false }), c())).toBe(true);
    // a kill without a live spawn id (replayed / invented): a fresh memory pays up to UNKNOWN_OK of them (lost on every deploy), then refuses
    { const M = newMem(); useMem(M); handlers.enterMap(s, { n: 1 }, c()); M.unk = UNKNOWN_OK; M.sidLow = 1; M.sid = 10; }
    expect(handlers.kill(s, { sid: 999999, kind: mine.kind, key: mine.key, name: mine.name, size: mine.size, boss: false }, c())).toEqual({ refused: 'spawn' });
    handlers.enterMap(s, { n: WILD }, c());
    const r = handlers.kill(s, sp(deerB), c()); expect('food' in r && r.food > 0).toBe(true);
  });
  it('gathering only works in the Deepwild and a node runs dry', () => {
    expect(handlers.gather(s, { node: 1, kind: 'stone', pit: 0 }, c())).toEqual({ refused: 'map' });
    handlers.enterMap(s, { n: WILD }, c());
    for (let i = 0; i < 4; i++) expect('refused' in handlers.gather(s, { node: 1, kind: 'stone', pit: 0 }, c())).toBe(false);
    expect(handlers.gather(s, { node: 1, kind: 'stone', pit: 0 }, c())).toEqual({ refused: 'empty' });
  });
  it('the client cannot pick the ore: a locked pit stays locked', () => {
    handlers.enterMap(s, { n: WILD }, c());
    expect((handlers.gather(s, { node: 9, kind: 'stone', pit: 4, rare: true }, c()) as { refused?: string }).refused).toBe('level');
  });
  it('too many hits per second are refused', () => {
    handlers.enterMap(s, { n: WILD }, c());
    const now = t; const r = [0, 1, 2, 3, 4].map(i => handlers.gather(s, { node: 100 + i, kind: 'wood', pit: -1 }, { now, rnd: () => 0.5 }));
    expect(r.some(x => 'refused' in x && x.refused === 'rate')).toBe(true);
  });
  it('shop: only stock items, gold checked', () => {
    expect(handlers.shopBuy(s, { id: 'flame_saber' }, c())).toEqual({ refused: 'item' });
    s.gold = 0; expect(handlers.shopBuy(s, { id: 'hp_potion' }, c())).toEqual({ refused: 'gold' });
  });
  it('Deepwild rooms hold 100 players', () => {
    const r = handlers.wildRooms(s, {}, c());
    expect(r.cap).toBe(100); expect(r.rooms.every(q => q.count <= 100)).toBe(true);
  });
});

describe('daily dungeon', () => {
  const D = 200;
  beforeEach(() => { t = 1_800_259_200_000; SET_DROP.dungeon = 1; });   // (a Monday, 15:00 Bangkok: land 1's day)   // (the chest's set pieces: always, for these tests)
  afterEach(() => { SET_DROP.dungeon = 0.4; });
  it('2 runs a day; 📅 the land of the day (Mon land 1 … Fri land 5), any level; Saturday / Sunday any land', () => {
    expect(handlers.enterMap(s, { n: D + 3 }, c())).toEqual({ refused: 'day' });
    expect(handlers.enterMap(s, { n: D }, c())).toEqual({ ok: true });
    expect(handlers.enterMap(s, { n: D }, c())).toEqual({ ok: true });
    expect(handlers.enterMap(s, { n: D }, c())).toEqual({ refused: 'runs' });
    s = startNewGame(); handlers.enterMap(s, { n: 0 }, c()); t += 4 * 864e5;   // Friday: land 5, a Lv1 hero may go
    expect(handlers.enterMap(s, { n: D + 4 }, c())).toEqual({ ok: true });
    s = startNewGame(); handlers.enterMap(s, { n: 0 }, c()); t += 864e5;   // Saturday: any land
    expect(handlers.enterMap(s, { n: D + 2 }, c())).toEqual({ ok: true });
  });
  it('the chest opens only after every wave died', async () => {
    const { LANDS, DUNGEON_WAVES } = await import('../src/world/stages');
    handlers.enterMap(s, { n: D }, c());
    expect(handlers.dungeonClear(s, {}, c())).toMatchObject({ refused: 'waves', got: 0 });   // (the reason comes with its numbers — Hizeds 29 Nov)
    const L = LANDS[0], mobs = DUNGEON_WAVES.reduce((a, b) => a + b, 0) + 2;   // (+ the boss's 2 guards)
    for (let i = 0; i < mobs; i++) { const m = L.mobs[i % L.mobs.length]; handlers.kill(s, sp({ kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false }), c()); }
    handlers.kill(s, sp({ kind: L.boss.kind, key: L.boss.key, name: L.boss.name, size: L.boss.size, boss: true }), c());
    const r = handlers.dungeonClear(s, {}, c()) as { gear: { set?: string }[] };
    expect(r.gear.length).toBeGreaterThan(0); expect(r.gear[0].set).toBe('root');
    expect(handlers.dungeonClear(s, {}, c())).toEqual({ refused: 'map' });   // only once
  });
  it('a wave dropped at once by an area skill still counts, even when the kills\' pay is refused (damage budget)', async () => {
    const { LANDS, DUNGEON_WAVES } = await import('../src/world/stages');
    for (const k of Object.keys(s.equip)) (s.equip as Record<string, number | null>)[k] = null; for (const k of Object.keys(s.base)) (s.base as Record<string, number>)[k] = 0;   // (a weak hero: its damage budget runs out)
    handlers.enterMap(s, { n: D }, c());
    const L = LANDS[0], mobs = DUNGEON_WAVES.reduce((a, b) => a + b, 0) + 2, now = t, at = { now, rnd: () => 0.5 };   // (everything in the same instant)
    const one = (m: { kind: typeof L.boss.kind; key: string; name: string; size: number; boss: boolean }) => ({ ...m, sid: handlers.spawn(s, { key: m.key, boss: m.boss }, at).sid });
    const all = [...Array(mobs)].map((_, i) => L.mobs[i % L.mobs.length]).map(m => one({ kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false }));
    all.push(one({ kind: L.boss.kind, key: L.boss.key, name: L.boss.name, size: L.boss.size, boss: true }));
    const out = all.map((a, i) => handlers.kill(s, a, { ...at, now: now + Math.floor(i / 20) * 1100 }));   // (33 kills: no area skill drops more than 25 a second)
    expect(out.some(r => (r as { refused?: string }).refused)).toBe(true);   // some pay was refused…
    t = now + 30000; expect((handlers.dungeonClear(s, {}, c()) as { gold: number }).gold).toBeGreaterThan(0);   // …the chest still opens
  });
  it('👑 VIP auto-dismantle holds for the chest too (player report 28 Nov) — not for others, not without "set pieces too"', async () => {
    const { useMem, newMem } = await import('../src/server/handlers');
    const run = (vip: boolean, disSet: boolean) => {
      s = startNewGame(); handlers.enterMap(s, { n: 0 }, c());
      Object.assign(s, { vipUntil: vip ? t + 864e5 * 9 : 0, lootOpt: { keep: [], dis: [2, 3, 4], disSet } });
      handlers.enterMap(s, { n: D }, c()); t += 60000; useMem(newMem());
      const sh0 = s.inventory.find(i => i.id === 'mana_shard')?.qty ?? 0;
      const r = handlers.dungeonClear(s, {}, c()) as { shards: number; gear: { id: string; dis?: { shards: number } }[] };
      return { r, got: (s.inventory.find(i => i.id === 'mana_shard')?.qty ?? 0) - sh0, kept: s.inventory.filter(i => r.gear.some(g => g.id === i.id)).length };
    };
    const a = run(true, true);
    expect(a.r.gear.every(g => g.dis && g.dis.shards > 0)).toBe(true); expect(a.kept).toBe(0);
    expect(a.got).toBe(a.r.shards + a.r.gear.reduce((n, g) => n + g.dis!.shards, 0));
    for (const [vip, ds] of [[false, true], [true, false]] as const) { const b = run(vip, ds); expect(b.r.gear.some(g => g.dis)).toBe(false); expect(b.kept).toBeGreaterThan(0); }
  });
  it('a server restart mid-run does not lose the clear; leaving the dungeon does', async () => {
    const { useMem, newMem } = await import('../src/server/handlers');
    handlers.enterMap(s, { n: D }, c()); t += 60000;
    useMem(newMem());   // (the Player object slept / the server was updated)
    expect((handlers.dungeonClear(s, {}, c()) as { gold: number }).gold).toBeGreaterThan(0);
    expect(handlers.dungeonClear(s, {}, c())).toEqual({ refused: 'map' });
    handlers.enterMap(s, { n: D }, c()); t += 60000; handlers.enterMap(s, { n: 0 }, c());
    useMem(newMem()); expect(handlers.dungeonClear(s, {}, c())).toEqual({ refused: 'map' });
  });
});

describe('loot on the ground', () => {
  it('drops wait on the ground, first pickup wins, SL is announced', () => {
    handlers.enterMap(s, { n: 1 }, c());
    const bs = STAGES[0].land.mobs[0];
    let drops: { did: number; id: string }[] = [];
    for (let i = 0; i < 300 && !drops.length; i++) { const r = handlers.kill(s, sp({ kind: bs.kind, key: bs.key, name: bs.name, size: bs.size, boss: false }), { now: (t += 1000), rnd: Math.random }); if ('drops' in r) drops = r.drops; }
    expect(drops.length).toBeGreaterThan(0);
    const before = s.inventory.length, d = drops[0];
    expect(s.inventory.length).toBe(before);                            // nothing in the bag yet
    const p = handlers.pickup(s, { did: d.did }, c());
    expect('id' in p && p.id).toBe(d.id);
    expect(handlers.pickup(s, { did: d.did }, c())).toEqual({ refused: 'gone' });   // already taken
  });
  it('drops vanish after 60 s', () => {
    handlers.enterMap(s, { n: 1 }, c());
    const bs = STAGES[0].land.mobs[0]; let did = 0;
    for (let i = 0; i < 300 && !did; i++) { const r = handlers.kill(s, sp({ kind: bs.kind, key: bs.key, name: bs.name, size: bs.size, boss: false }), { now: (t += 1000), rnd: Math.random }); if ('drops' in r && r.drops.length) did = r.drops[0].did; }
    t += 61000; expect(handlers.pickup(s, { did }, c())).toEqual({ refused: 'gone' });
  });
});

describe('🐛 19 Nov: kills of monsters the server forgot', () => {
  it('a plain monster the server lost track of is paid once, never twice; a boss is not', () => {
    s.level = 20; handlers.enterMap(s, { n: 1 }, c());
    const L = STAGES[0].land, mob = L.mobs[0];
    const a = handlers.spawn(s, { key: mob.key, boss: false }, c()) as { sid: number };
    handlers.enterMap(s, { n: 1 }, c());   // (a second device entered the map: the list is cleared)
    t += 5000;
    const k = { sid: a.sid, kind: mob.kind, key: mob.key, name: mob.name, size: mob.size, boss: false, share: 1, n: 1 };
    expect((handlers.kill(s, k, c()) as { refused?: string }).refused).toBeUndefined();
    { const g = s.gold, r2 = handlers.kill(s, k, c()) as { again?: boolean }; expect(r2.again).toBe(true); expect(s.gold).toBe(g); }   // (the same number again soon: the same answer, paid once)
    expect((handlers.kill(s, { ...k, sid: a.sid + 999, key: L.boss.key, kind: L.boss.kind, boss: true }, c()) as { refused?: string }).refused).toBe('spawn');
  });
  it('a new monster under a number already paid is paid again (the game restarted its count)', () => {
    s.level = 20; handlers.enterMap(s, { n: 1 }, c());
    const mob = STAGES[0].land.mobs[0];
    const a = handlers.spawn(s, { key: mob.key, boss: false }, c()) as { sid: number }; t += 5000;
    const k = { sid: a.sid, kind: mob.kind, key: mob.key, name: mob.name, size: mob.size, boss: false, share: 1, n: 1 };
    expect((handlers.kill(s, k, c()) as { refused?: string }).refused).toBeUndefined();
    handlers.spawn(s, { key: mob.key, boss: false, sid: a.sid }, c()); t += 5000;
    expect((handlers.kill(s, k, c()) as { refused?: string }).refused).toBeUndefined();
  });
});
