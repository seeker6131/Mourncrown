import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { PVP } from '../src/world/stages';
import { PVP_FEE, pvpDamage, loseWarBag, warBag, pvpOpen, PVP_K, PVP_CLASS, PVP_MIN_HITS, PVP_MAX_HITS, PVP_CAST_MAX, PVP_CRIT_K, type PvStat } from '../src/systems/pvp';

const open = Date.UTC(2026, 10, 15, 13, 30);   // 20:30 Bangkok
const ctx = { now: open, rnd: () => 0.5, admin: false };
const refused = (r: unknown) => (r as { refused?: string })?.refused ?? null;
import { PVP_GATE as GATE } from '../src/systems/pvp';
GATE.closed = false;   // (the battlefield's own rules; it is closed for players since 29 Nov — tests/pvp.test.ts checks the gate too)

describe('⚔ PvP battlefield (director 15 Nov)', () => {
  it('Lv40+, only in a team round\'s lobby, the entry fee once per round', () => {
    const lobby = Date.UTC(2026, 10, 15, 13, 21), fight = Date.UTC(2026, 10, 15, 13, 25);   // (20:21 / 20:25 Bangkok)
    useMem(newMem()); const s = startNewGame(); s.level = 19; s.gold = 20000;
    expect(refused(handlers.enterMap(s, { n: PVP }, { ...ctx, now: lobby }))).toBe('level');
    s.level = 45; expect(refused(handlers.enterMap(s, { n: PVP }, { ...ctx, now: Date.UTC(2026, 10, 15, 3) }))).toBe('closed');
    expect(refused(handlers.enterMap(s, { n: PVP }, { ...ctx, now: fight }))).toBe('closed');   // (the fight started: no way in)
    expect(refused(handlers.enterMap(s, { n: PVP }, { ...ctx, now: lobby }))).toBeNull(); expect(s.gold).toBe(20000 - PVP_FEE);
    handlers.enterMap(s, { n: 0 }, { ...ctx, now: lobby + 1000 }); handlers.enterMap(s, { n: PVP }, { ...ctx, now: lobby + 2000 }); expect(s.gold).toBe(20000 - PVP_FEE);   // (back in the same lobby: no second fee)
  });
  it('out of a round (fell / called off): no way back in that round; the next round is fine', () => {
    const lobby = Date.UTC(2026, 10, 15, 13, 21);
    useMem(newMem()); const s = startNewGame(); s.level = 45; s.gold = 20000;
    expect(refused(handlers.enterMap(s, { n: PVP }, { ...ctx, now: lobby }))).toBeNull();
    const id = (s as { brPaid?: number }).brPaid!; (s as { brPaid?: number }).brPaid = -id;
    handlers.enterMap(s, { n: 0 }, { ...ctx, now: lobby + 1000 });
    expect(refused(handlers.enterMap(s, { n: PVP }, { ...ctx, now: lobby + 2000 }))).toBe('out');
    expect(refused(handlers.enterMap(s, { n: PVP }, { ...ctx, now: lobby + 20 * 60000 }))).toBeNull();
  });
  it('⚔ (director 2 Dec: "the numbers shown must be real") a hit follows ATK, DEF, the skill\'s %, the critical damage — within 1/40 and 1/4 of the HP', () => {
    const one = () => 0.99;   // (no double shot / echo)
    const A = (o: Partial<PvStat> = {}): PvStat => ({ pw: 3000, atk: 5000, matk: 500, def: 300, hp: 6000, crit: 0, iv: 700, cls: 'sword', critMul: 2, sk: { s4_execute: { p: 4.5, n: 1, m: false, cd: 7000 }, s5_storm: { p: 2.1, n: 5, m: false, cd: 8500 } }, ...o });
    const B = { hp: 6000, def: 300 }, hit = (a: PvStat, o: { skill?: string | boolean; crit?: boolean } = {}, b = B) => pvpDamage(a, b, { crit: false, rnd: one, ...o });
    const base = hit(A());
    expect(base).toBe(Math.round(5000 * 100 / (100 + 900) * PVP_K * PVP_CLASS.sword));   // (the plain rule, the numbers of the character page)
    expect(hit(A({ atk: 6000 }))).toBeGreaterThan(base);   // (ATK counts)
    expect(hit(A(), {}, { hp: 6000, def: 600 })).toBeLessThan(base);   // (DEF counts)
    expect(Math.abs(hit(A(), { crit: true }) - Math.min(6000 / PVP_MIN_HITS, base * (1 + (2 - 1) * PVP_CRIT_K)))).toBeLessThanOrEqual(1);   // (the real critical damage, half its extra on a hero)
    expect(Math.abs(hit(A(), { skill: 's4_execute' }) - Math.min(6000 / PVP_MIN_HITS, base * 4.5))).toBeLessThanOrEqual(3);   // (the skill's own %)
    expect(hit(A(), { skill: 's5_storm' })).toBeLessThanOrEqual(6000 * PVP_CAST_MAX);   // (a 5-turn whirl: never more than PVP_CAST_MAX of the HP at once)
    expect(hit(A({ atk: 1e9 }))).toBe(6000 / PVP_MIN_HITS); expect(hit(A({ atk: 1 }))).toBe(6000 / PVP_MAX_HITS);   // (no one-shot; a new hero still scratches)
    expect(hit(A({ cls: 'mage', matk: 5000 }))).toBeLessThan(hit(A({ cls: 'archer' })));   // (class factors: mage 0.7, archer 1.45)
  });
});

describe('🚫 the battlefield closed (director 29 Nov)', () => {
  it('the server refuses entry while the gate is closed', async () => {
    const { handlers } = await import('../src/server/handlers');
    const { startNewGame } = await import('../src/core/save');
    const { PVP } = await import('../src/world/stages');
    const s = startNewGame(); s.level = 60; s.gold = 1e6;
    GATE.closed = true;
    const r = handlers.enterMap(s, { n: PVP }, { now: Date.UTC(2026, 10, 30, 13, 1), rnd: () => 0.5, admin: false } as never) as { refused?: string };
    GATE.closed = false;
    expect(r.refused).toBe('closed');
  });
});
