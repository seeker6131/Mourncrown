// @ts-nocheck — (node:sqlite: this test runs in Node only)
// 🥚 (director 7 Dec: "SSL from eggs: 2 are enough") the egg shop's SSL: 2 for the whole server, and each one inside the weekly SSL total
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Player } from '../server/worker';
import { startNewGame } from '../src/core/save';
import { EGG_START, EGG_ID } from '../src/systems/eggEvent';
let SQL = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }
afterEach(() => { vi.useRealTimers(); });
describe.skipIf(!SQL)('egg shop SSL', () => {
  it('two heroes get one each, the third is told they are gone (eggs kept); a full week puts the event\'s piece back', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(EGG_START + 2 * 864e5);
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const hero = id => { const s = startNewGame(); s.level = 100; s.name = id; s.eggEv = { ev: EGG_ID, n: 20000, got: 0, melted: 0, day: '', dayDrop: 0, buys: {}, ever: {} }; db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run(id, Date.now(), JSON.stringify(s)); };
    const buy = async id => {
      const ws = { out: [], send(t) { ws.out.push(JSON.parse(t)); }, close() {}, deserializeAttachment: () => ({ id }) };
      const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{"n":0}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
      const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {} }, getWebSockets: () => [ws], acceptWebSocket() {}, waitUntil() {} }, env);
      await pl.webSocketMessage(ws, JSON.stringify({ t: 'act', q: 1, name: 'eggBuy', args: { id: 'ssl' } }));
      return { r: ws.out.find(m => m.q === 1)?.r, st: pl.st };
    };
    for (const id of ['A', 'B', 'C', 'D']) hero(id);
    // (day 3 of the week: the weekly total allows more than 2 so far — only the event's 2 count)
    const a = await buy('A'), b = await buy('B'), c = await buy('C');
    expect(a.r.ok).toBe(true); expect(b.r.ok).toBe(true);
    expect(c.r.refused).toBe('sslGone'); expect(c.st.eggEv.n).toBe(20000);
    expect(a.st.eggEv.n).toBe(10000); expect(a.st.mail.some(m => m.loot?.[0]?.rar === 6)).toBe(true);
    expect(Number(db.prepare('SELECT v FROM kv WHERE k = ?').get('egg_ssl:' + EGG_ID).v)).toBe(2);
    // the week is full: the event's piece goes back
    db.prepare("UPDATE kv SET v = '1' WHERE k = ?").run('egg_ssl:' + EGG_ID);
    db.prepare("UPDATE kv SET v = '99' WHERE k LIKE 'ssl_week:%'").run();
    const d = await buy('D'); expect(d.r.refused).toBe('sslOut'); expect(d.st.eggEv.n).toBe(20000);
    expect(Number(db.prepare('SELECT v FROM kv WHERE k = ?').get('egg_ssl:' + EGG_ID).v)).toBe(1);
    // (7 Dec bug) a refused buy never touches the event's count
    db.prepare("UPDATE kv SET v = '0', at = ? WHERE k = ?").run(Date.now(), 'egg_ssl:' + EGG_ID);
    const d2 = await buy('D'); expect(d2.r.refused).toBe('sslOut');
    expect(Number(db.prepare('SELECT v FROM kv WHERE k = ?').get('egg_ssl:' + EGG_ID).v)).toBe(0);
    // a count stuck above the SSL really given (2 given: A, B) is put back once it has sat for 2 minutes
    db.prepare("UPDATE kv SET v = '3', at = ? WHERE k = ?").run(Date.now() - 5 * 60_000, 'egg_ssl:' + EGG_ID);
    await buy('D');
    expect(Number(db.prepare('SELECT v FROM kv WHERE k = ?').get('egg_ssl:' + EGG_ID).v)).toBe(2);
  });
});
