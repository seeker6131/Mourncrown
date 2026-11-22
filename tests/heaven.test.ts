import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { MapSim, type Grid, type SimPlayer } from '../src/server/mapSim';
import { HEAVEN, HEAVEN_LAND, HEAVEN_LV, HEAVEN_BOSS_MS, stageOf, LANDS, heavenRoomOf, bandOfRoom, heavenLevel } from '../src/world/stages';

let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const grid = (): Grid => { const c = 8, w = 384, h = 256; return { w, h, c, bits: new Uint8Array(Math.ceil(w * h / 8)), clear: [{ x: 600, y: 600, r: 90 }], gate: { x: 46, y: 1000 } }; };
const ctx = (t: number) => ({ now: t, rnd: () => 0.5 });

describe('🪽 Fallen Heaven — one shared map for everyone, Lv110 monsters, a boss every 10 minutes', () => {
  it('Lv30+ may enter (director 23 Nov); five bands 30-45 / 46-60 / 61-75 / 76-90 / 91+', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 29;
    expect(handlers.enterMap(s, { n: HEAVEN }, ctx(1))).toEqual({ refused: 'level' });
    s.level = 30; expect(handlers.enterMap(s, { n: HEAVEN }, ctx(1))).toEqual({ ok: true });
    const l35 = stageOf(HEAVEN, 35).level; expect(l35).toBeGreaterThanOrEqual(30); expect(l35).toBeLessThanOrEqual(45); expect(stageOf(HEAVEN, 100).level).toBeLessThanOrEqual(HEAVEN_LV);
    expect(heavenRoomOf(35)).toBe('m500-b1'); expect(heavenRoomOf(50)).toBe('m500-b2'); expect(heavenRoomOf(100)).toBe('m500-b5');
    expect(bandOfRoom('m500-b3-2')).toBe(2); expect(heavenLevel(1, [50, 55, 58])).toBe(55); expect(heavenLevel(1, [5])).toBe(46); expect(heavenLevel(4, [100])).toBe(HEAVEN_LV); expect(heavenLevel(4, [91])).toBe(101);
  });
  it('only its own monsters count there', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 100; handlers.enterMap(s, { n: HEAVEN }, ctx(1));
    const m = HEAVEN_LAND.mobs[0], o = LANDS[0].mobs[0];
    const sp = handlers.spawn(s, { key: o.key, boss: false }, ctx(2)) as { sid: number };
    expect((handlers.kill(s, { sid: sp.sid, kind: o.kind, key: o.key, name: o.name, size: o.size, boss: false, share: 1, n: HEAVEN }, ctx(5000)) as { refused?: string }).refused).toBe('kind');
    const sp2 = handlers.spawn(s, { key: m.key, boss: false }, ctx(6000)) as { sid: number };
    const r = handlers.kill(s, { sid: sp2.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: HEAVEN }, { ...ctx(60000), admin: true }) as { refused?: string; exp?: number };
    expect(r.refused).toBeUndefined(); expect(r.exp).toBeGreaterThan(0);
  });
  it('the room runs its monsters and brings its boss on the next 10th minute of the clock', () => {
    const sim = new MapSim('m500', grid(), rnd); sim.regular = true;
    const p: SimPlayer[] = [{ id: 'A', x: 900, y: 900, hp: 100, lv: 100 }];
    const t0 = 7 * HEAVEN_BOSS_MS + 1234;   // (just after a 10th minute)
    sim.run(t0, p); expect(sim.wbAt).toBe(8 * HEAVEN_BOSS_MS);
    for (let t = t0; t < t0 + 30000; t += 200) sim.run(t, p);
    const mons = [...sim.mons.values()].filter(m => !m.wb);
    expect(mons.length).toBeGreaterThan(10); expect(mons.every(m => HEAVEN_LAND.mobs.some(q => q.key === m.mob.key))).toBe(true);
    for (let t = 8 * HEAVEN_BOSS_MS - 1000; t < 8 * HEAVEN_BOSS_MS + 2000; t += 200) sim.run(t, p);
    const boss = sim.boss(); expect(boss?.mob.key).toBe(HEAVEN_LAND.boss.key);
  });
});
