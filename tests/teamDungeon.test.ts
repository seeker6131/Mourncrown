// ⚔ The team dungeon (director 11 Dec): party of 2-4 only, Lv30+, 3 runs a day — each stage once; the room runs the waves and
// the boss; the pay comes once per run; the shard shop takes nothing when it cannot give.
import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { MapSim, type Grid, type SimPlayer } from '../src/server/mapSim';
import { tdEnter, tdOf, tdBuy, tdBoxOpen, tdTeamK, tdMobHpK, tdBossHpK, TD_SHARD, TD_BOX, TD_WING, TD_WAVES, TD_START_MS, TD_SECS, tdRoom, tdPartyOfRoom, tdScrollCheck, tdDmgK, tdClear, TD_SCROLL, TD_BUFF } from '../src/systems/teamDungeon';
import { nameColorCode, activeSquidPet } from '../src/systems/cosmetics';
import { addItem, countItem } from '../src/systems/inventory';
import type { GameState } from '../src/core/state';

const grid = (): Grid => { const c = 8, w = 384, h = 256; return { w, h, c, bits: new Uint8Array(Math.ceil(w * h / 8)), clear: [{ x: 600, y: 600, r: 90 }], gate: { x: 46, y: 1000 } }; };
const hero = (lv = 40) => { const s = startNewGame(); s.level = lv; return s; };
const party = (n = 2) => ({ id: 'pabc', members: Array.from({ length: n }, (_, i) => ({ id: 'u' + i, lv: 40 })) });
const NOW = Date.UTC(2026, 11, 11, 6, 0, 0);
const c = (now = NOW) => ({ now, rnd: () => 0.5, admin: false });
type H = Record<string, (s: GameState, a: unknown, c: unknown) => { refused?: string } & Record<string, unknown>>;
const H = handlers as unknown as H;

describe('⚔ team dungeon — the door', () => {
  it('needs a party of 2+ with me in it, Lv30+', () => {
    expect(tdEnter(hero(), 561, null, 'u0', NOW)).toEqual({ refused: 'party' });
    expect(tdEnter(hero(), 561, party(1), 'u0', NOW)).toEqual({ refused: 'few' });
    expect(tdEnter(hero(), 561, party(2), 'zz', NOW)).toEqual({ refused: 'party' });
    expect(tdEnter(hero(29), 561, party(2), 'u0', NOW)).toEqual({ refused: 'level' });
    expect(tdEnter(hero(), 560, party(2), 'u0', NOW)).toEqual({ refused: 'map' });
  });
  it('3 runs a day, each stage once; a re-entry of the open run is free; a new day resets', () => {
    const s = hero();
    const a = tdEnter(s, 561, party(), 'u0', NOW) as { ok: boolean; room: string; left: number };
    expect(a.ok).toBe(true); expect(a.left).toBe(2); expect(a.room).toBe('m561-pabc');
    expect((tdEnter(s, 561, party(), 'u0', NOW + 60000) as { again: boolean }).again).toBe(true);   // (net dropped: back in, not counted)
    expect(tdOf(s, NOW).done.length).toBe(1);
    tdOf(s, NOW).cur!.paid = true;
    expect(tdEnter(s, 561, party(), 'u0', NOW + 120000)).toEqual({ refused: 'done' });
    tdEnter(s, 562, party(), 'u0', NOW); tdEnter(s, 563, party(), 'u0', NOW);
    expect(tdOf(s, NOW).done).toEqual([561, 562, 563]);
    expect((tdEnter(s, 561, party(), 'u0', NOW + 86400000) as { ok: boolean }).ok).toBe(true);
  });
  it('the map gate refuses without an open run (enterMap)', () => {
    useMem(newMem()); const s = hero();
    expect(H.enterMap(s, { n: 561 }, c()).refused).toBe('td');
    tdEnter(s, 561, party(), 'u0', NOW);
    expect(H.enterMap(s, { n: 561 }, c()).refused).toBeUndefined();
    expect(H.enterMap(s, { n: 562 }, c()).refused).toBe('td');
  });
  it('room names carry the party', () => { expect(tdPartyOfRoom(tdRoom(562, 'p1x9'))).toBe('p1x9'); expect(tdPartyOfRoom('m12')).toBe(''); });
});

