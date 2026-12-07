// @ts-nocheck — (node:sqlite: this test runs in Node only)
// 😈 (director 7 Dec) the 199-baht LIMITED skin: the paid slip gives the skin (worn when the class fits), a second payment never
// gives it twice (flagged for a refund), the pack is not a diamond pack; the 🧪 trial never sends or saves anything
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Player } from '../server/worker';
import { startNewGame, saveGame } from '../src/core/save';
import { packOf } from '../src/systems/topup';
import { grantSaleSkin, skinSaleOf, skinSaleOpen, SKIN_SALES } from '../src/systems/skinShop';
import { trial } from '../src/core/trialFlag';
let SQL = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }

describe('LIMITED skin sale', () => {
  it('the pack: 199 baht, no diamonds; 3 days from its start', () => {
    expect(packOf('skin_dm')).toMatchObject({ id: 'skin_dm', thb: 199, diamonds: 0, days: 0 });
    const x = skinSaleOf('skin_dm')!; expect(skinSaleOpen(x, x.start - 1)).toBe(false); expect(skinSaleOpen(x, x.start)).toBe(true); expect(skinSaleOpen(x, x.end)).toBe(false);
    expect(x.end - x.start).toBe(3 * 864e5); expect(SKIN_SALES.length).toBe(1);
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
});
