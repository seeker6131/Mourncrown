// @ts-nocheck — (node:sqlite: this test runs in Node only)
// 🔥 the smelter through the real Player (server/worker.ts): the back-office switch, the gold taken once, the pieces gone, one piece in
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Player } from '../server/worker';
import { startNewGame } from '../src/core/save';
import { GEAR_BASES } from '../src/systems/loot';
import { FUSE_GOLD } from '../src/systems/gearFuse';
let SQL = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }
describe.skipIf(!SQL)('smelter through the Player', () => {
  it('closed when the switch is off; on: 10 R → 1 SR, gold taken once, nothing else lost', async () => {
    const db = new SQL.DatabaseSync(':memory:');
    for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* old step */ } }
    const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
    const D1 = { prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; }, async run() { const r = db.prepare(sql).run(...st.args); return { meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; }, async batch(l) { return Promise.all(l.map(s => s.run())); } };
    const s = startNewGame(); s.level = 60; s.name = 'F'; s.gold = 50000;
    const base = GEAR_BASES.find(d => d.rarity === 2 && d.type === 'armor'), other = GEAR_BASES.find(d => d.rarity === 2 && d.type === 'helmet');
    for (let i = 0; i < 10; i++) s.inventory.push({ uid: 9000 + i, id: base.id, qty: 1, upg: 0, rar: 2 });
    s.inventory.push({ uid: 9100, id: other.id, qty: 1, upg: 0, rar: 2 });
    db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run('F', Date.now(), JSON.stringify(s));
    const ws = { out: [], send(t) { ws.out.push(JSON.parse(t)); }, close() {}, deserializeAttachment: () => ({ id: 'F' }) };
    const env = { DB: D1, ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{"n":0}') }) }, PLAYER: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, GUILD: { idFromName: x => x, get: () => ({ fetch: async () => new Response('{}') }) }, ADMINS: '' };
    const pl = new Player({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {} }, getWebSockets: () => [ws], acceptWebSocket() {}, waitUntil() {} }, env);
    let q = 0; const act = async (name, args) => { const n = ++q; await pl.webSocketMessage(ws, JSON.stringify({ t: 'act', q: n, name, args })); return ws.out.find(m => m.q === n); };
    await act('enterMap', { n: 0 });
    const uids = Array.from({ length: 10 }, (_, i) => 9000 + i);
    const off = await act('gearFuse', { uids, slot: 'armor' });
    expect(off.r.refused).toBe('closed'); expect(pl.st.gold).toBe(50000); expect(pl.st.inventory.filter(i => i.id === base.id).length).toBe(10);
    db.prepare("INSERT INTO kv (k, v, at) VALUES ('fuse_on', 'on', 0)").run();
    // (the switch is cached a minute: a fresh Player module cache is not possible here — wait out the cache by the clock)
    const realNow = Date.now; Date.now = () => realNow() + 61000;
    try {
      const info = await act('fuseInfo', {}); expect(info.r.on).toBe(true);
      const nine = await act('gearFuse', { uids: uids.slice(0, 9), slot: 'armor' }); expect(nine.r.refused).toBe('count'); expect(pl.st.gold).toBe(50000);
      const ok = await act('gearFuse', { uids, slot: 'armor' });
      expect(ok.r.ok).toBe(true); expect(ok.r.rar).toBe(3);
      expect(pl.st.gold).toBe(50000 - FUSE_GOLD[2]);
      expect(pl.st.inventory.some(i => uids.includes(i.uid))).toBe(false);
      expect(pl.st.inventory.some(i => i.uid === 9100)).toBe(true);
      const got = pl.st.inventory.find(i => i.uid === ok.r.uid); expect(got).toBeTruthy(); expect(GEAR_BASES.find(d => d.id === got.id).rarity).toBe(3);
      expect(ok.own.gold).toBe(50000 - FUSE_GOLD[2]);
      const again = await act('gearFuse', { uids, slot: 'armor' }); expect(again.r.refused).toBeTruthy(); expect(pl.st.gold).toBe(50000 - FUSE_GOLD[2]);
    } finally { Date.now = realNow; }
  });
});
