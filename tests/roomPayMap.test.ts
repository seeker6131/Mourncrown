// @ts-nocheck — (node:sqlite: this test runs in Node only)
// 24 Nov: a room's late pay for the map the hero has just left must not make that old map "where the hero is"
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Player } from '../server/worker';
import { startNewGame } from '../src/core/save';
import { STAGES } from '../src/world/stages';
let SQL = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }
describe.skipIf(!SQL)('room pay and the hero map', () => {
  it('a late kill from map 3 is paid, and the hero stays on map 5', async () => {
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const s = startNewGame(); s.level = 40; s.name = 'A'; db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run('A', Date.now(), JSON.stringify(s));
    const ws = { out: [], send(t) { ws.out.push(JSON.parse(t)); }, close() {}, deserializeAttachment: () => ({ id: 'A' }) };
    const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{"n":0}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
    const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {} }, getWebSockets: () => [ws], acceptWebSocket() {}, waitUntil() {} }, env);
    await pl.webSocketMessage(ws, JSON.stringify({ t: 'act', q: 1, name: 'enterMap', args: { n: 5 } }));
    expect(pl.mem.map).toBe(5);
    const mob = STAGES[2].land.mobs[0];
    await pl.fetch(new Request('https://p/payb?id=A', { method: 'POST', body: JSON.stringify({ list: [{ n: 3, sid: 900001, key: mob.key, kind: mob.kind, boss: false, elite: false, share: 1 }] }) }));
    expect(ws.out.some(m => m.t === 'pay' && m.sid === 900001)).toBe(true);   // (the late kill was answered)
    expect(pl.mem.map).toBe(5);   // (still on map 5 — its own kills are checked against map 5)
  });
  it('📱 a map room kept open by a game another device stopped earns nothing (one hero, two channels, two bosses)', async () => {
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const s = startNewGame(); s.level = 40; s.name = 'A'; db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run('A', Date.now(), JSON.stringify(s));
    const ws = { out: [], send(t) { ws.out.push(JSON.parse(t)); }, close() {}, deserializeAttachment: () => ({ id: 'A', g: 'phone2' }) };
    const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{"n":0}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
    const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {} }, getWebSockets: () => [ws], acceptWebSocket() {}, waitUntil() {} }, env);
    await pl.webSocketMessage(ws, JSON.stringify({ t: 'act', q: 1, name: 'enterMap', args: { n: 3 } }));
    const mob = STAGES[2].land.mobs[0], kill = sid => ({ method: 'POST', body: JSON.stringify({ list: [{ n: 3, sid, key: mob.key, kind: mob.kind, boss: false, elite: false, share: 1 }] }) });
    await pl.fetch(new Request('https://p/payb?id=A&g=phone1', kill(900011)));
    expect(ws.out.some(m => m.t === 'pay' && m.sid === 900011)).toBe(false);   // (the stopped game's room: refused)
    await pl.fetch(new Request('https://p/payb?id=A&g=phone2', kill(900012)));
    expect(ws.out.some(m => m.t === 'pay' && m.sid === 900012)).toBe(true);   // (the game holding the hero: paid)
    await pl.fetch(new Request('https://p/payb?id=A', kill(900013)));
    expect(ws.out.some(m => m.t === 'pay' && m.sid === 900013)).toBe(true);   // (an old game with no id: paid as before)
  });
});
