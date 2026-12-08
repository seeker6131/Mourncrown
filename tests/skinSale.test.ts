// @ts-nocheck — (node:sqlite: this test runs in Node only)
// 😈 (director 7 Dec) the 199-baht LIMITED skin: the paid slip gives the skin (worn when the class fits), a second payment never
// gives it twice (flagged for a refund), the pack is not a diamond pack; the 🧪 trial never sends or saves anything
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Player } from '../server/worker';
import { startNewGame, saveGame } from '../src/core/save';
import { packOf, PROMO_START } from '../src/systems/topup';
import { grantSaleSkin, skinSaleOf, skinSaleOpen, SKIN_SALES } from '../src/systems/skinShop';
import { trial } from '../src/core/trialFlag';
let SQL = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }

describe('LIMITED skin sale', () => {
  it('the pack: 199 baht, no diamonds; 3 days from its start', () => {
    expect(packOf('skin_dm')).toMatchObject({ id: 'skin_dm', thb: 199, diamonds: 0, days: 0 });
    const x = skinSaleOf('skin_dm')!; expect(skinSaleOpen(x, x.start - 1)).toBe(false); expect(skinSaleOpen(x, x.start)).toBe(true); expect(skinSaleOpen(x, x.end)).toBe(false);
    expect(SKIN_SALES.length).toBe(4); expect(x.end).toBe(Date.UTC(2026, 11, 12, 16, 55));   // (director 8 Dec: 4 classes, more days — to 12 Dec 23:55 Bangkok)
  });
  it('😈 the 3 new classes: 199 baht each, worn by their own class, each bought once', () => {
    for (const [pack, skin, cls] of [['skin_dm_a', 'sk_a_dm', 'archer'], ['skin_dm_m', 'sk_m_dm', 'mage'], ['skin_dm_t', 'sk_t_dm', 'cleric']] as const) {
      expect(packOf(pack)).toMatchObject({ id: pack, thb: 199, diamonds: 0, days: 0 });
      const s = startNewGame(); s.cls = cls;
      expect(grantSaleSkin(s, pack)).toBe(skin); expect(s.skinOn[cls]).toBe(skin); expect(grantSaleSkin(s, pack)).toBe(false);
      expect(grantSaleSkin(s, 'skin_dm')).toBe('sk_s_dm'); expect(s.skinOn[cls]).toBe(skin);   // (another class's skin: kept, the worn one stays)
    }
  });
  it('grant: once, worn by a sword hero, kept but not worn by another class', () => {
    const s = startNewGame(); s.cls = 'sword';
    expect(grantSaleSkin(s, 'skin_dm')).toBe('sk_s_dm'); expect(s.skins).toEqual(['sk_s_dm']); expect(s.skinOn.sword).toBe('sk_s_dm');
    expect(grantSaleSkin(s, 'skin_dm')).toBe(false); expect(s.skins).toEqual(['sk_s_dm']);
    const m = startNewGame(); m.cls = 'mage';
    expect(grantSaleSkin(m, 'skin_dm')).toBe('sk_s_dm'); expect(m.skinOn?.mage).toBeUndefined();
    expect(grantSaleSkin(m, 'nope')).toBe(false);
  });
  it('🧪 a trial never saves', () => {
    const s = startNewGame(); s.gold = 777; trial.on = true;
    try { expect(saveGame(s)).toBe(true); } finally { trial.on = false; }
  });
  it.skipIf(!SQL)('the server: a paid slip gives the skin and no diamonds; paying again gives nothing twice and is flagged', async () => {
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const s = startNewGame(); s.cls = 'sword'; s.level = 30; s.name = 'P'; s.diamonds = 5;
    db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run('P', Date.now(), JSON.stringify(s));
    const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
    const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {}, async delete() {} }, getWebSockets: () => [], acceptWebSocket() {}, waitUntil() {} }, env);
    const pay = async ref => (await pl.fetch(new Request('https://p/topup?id=P', { method: 'POST', body: JSON.stringify({ ref, dia: 0, thb: 199, pack: 'skin_dm' }) }))).json();
    expect(await pay('r1')).toEqual({ ok: true });
    expect(pl.st.skins).toContain('sk_s_dm'); expect(pl.st.skinOn.sword).toBe('sk_s_dm'); expect(pl.st.diamonds).toBe(5);
    expect(await pay('r1')).toMatchObject({ again: true });   // (the same slip: nothing again)
    expect(await pay('r2')).toEqual({ ok: true });            // (a second payment: kept once, the admin refunds)
    expect(pl.st.skins.filter(x => x === 'sk_s_dm').length).toBe(1);
    expect(db.prepare("SELECT COUNT(*) n FROM flags WHERE what = 'pay:skin'").get().n).toBe(1);
  });
  it.skipIf(!SQL)('😈 the server: the mage pack gives the mage demon skin, worn; the sword skin is untouched', async () => {
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const s = startNewGame(); s.cls = 'mage'; s.level = 30; s.name = 'P'; s.diamonds = 5;
    db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run('P', Date.now(), JSON.stringify(s));
    const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
    const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {}, async delete() {} }, getWebSockets: () => [], acceptWebSocket() {}, waitUntil() {} }, env);
    const pay = async ref => (await pl.fetch(new Request('https://p/topup?id=P', { method: 'POST', body: JSON.stringify({ ref, dia: 0, thb: 199, pack: 'skin_dm_m' }) }))).json();
    expect(await pay('r1')).toEqual({ ok: true });
    expect(pl.st.skins).toEqual(['sk_m_dm']); expect(pl.st.skinOn.mage).toBe('sk_m_dm'); expect(pl.st.diamonds).toBe(5);
    expect(await pay('r1')).toMatchObject({ again: true });   // (the same slip: nothing again)
    expect(await pay('r2')).toEqual({ ok: true });            // (a second payment: kept once, the admin refunds)
    expect(pl.st.skins.filter(x => x === 'sk_m_dm').length).toBe(1);
    expect(db.prepare("SELECT COUNT(*) n FROM flags WHERE what = 'pay:skin'").get().n).toBe(1);
  });
  it.skipIf(!SQL)('🏮 12.12: ฿299 paid in total on the day → the lantern wing once, with the popup line', async () => {
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const s = startNewGame(); s.cls = 'sword'; s.level = 30; s.name = 'P'; s.diamonds = 5;
    db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run('P', Date.now(), JSON.stringify(s));
    const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
    const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {}, async delete() {} }, getWebSockets: () => [], acceptWebSocket() {}, waitUntil() {} }, env);
    const sent = []; pl.send = m => sent.push(m);
    const pay = async (ref, pack, thb, at) => (await pl.fetch(new Request('https://p/topup?id=P', { method: 'POST', body: JSON.stringify({ ref, dia: 300, thb, pack, at }) }))).json();
    expect(await pay('w0', 'd680', 299, PROMO_START - 1)).toEqual({ ok: true }); expect(pl.st.wings ?? []).not.toContain('x_lantern');   // (the day before: nothing)
    expect(await pay('w1', 'd300', 149, PROMO_START + 1000)).toEqual({ ok: true }); expect(pl.st.wings ?? []).not.toContain('x_lantern');
    expect(await pay('w2', 'vip15', 149, PROMO_START + 2000)).toEqual({ ok: true }); expect(pl.st.wings ?? []).not.toContain('x_lantern');   // (298)
    expect(await pay('w3', 'd60', 29, PROMO_START + 3000)).toEqual({ ok: true }); expect(pl.st.wings.filter(w => w === 'x_lantern').length).toBe(1);
    expect(sent.at(-1).paid.wing).toBe(true); expect(sent.at(-1).text).toContain('ปีกโคมลอย');
    expect(await pay('w4', 'd680', 299, PROMO_START + 4000)).toEqual({ ok: true }); expect(pl.st.wings.filter(w => w === 'x_lantern').length).toBe(1); expect(sent.at(-1).paid.wing).toBeUndefined();
    expect(await pay('w3', 'd60', 29, PROMO_START + 5000)).toMatchObject({ again: true });
  });
});