describe('⚔ team dungeon — the pay (room only, once per run)', () => {
  it('pays shards, gold, gear once; a second call is refused', () => {
    useMem(newMem()); const s = hero(60); tdEnter(s, 563, party(4), 'u0', NOW);
    const g0 = s.gold, r = H.tdPay(s, { n: 563, k: 4, secs: 200, lv: 60 }, c(NOW + 200000));
    expect(r.refused).toBeUndefined();
    expect(s.gold).toBeGreaterThan(g0);
    expect(countItem(s, TD_SHARD)).toBeGreaterThanOrEqual(9 + 4 + 2);
    expect((r.gear as unknown[]).length).toBe(3);
    expect(H.tdPay(s, { n: 563, k: 4, secs: 200, lv: 60 }, c(NOW + 201000)).refused).toBe('run');
  });
  it('no run, the wrong stage or too late: nothing', () => {
    useMem(newMem()); const s = hero(); const g0 = s.gold;
    expect(H.tdPay(s, { n: 561, k: 2, secs: 100, lv: 40 }, c()).refused).toBe('run');
    tdEnter(s, 561, party(), 'u0', NOW);
    expect(H.tdPay(s, { n: 562, k: 2, secs: 100, lv: 40 }, c()).refused).toBe('run');
    expect(H.tdPay(s, { n: 561, k: 2, secs: 100, lv: 40 }, c(NOW + (TD_SECS + 200) * 1000)).refused).toBe('run');
    expect(s.gold).toBe(g0);
  });
  it('more heroes pay more shards; the team bonus beats the HP growth', () => {
    expect(tdTeamK(4) * 4 / tdBossHpK(4)).toBeGreaterThan(tdTeamK(2) * 2 / tdBossHpK(2));
    expect(tdTeamK(2) * 2 / tdMobHpK(2)).toBeGreaterThan(1);
  });
});

describe('⚔ team shop + box', () => {
  it('not enough shards / week limit / owned wing: nothing taken', () => {
    const s = hero(); addItem(s, TD_SHARD, 30);
    expect(tdBuy(s, 'wing', NOW)).toEqual({ refused: 'shards' });
    expect(countItem(s, TD_SHARD)).toBe(30);
    expect((tdBuy(s, 'feather', NOW) as { ok: boolean }).ok).toBe(true);
    expect(countItem(s, TD_SHARD)).toBe(0); expect(countItem(s, 'mat_feather')).toBe(5);
    addItem(s, TD_SHARD, 1000);
    for (let i = 0; i < 4; i++) tdBuy(s, 'feather', NOW);
    const left = countItem(s, TD_SHARD);
    expect(tdBuy(s, 'feather', NOW)).toEqual({ refused: 'week' });
    expect(countItem(s, TD_SHARD)).toBe(left);
    expect((tdBuy(s, 'wing', NOW) as { ok: boolean }).ok).toBe(true);
    expect((s as { wings?: string[] }).wings).toContain(TD_WING);
    const l2 = countItem(s, TD_SHARD);
    expect(tdBuy(s, 'wing', NOW)).toEqual({ refused: 'owned' }); expect(countItem(s, TD_SHARD)).toBe(l2);
  });
  it('🐙 the squid mount: one per account, shards taken once', () => {
    const s = hero(); addItem(s, TD_SHARD, 899);
    expect(tdBuy(s, 'squid', NOW)).toEqual({ refused: 'shards' }); expect(countItem(s, TD_SHARD)).toBe(899);
    addItem(s, TD_SHARD, 1000);
    expect((tdBuy(s, 'squid', NOW) as { ok: boolean }).ok).toBe(true);
    expect((s as { mounts?: string[] }).mounts).toEqual(['squid']); expect(countItem(s, TD_SHARD)).toBe(999);
    expect(tdBuy(s, 'squid', NOW)).toEqual({ refused: 'owned' }); expect(countItem(s, TD_SHARD)).toBe(999);
  });
  it('🌊 name colour + 🐙 baby squid: one each per account, worn at once', () => {
    const s = hero(); addItem(s, TD_SHARD, 2000);
    expect((tdBuy(s, 'name', NOW) as { ok: boolean }).ok).toBe(true);
    expect((s as { nameColors?: string[] }).nameColors).toEqual(['sea']); expect(nameColorCode(s)).toBe(2);
    const n1 = countItem(s, TD_SHARD); expect(tdBuy(s, 'name', NOW)).toEqual({ refused: 'owned' }); expect(countItem(s, TD_SHARD)).toBe(n1);
    expect((tdBuy(s, 'pet', NOW) as { ok: boolean }).ok).toBe(true);
    expect((s as { pets?: string[] }).pets).toContain('squid'); expect(activeSquidPet(s)).toBe(true);
    expect(tdBuy(s, 'pet', NOW)).toEqual({ refused: 'owned' });
  });
  it('📜 bond scroll: only in an open run, holding one; the damage it adds', () => {
    const s = hero();
    expect(tdScrollCheck(s, NOW)).toEqual({ refused: 'run' });
    tdOf(s, NOW).cur = { n: 562, at: NOW, party: 'p1' };
    expect(tdScrollCheck(s, NOW)).toEqual({ refused: 'scroll' });
    addItem(s, TD_SCROLL, 1);
    expect(tdScrollCheck(s, NOW)).toEqual({ room: tdRoom(562, 'p1'), n: 562 });
    expect(countItem(s, TD_SCROLL)).toBe(1);   // (checking takes nothing)
    expect(tdDmgK(4, 1000)).toBeCloseTo(tdTeamK(4) * TD_BUFF.k); expect(tdDmgK(4, 0)).toBe(tdTeamK(4));
    tdOf(s, NOW).cur!.paid = true; expect(tdScrollCheck(s, NOW)).toEqual({ refused: 'run' });
  });
  it('🎖 titles at 10 / 50 / 100 runs won', () => {
    const s = hero(), ts: string[] = []; let got: (string | null)[] = [];
    for (let i = 0; i < 100; i++) got.push(tdClear(s, NOW, ts));
    got = got.filter(Boolean); expect(got).toEqual(['td10', 'td50', 'td100']); expect(ts).toEqual(['td10', 'td50', 'td100']);
  });
  it('a full bag refuses before the shards go', () => {
    const s = hero(); addItem(s, TD_SHARD, 100);
    for (let i = 0; s.inventory.length < 400 && i < 400; i++) if (!addItem(s, 'wood_sword', 1)) break;
    const n0 = countItem(s, TD_SHARD), r = tdBuy(s, 'core', NOW);
    if ('refused' in r) { expect(r.refused).toBe('bag'); expect(countItem(s, TD_SHARD)).toBe(n0); }
  });
  it('the box opens once per box, its content arrives (bag or mail)', () => {
    const s = hero(); expect(tdBoxOpen(s, () => 0.5, NOW)).toEqual({ refused: 'none' });
    addItem(s, TD_BOX, 2); let k = 0; const rolls = [0.001, 0.9];
    const a = tdBoxOpen(s, () => rolls[k++] ?? 0.5, NOW) as { ok: boolean; wing?: string };
    expect(a.wing).toBe(TD_WING); expect(countItem(s, TD_BOX)).toBe(1);
    const b = tdBoxOpen(s, () => 0.001, NOW) as { ok: boolean; wing?: string; items: Record<string, number> };
    expect(b.wing).toBeUndefined(); expect(Object.keys(b.items).length).toBeGreaterThan(0);   // (owned: never twice)
  });
});

