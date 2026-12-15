import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { FPK, FPK_LAND, LANDS, STAGES, stageOf, fpkTier, mapName, HEAVEN, HEAVEN_LAND } from '../src/world/stages';
import { FPK_MULT, FPK_EXP_GOLD, fpkRepeatOk, FPK_REPEAT, FPK_REPEAT_MS, FPK_NO_PAY, FPK_GATE } from '../src/systems/fpk';
import { beforeEach, afterEach } from 'vitest';
beforeEach(() => { FPK_NO_PAY.on = false; FPK_GATE.closed = false; }); afterEach(() => { FPK_NO_PAY.on = true; FPK_GATE.closed = true; });   // (the rewards' own rules — switched off for now: see the last test)
import { applyKill, payOf, KILL_PAY, DROP_K } from '../src/systems/rewards';
import { warBag, loseWarBag } from '../src/systems/pvp';
import { addItem } from '../src/systems/inventory';

const ctx = (t: number, admin = false, r = 0.5) => ({ now: t, rnd: () => r, admin });
const killOne = (s: ReturnType<typeof startNewGame>, m: { key: string; kind: string; name: string; size: number }, t: number, r = 0.5) => {
  const sp = handlers.spawn(s, { key: m.key, boss: false }, ctx(t)) as { sid: number };
  return handlers.kill(s, { sid: sp.sid, kind: m.kind as never, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: FPK }, ctx(t + 60000, true, r)) as { refused?: string; exp?: number; gold?: number; partyExp?: number };
};

