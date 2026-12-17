// 🌑 the divine content through the real server rules: entry, the room's monsters and boss, kill pay against the damage
// budget × divine power, feathers / hearts, the forge, the sky dungeon's runs and clear
import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { MapSim, type Grid, type SimPlayer } from '../src/server/mapSim';
import { DIV_LANDS, SKY, skyLand, SKY_CUR } from '../src/world/stages';
import { divBoss, divMob, DIV_BOSS_EVERY, SKY_NEED, SKY_RUNS, SKY_MIN_MS, AWAKE_COST, GOD_DROP, GOD_OFF, pullGod, pullGodPay, godRefund, GOD_PULL_BASE, dvToSlots, awakeSpent, CROWN_TITLE, divinePower } from '../src/systems/divine';
import { slotStage } from '../src/systems/dvSlots';
import { grantComp } from '../src/systems/compGift';
import { vipLeftMs } from '../src/systems/premium';
import { addItem, countItem } from '../src/systems/inventory';
import { ITEMS } from '../src/data/items';
import { titlesOf } from '../src/data/achievements';

let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const grid = (): Grid => { const c = 8, w = 384, h = 256; return { w, h, c, bits: new Uint8Array(Math.ceil(w * h / 8)), clear: [{ x: 600, y: 600, r: 90 }], gate: { x: 46, y: 1000 } }; };
const ctx = (t: number, r = () => 0.5) => ({ now: t, rnd: r });
const hero = (lv = 100, stars = 0) => { const s = startNewGame(); s.level = lv; s.cls = 'mage'; s.tier = 4; s.useTier = 4; (s as unknown as { para: unknown }).para = { lv: stars, exp: 0, pts: { atk: 0, hp: 0, def: 0, crit: 0 } }; s.gold = 5_000_000; return s; };