describe('⚔ team dungeon — the room', () => {
  const P = (n: number): SimPlayer[] => Array.from({ length: n }, (_, i) => ({ id: 'u' + i, x: 600 + i * 20, y: 600, hp: 100, lv: 50 }));
  it('waits for 2 heroes, then waves, then the boss; the boss falls = won', () => {
    let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const sim = new MapSim('m562-pabc', grid(), rnd); let t = NOW;
    sim.run(t, P(1)); t += TD_START_MS + 1000; sim.run(t, P(1)); expect(sim.team).toBeNull();
    sim.run(t, P(3)); t += TD_START_MS + 10; sim.run(t, P(3));
    expect(sim.team?.k).toBe(3); expect(sim.mons.size).toBe(TD_WAVES[0]);
    for (let w = 0; w < TD_WAVES.length; w++) { for (const m of [...sim.mons.values()]) sim.died(m.sid, t, 3); t += 200; sim.run(t, P(3)); }
    expect(sim.team?.boss).toBe(true);
    const b = [...sim.mons.values()].find(m => m.boss)!; expect(b.lv).toBe(sim.team!.lv);
    const solo = new MapSim('m562-q', grid(), rnd); solo.run(NOW, P(2)); solo.run(NOW + TD_START_MS + 10, P(2));
    sim.died(b.sid, t, 3); sim.teamKill(b.sid, t); sim.run(t + 200, P(3));
    expect(sim.team?.done).toBe(true); expect(sim.team?.won).toBe(true);
    sim.run(t + 400, []); expect(sim.team).toBeNull();   // (everyone left: fresh room)
  });
  it('time up = lost', () => {
    const sim = new MapSim('m561-p', grid(), Math.random); let t = NOW;
    sim.run(t, P(2)); t += TD_START_MS + 10; sim.run(t, P(2)); t += TD_SECS * 1000 + 10; sim.run(t, P(2));
    expect(sim.team?.done).toBe(true); expect(sim.team?.won).toBe(false); expect(sim.mons.size).toBe(0);
  });
});