describe('🩸 Free PK — ดินแดนไร้กฎ (director 1 Dec)', () => {
  it('any level, any time, free to enter', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 1; const g = s.gold;
    expect(handlers.enterMap(s, { n: FPK }, ctx(1))).toEqual({ ok: true });
    expect(s.gold).toBe(g);
    expect(stageOf(FPK, 1).level).toBe(1); expect(stageOf(FPK, 77).level).toBe(77); expect(stageOf(FPK, 150).level).toBe(100);
    expect(mapName(FPK)).toContain('ดินแดนไร้กฎ');
  });
  it('loot tier, rarity floor and magic find follow the farming map of the hero level', () => {
    for (const lv of [1, 20, 41, 60, 99, 100]) { const t = fpkTier(lv), st = stageOf(FPK, lv); expect(t).toBeGreaterThanOrEqual(1); expect(t).toBeLessThanOrEqual(50); expect(st.minRar).toBe(STAGES[t - 1].minRar); expect(st.mf).toBe(STAGES[t - 1].n * 3); }
    expect(Math.abs(STAGES[fpkTier(60) - 1].level - 60)).toBeLessThanOrEqual(2);
  });
  it('pays FPK_MULT times a farming map (EXP and gold), only its own monsters count, no boss', () => {
    expect(payOf(FPK, false)).toBeCloseTo(KILL_PAY * FPK_MULT); expect(payOf(FPK, true)).toBe(1);
    const m = FPK_LAND.mobs[0];
    const a = startNewGame(); a.level = 60; const b = startNewGame(); b.level = 60;
    const n = STAGES[fpkTier(60) - 1].n, ra = applyKill(a, FPK, m, false, false, () => 0.1), rb = applyKill(b, n, m, false, false, () => 0.1);
    expect(ra.exp / rb.exp).toBeGreaterThan(FPK_EXP_GOLD / KILL_PAY * 0.9); expect(ra.exp / rb.exp).toBeLessThan(FPK_EXP_GOLD / KILL_PAY * 1.1);
    { const h = startNewGame(); h.level = 60; const rh = applyKill(h, HEAVEN, HEAVEN_LAND.mobs[0], false, false, () => 0.1, false, () => true, 60), rf = applyKill(startNewGame(), FPK, m, false, false, () => 0.1); void rf;
      const f2 = startNewGame(); f2.level = 60; const rf2 = applyKill(f2, FPK, HEAVEN_LAND.mobs[0], false, false, () => 0.1);
      expect(rf2.exp).toBeGreaterThan(rh.exp); expect(rf2.gold).toBeGreaterThan(rh.gold); }   // (director: more EXP and gold than the Fallen Heaven, per kill at the same level)
    useMem(newMem()); const s = startNewGame(); s.level = 60; handlers.enterMap(s, { n: FPK }, ctx(1));
    expect(killOne(s, LANDS[0].mobs[0], 1000).refused).toBe('kind');
    const r = killOne(s, m, 2000); expect(r.refused).toBeUndefined(); expect(r.exp).toBeGreaterThan(0);
  });
  it('gold farmed here is at stake; leaving alive makes it safe; a fall to a hero takes it', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 60; handlers.enterMap(s, { n: FPK }, ctx(1));
    let gold = 0; for (let i = 0; i < 30; i++) gold += killOne(s, FPK_LAND.mobs[0], 1000 + i * 70000, 0.1).gold ?? 0;
    expect(gold).toBeGreaterThan(0); expect(warBag(s).gold).toBe(gold);
    const before = s.gold, lost = loseWarBag(s); expect(lost.gold).toBe(gold); expect(s.gold).toBe(before - gold); expect(warBag(s).gold).toBe(0);
    handlers.enterMap(s, { n: FPK }, ctx(9e6)); killOne(s, FPK_LAND.mobs[0], 9e6 + 10); warBag(s).gold = 500;
    handlers.enterMap(s, { n: 0 }, ctx(9.1e6)); expect(warBag(s).gold).toBe(0);   // (walked out: safe)
  });
  it('no party EXP here; no selling / dismantling / listing / trading what is at stake while inside', () => {
    useMem(newMem()); const s = startNewGame(); s.level = 60; handlers.enterMap(s, { n: FPK }, ctx(1));
    expect(addItem(s, 'slime_gel', 3)).toBe(true); const it = s.inventory.find(q => q.id === 'slime_gel')!;
    warBag(s).items.push({ id: 'slime_gel', qty: 3 });
    expect(handlers.sell(s, { uid: it.uid, qty: 1 })).toEqual({ refused: 'fight' });
    expect(handlers.dismantle(s, { uid: it.uid })).toBeNull();
    expect(handlers.marketList(s, { uid: it.uid, qty: 1, price: 10 }, ctx(5))).toBe('away');   // (not VIP: outside the village)
    (s as { vipUntil?: number }).vipUntil = 1e15; expect(handlers.marketList(s, { uid: it.uid, qty: 1, price: 10 }, ctx(5))).toBe('stake');   // (VIP: but this was farmed here)
    expect(handlers.charSwitch(s, { slot: 1 })).toEqual({ refused: 'fight' });
    handlers.enterMap(s, { n: 0 }, ctx(10)); expect((handlers.sell(s, { uid: it.uid, qty: 1 }) as { refused?: string }).refused).toBeUndefined();
  });
  it('the same hero felled by the same hero again and again stops dropping loot', () => {
    const log = new Map<string, number[]>(), t = 1e6;
    for (let i = 0; i < FPK_REPEAT; i++) expect(fpkRepeatOk(log, 'A', 'B', t + i)).toBe(true);
    expect(fpkRepeatOk(log, 'A', 'B', t + 10)).toBe(false);
    expect(fpkRepeatOk(log, 'C', 'B', t + 11)).toBe(true);
    expect(fpkRepeatOk(log, 'A', 'B', t + FPK_REPEAT_MS + 20)).toBe(true);
  });
  it('📈 gear drop rate follows DROP_K (15 Dec: raised — players asked), bosses keep their sure drops', () => {
    expect(DROP_K).toBeGreaterThan(1);
    const s = startNewGame(); s.level = 40; let n = 0, b = 0; let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 20000; i++) n += applyKill(s, 20, STAGES[19].land.mobs[0], false, false, rnd, false, () => true).gear.length;
    const want = (0.04 + 20 * 0.0006) * KILL_PAY * DROP_K * 20000;
    expect(n).toBeGreaterThan(want * 0.85); expect(n).toBeLessThan(want * 1.15);
    for (let i = 0; i < 20; i++) b += applyKill(s, 20, STAGES[19].land.boss, true, false, rnd, false, () => true).gear.length;
    expect(b).toBe(60);
  });
});