describe('🌑 divine maps on the server', () => {
  it('every level may enter; its own monsters only; pays EXP ×4 and sometimes a feather', () => {
    useMem(newMem()); const s = hero(40);
    expect(handlers.enterMap(s, { n: 510 }, ctx(1))).toEqual({ ok: true });
    s.level = 100; expect(handlers.enterMap(s, { n: 510 }, ctx(1))).toEqual({ ok: true });
    const L = DIV_LANDS[0], m = L.mobs[0], wrong = DIV_LANDS[1].mobs[0];
    const a = handlers.spawn(s, { key: wrong.key, boss: false }, ctx(2)) as { sid: number };
    expect((handlers.kill(s, { sid: a.sid, kind: wrong.kind, key: wrong.key, name: '', size: 48, boss: false, share: 1, n: 510 }, ctx(9000)) as { refused?: string }).refused).toBe('kind');
    let feathers = 0, exp = 0;
    for (let i = 0; i < 40; i++) {
      const sp = handlers.spawn(s, { key: m.key, boss: false }, ctx(10000 + i * 20000)) as { sid: number };
      const r = handlers.kill(s, { sid: sp.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: 510 }, ctx(20000 + i * 20000, rnd)) as { refused?: string; exp?: number; drops?: { id: string }[] };
      expect(r.refused).toBeUndefined(); exp += r.exp ?? 0; feathers += (r.drops ?? []).filter(d => d.id === 'mat_feather').length;
    }
    expect(exp).toBeGreaterThan(0); void feathers;
    const sp = handlers.spawn(s, { key: m.key, boss: false }, ctx(900000)) as { sid: number };
    const r = handlers.kill(s, { sid: sp.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: 510 }, ctx(920000, () => 0.01)) as { drops: { id: string }[] };
    expect(r.drops.some(d => d.id === 'mat_feather')).toBe(true);   // (a roll under 4%: a feather)
  });
  it('the damage budget follows divine power: far below the map, a kill is refused for too little damage', () => {
    useMem(newMem()); const s = hero(100, 0); s.useTier = 0;   // (no god form, no stars: only the level's 50 on a 200 map)
    expect(divinePower(s)).toBe(50);
    handlers.enterMap(s, { n: 530 }, ctx(1)); const m = DIV_LANDS[2].mobs[0];
    const sp = handlers.spawn(s, { key: m.key, boss: false }, ctx(2)) as { sid: number };
    expect((handlers.kill(s, { sid: sp.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: 530 }, ctx(3000)) as { refused?: string }).refused).toBe('dps');
  });
  it('the boss pays by the share of the damage (never by the last hit): heart, feathers; never paid by a game', () => {
    useMem(newMem()); const s = hero(100, 100); handlers.enterMap(s, { n: 520 }, ctx(1));
    const B = DIV_LANDS[1].boss!;
    const r = handlers.wbKill(s, { sid: 5, key: B.key, kind: B.kind, lv: 125, share: 0.7, killer: false }, ctx(60000)) as { refused?: string; drops: { id: string; qty: number }[] };
    expect(r.refused).toBeUndefined();
    expect(r.drops.some(d => d.id === 'mat_godheart')).toBe(true); expect(r.drops.find(d => d.id === 'mat_feather')?.qty).toBe(9);
    const s2 = hero(100, 100); useMem(newMem()); handlers.enterMap(s2, { n: 520 }, ctx(1));
    const r2 = handlers.wbKill(s2, { sid: 6, key: B.key, kind: B.kind, lv: 125, share: 0.01, killer: true }, ctx(60000, () => 0)) as { drops: { id: string }[] };
    expect(r2.drops.some(d => d.id === 'mat_godheart')).toBe(false);   // (a tiny share: nothing, even with the last hit)
  });
  it('the room: divine monsters at fixed HP, the boss every 15 minutes with HP fixed at spawn, shield at 50%, rage at 25%, blast if unbroken', () => {
    const sim = new MapSim('m510', grid(), rnd); sim.regular = true;
    const p: SimPlayer[] = [{ id: 'A', x: 900, y: 900, hp: 100, lv: 100 }, { id: 'B', x: 950, y: 900, hp: 100, lv: 100 }];
    const t0 = 3 * DIV_BOSS_EVERY + 500; sim.run(t0, p); expect(sim.wbAt).toBe(4 * DIV_BOSS_EVERY);
    for (let t = t0; t < t0 + 20000; t += 200) sim.run(t, p);
    const mons = [...sim.mons.values()].filter(m => !m.wb);
    expect(mons.length).toBeGreaterThan(5);
    for (const m of mons) expect(m.max).toBe(divMob(510, m.elite)!.hp);
    for (let t = 4 * DIV_BOSS_EVERY - 500; t < 4 * DIV_BOSS_EVERY + 1000; t += 200) sim.run(t, p);
    const b = sim.boss()!; expect(b.mob.key).toBe(DIV_LANDS[0].boss!.key); expect(b.max).toBe(divBoss(510, 2)!.hp);
    const now = 4 * DIV_BOSS_EVERY + 2000;
    const h1 = sim.divHit(b, Math.ceil(b.max * 0.55), now); expect(h1.phase).toBe('shield'); expect(b.hp).toBe(b.max * 0.5); expect(b.sh).toBe(Math.round(b.max * 0.1));
    const h2 = sim.divHit(b, 100, now + 10); expect(h2.hp).toBe(0); expect(b.hp).toBe(b.max * 0.5);   // (the shield takes it)
    const ev = sim.run(now + 16000, p); expect(ev.wb.some(e => e.k === 'blast')).toBe(true); expect(ev.atk.filter(a => a.k === 'blast').length).toBe(2);
    const h3 = sim.divHit(b, Math.ceil(b.max * 0.3), now + 17000); expect(h3.phase).toBe('rage'); expect(b.rage).toBe(true);
    expect(b.max).toBe(divBoss(510, 2)!.hp);   // (never grows mid-fight)
  });
});

