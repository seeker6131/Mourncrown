import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { MapSim, type Grid, type SimPlayer } from '../src/server/mapSim';
import { giveWb, milesCrossed, rankReward, WB_MILES, WB_RANKS, wbOpen, WB_EV_FIRST, fmtDmg, WB_HP } from '../src/systems/worldBoss';
import { titlesOf } from '../src/data/achievements';
import { mailOf } from '../src/systems/mail';

let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function grid(): Grid { const c = 8, w = 200, h = 140; return { w, h, c, bits: new Uint8Array(Math.ceil(w * h / 8)), clear: [], gate: { x: 800, y: 1080 } }; }
const P = (id: string, x: number, y: number): SimPlayer => ({ id, x, y, hp: 100, lv: 30 });

describe('🌋 world boss rules', () => {
  it('the first event: 5 days, 2,000,000,000 HP, open only inside its window', () => {
    expect(WB_EV_FIRST.hp).toBe(2_000_000_000); expect(WB_HP).toBe(2e9);
    expect(WB_EV_FIRST.to - WB_EV_FIRST.from).toBe(5 * 86400000);
    expect(wbOpen(WB_EV_FIRST, WB_EV_FIRST.from - 1)).toBe(false); expect(wbOpen(WB_EV_FIRST, WB_EV_FIRST.from + 1)).toBe(true); expect(wbOpen(WB_EV_FIRST, WB_EV_FIRST.to)).toBe(false);
  });
  it('rank rewards cover 1-100, goals are crossed once each', () => {
    expect(rankReward(1)?.title).toBe('wb1_1'); expect(rankReward(2)?.title).toBe('wb1_3'); expect(rankReward(7)?.title).toBe('wb1_10'); expect(rankReward(100)).toBeTruthy(); expect(rankReward(101)).toBeNull();
    expect(WB_RANKS[0].r.sl).toBe(1);
    expect(milesCrossed(0, 150_000)).toEqual([]); expect(milesCrossed(150_000, 1_200_000)).toEqual([0, 1]); expect(milesCrossed(1_200_000, 1_300_000)).toEqual([]);
    expect(milesCrossed(0, 1e12)).toHaveLength(WB_MILES.length);
    expect(fmtDmg(1_250_000_000)).toBe('1.25B'); expect(fmtDmg(3_400_000)).toBe('3.4M');
  });
  it('rewards go into the mailbox once (the letter id guards), rank 1 gets SL gear and its title', () => {
    const s = newGameState();
    expect(giveWb(s, 'wb1', 'rank', 1)).toBe(true); expect(giveWb(s, 'wb1', 'rank', 1)).toBe(false);
    expect(titlesOf(s)).toContain('wb1_1');
    const box = mailOf(s); expect(box.some(m => m.loot?.[0]?.rar === 5)).toBe(true);
    expect(giveWb(s, 'wb1', 'mile', 0)).toBe(true); expect(giveWb(s, 'wb1', 'mile', 0)).toBe(false); expect(giveWb(s, 'wb1', 'mile', 1)).toBe(true);
    expect(giveWb(s, 'wb1', 'kill', 0)).toBe(true); expect(giveWb(s, 'wb1', 'last', 0)).toBe(true); expect(titlesOf(s)).toContain('wb1_last');
    expect(giveWb(s, 'wb2', 'kill', 0)).toBe(true);   // (another event: paid again)
    expect(giveWb(s, 'wb1', 'rank', 500)).toBe(false);
  });
});

describe('🌋 the boss in the room', () => {
  it('comes only while the event is on, keeps the event HP, runs to new spots and slams several heroes', () => {
    const s = new MapSim('m600', grid(), rnd), ps = [P('A', 600, 500), P('B', 640, 520), P('C', 700, 480)];
    for (let t = 0; t < 10; t++) s.run(1e6 + t * 200, ps);
    expect([...s.mons.values()].length).toBe(0);   // (event off: no boss, no other monsters)
    s.wbOn = true; s.wbMax = 2e9; s.wbHp = 1.5e9;
    let now = 1e6 + 3000; s.run(now, ps);
    const b = s.boss()!; expect(b?.wbg).toBe(true); expect(b.max).toBe(2e9); expect(b.hp).toBe(1.5e9);
    const start = { x: b.x, y: b.y }; let ran = false, slams = 0, hits = 0;
    for (let i = 0; i < 400; i++) { now += 200; const ev = s.run(now, ps.map(p => ({ ...p, x: b.x + (p.x - 600) * 0.2, y: b.y + 30 }))); if (b.runTo) ran = true; slams += ev.fx.filter(f => f.k === 'special').length; hits += ev.atk.filter(a => a.k === 'special').length; }
    expect(ran).toBe(true); expect(Math.hypot(b.x - start.x, b.y - start.y)).toBeGreaterThan(100);
    expect(slams).toBeGreaterThanOrEqual(3); expect(hits).toBeGreaterThan(0);
    expect([...s.mons.values()].filter(m => !m.wbg).length).toBe(0);
    s.wbOn = false; s.run(now + 200, ps); expect(s.boss()).toBeNull();
  });
});
