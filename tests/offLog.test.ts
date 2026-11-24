// @ts-nocheck — (node:sqlite: this test runs in Node only)
// 24 Nov: every offline trip that ends is written to off_log (the back office shows it on the player's page)
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Player } from '../server/worker';
import { startNewGame } from '../src/core/save';
let SQL = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }
async function hero(off) {
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const s = startNewGame(); s.level = 40; s.name = 'A'; s.res.food = 99999; s.off = off; db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run('A', Date.now(), JSON.stringify(s));
    const ws = { out: [], send(t) { ws.out.push(JSON.parse(t)); }, close() {}, deserializeAttachment: () => ({ id: 'A' }) };
    const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{"n":0}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
    const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {} }, getWebSockets: () => [ws], acceptWebSocket() {}, waitUntil() {} }, env);
    return { db, pl, ws };
}
describe.skipIf(!SQL)('offline trip log', () => {
  it('⏹ (and the game reopened) writes one row with the result', async () => {
    const start = Date.now() - 2 * 3600000, { db, pl } = await hero({ at: start, n: 10 });
    await pl.webSocketMessage({ send() {}, deserializeAttachment: () => ({ id: 'A' }) }, JSON.stringify({ t: 'act', q: 1, name: 'offStop', args: { back: 1 } }));
    await new Promise(r => setTimeout(r, 20));
    const rows = db.prepare('SELECT * FROM off_log').all();
    expect(rows.length).toBe(1); expect(rows[0].start).toBe(start); expect(rows[0].how).toBe('back');
    const r = JSON.parse(rows[0].res); expect(r.mins).toBeGreaterThanOrEqual(119); expect(r.kills).toBeGreaterThan(0); expect(r.exp).toBeGreaterThan(0);
  });
  it('playing again (a monster map) ends the trip and writes a row too', async () => {
    const { db, pl } = await hero({ at: Date.now() - 3600000, n: 10 });
    await pl.webSocketMessage({ send() {}, deserializeAttachment: () => ({ id: 'A' }) }, JSON.stringify({ t: 'act', q: 1, name: 'enterMap', args: { n: 5 } }));
    await new Promise(r => setTimeout(r, 20));
    const rows = db.prepare('SELECT * FROM off_log').all();
    expect(rows.length).toBe(1); expect(rows[0].how).toBe('enterMap');
  });
  it('switched on: playing does not end it; the game closed → counting; shown again → stopped; claimed → paid and logged', async () => {
    const { db, pl, ws } = await hero({ armed: true, tonic: true }), W = { send() {}, deserializeAttachment: () => ({ id: 'A' }) };
    await pl.webSocketMessage(W, JSON.stringify({ t: 'act', q: 1, name: 'enterMap', args: { n: 5 } }));
    expect(pl.st.off).toEqual({ armed: true, tonic: true });
    await pl.webSocketClose(ws);
    expect(pl.st.off.at).toBeGreaterThan(0); expect(pl.st.off.n).toBeGreaterThan(0);
    pl.st.off.at -= 3 * 3600000;   // (three hours away)
    await pl.webSocketMessage(W, JSON.stringify({ t: 'back' }));
    expect(pl.st.off.end).toBeGreaterThan(0);
    await pl.webSocketMessage(W, JSON.stringify({ t: 'act', q: 2, name: 'offStop', args: { back: 1 } }));
    await new Promise(r => setTimeout(r, 20));
    expect(pl.st.off).toBeUndefined();
    const rows = db.prepare('SELECT * FROM off_log').all(); expect(rows.length).toBe(1); expect(JSON.parse(rows[0].res).mins).toBe(180);
  });
  it('the game closed while the server object was asleep (nothing read yet): the trip still starts', async () => {
    const { pl, ws } = await hero({ armed: true, tonic: true });
    expect(pl.st).toBeFalsy();
    await pl.webSocketClose(ws);
    expect(pl.st.off.at).toBeGreaterThan(0);
  });
});
