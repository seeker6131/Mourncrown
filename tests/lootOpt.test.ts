import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { lootOpt, lootState, setLootState, toggleDisSet, lootSkip, lootDis, disMatch } from '../src/systems/lootOpt';
import { disBag, disBagList, sellBag, sellBagList, sellPrice } from '../src/systems/inventory';
import { pickArgs } from '../src/systems/lootOpt';
import { ITEMS } from '../src/data/items';
import { isGear } from '../src/systems/loot';

const ctx = { now: 1_800_000_000_000, rnd: () => 0.5, admin: false };
const gearId = Object.values(ITEMS).find(d => isGear(d) && d.rarity === 0)!.id;
const legendId = Object.values(ITEMS).find(d => isGear(d) && d.rarity >= 4)?.id ?? gearId;
const vip = () => { const s = startNewGame() as ReturnType<typeof startNewGame> & { vipUntil?: number }; s.vipUntil = ctx.now + 86400000; return s; };
const drop = (id: string, rar: number, set?: string) => { const m = newMem(); useMem(m); m.drops.set(1, { id, qty: 1, gear: { rar, ...(set ? { set } : {}) }, until: ctx.now + 60000 } as never); return m; };

describe('👑 VIP loot settings: tick up to 3 rarities to pick up / to dismantle', () => {
  it('one choice per rarity (29 Nov): keep / dismantle / leave — no limits; SL always kept; Legend never left; old saves still read', () => {
    const s = vip();
    expect([0, 1, 2, 3, 4, 5].map(r => lootState(s, r))).toEqual(['keep', 'keep', 'keep', 'keep', 'keep', 'keep']);
    for (const r of [0, 1, 2, 3, 4]) expect(setLootState(s, r, 'dis')).toBe(true);
    expect(lootOpt(s).dis).toEqual([0, 1, 2, 3, 4]);   // (all five: the old limit of 4 is gone — player report 29 Nov)
    expect(setLootState(s, 5, 'dis')).toBe(false); expect(setLootState(s, 4, 'skip')).toBe(false);
    setLootState(s, 0, 'skip'); setLootState(s, 1, 'skip');
    expect([0, 1, 2, 3, 4].map(r => lootState(s, r))).toEqual(['skip', 'skip', 'dis', 'dis', 'dis']);
    // set pieces of a dismantle rarity: kept (picked up) while "set pieces too" is off, dismantled when on — never left behind
    expect(lootSkip(s, true, 2, ctx.now, true)).toBe(false); expect(lootSkip(s, true, 0, ctx.now, true)).toBe(true);
    toggleDisSet(s); expect(lootOpt(s).disSet).toBe(true); expect([0, 1, 2, 3, 4].map(r => lootState(s, r))).toEqual(['skip', 'skip', 'dis', 'dis', 'dis']);
    expect(lootSkip(s, true, 2, ctx.now, true)).toBe(false); expect(lootSkip(s, true, 1, ctx.now)).toBe(true);
    for (const r of [0, 1, 2, 3]) setLootState(s, r, 'keep'); expect(lootOpt(s).keep).toEqual([]);   // (all kept = pick up everything)
    (s as unknown as { lootOpt: unknown }).lootOpt = { keep: 2, dis: 1 }; expect(lootOpt(s)).toEqual({ keep: [2, 3], dis: [0, 1], sell: [], disSet: false });
  });
  it('dismantle the bag by the settings: only unequipped, not upgraded, matching gear (sets only when ticked; never SL)', () => {
    const s = vip(); s.inventory = [];
    const mk = (uid: number, rar: number, extra: object = {}) => s.inventory.push({ uid, id: gearId, qty: 1, upg: 0, rar, ...extra } as never);
    mk(901, 3); mk(902, 3, { upg: 2 }); mk(903, 3, { set: 'soul' }); mk(904, 1); mk(905, 3); s.equip.weapon = 905;
    setLootState(s, 3, 'dis');
    expect(disBagList(s, ctx.now).map(i => i.uid)).toEqual([901]);
    const r = disBag(s, ctx.now); expect(r.n).toBe(1); expect(r.shards).toBeGreaterThan(0);
    expect(s.inventory.some(i => i.uid === 901)).toBe(false); expect(s.inventory.some(i => i.uid === 905)).toBe(true);
    toggleDisSet(s); expect(disBagList(s, ctx.now).map(i => i.uid)).toEqual([903]);
    const n = startNewGame(); expect(disBagList(n, ctx.now)).toEqual([]);   // (not VIP)
    expect((handlers.disBag(n, {}, ctx) as { refused?: string }).refused).toBe('vip');
  });
  it('what stays on the ground: an unticked rarity (unless it is to be dismantled); never Legend / SL; not for non-VIP', () => {
    const s = vip(); (s as unknown as { lootOpt: unknown }).lootOpt = { keep: [2, 3], dis: [0] };
    expect(lootSkip(s, true, 1, ctx.now)).toBe(true); expect(lootSkip(s, true, 0, ctx.now)).toBe(false); expect(lootSkip(s, true, 2, ctx.now)).toBe(false);
    expect(lootSkip(s, true, 4, ctx.now)).toBe(false); expect(lootSkip(s, true, 5, ctx.now)).toBe(false); expect(lootSkip(s, false, 1, ctx.now)).toBe(false);
    expect(lootDis(s, ctx.now)).toEqual([0]);
    // (player report 25 Nov) a set piece of a dismantle rarity stays on the ground unless set pieces are ticked too
    expect(lootSkip(s, true, 0, ctx.now, true)).toBe(true); expect(lootSkip(s, true, 2, ctx.now, true)).toBe(false);
    (s as unknown as { lootOpt: unknown }).lootOpt = { keep: [2, 3], dis: [0], disSet: true }; expect(lootSkip(s, true, 0, ctx.now, true)).toBe(false);
    (s as unknown as { lootOpt: unknown }).lootOpt = { keep: [], dis: [0] }; expect(lootSkip(s, true, 0, ctx.now, true)).toBe(false);   // (nothing ticked to pick up = pick up all)
    (s as unknown as { lootOpt: unknown }).lootOpt = { keep: [2, 3], dis: [0] };
    const n = startNewGame(); (n as unknown as { lootOpt: unknown }).lootOpt = { keep: [3], dis: [0, 1] };
    expect(lootSkip(n, true, 0, ctx.now)).toBe(false); expect(lootDis(n, ctx.now)).toBeUndefined();
    expect(lootSkip(n, true, 2, ctx.now)).toBe(true);   // (15 Dec: leaving gear on the ground is for everyone now)
    expect(disMatch([0, 2], 2)).toBe(true); expect(disMatch([0, 2], 1)).toBe(false); expect(disMatch(1, 1)).toBe(true); expect(disMatch([4, 5], 4)).toBe(true); expect(disMatch([4, 5], 5)).toBe(false);   // (28 Nov: Legend may be ticked; SL never)
  });
  it('VIP pickup with a dismantle list: ticked rarities become mana shards (no bag slot); set / legend / unticked are kept', () => {
    const s = vip(), shard = () => s.inventory.find(i => i.id === 'mana_shard')?.qty ?? 0, sh0 = shard(), nGear = () => s.inventory.filter(i => i.id === gearId).length, g0 = nGear();
    drop(gearId, 2); const r = handlers.pickup(s, { did: 1, dis: [0, 2] }, ctx) as { dis?: { shards: number } };
    expect(r.dis?.shards).toBeGreaterThan(0); expect(shard()).toBe(sh0 + r.dis!.shards); expect(nGear()).toBe(g0);
    drop(gearId, 1); expect((handlers.pickup(s, { did: 1, dis: [0, 2] }, ctx) as { dis?: unknown }).dis).toBeUndefined();   // (not ticked)
    drop(gearId, 0, 'set_x'); expect((handlers.pickup(s, { did: 1, dis: [0] }, ctx) as { dis?: unknown }).dis).toBeUndefined();   // (set gear: kept)
    drop(gearId, 0, 'set_x'); expect((handlers.pickup(s, { did: 1, dis: [0], dset: true }, ctx) as { dis?: unknown }).dis).toBeDefined();   // (unless the player ticked "set pieces too")
    drop(legendId, 4); expect((handlers.pickup(s, { did: 1, dis: [4, 5] }, ctx) as { dis?: unknown }).dis).toBeDefined();       // (28 Nov: Legend ticked → dismantled)
    drop(legendId, 4); expect((handlers.pickup(s, { did: 1, dis: [0] }, ctx) as { dis?: unknown }).dis).toBeUndefined();        // (not ticked: kept)
    const n = startNewGame(); drop(gearId, 0); expect((handlers.pickup(n, { did: 1, dis: [0] }, ctx) as { dis?: unknown }).dis).toBeUndefined();   // (not VIP)
  });
});