describe('💾 the boss across a server restart (Tom / ผัดไข่เค็ม 4 Dec: its HP jumped back to full on an update)', () => {
  it('a new room puts the kept boss back with the HP it had, once, and only before it leaves', () => {
    const sim = new MapSim('m510', grid(), rnd); sim.regular = true;
    const p: SimPlayer[] = [{ id: 'A', x: 900, y: 900, hp: 100, lv: 100 }];
    for (let t = 4 * DIV_BOSS_EVERY - 500; t < 4 * DIV_BOSS_EVERY + 1000; t += 200) sim.run(t, p);
    const b = sim.boss()!; sim.divHit(b, Math.ceil(b.max * 0.4), 4 * DIV_BOSS_EVERY + 1200);
    const snap = sim.bossSnap()!; expect(snap.hp).toBe(b.hp); expect(snap.hp).toBeLessThan(snap.max);
    const fresh = new MapSim('m510', grid(), rnd); fresh.regular = true;   // (the update restarted the room)
    expect(fresh.bossRestore(snap, 4 * DIV_BOSS_EVERY + 5000)).toBe(true);
    const back = fresh.boss()!; expect(back.hp).toBe(snap.hp); expect(back.max).toBe(snap.max); expect(!!back.shDone).toBe(!!b.shDone);
    expect(fresh.bossRestore(snap, 4 * DIV_BOSS_EVERY + 5000)).toBe(false);   // (never two)
    const late = new MapSim('m510', grid(), rnd); expect(late.bossRestore(snap, snap.until + 1)).toBe(false);   // (it would have left)
    const other = new MapSim('m520', grid(), rnd); expect(other.bossRestore(snap, 4 * DIV_BOSS_EVERY + 5000)).toBe(false);   // (another map's boss)
  });
});

describe('⚜ the divine forge (server)', () => {
  it('GOD Set: no forge any more; its pieces are its own items, SL tier, far above SL, tradeable (director 4 Dec)', () => {
    useMem(newMem()); const s = hero(100);
    expect((handlers.forge(s, { what: 'set', slot: 'armor' }, ctx(1)) as { refused?: string }).refused).toBe('what');
    expect(ITEMS.god_staff.matk!).toBe(Math.round(ITEMS.abyss_staff.matk! * 1.5));
    expect(ITEMS.god_armor.def!).toBeGreaterThan(ITEMS.celestial_plate.def! * 1.4);
    for (const id of ['god_sword', 'god_staff', 'god_bow', 'god_hammer', 'god_armor', 'god_helm', 'god_boots', 'god_amulet']) { expect(ITEMS[id].rarity).toBe(5); expect(ITEMS[id].bound).toBeFalsy(); }
    expect(GOD_DROP.mob).toBeLessThan(GOD_DROP.elite); expect(GOD_DROP.elite).toBeLessThan(GOD_DROP.boss);
  });
  it('GOD pulled back (director 4 Dec): drops off; every piece leaves bag, worn slot, other characters, house chest, letters', () => {
    expect(GOD_OFF).toBe(true);
    const s = hero(100) as unknown as Record<string, any>;
    s.inventory.push({ uid: 9001, id: 'god_armor', qty: 1, upg: 6, rar: 5 }, { uid: 9002, id: 'ore_iron', qty: 3, upg: 0 });
    s.equip.armor = 9001;
    s.alts = { 2: { inventory: [{ uid: 1, id: 'god_amulet', qty: 1, upg: 7 }], equip: { accessory: 1, weapon: null } } };
    s.home = { rest: 0, sleptAt: 0, stash: [{ uid: 5, id: 'god_bow', qty: 1 }], trophies: [] };
    s.mail = [{ id: 1, gift: { items: [{ id: 'god_helm', qty: 1 }, { id: 'ore_iron', qty: 1 }] } }];
    const gone = pullGod(s as never);
    expect(gone.sort()).toEqual(['god_amulet+7', 'god_armor+6', 'god_bow+0', 'god_helm+0']);
    expect(s.equip.armor).toBeNull(); expect(s.alts[2].equip.accessory).toBeNull();
    expect(s.inventory.some((i: { id: string }) => i.id === 'ore_iron')).toBe(true);
    expect(s.mail[0].gift.items).toEqual([{ id: 'ore_iron', qty: 1 }]);
    expect(pullGod(s as never)).toEqual([]);
  });
  it('awaken a character slot at Lv100+, 5 stages, burns L/SL of that slot; the crown title once', () => {
    useMem(newMem()); const s = hero(99); s.gold = 20_000_000;
    const sl = Object.values(ITEMS).find(d => d.type === 'armor' && d.rarity === 5 && !d.god)!;
    addItem(s, sl.id, 1, 12); addItem(s, 'mat_feather', 300); addItem(s, 'mat_skylight', 35); addItem(s, 'mat_godheart', 3);
    const a = s.inventory.find(i => i.id === sl.id)!; s.equip.armor = a.uid;
    const slot = (k: string, t: number) => handlers.forge(s, { what: 'slot', slot: k }, ctx(t)) as { ok?: boolean; refused?: string };
    expect(slot('armor', 1).refused).toBe('level');
    s.level = 100; expect(slot('cape', 2000).refused).toBe('slot');
    let t = 4000; const g0 = s.gold;
    expect(slot('armor', t += 2000).refused).toBe('fodder');   // (the worn piece is never burnt)
    for (let i = 0; i < 9; i++) addItem(s, sl.id, 1, i % 3); addItem(s, sl.id, 1, 0, { set: 'soul' });   // (9 to burn; the set piece is never burnt)
    const n0 = s.inventory.filter(i => i.id === sl.id).length;
    for (let i = 1; i <= 5; i++) { s.res.stone = AWAKE_COST[i - 1].stone; expect(slot('armor', t += 2000).ok).toBe(true); expect(slotStage(s, 'armor')).toBe(i); }
    expect(slot('armor', t += 2000).refused).toBe('max'); expect(a.dv).toBeUndefined();
    expect(g0 - s.gold).toBe(AWAKE_COST.reduce((x, c) => x + c.gold, 0)); expect(n0 - s.inventory.filter(i => i.id === sl.id).length).toBe(9);
    expect(s.inventory.some(i => i.set === 'soul')).toBe(true); expect(countItem(s, 'mat_feather')).toBe(0); expect(countItem(s, 'mat_godheart')).toBe(0);
    expect(divinePower(s)).toBe(50 + 50 + 10 + 30 + 4);   // (level 50 + god form 50 + SL piece 10 + 5 stages ×6 + 2·2 for +12)
    s.equip.armor = null as never; expect(divinePower(s)).toBe(130);   // (option A: nothing worn there, the slot still gives 5 × 6)
    s.equip.armor = a.uid;
    expect((handlers.forge(s, { what: 'crown' }, ctx(t += 2000)) as { refused?: string }).refused).toBe('mats');
    addItem(s, 'mat_crown', 10); expect((handlers.forge(s, { what: 'crown' }, ctx(t += 2000)) as { ok?: boolean }).ok).toBe(true);
    expect(titlesOf(s)).toContain(CROWN_TITLE); expect((handlers.forge(s, { what: 'crown' }, ctx(t += 2000)) as { refused?: string }).refused).toBe('owned');
  });
});

