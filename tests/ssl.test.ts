import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { addItem } from '../src/systems/inventory';
import { makeGear, SSL, SSL_K, rarOf, rarMult, isSsl, GEAR_BASES } from '../src/systems/loot';
import { pieceDp, DPP_SSL, DPP_SSL_SET, sslWant, sslTake, sslWeekLeft, sslAllowed, sslWeekCap, slotFodder, SSL_SERVER_WEEK, SSL_WEEK_MIN } from '../src/systems/divine';
import { moveCheck, upgMove } from '../src/systems/upgMove';

const slBase = GEAR_BASES.find(d => d.rarity === 5 && d.type === 'armor')!;
describe('🌈 SSL', () => {
  it('an SL base made SSL: rarity 6, ×1.2 stats, stronger rolls, more divine power', () => {
    let i = 0; const rnd = () => ((i++ * 0.618) % 1);
    const g = makeGear(rnd, slBase.id, SSL); expect(g.rar).toBe(SSL);
    i = 0; const sl = makeGear(rnd, slBase.id, 5); expect(sl.rar).toBe(5);
    expect(g.aff!.reduce((a, x) => a + x.v, 0)).toBeGreaterThan(sl.aff!.reduce((a, x) => a + x.v, 0));
    const it = { uid: 1, qty: 1, upg: 0, ...g };
    expect(isSsl(it)).toBe(true); expect(rarOf(it)).toBe(SSL); expect(rarMult(it)).toBe(SSL_K);
    expect(pieceDp(it, 0)).toBe(DPP_SSL); expect(pieceDp({ ...it, set: 'glass' }, 0)).toBe(DPP_SSL + DPP_SSL_SET);
    // a non-SL base never becomes SSL
    const leg = GEAR_BASES.find(d => d.rarity === 4)!; expect(makeGear(rnd, leg.id, SSL).rar).toBe(4);
  });
  it('one a character a week; the whole server 5-7 a week, spread over the week', () => {
    const s = newGameState(), now = Date.UTC(2026, 11, 7, 3);   // (a Monday in Bangkok)
    expect(sslWant(s, 530, 1, () => 0, now)).toBe(true); expect(sslWant(s, 100, 1, () => 0, now)).toBe(false);
    expect(sslWant(s, 530, 1, () => 0.99, now)).toBe(false);
    sslTake(s, now); expect(sslWeekLeft(s, now)).toBe(0); expect(sslWant(s, 530, 1, () => 0, now)).toBe(false);
    expect(sslWeekLeft(s, now + 7 * 864e5)).toBe(1);
    const cap = sslWeekCap(now); expect(cap).toBeGreaterThanOrEqual(SSL_WEEK_MIN); expect(cap).toBeLessThanOrEqual(SSL_SERVER_WEEK);
    expect(sslAllowed(now)).toBe(6); expect(sslAllowed(now + 4 * 864e5)).toBe(cap); expect(sslAllowed(now + 6 * 864e5)).toBe(cap);
    for (let d = 1; d < 7; d++) expect(sslAllowed(now + d * 864e5)).toBeGreaterThanOrEqual(sslAllowed(now + (d - 1) * 864e5));
    const caps = new Set([0, 1, 2, 3, 4, 5].map(w => sslWeekCap(now + w * 7 * 864e5))); expect([...caps].every(c => c === 12)).toBe(true);
  });
  it('never burnt as fodder; its + never moves down to SL; SL → SSL loses one', () => {
    const s = newGameState(); s.level = 120; (s as { diamonds?: number }).diamonds = 9999; s.gold = 1e7;
    addItem(s, slBase.id, 1, 0, { rar: SSL }); const ssl = s.inventory[s.inventory.length - 1];
    expect(slotFodder(s, 'armor').some(i => i.uid === ssl.uid)).toBe(false);
    addItem(s, slBase.id, 1, 10); const sl = s.inventory[s.inventory.length - 1];
    ssl.upg = 8; expect(moveCheck(s, ssl.uid, sl.uid)).toBe('down'); ssl.upg = 0;
    const r = upgMove(s, sl.uid, ssl.uid); expect('ok' in r && r.ok).toBe(true); expect(ssl.upg).toBe(9); expect(sl.upg).toBe(0);
  });
});

