import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { offStart as offArm, offSettle, offAway, offBack, offCancel, OFF_LV, OFF_HOURS, OFF_MIN_AWAY } from '../src/systems/offFarm';
/** switch on and leave at once (the trip counts from `now`) */
const offStart = (s: Parameters<typeof offArm>[0], n: number, now: number, tonic = true) => { const r = offArm(s, n, now, tonic); offAway(s, now); return r; };

let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const hero = (lv = 30) => { const s = newGameState(); s.level = lv; s.res.food = 100000; return s; };

describe('🌙 offline farming (server rules)', () => {
  it('needs the level, one trip at a time', () => {
    expect(offStart(hero(OFF_LV - 1), 1, 0)).toEqual({ refused: 'level' });
    const s = hero(); expect(offStart(s, 1, 0)).toMatchObject({ ok: true }); expect(offStart(s, 1, 0)).toEqual({ refused: 'on' });
  });
  it('pays by time (capped at the free hours), ends the trip, and never pays twice', () => {
    const s = hero(), now = 1e12; offStart(s, 2, now);
    const r = offSettle(s, now + 20 * 3600000, rnd)!; expect(r.mins).toBe(OFF_HOURS.free * 60); expect(r.kills).toBeGreaterThan(0); expect(r.exp).toBeGreaterThan(0);
    expect(offSettle(s, now + 21 * 3600000, rnd)).toBeNull();
  });
  it('(9 Dec) full rate: free 4 hours, VIP a whole day counted; a huge overflow of plain gear is broken down, never sold', () => {
    const now = 1e12, f = hero(60); offStart(f, 20, now); const a = offSettle(f, now + 24 * 3600000, rnd)!;
    expect(a.mins).toBe(4 * 60); expect(a.kills).toBe(4 * 60 * 15);
    const v = hero(60) as ReturnType<typeof hero> & { vipUntil?: number }; v.vipUntil = now + 3 * 864e5; offStart(v, 20, now);
    const b = offSettle(v, now + 24 * 3600000, rnd)!; expect(b.mins).toBe(24 * 60); expect(b.kills).toBe(24 * 60 * 15);
    const letters = (v as unknown as { mail?: { loot?: { id: string }[] }[] }).mail ?? [];
    expect(letters.reduce((n, m) => n + (m.loot?.length ?? 0), 0)).toBeLessThan(400);
  });
  it('a map the hero may not enter becomes the highest open one', () => {
    const s = hero(15); const r = offStart(s, 50, 0) as { n: number }; expect(r.n).toBeLessThan(50); expect(r.n).toBeGreaterThan(0);
  });
});

import { energy, TONIC_DAY } from '../src/systems/economy';
import { addItem } from '../src/systems/inventory';
describe('🌙 offline farming: VIP food, tiredness, stamina tonics (director 23 Nov)', () => {
  it('VIP: food that runs short is bought with gold; others go hungry', () => {
    const now = 1e12, v = hero(40) as ReturnType<typeof hero> & { vipUntil?: number }; v.vipUntil = now + 864e5; v.res.food = 0; v.gold = 1e6;
    offStart(v, 30, now); const r = offSettle(v, now + 6 * 3600000, rnd)!;
    expect(r.bought).toBeGreaterThan(0); expect(r.hungry).toBe(false); expect(v.gold).toBeLessThan(1e6 + r.gold + r.soldGold);
    const f = hero(40); f.res.food = 0; f.gold = 1e6; offStart(f, 30, now); const q = offSettle(f, now + 6 * 3600000, rnd)!;
    expect(q.bought).toBe(0); expect(q.hungry).toBe(true);
  });
  it('a long trip tires the hero; tonics in the bag are drunk (daily limit) when allowed', () => {
    const now = 1e12, a = hero(90) as ReturnType<typeof hero> & { vipUntil?: number }; a.vipUntil = now + 864e5; energy(a, now).gather = 1100; energy(a, now).hunt = 480; addItem(a, 'tonic_stamina', 5);
    offStart(a, 40, now, true); const r = offSettle(a, now + 8 * 3600000, rnd)!;
    expect(r.tonics).toBeGreaterThan(0); expect(r.tonics).toBeLessThanOrEqual(TONIC_DAY);
    const b = hero(90) as ReturnType<typeof hero> & { vipUntil?: number }; b.vipUntil = now + 864e5; energy(b, now).gather = 1100; energy(b, now).hunt = 480; addItem(b, 'tonic_stamina', 5);
    offStart(b, 40, now, false); const q = offSettle(b, now + 8 * 3600000, rnd)!;
    expect(q.tonics).toBe(0); expect(q.tired).toBe(true); expect(q.wood + q.stone).toBeLessThan(r.wood + r.stone);
  });
});

describe('🌙 starts when the player leaves, stops when back (director 24 Nov)', () => {
  it('switched on: nothing counts while playing; away → counting on the highest map; back → stopped, paid up to then', () => {
    const s = hero(40), now = 1e12;
    expect(offArm(s, 0, now)).toMatchObject({ ok: true });
    expect(offSettle(s, now + 3600000, rnd)).toBeNull();   // (still in the game: nothing to pay)
    expect(offAway(s, now + 3600000)).toBe(true);
    expect(offBack(s, now + 3 * 3600000)).toBe(true);
    const r = offSettle(s, now + 5 * 3600000, rnd)!; expect(r.mins).toBe(120); expect(r.n).toBe(offMapSafe(hero(40), 0));   // (2 h away — not the hours after coming back)
  });
  it('a blip (away under a minute) is not a trip: it waits for the next time', () => {
    const s = hero(40), now = 1e12; offArm(s, 1, now); offAway(s, now); offBack(s, now + OFF_MIN_AWAY - 1000);
    expect(offSettle(s, now + 3600000, rnd)).toBeNull();
    offAway(s, now + 7200000); offBack(s, now + 7200000 + 30 * 60000);
    expect(offSettle(s, now + 9e6, rnd)!.mins).toBe(30);
  });
  it('switching off works only while it waits', () => {
    const s = hero(40); offArm(s, 1, 0); expect(offCancel(s)).toEqual({ ok: true }); expect(offCancel(s)).toEqual({ refused: 'off' });
    offArm(s, 1, 1e12); offAway(s, 1e12); expect(offCancel(s)).toEqual({ refused: 'running' });
  });
});