describe('⚜ 4 Dec: GOD pulled back, awakenings move to the slots, the gift', () => {
  it('GOD pieces are taken back for gold: 1M + what the upgrades cost on average', () => {
    const s = hero(100) as unknown as Record<string, any>; s.mail = [];
    s.inventory.push({ uid: 9001, id: 'god_armor', qty: 1, upg: 6, rar: 5 }, { uid: 9003, id: 'god_helm', qty: 1, upg: 0, rar: 5 }); s.equip.armor = 9001;
    const g = pullGodPay(s as never, 1000);
    expect(g.gone.length).toBe(2); expect(g.gold).toBe(godRefund('god_armor', 6) + GOD_PULL_BASE);
    expect(godRefund('god_armor', 6)).toBeGreaterThan(GOD_PULL_BASE); expect(s.mail.length).toBe(1);
    expect(pullGodPay(s as never, 2000).gold).toBe(0); expect(s.mail.length).toBe(1);
  });
  it('old item awakenings: all reset to 0 and paid back (every character + the chest); the slots start at 0', () => {
    const s = hero(100) as unknown as Record<string, any>; s.mail = [];
    const sl = (t: string) => Object.values(ITEMS).find(d => d.type === t && d.rarity === 5 && !d.god)!.id;
    s.inventory.push({ uid: 1, id: sl('armor'), qty: 1, upg: 0, dv: 3 }, { uid: 2, id: sl('armor'), qty: 1, upg: 0, dv: 2 }, { uid: 3, id: sl('weapon'), qty: 1, upg: 0, dv: 1 });
    s.alts = { 2: { inventory: [{ uid: 1, id: sl('boots'), qty: 1, upg: 0, dv: 4 }], equip: {} } };
    s.home = { rest: 0, sleptAt: 0, stash: [{ uid: 7, id: sl('helmet'), qty: 1, upg: 0, dv: 1 }], trophies: [] };
    const n = dvToSlots(s as never, 1000);
    expect(slotStage(s as never, 'armor')).toBe(0); expect(slotStage(s as never, 'weapon')).toBe(0); expect(s.alts[2].dvs).toBeUndefined();
    expect(n).toBe(3 + 2 + 1 + 4 + 1);
    expect(JSON.stringify(s)).not.toContain('"dv":');
    const gold = s.mail.reduce((x: number, m: any) => x + (m.gold ?? 0), 0);
    expect(gold).toBe([3, 2, 1, 4, 1].reduce((x, d) => x + awakeSpent(d).gold, 0)); expect(s.mail.length).toBe(2);   // (12.5M: a letter holds 10M at most)
    expect(s.mail.every((m: any) => (m.gold ?? 0) <= 10_000_000)).toBe(true);
    expect(dvToSlots(s as never, 2000)).toBe(0);
  });
  it('the gift: VIP +1 day for every account (adds onto what is left), free ticket / line change from Lv10, once', () => {
    const s = hero(100) as unknown as Record<string, any>; s.mail = []; s.vipUntil = 1000 + 3 * 86400000; s.vipTier = 2;
    expect(grantComp(s as never, 1000)).toBe(true); expect(vipLeftMs(s as never, 1000)).toBe(4 * 86400000); expect(s.vipTier).toBe(2);
    expect(s.freeCt).toBe(1); expect(s.freeCv).toBe(1);
    expect(grantComp(s as never, 2000)).toBe(false); expect(s.freeCt).toBe(1);
    const low = hero(3) as unknown as Record<string, any>; low.mail = [];
    expect(grantComp(low as never, 1000)).toBe(true); expect(vipLeftMs(low as never, 1000)).toBe(86400000); expect(low.freeCt).toBeUndefined();
  });
});