describe('🌈 SSL base crit / luck (player report 4 Dec: "same as SL")', () => {
  it('an SSL piece gives ×1.2 of its own crit and luck, an SL piece its plain numbers', async () => {
    const { equip } = await import('../src/systems/inventory');
    const { derive } = await import('../src/systems/stats');
    const crit = (rar?: number) => {
      const s = newGameState(); s.inventory = []; addItem(s, 'eye_of_dawn', 1, 0, rar ? { rar } : undefined);
      const it = s.inventory[s.inventory.length - 1]; it.aff = []; const base = derive(s); equip(s, it.uid); const d = derive(s);
      return { crit: Math.round((d.crit - base.crit) * 100), mf: d.mf - base.mf };   // (derive gives crit as a fraction)
    };
    expect(crit()).toEqual({ crit: 7, mf: 30 });
    expect(crit(SSL)).toEqual({ crit: 8, mf: 36 });
  });
});

describe('MATK line on gear (director 5 Dec, option ข)', () => {
  it('counts as ATK for a non-mage, stays MATK for a mage', async () => {
    const { equip } = await import('../src/systems/inventory');
    const { derive } = await import('../src/systems/stats');
    const gain = (cls: string) => {
      const s = newGameState(); s.inventory = []; (s as { cls: string }).cls = cls; addItem(s, 'eye_of_dawn', 1, 0);
      const it = s.inventory[s.inventory.length - 1]; it.aff = [{ k: 'matk', v: 100 }] as never; const b = derive(s); equip(s, it.uid); const d = derive(s);
      return { atk: d.atk - b.atk, matk: d.matk - b.matk, atk0: (() => { it.aff = []; return derive(s).atk - b.atk; })() };
    };
    const w = gain('sword'); expect(w.atk).toBeGreaterThan(w.atk0);   // the line adds to ATK
    const m = gain('mage'); expect(m.atk).toBe(m.atk0);               // a mage keeps it as MATK
  });
  it('the mirror (player Prx 15 Dec): an ATK line counts as MATK for a mage, stays ATK for others', async () => {
    const { equip } = await import('../src/systems/inventory');
    const { derive, affKey } = await import('../src/systems/stats');
    const gain = (cls: string) => {
      const s = newGameState(); s.inventory = []; (s as { cls: string }).cls = cls; addItem(s, 'eye_of_dawn', 1, 0);
      const it = s.inventory[s.inventory.length - 1]; equip(s, it.uid); it.aff = []; const b = derive(s); it.aff = [{ k: 'atk', v: 100 }] as never; const d = derive(s);
      return { atk: d.atk - b.atk, matk: d.matk - b.matk };
    };
    const m = gain('mage'); expect(m.matk).toBeGreaterThan(0); expect(m.atk).toBe(0);
    const w = gain('sword'); expect(w.atk).toBeGreaterThan(0); expect(w.matk).toBe(0);
    expect(affKey('atk', 'mage')).toBe('matk'); expect(affKey('matk', 'archer')).toBe('atk'); expect(affKey('crit', 'mage')).toBe('crit');
  });
});

describe('🌈 SSL from common monsters (director 11 Dec)', () => {
  it('a tiny chance, only while the hero still has this week\'s piece', async () => {
    const { sslMobWant, SSL_MOB } = await import('../src/systems/divine');
    const s = newGameState(); const now = Date.now();
    expect(SSL_MOB).toBeGreaterThan(0); expect(SSL_MOB).toBeLessThan(1e-5);
    expect(sslMobWant(s, () => 0, now)).toBe(true);
    expect(sslMobWant(s, () => 0.5, now)).toBe(false);
    sslTake(s, now); expect(sslMobWant(s, () => 0, now)).toBe(false);
  });
});

import { describe as d2, it as i2, expect as e2 } from 'vitest';
import { startNewGame as sng } from '../src/core/save';
import { ITEMS as IT } from '../src/data/items';
d2('⚜ the divine forge burns set pieces too (director 13 Dec — Prx)', () => {
  i2('a Legend set piece of the slot is fodder, after the plain ones', () => {
    const s = sng(); s.inventory = [];
    const arm = Object.values(IT).find(x => x.type === 'armor' && !x.god && x.rarity >= 4)!.id;
    s.inventory.push({ uid: 501, id: arm, qty: 1, upg: 0, rar: 4, set: 'soul' } as never);
    e2(slotFodder(s, 'armor').map(i => i.uid)).toEqual([501]);
    s.inventory.push({ uid: 502, id: arm, qty: 1, upg: 0, rar: 4 } as never);
    e2(slotFodder(s, 'armor').map(i => i.uid)).toEqual([502]);
  });
});