import { offMapSafe, offSafe } from '../src/systems/offFarm';
import { invSize } from '../src/core/state';
import { itemDef } from '../src/data/items';
import { mailOf, claimMail } from '../src/systems/mail';
describe('🌙 the map: picked or the highest; lowered when the hero cannot hold it; gear shown even when sold (director 24 Nov)', () => {
  it('a picked map is used; 0 = the highest open; a weak hero is moved down', () => {
    const now = 1e12, a = hero(40); offArm(a, 5, now); offAway(a, now); expect((a as { off?: { n?: number } }).off!.n).toBe(5);
    const b = hero(40); offArm(b, 0, now); offAway(b, now);
    const top = offMapSafe(b, 0); expect((b as { off?: { n?: number } }).off!.n).toBe(top);
    expect(offSafe(hero(40), offMapSafe(hero(40), 0))).toBe(true);
    const r = offSettle(b, now + 3600000, rnd)!; expect(r.n).toBe(top);
    if (top < 20) expect(r.want).toBeGreaterThan(top);   // (a hero with no gear cannot hold the highest map open at Lv40)
  });
  it('a full bag: gear first into the free slots, the rest NOT sold — into a letter, claimed bit by bit as the bag has room', () => {
    const now = 1e12, s = hero(60); while (s.inventory.length < invSize(s) - 1) s.inventory.push({ uid: 9000 + s.inventory.length, id: 'scroll_return', qty: 1, upg: 0 } as never);
    offStart(s, 5, now); const r = offSettle(s, now + 8 * 3600000, rnd)!;
    expect(r.sold).toBe(0); expect(r.mailItems!.length).toBeGreaterThan(0);
    const box = mailOf(s), m = box[0]; expect(m.loot!.length).toBeGreaterThan(0);
    const total = m.loot!.reduce((a, i) => a + i.qty, 0), gear = m.loot!.filter(i => !itemDef(i.id).stack);
    expect(gear.length).toBeGreaterThan(0); expect(gear.every(i => typeof i.rar === 'number')).toBe(true);   // (gear keeps its rolls)
    expect(claimMail(s, m.id)).toBe('bag');   // (still full)
    s.inventory.splice(0, 3);   // (three slots free)
    const c1 = claimMail(s, m.id) as { got: string; left?: number }; expect(c1.left).toBeGreaterThan(0); expect(m.claimed).toBeUndefined();
    let tries = 0; while (!m.claimed && tries++ < 100) { s.inventory.splice(0, 999); const c = claimMail(s, m.id) as { left?: number }; expect(typeof c).toBe('object'); if (c.left) expect(c.left).toBeGreaterThan(0); }   // (empty the bag, claim again — until it is all out)
    expect(m.claimed).toBeTruthy(); expect(m.loot!.length).toBe(0);
    expect(total).toBeGreaterThan(3);
  });
  it('👑 VIP auto-dismantle holds on the trip: ticked gear rarities come back as mana shards, others and non-VIP keep the gear', () => {
    const now = 1e12, gearOf = (s: ReturnType<typeof hero>, r: number) => s.inventory.filter(i => (i as { rar?: number; set?: string }).rar === r && !(i as { set?: string }).set).length;
    const v = hero(40) as ReturnType<typeof hero> & { vipUntil?: number; lootOpt?: unknown }; v.vipUntil = now + 864e5; v.lootOpt = { keep: [], dis: [0, 1], disSet: false };
    offStart(v, 30, now); const r = offSettle(v, now + 6 * 3600000, rnd)!;
    expect(r.dis).toBeGreaterThan(0); expect(gearOf(v, 0) + gearOf(v, 1)).toBe(0);   // (set pieces stay: disSet is off)
    expect(r.items.find(i => i.id === 'mana_shard')?.qty).toBeGreaterThan(0);
    const f = hero(40) as ReturnType<typeof hero> & { lootOpt?: unknown }; f.lootOpt = { keep: [], dis: [0, 1], disSet: false };   // (not VIP: the setting does nothing)
    offStart(f, 30, now); const q = offSettle(f, now + 6 * 3600000, rnd)!;
    expect(q.dis).toBeUndefined(); expect(gearOf(f, 0) + gearOf(f, 1)).toBeGreaterThan(0);
  });
  it('👑 the pick-up setting holds on the trip too: unticked rarities are left behind (set pieces with them unless dismantled)', () => {
    const now = 1e12, v = hero(40) as ReturnType<typeof hero> & { vipUntil?: number; lootOpt?: unknown }; v.vipUntil = now + 864e5; v.lootOpt = { keep: [3], dis: [0, 1, 2], disSet: false };
    offStart(v, 30, now); const r = offSettle(v, now + 6 * 3600000, rnd)!;
    expect(v.inventory.filter(i => ((i as { rar?: number }).rar ?? 9) <= 2).length).toBe(0);
    expect((r.dis ?? 0) + (r.left ?? 0)).toBeGreaterThan(0);
  });
});