describe('☁ the sky dungeon (server)', () => {
  const run = (s: ReturnType<typeof hero>, t: number, at: number, kills = SKY_NEED, ms = 90000) => {
    expect(handlers.enterMap(s, { n: SKY, t } as never, ctx(at))).toMatchObject({ ok: true, t });
    const L = skyLand(t); SKY_CUR.t = t;
    for (let i = 0; i < kills; i++) {
      const boss = i === SKY_NEED - 1, m = boss ? L.boss! : L.mobs[i % L.mobs.length];
      const sp = handlers.spawn(s, { key: m.key, boss }, ctx(at + 10 + i)) as { sid: number };
      handlers.kill(s, { sid: sp.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss, share: 1, n: SKY }, { ...ctx(at + 20 + i * Math.floor(ms / kills)), admin: true });
    }
    return handlers.skyClear(s, {}, ctx(at + ms, rnd)) as { refused?: string; ok?: boolean; loot: Record<string, number>; gold: number; left: number };
  };
  it('tiers open by stars, 3 runs a day, a clear needs the waves + boss in a fair time', () => {
    useMem(newMem()); const s = hero(100, 35);
    expect(handlers.enterMap(s, { n: SKY, t: 5 } as never, ctx(1))).toEqual({ refused: 'tier' });   // (35 stars → tier 4 max)
    const r = run(s, 4, 1000); expect(r.ok).toBe(true); expect(r.loot.mat_skylight).toBe(4); expect(r.left).toBe(SKY_RUNS - 1);
    const fast = run(s, 4, 200000, SKY_NEED, SKY_MIN_MS - 5000); expect(fast.refused).toBe('fast');
    expect(handlers.enterMap(s, { n: SKY, t: 1 } as never, ctx(400000))).toMatchObject({ ok: true });
    handlers.enterMap(s, { n: 0 }, ctx(450000));   // (went home: the same tier again is a new run)
    expect(handlers.enterMap(s, { n: SKY, t: 1 } as never, ctx(500000))).toEqual({ refused: 'runs' });
  });
  // 🛜 director 10 Dec: the game sends the result again until the net is back — a late claim still pays (the last kill's time), once
  it('🛜 a clear sent 8 minutes late (net down) pays once; the lost answer is given again', () => {
    useMem(newMem()); const s = hero(100, 200);
    expect(handlers.enterMap(s, { n: SKY, t: 4 } as never, ctx(1000))).toMatchObject({ ok: true }); const L = skyLand(4); SKY_CUR.t = 4;
    for (let i = 0; i < SKY_NEED; i++) { const boss = i === SKY_NEED - 1, m = boss ? L.boss! : L.mobs[i % L.mobs.length], sp = handlers.spawn(s, { key: m.key, boss }, ctx(1010 + i)) as { sid: number };
      handlers.kill(s, { sid: sp.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss, share: 1, n: SKY }, { ...ctx(1020 + i * 2000), admin: true }); }
    const r = handlers.skyClear(s, {}, ctx(1000 + 120000 + 8 * 60000, rnd)) as { ok?: boolean; loot: Record<string, number> }; expect(r.ok).toBe(true); expect(r.loot.mat_skylight).toBe(4);
    const ag = handlers.skyClear(s, {}, ctx(1000 + 14 * 60000, rnd)); expect((ag as { again?: boolean }).again).toBe(true);
    // (server memory lost too: the run on the character pays within the grace)
    expect(handlers.enterMap(s, { n: SKY, t: 1 } as never, ctx(2_000_000))).toMatchObject({ ok: true }); useMem(newMem());
    expect((handlers.skyClear(s, {}, ctx(2_000_000 + 9 * 60000, rnd)) as { ok?: boolean }).ok).toBe(true);
  });
  it('a clear without its boss / its kills is refused; another map in between ends the run', () => {
    useMem(newMem()); const s = hero(100, 200);
    expect(run(s, 1, 1000, SKY_NEED - 1).refused).toBe('boss');
    handlers.enterMap(s, { n: SKY, t: 2 } as never, ctx(300000)); handlers.enterMap(s, { n: 510 }, ctx(301000));
    expect((handlers.skyClear(s, {}, ctx(400000)) as { refused?: string }).refused).toBe('map');
  });
  it('🐞 Tom 4 Dec: a reconnect mid-run goes on (no 2nd run, kills kept); lost server memory still pays the run', () => {
    useMem(newMem()); const s = hero(100, 200), L = skyLand(1); SKY_CUR.t = 1;
    expect(handlers.enterMap(s, { n: SKY, t: 1 } as never, ctx(1000))).toMatchObject({ ok: true, left: SKY_RUNS - 1 });
    for (let i = 0; i < 10; i++) { const m = L.mobs[i % L.mobs.length], sp = handlers.spawn(s, { key: m.key, boss: false }, ctx(1010 + i)) as { sid: number }; handlers.kill(s, { sid: sp.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: SKY }, { ...ctx(2000 + i * 3000), admin: true }); }
    expect(handlers.enterMap(s, { n: SKY, t: 1 } as never, ctx(40000))).toMatchObject({ ok: true, left: SKY_RUNS - 1, again: true });   // (the reconnect)
    for (let i = 10; i < SKY_NEED; i++) { const boss = i === SKY_NEED - 1, m = boss ? L.boss! : L.mobs[i % L.mobs.length], sp = handlers.spawn(s, { key: m.key, boss }, ctx(40010 + i)) as { sid: number }; handlers.kill(s, { sid: sp.sid, kind: m.kind, key: m.key, name: m.name, size: m.size, boss, share: 1, n: SKY }, { ...ctx(41000 + i * 2000), admin: true }); }
    expect((handlers.skyClear(s, {}, ctx(90000, rnd)) as { ok?: boolean }).ok).toBe(true);
    // (the server restarted mid-run: a new memory, the run kept on the character)
    expect(handlers.enterMap(s, { n: SKY, t: 1 } as never, ctx(200000))).toMatchObject({ ok: true }); useMem(newMem());
    expect((handlers.skyClear(s, {}, ctx(200000 + SKY_MIN_MS - 1000, rnd)) as { refused?: string }).refused).toBe('fast');
    expect((handlers.skyClear(s, {}, ctx(290000, rnd)) as { ok?: boolean }).ok).toBe(true);
    expect((handlers.skyClear(s, {}, ctx(291000, rnd)) as { again?: boolean }).again).toBe(true);   // (paid once)
  });
});

