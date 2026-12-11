// @ts-nocheck — (node:sqlite / node:fs: this test runs in Node only)
// 🤝 End-to-end: two Player objects of the real server (server/worker.ts) trade through an in-memory D1 (node:sqlite).
// Checks nothing is made or lost: done = swapped once, cancel = all back, a second confirm / replay pays nothing.
import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Player } from '../server/worker';
import { startNewGame } from '../src/core/save';
import { addItem, countItem } from '../src/systems/inventory';

type Any = Record<string, any>;
let SQL: { DatabaseSync: new (f: string) => any } | null = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }   // (an older Node: skipped)
type DatabaseSync = any;
let db: DatabaseSync, players: Map<string, Player>, socks: Map<string, Any>, env: Any;
const conv = (a: unknown[]) => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
function d1() {
  const stmt = (sql: string) => { const st: Any = { args: [], bind(...a: unknown[]) { st.args = conv(a); return st; },
    async first() { return db.prepare(sql).get(...st.args) ?? null; },
    async run() { const r = db.prepare(sql).run(...st.args); return { success: true, meta: { changes: Number(r.changes) } }; },
    async all() { return { results: db.prepare(sql).all(...st.args) }; }, _sync() { const r = db.prepare(sql).run(...st.args); return { success: true, meta: { changes: Number(r.changes) } }; } }; return st; };
  return { prepare: stmt, async batch(l: Any[]) { db.exec('BEGIN'); try { const out = l.map(s => s._sync()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
const ws = (id: string) => { const w: Any = { id, out: [] as Any[], send(t: string) { w.out.push(JSON.parse(t)); }, close() {}, deserializeAttachment: () => ({ id }) }; return w; };
function player(id: string) {
  if (!players.has(id)) {
    const state: Any = { storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {} }, getWebSockets: () => socks.has(id) ? [socks.get(id)] : [], acceptWebSocket() {}, waitUntil: (p: Promise<unknown>) => { void p; } };
    players.set(id, new Player(state as never, env as never));
  }
  return players.get(id)!;
}
let q = 0;
async function act(id: string, name: string, args: Any = {}) {
  const w = socks.get(id)!; w.out = [];
  await (player(id) as Any).webSocketMessage(w, JSON.stringify({ t: 'act', q: ++q, name, args }));
  await new Promise(r => setTimeout(r, 5));
  return w.out.find((m: Any) => m.t === 'r')?.r;
}
const save = (id: string) => JSON.parse((db.prepare('SELECT data FROM saves WHERE id = ?').get(id) as Any).data);
const live = (id: string) => (player(id) as Any).st;

beforeEach(() => {
  if (!SQL) return; db = new SQL.DatabaseSync(':memory:'); for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* an old step */ } }
  for (const c of ['muted_until INTEGER DEFAULT 0', 'name TEXT', 'banned INTEGER DEFAULT 0']) { try { db.exec('ALTER TABLE accounts ADD COLUMN ' + c); } catch { /* there */ } }
  players = new Map(); socks = new Map();
  const ns = { idFromName: (x: string) => x, get: (x: string) => ({ fetch: (r: Request) => player(x).fetch(r) }) };
  env = { DB: d1(), ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{}') }) }, PLAYER: ns, GUILD: ns, ADMINS: '' };
  const old = Date.now() - 10 * 86400000;
  for (const [id, name] of [['A', 'Alice'], ['B', 'Bob']]) {
    db.prepare('INSERT INTO accounts (id, token_hash, created, seen) VALUES (?, ?, ?, ?)').run(id, 'h' + id, old, old);
    const s = startNewGame() as Any; s.name = name; s.level = 30; s.gold = 5000; addItem(s, 'hp_potion_l', 20); addItem(s, 'iron_sword', 1, 7, { rar: 3 });
    db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run(id, Date.now(), JSON.stringify(s));
    socks.set(id, ws(id));
  }
});

describe.skipIf(!SQL)('trade on the server', () => {
  it('ask → accept → set → lock → confirm swaps exactly once', async () => {
    const ask = await act('A', 'tradeAsk', { to: 'B' }); expect(ask.ok).toBe(true);
    expect((await act('B', 'tradeAnswer', { id: ask.id, yes: true })).state).toBe('open');
    const a = live('A'), b = live('B'), sw = a.inventory.find((i: Any) => i.id === 'iron_sword'), pot = b.inventory.find((i: Any) => i.id === 'hp_potion_l');
    expect((await act('A', 'tradeSet', { id: ask.id, items: [{ uid: sw.uid, qty: 1 }], gold: 1000 })).ok).toBe(true);
    expect((await act('B', 'tradeSet', { id: ask.id, items: [{ uid: pot.uid, qty: 5 }], gold: 0 })).ok).toBe(true);
    expect((await act('A', 'tradeOk', { id: ask.id })).refused).toBe('lock');
    await act('A', 'tradeLock', { id: ask.id });
    expect(save('A').gold).toBe(5000 - 1000 - 50 - 20);   // (escrowed in the same database step)
    expect(save('A').inventory.some((i: Any) => i.id === 'iron_sword')).toBe(false);
    expect((await act('A', 'tradeSet', { id: ask.id, items: [], gold: 0 })).refused).toBe('locked');
    await act('B', 'tradeLock', { id: ask.id });
    await act('A', 'tradeOk', { id: ask.id });
    const done = await act('B', 'tradeOk', { id: ask.id }); expect(done.state).toBe('done');
    await act('A', 'tradeGet', { id: ask.id });   // (A collects)
    const A = live('A'), B = live('B');
    expect(countItem(A, 'hp_potion_l')).toBe(25); expect(A.inventory.some((i: Any) => i.id === 'iron_sword')).toBe(false); expect(A.gold).toBe(3930);
    expect(countItem(B, 'hp_potion_l')).toBe(15); expect(B.gold).toBe(6000 - 20);
    const got = B.inventory.find((i: Any) => i.id === 'iron_sword'); expect(got.upg).toBe(7); expect(got.rar).toBe(3);
    // nothing more on replays
    await act('A', 'tradeOk', { id: ask.id }); await act('B', 'tradeGet', { id: ask.id }); await act('A', 'tradeCancel', { id: ask.id });
    expect(countItem(live('A'), 'hp_potion_l')).toBe(25); expect(live('B').gold).toBe(5980); expect(live('A').gold).toBe(3930);
    expect(save('A').gold).toBe(3930); expect(save('B').gold).toBe(5980);
  });
  it('a cancel after locking gives everything back (fee too); the other side keeps its own', async () => {
    const ask = await act('A', 'tradeAsk', { to: 'B' }); await act('B', 'tradeAnswer', { id: ask.id, yes: true });
    const pot = live('A').inventory.find((i: Any) => i.id === 'hp_potion_l');
    await act('A', 'tradeSet', { id: ask.id, items: [{ uid: pot.uid, qty: 20 }], gold: 300 }); await act('A', 'tradeLock', { id: ask.id });
    expect(countItem(live('A'), 'hp_potion_l')).toBe(0);
    await act('B', 'tradeCancel', { id: ask.id });
    await act('A', 'tradeGet', { id: ask.id });
    expect(countItem(live('A'), 'hp_potion_l')).toBe(20); expect(live('A').gold).toBe(5000); expect(live('B').gold).toBe(5000);
  });
  it('rules: level, offline, busy — a brand-new account may trade (director 11 Dec: Lv10 is enough)', async () => {
    const s = save('B'); s.level = 5; db.prepare('UPDATE saves SET data = ? WHERE id = ?').run(JSON.stringify(s), 'B');
    expect((await act('A', 'tradeAsk', { to: 'B' })).refused).toBe('tlv');
    players.delete('B'); s.level = 30; db.prepare('UPDATE saves SET data = ? WHERE id = ?').run(JSON.stringify(s), 'B');
    socks.delete('B'); expect((await act('A', 'tradeAsk', { to: 'B' })).refused).toBe('offline'); socks.set('B', ws('B'));
    expect((await act('A', 'tradeAsk', { to: 'B' })).ok).toBe(true);
    expect((await act('A', 'tradeAsk', { to: 'B' })).refused).toBe('busy');
    db.prepare('UPDATE accounts SET created = ? WHERE id = ?').run(Date.now(), 'A'); db.prepare("UPDATE trades SET state = 'cancel'").run();
    expect((await act('A', 'tradeAsk', { to: 'B' })).ok).toBe(true);
  });
});
