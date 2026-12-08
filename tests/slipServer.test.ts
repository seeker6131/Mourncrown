// @ts-nocheck — (node:sqlite: this test runs in Node only)
// 💳 The slip check on the real server (server/worker.ts) with a stand-in slip checker: a slip refused once is checked again on
// its own merits (not called "used"); a slip really paid is refused as used; the admin's hand-given pack pays VIP / diamonds.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import W, { Player } from '../server/worker';
import { startNewGame } from '../src/core/save';
import { packOf, packDiamonds } from '../src/systems/topup';
let SQL = null; try { SQL = createRequire(import.meta.url)('node:sqlite'); } catch { SQL = null; }
let db, env, players, thunder, realFetch;
const conv = a => a.map(x => typeof x === 'boolean' ? +x : x ?? null);
const d1 = () => ({ prepare: sql => { const st = { args: [], bind(...a) { st.args = conv(a); return st; }, async first() { return db.prepare(sql).get(...st.args) ?? null; },
  async run() { const r = db.prepare(sql).run(...st.args); return { success: true, meta: { changes: Number(r.changes) } }; }, async all() { return { results: db.prepare(sql).all(...st.args) }; } }; return st; },
  async batch(l) { return Promise.all(l.map(s => s.run())); } });
const sha = s => createHash('sha256').update(s).digest('hex');
const call = async (path, tok, body) => { const r = await W.fetch(new Request('https://x' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-mc-token': tok, origin: 'https://seeker6131.github.io' }, body: body ? JSON.stringify(body) : undefined }), env); return { s: r.status, b: await r.json().catch(() => null) }; };
const save = id => JSON.parse(db.prepare('SELECT data FROM saves WHERE id = ?').get(id).data);
beforeEach(() => {
  if (!SQL) return; db = new SQL.DatabaseSync(':memory:');
  for (const q of fs.readFileSync('server/schema.sql', 'utf8').replace(/--[^\n]*/g, '').split(';')) { try { if (q.trim()) db.exec(q); } catch { /* an old step */ } }
  players = new Map();
  const state = id => ({ storage: { async getAlarm() { return null; }, async setAlarm() {}, async get() { return null; }, async put() {} }, getWebSockets: () => [], acceptWebSocket() {}, waitUntil() {} });
  const ns = { idFromName: x => x, get: x => ({ fetch: r => { if (!players.has(x)) players.set(x, new Player(state(x), env)); return players.get(x).fetch(r); } }) };
  env = { DB: d1(), ROOM: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('{"n":0}') }) }, PLAYER: ns, GUILD: ns, ADMINS: 'ADM', THUNDER_API_KEY: 'k', THUNDER_URL: 'https://thunder.test' };
  const now = Date.now() - 10 * 86400000;
  for (const id of ['P1', 'ADM']) { db.prepare('INSERT INTO accounts (id, token_hash, created, seen) VALUES (?, ?, ?, ?)').run(id, sha('tok' + id + 'x'.repeat(40)), now, now);
    const s = startNewGame(); s.name = id; db.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, 1, ?, 1, ?)').run(id, now, JSON.stringify(s)); }
  db.prepare("INSERT INTO kv (k, v, at) VALUES ('pay_open', '1', 0), ('pay_qr', ?, 0)").run('00020101021129370016A000000677010111011300668123456785802TH5303764630' + '4ABCD');
  realFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => { if (String(u).startsWith('https://thunder.test')) { const j = thunder(JSON.parse(o.body)); return new Response(JSON.stringify(j), { status: j.error ? 400 : 200 }); } return realFetch(u, o); };
});
afterEach(() => { if (realFetch) globalThis.fetch = realFetch; });
const tok = id => 'tok' + id + 'x'.repeat(40);
const slip = (o = {}) => ({ data: { isDuplicate: false, matchedAccount: true, isAmountMatched: true, amountInSlip: 79, rawSlip: { transRef: 'REF1', amount: { amount: 79 }, date: new Date().toISOString() }, ...o } });
describe.skipIf(!SQL)('slips on the server', () => {
  it('refused only for the account (right amount): it waits for the admin, who approves it — VIP arrives, once', async () => {
    thunder = () => slip({ matchedAccount: false, rawSlip: { transRef: 'REFK', amount: { amount: 79 }, date: new Date().toISOString(), receiver: { account: { name: { th: 'นาย ก' }, bank: { account: 'xxx-x-x1234-x' } }, bank: { short: 'KBANK' } } } });
    expect((await call('/pay/slip', tok('P1'), { pack: 'vip7', img: 'aGVsbG8=' })).b.error).toBe('review');
    thunder = () => slip({ isDuplicate: true, matchedAccount: false, rawSlip: { transRef: 'REFK', amount: { amount: 79 } } });
    expect((await call('/pay/slip', tok('P1'), { pack: 'vip7', img: 'aGVsbG8=' })).b.error).toBe('review');   // (sent again: still waiting, never "used")
    expect(db.prepare("SELECT code FROM pay_try WHERE id = 'P1' ORDER BY at LIMIT 1").get().code).toContain('KBANK');   // (the receiver is kept)
    expect(save('P1').vipUntil ?? 0).toBeLessThan(Date.now());
    expect((await call('/admin/payreview', tok('P1'), { ref: 'REFK', ok: true })).s).not.toBe(200);   // (only the admin)
    expect((await call('/admin/payreview', tok('ADM'), { ref: 'REFK', ok: true })).b.ok).toBe(true);
    expect(save('P1').vipUntil).toBeGreaterThan(Date.now() + 6 * 86400000);
    expect((await call('/admin/payreview', tok('ADM'), { ref: 'REFK', ok: true })).b.error).toBe('ref');   // (not twice)
  });
  it('a wrong amount to the wrong account is simply refused (no review)', async () => {
    thunder = () => slip({ matchedAccount: false, amountInSlip: 20, rawSlip: { transRef: 'REFX', amount: { amount: 20 }, date: new Date().toISOString() } });
    expect((await call('/pay/slip', tok('P1'), { pack: 'vip7', img: 'aGVsbG8=' })).b.error).toBe('account');
  });
  it('refused once, then "seen" by the checker: checked again, not called used', async () => {
    thunder = () => slip({ isAmountMatched: false, amountInSlip: 70, rawSlip: { transRef: 'REF1', amount: { amount: 70 }, date: new Date().toISOString() } });
    expect((await call('/pay/slip', tok('P1'), { pack: 'vip7', img: 'aGVsbG8=' })).b.error).toBe('amount');
    thunder = () => slip({ isDuplicate: true });   // (the checker says seen, our records say never paid: it goes through)
    const r = await call('/pay/slip', tok('P1'), { pack: 'vip7', img: 'aGVsbG8=' }); expect(r.b.ok).toBe(true);
    expect(save('P1').vipUntil).toBeGreaterThan(Date.now() + 6 * 86400000);
    expect((await call('/pay/slip', tok('P1'), { pack: 'vip7', img: 'aGVsbG8=' })).b.error).toBe('dup');   // (really used now)
  });
  it('a seen slip with no details and no payment of this player: "send it to the admin"', async () => {
    thunder = () => ({ error: { code: 'DUPLICATE_SLIP' } });
    expect((await call('/pay/slip', tok('P1'), { pack: 'vip7', img: 'aGVsbG8=' })).b.error).toBe('checked');
  });
  it("the admin's hand-given pack: VIP days + recorded as paid; only the admin may", async () => {
    expect((await call('/admin/payhand', tok('P1'), { id: 'P1', pack: 'vip7' })).s).not.toBe(200);
    const r = await call('/admin/payhand', tok('ADM'), { id: 'P1', pack: 'vip7', note: '19:31' }); expect(r.b.ok).toBe(true);
    expect(save('P1').vipUntil).toBeGreaterThan(Date.now() + 6 * 86400000);
    expect(db.prepare("SELECT status FROM payments WHERE id = 'P1'").get().status).toBe('ok');
    const d = await call('/admin/payhand', tok('ADM'), { id: 'P1', pack: 'd300' }); const want = packDiamonds(packOf('d300')!, true); expect(d.b.dia).toBe(want); expect(want).toBeGreaterThanOrEqual(630);   // (the first diamond pack doubles; + the 12.12 bonus while it runs)
    expect(save('P1').diamonds).toBe(want);
  });
});