describe('⚙ dismantling set pieces (player report 18 Nov)', () => {
  it('off by default; the toggle turns it on and off', async () => {
    const { toggleDisSet } = await import('../src/systems/lootOpt');
    const s = vip(); expect(lootOpt(s).disSet).toBe(false); expect(toggleDisSet(s)).toBe(true); expect(lootOpt(s).disSet).toBe(true); expect(toggleDisSet(s)).toBe(false);
  });
});

describe('💰 VIP auto-sell (director 13 Dec)', () => {
  it('a 4th choice per rarity; SL never; set pieces follow the set switch; never left on the ground', () => {
    const s = vip();
    expect(setLootState(s, 1, 'sell')).toBe(true); expect(setLootState(s, 5, 'sell')).toBe(false);
    expect(lootState(s, 1)).toBe('sell'); expect(lootOpt(s).sell).toEqual([1]);
    setLootState(s, 0, 'skip'); setLootState(s, 2, 'skip');
    expect(lootSkip(s, true, 1, ctx.now)).toBe(false); expect(lootSkip(s, true, 1, ctx.now, true)).toBe(false);   // (picked up: sold, or the set piece kept)
    setLootState(s, 1, 'dis'); expect(lootOpt(s).sell).toEqual([]); expect(lootState(s, 1)).toBe('dis');   // (one choice per rarity)
    setLootState(s, 1, 'sell'); expect(pickArgs(s, 7)).toEqual({ did: 7, sell: [1] });
    expect(pickArgs(startNewGame(), 7)).toEqual({ did: 7 });   // (not VIP: nothing sent)
  });
  it('the server sells a drop on pickup: shop price to gold, no bag slot; not VIP / set piece / SL = picked up', () => {
    const s = vip(); setLootState(s, 0, 'sell'); const g0 = s.gold;
    drop(gearId, 0); const r = handlers.pickup(s, { did: 1, sell: [0] }, ctx) as { sold?: number };
    const p = sellPrice({ id: gearId, qty: 1, uid: 0, upg: 0 }); expect(r.sold).toBe(p); expect(s.gold).toBe(g0 + p);
    const n0 = s.inventory.length; drop(gearId, 0, 'soul'); expect((handlers.pickup(s, { did: 1, sell: [0] }, ctx) as { sold?: number }).sold).toBeUndefined(); expect(s.inventory.length).toBe(n0 + 1);
    const n = startNewGame(); const ng = n.gold; drop(gearId, 0); expect((handlers.pickup(n, { did: 1, sell: [0] }, ctx) as { sold?: number }).sold).toBeUndefined(); expect(n.gold).toBe(ng);
    drop(gearId, 5); expect((handlers.pickup(s, { did: 1, sell: [0, 1, 2, 3, 4, 5] }, ctx) as { sold?: number }).sold).toBeUndefined();
  });
  it('sell the bag by the settings: only unequipped, not upgraded, matching gear', () => {
    const s = vip(); s.inventory = [];
    const mk = (uid: number, rar: number, extra: object = {}) => s.inventory.push({ uid, id: gearId, qty: 1, upg: 0, rar, ...extra } as never);
    mk(901, 2); mk(902, 2, { upg: 1 }); mk(903, 2, { set: 'soul' }); mk(904, 1); mk(905, 2); mk(906, 5); s.equip.weapon = 905;
    setLootState(s, 2, 'sell'); const g0 = s.gold;
    expect(sellBagList(s, ctx.now).map(i => i.uid)).toEqual([901]);
    const r = sellBag(s, ctx.now); expect(r.n).toBe(1); expect(s.gold).toBe(g0 + r.gold); expect(r.gold).toBeGreaterThan(0);
    expect(s.inventory.map(i => i.uid)).toEqual([902, 903, 904, 905, 906]);
    expect(sellBagList(startNewGame(), ctx.now)).toEqual([]);
  });
  it('the settings ride with the button: the server sells by them even before the save arrives (ผัดไข่เค็ม 15 Dec)', () => {
    const dev = vip(), srv = vip(); dev.inventory = []; srv.inventory = [];
    for (const s of [dev, srv]) s.inventory.push({ uid: 911, id: gearId, qty: 1, upg: 0, rar: 2 } as never);
    setLootState(dev, 2, 'sell');   // (changed on the device; the server still has "keep")
    expect(sellBagList(srv, ctx.now)).toEqual([]);
    const r = handlers.sellBag(srv as never, { lo: (dev as { lootOpt?: unknown }).lootOpt }, ctx as never) as { n: number };
    expect(r.n).toBe(1); expect(srv.inventory.length).toBe(0);
    handlers.lootSet(srv as never, { lo: { keep: 'junk', dis: [99, 'x'], sell: {}, disSet: 'yes' } }, ctx as never);   // (junk comes out clean)
    expect(lootOpt(srv).sell).toEqual([]); expect(lootOpt(srv).dis).toEqual([]);
  });
});