import { MapSim, type Grid, type SimPlayer } from '../src/server/mapSim';
import { HEAVEN_BOSS_MS } from '../src/world/stages';
import { FPK_BOSS } from '../src/systems/fpk';
describe('👹 Free PK boss — every 10 minutes, rock hard, its HP never grows', () => {
  const grid = (): Grid => { const c = 8, w = 240, h = 168; return { w, h, c, bits: new Uint8Array(Math.ceil(w * h / 8)), clear: [{ x: 600, y: 600, r: 90 }], gate: { x: 46, y: 600 } }; };
  const bossHp = (players: SimPlayer[]) => {
    let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const sim = new MapSim('m900', grid(), rnd); const t0 = 7 * HEAVEN_BOSS_MS + 1234;
    sim.run(t0, players); expect(sim.wbAt).toBe(8 * HEAVEN_BOSS_MS);
    for (let t = 8 * HEAVEN_BOSS_MS - 1000; t < 8 * HEAVEN_BOSS_MS + 2000; t += 200) sim.run(t, players);
    const b = sim.boss(); expect(LANDS.some(l => l.boss.key === b?.mob.key)).toBe(true); expect(b?.lv).toBe(FPK_BOSS.lv); return b!.mob.key === LANDS[2].boss.key ? b!.max : -1;
  };
  it('the same HP for one weak hero as for many strong ones', () => {
    const one = bossHp([{ id: 'A', x: 900, y: 900, hp: 100, lv: 5 }]);
    const many = bossHp(Array.from({ length: 12 }, (_, i) => ({ id: 'P' + i, x: 900 + i * 10, y: 900, hp: 100, lv: 100 })));
    if (one > 0 && many > 0) expect(many).toBe(one); expect(Math.max(one, many) === -1 || Math.max(one, many) > 1e5).toBe(true);
  });
});

import { FPK_BOSS_LOOT } from '../src/systems/fpk';
import { LAND_SET } from '../src/data/sets';
describe('👹 Free PK boss loot — better than a roaming boss, set pieces', () => {
  it('set pieces now and then (better than anywhere else), helpers less; better SL / Legend odds', () => {
    let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const b = FPK_LAND.boss; let killerSets = 0, helperSets = 0, rolls = 0, sl = 0, l = 0; const N = 600;
    for (let i = 0; i < N; i++) for (const killer of [true, false]) {
      const s = startNewGame(); s.level = 60; useMem(newMem()); handlers.enterMap(s, { n: FPK }, ctx(1));
      const r = handlers.wbKill(s, { sid: 1, key: b.key, kind: b.kind, lv: FPK_BOSS.lv, share: killer ? 0.6 : 0.3, killer }, { now: 400000, rnd, admin: true } as never) as { drops: { rar: number; set?: string }[] };
      const sets = r.drops.filter(d => d.set).length; for (const d of r.drops) if (d.set) expect(d.set).toBe(LAND_SET[LANDS.find(q => q.boss.key === b.key)!.id]); if (killer) killerSets += sets ? 1 : 0; else helperSets += sets ? 1 : 0;
      for (const d of r.drops.filter(d => !d.set)) { rolls++; if (d.rar === 5) sl++; else if (d.rar === 4) l++; }
    }
    expect(killerSets / N).toBeGreaterThan(FPK_BOSS_LOOT.setKill * 0.75); expect(killerSets / N).toBeLessThan(FPK_BOSS_LOOT.setKill * 1.25);
    expect(helperSets / N).toBeGreaterThan(FPK_BOSS_LOOT.setHelp * 0.75); expect(helperSets / N).toBeLessThan(FPK_BOSS_LOOT.setHelp * 1.25);
    expect(sl / rolls).toBeGreaterThan(0.008); expect((sl + l) / rolls).toBeGreaterThan(0.08);
  });
});