import { pickPotion, potPlan } from '../src/systems/potions';
import { itemDef, SHOP_STOCK } from '../src/data/items';
describe('✦ divine potions (director 4 Dec)', () => {
  it('old potions (mixed too) + gold make one; never cheaper than the shop; first in the divine lands, last elsewhere', () => {
    useMem(newMem()); const s = hero(100); s.gold = 100_000;
    const P = itemDef('hp_potion_g').price, big = itemDef('hp_potion_l').price, small = itemDef('hp_potion').price;
    expect(handlers.potUpgrade(s, { id: 'hp_potion_g', src: 'hp_potion_l' })).toEqual({ refused: 'pots' });
    addItem(s, 'hp_potion_l', 7); addItem(s, 'mp_potion', 8);
    expect(handlers.potUpgrade(s, { id: 'hp_potion_g', src: 'hp_potion_l', n: 2 })).toMatchObject({ ok: true, n: 2 });
    expect(countItem(s, 'hp_potion_g')).toBe(2); expect(countItem(s, 'hp_potion_l')).toBe(1);
    expect(s.gold).toBe(100_000 - 2 * (P - 3 * big));   // (the gold = the shop price minus what the old potions cost)
    expect(handlers.potUpgrade(s, { id: 'mp_potion_g', src: 'mp_potion' })).toMatchObject({ ok: true });
    expect(handlers.potUpgrade(s, { id: 'hp_potion_g', src: 'mp_potion' })).toEqual({ refused: 'bad' });   // (an MP potion never makes an HP one)
    // (mixed: 1 big + 6 small = 8 + 18 units)
    s.inventory = s.inventory.filter(i => i.id !== 'hp_potion'); addItem(s, 'hp_potion', 6); expect(potPlan(s, 'hp_potion_g', 'hp_potion')).toEqual({ big: 1, small: 6, gold: P - big - 6 * small });
    expect(handlers.potUpgrade(s, { id: 'hp_potion_g', src: 'hp_potion' })).toMatchObject({ ok: true }); expect(countItem(s, 'hp_potion_l')).toBe(0); expect(countItem(s, 'hp_potion')).toBe(0);
    addItem(s, 'hp_potion_l', 3); s.gold = 0; expect(handlers.potUpgrade(s, { id: 'hp_potion_g', src: 'hp_potion_l' })).toEqual({ refused: 'gold' });
    addItem(s, 'hp_potion', 3);
    expect(pickPotion(s, 'hp')?.id).toBe('hp_potion_g');   // (the god form: divine first)
    s.useTier = 2; expect(pickPotion(s, 'hp')?.id).not.toBe('hp_potion_g');   // (any other form: never)
    s.inventory = s.inventory.filter(i => !/^hp_potion(_l)?$/.test(i.id)); expect(pickPotion(s, 'hp')).toBeNull();
  });
  it('buying old potions to upgrade is never cheaper than the shop (director)', () => {
    for (const [g, b, sm] of [['hp_potion_g', 'hp_potion_l', 'hp_potion'], ['mp_potion_g', 'mp_potion_l', 'mp_potion']]) {
      expect(SHOP_STOCK).toContain(g);
      for (const [nb, ns] of [[3, 0], [0, 8], [2, 3], [1, 6]]) {
        const s = hero(100); addItem(s, b, nb); addItem(s, sm, ns);
        const p = potPlan(s, g, nb ? b : sm)!; expect(p.gold + p.big * itemDef(b).price + p.small * itemDef(sm).price).toBeGreaterThanOrEqual(itemDef(g).price);
      }
    }
  });
});