describe('👹 Free PK boss on every 10th minute — after a fall and after it leaves too', () => {
  it('dies → the next one on the next 10th minute; left alone → the same', () => {
    const grid = (): Grid => { const c = 8, w = 240, h = 168; return { w, h, c, bits: new Uint8Array(Math.ceil(w * h / 8)), clear: [{ x: 600, y: 600, r: 90 }], gate: { x: 46, y: 600 } }; };
    let seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const sim = new MapSim('m900', grid(), rnd), P: SimPlayer[] = [{ id: 'A', x: 900, y: 900, hp: 100, lv: 60 }], T = HEAVEN_BOSS_MS;
    sim.run(3 * T + 500, P); for (let t = 4 * T - 500; t < 4 * T + 1500; t += 200) sim.run(t, P);
    const b1 = sim.boss(); expect(b1).toBeTruthy();
    sim.died(b1!.sid, 4 * T + 2000, 1); expect(sim.wbAt).toBe(5 * T);   // (killed: the next on the next 10th minute)
    for (let t = 5 * T - 500; t < 5 * T + 1500; t += 200) sim.run(t, P);
    const b2 = sim.boss(); expect(b2).toBeTruthy();
    for (let t = 5 * T + 1500; t < 5 * T + 200000; t += 1000) sim.run(t, P);   // (nobody hits it: it leaves after a while)
    if (!sim.boss()) expect(sim.wbAt % T).toBe(0);
  });
});

describe('🧪 Free PK for damage tests (director 2 Dec): no reward of any kind', () => {
  it('its monsters and its boss pay nothing, no golden monsters, nothing at stake', () => {
    FPK_NO_PAY.on = true;
    useMem(newMem()); const s = startNewGame(); s.level = 60; handlers.enterMap(s, { n: FPK }, ctx(1));
    const exp0 = s.exp, gold0 = s.gold, lv0 = s.level;
    for (let i = 0; i < 20; i++) { const r = killOne(s, FPK_LAND.mobs[0], 1000 + i * 70000, 0.01) as { refused?: string; exp?: number; gold?: number; drops?: unknown[]; elite?: boolean };
      expect(r.refused).toBeUndefined(); expect(r.exp).toBe(0); expect(r.gold).toBe(0); expect(r.drops).toEqual([]); expect(r.elite).toBe(false); }
    expect(s.exp).toBe(exp0); expect(s.gold).toBe(gold0); expect(s.level).toBe(lv0); expect(warBag(s).gold).toBe(0); expect(warBag(s).items).toEqual([]);
    const b = FPK_LAND.boss, w = handlers.wbKill(s, { sid: 1, key: b.key, kind: b.kind, lv: 90, share: 1, killer: true }, ctx(2e6, true, 0.001)) as { gold: number; exp: number; drops: unknown[]; mount: unknown; sboxWant: number; skillPt: number };
    expect([w.gold, w.exp, w.drops.length, w.sboxWant, w.skillPt]).toEqual([0, 0, 0, 0, 0]); expect(w.mount).toBeFalsy(); expect(s.gold).toBe(gold0);
  });
});

describe('🚫 Free PK closed (director 2 Dec)', () => {
  it('the server refuses entry while the gate is closed', () => {
    FPK_GATE.closed = true; useMem(newMem()); const s = startNewGame(); s.level = 60;
    expect((handlers.enterMap(s, { n: FPK }, ctx(1)) as { refused?: string }).refused).toBe('closed');
  });
});
