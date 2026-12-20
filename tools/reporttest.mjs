// Bug reports on the server, against a real SQLite (node:sqlite): node --no-warnings tools/reporttest.mjs
// A player sends a report with pictures and the game's details; bad input and floods are refused; only the team can
// list, read, see the pictures of, change and delete reports; the player sees how far the team got.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const W = await import(new URL('../server/worker.js', import.meta.url).href);
const E = await import(new URL('../server/econ.js', import.meta.url).href);
const db = new DatabaseSync(':memory:');
for (const s of readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8').split(';').map(x => x.trim()).filter(Boolean)) db.exec(s);
class Stmt { constructor(sql) { this.sql = sql; this.args = []; }
  bind(...a) { this.args = a; return this; }
  _st() { return db.prepare(this.sql); }
  async first() { return this._st().get(...this.args) ?? null; }
  async all() { return { results: this._st().all(...this.args) }; }
  async run() { const r = this._st().run(...this.args); return { meta: { changes: r.changes } }; } }
const DB = { prepare: s => new Stmt(s),
  async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => s._st().run(...s.args)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const env = { DB, GOOGLE_CLIENT_ID: 'x', WEB: { get: async () => null }, ZONE: { idFromName: n => n, get: () => ({ fetch: async () => new Response('{"players":[],"chat":[]}') }) } };
const sha = s => createHash('sha256').update(s).digest('hex');
for (const [g, n] of [['g1', 'Dev'], ['g2', 'Player'], ['g3', 'Other']]) {
  db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run(g, n, n.toLowerCase(), 1, 1);
}
const tokA = 'a'.repeat(64), tokB = 'b'.repeat(64), tokC = 'c'.repeat(64);
for (const [t, id] of [[tokA, 1], [tokB, 2], [tokC, 3]]) db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(t), id, Date.now() + 1e9);
db.prepare('INSERT INTO devs (account) VALUES (?)').run(1);
db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('gate', 'off')").run();
let ip = '1.1.1.1';
const call = async (tok, method, path, body, headers = {}) => {
  const h = { 'cf-connecting-ip': ip, 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari', ...headers };
  if (tok) h.Authorization = 'Bearer ' + tok;
  const r = await W.default.fetch(new Request('https://x' + path, { method, body, headers: h }), env, { waitUntil() {} });
  const ct = r.headers.get('content-type') || '';
  return { code: r.status, ct, h: r.headers, d: ct.startsWith('application/json') ? await r.json().catch(() => ({})) : null, raw: ct.startsWith('image/') ? new Uint8Array(await r.arrayBuffer()) : null };
};
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const JPG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAGAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCpRRRQfoJ//9k=';
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAFElEQVR4nGM8EVDBgA0wYRWlkwQA66oBnPz8524AAAAASUVORK5CYII=';
const ctx = { ver: 'abc1234-1', game: { zone: 'plaza', x: 412, y: 300, coins: 5000 }, screen: { win: [1170, 2532], portrait: true }, recent: [[3, 'ซื้อแล้ว']] };
const send = (tok, body) => call(tok, 'POST', '/api/report', JSON.stringify(body), { 'content-type': 'application/json' });

// --- a player sends one: text with lines, two pictures, the game's details
let r = await send(tokB, { cat: 'money', msg: 'ซื้อชุดแล้วเงินหาย\nแต่ไม่ได้ชุด <b>x</b>', ctx, imgs: [JPG, PNG] });
ok(r.code === 200 && r.d.ok && r.d.id > 0, 'a player sends a report with 2 pictures -> ' + JSON.stringify(r.d));
const id1 = r.d.id;
const row = db.prepare('SELECT * FROM reports WHERE id = ?').get(id1);
ok(row.account === 2 && row.cat === 'money' && row.imgs === 2 && row.status === 'new', 'stored: the player, the kind, 2 pictures, new');
ok(row.msg.includes('\n') && row.msg.includes('<b>x</b>'), 'the text keeps its lines (shown escaped in the back office)');
const c = JSON.parse(row.ctx);
ok(c.game.zone === 'plaza' && c.ver === 'abc1234-1' && c.platform === 'iOS' && /iPhone/.test(c.ua), 'the game\'s details kept, the server adds the browser and the device kind');
ok(!/1\.1\.1\.1/.test(JSON.stringify(row)), 'the connection\'s address is not kept (only a hash of it and the day)');
ok(db.prepare('SELECT COUNT(*) AS n FROM report_imgs WHERE report = ?').get(id1).n === 2, 'both pictures stored');

// --- bad input
r = await send(tokB, { cat: 'bug', msg: 'ab' });
ok(r.code === 400 && r.d.error === 'msg', 'too short: refused');
r = await send(tokB, { cat: 'bug', msg: 'four pictures', imgs: [JPG, JPG, JPG, JPG] });
ok(r.code === 400 && r.d.error === 'imgs', 'more than 3 pictures: refused');
r = await send(tokB, { cat: 'bug', msg: 'not a picture', imgs: [Buffer.from('<script>alert(1)</script>').toString('base64')] });
ok(r.code === 400 && r.d.error === 'img', 'a "picture" that is not JPEG / PNG / WebP: refused');
r = await send(tokB, { cat: 'bug', msg: 'broken base64', imgs: ['/9j/4AAQ@@@###'] });
ok(r.code === 400 && r.d.error === 'img', 'not base64: refused');
r = await send(tokB, { cat: 'bug', msg: 'huge picture', imgs: ['/9j/' + 'A'.repeat(1000000)] });
ok(r.code === 413, 'a picture over the limit: refused -> ' + r.code);
r = await call(tokB, 'POST', '/api/report', '{"msg":"' + 'x'.repeat(3300000) + '"}', { 'content-type': 'application/json' });
ok(r.code === 413, 'a body over the limit: refused -> ' + r.code);
r = await call(tokB, 'POST', '/api/report', 'not json', { 'content-type': 'application/json' });
ok(r.code === 400, 'not JSON: refused');
r = await send(tokB, { cat: 'hack', msg: 'unknown kind', ctx: [1, 2] });
ok(r.code === 200 && db.prepare('SELECT cat, ctx FROM reports WHERE id = ?').get(r.d.id).cat === 'other', 'an unknown kind becomes "other"');
const nRefused = db.prepare('SELECT COUNT(*) AS n FROM reports').get().n;
ok(nRefused === 2, 'refused ones left nothing behind (' + nRefused + ' reports)');

// --- floods: 6 an hour per player (or connection)
let codes = [];
for (let i = 0; i < 6; i++) codes.push((await send(tokB, { cat: 'bug', msg: 'flood ' + i })).code);
ok(codes.slice(0, 4).every(x => x === 200) && codes.slice(4).every(x => x === 429), 'the 7th report in an hour is refused -> ' + codes);
ip = '2.2.2.2';
r = await send(tokB, { cat: 'bug', msg: 'same player, other network' });
ok(r.code === 429, 'the same player from another network: still refused');
r = await send(tokC, { cat: 'bug', msg: 'another player' });
ok(r.code === 200, 'another player is not held up');
// a stranger (not signed in) can report too: a sign-in problem may be the bug
ip = '3.3.3.3';
r = await send('', { cat: 'stuck', msg: 'เข้าเกมไม่ได้ ค้างหน้าโหลด', imgs: [PNG] });
ok(r.code === 200 && db.prepare('SELECT account FROM reports WHERE id = ?').get(r.d.id).account === null, 'a stranger can report (no account)');
const idAnon = r.d.id;

// --- only the team
r = await call(tokB, 'GET', '/api/admin/reports');
ok(r.code === 403, 'a player cannot list reports');
r = await call(tokB, 'GET', '/api/admin/report_img?id=' + id1 + '&n=0');
ok(r.code === 403, 'a player cannot see the pictures');
r = await call('', 'GET', '/api/admin/report?id=' + id1);
ok(r.code === 401, 'nobody signed in: nothing');
r = await call(tokB, 'POST', '/api/admin/report', JSON.stringify({ id: id1, status: 'done' }));
ok(r.code === 403 && db.prepare('SELECT status FROM reports WHERE id = ?').get(id1).status === 'new', 'a player cannot change a report');

// --- the team's list
r = await call(tokA, 'GET', '/api/admin/reports');
ok(r.code === 200 && r.d.reports.length === 8, 'the team lists every report -> ' + (r.d.reports || []).length);
const first = r.d.reports.find(x => x.id === id1);
ok(first && first.name === 'Player' && first.zone === 'plaza' && first.ver === 'abc1234-1' && first.platform === 'iOS' && first.imgs === 2, 'a list row: the player, zone, version, device, pictures');
ok(r.d.counts.new === 8, 'counted by status -> ' + JSON.stringify(r.d.counts));
r = await call(tokA, 'GET', '/api/admin/reports?q=' + encodeURIComponent('เงินหาย'));
ok(r.d.reports.length === 1 && r.d.reports[0].id === id1, 'search by the text');
r = await call(tokA, 'GET', '/api/admin/reports?q=%23' + id1);
ok(r.d.reports.length === 1 && r.d.reports[0].id === id1, 'search by the report number');
r = await call(tokA, 'GET', '/api/admin/reports?q=other');
ok(r.d.reports.length === 1 && r.d.reports[0].account === 3, 'search by the player\'s name');

// --- one report in full: what was logged for that player around then
db.prepare('INSERT INTO logs (at, kind, account, src, msg, ctx) VALUES (?, ?, ?, ?, ?, ?)').run(Date.now() - 60000, 'error', 2, 'x', 'SCRIPT ERROR: buy failed', '/ | 390x844 | plaza / ร้านเสื้อผ้า');
db.prepare('INSERT INTO logs (at, kind, account, src, msg, ctx) VALUES (?, ?, ?, ?, ?, ?)').run(Date.now() - 5 * 3600e3, 'error', 2, 'x', 'old error', '');
db.prepare('INSERT INTO gstate (account, ver, data, updated) VALUES (?, ?, ?, ?)').run(2, 1, JSON.stringify({ ...E.fresh(Date.now()), coins: 4200 }), Date.now());
r = await call(tokA, 'GET', '/api/admin/report?id=' + id1);
ok(r.code === 200 && r.d.report.msg.startsWith('ซื้อชุดแล้วเงินหาย') && JSON.parse(r.d.report.ctx).game.x === 412, 'the team reads the whole report and its details');
ok(r.d.near.length === 1 && r.d.near[0].msg.includes('buy failed'), 'with the errors logged for that player in the hour before');
ok(r.d.pics.length === 2 && r.d.pics[0].mime === 'image/jpeg' && r.d.pics[1].mime === 'image/png', 'and the pictures\' list');
ok(r.d.now_state && r.d.now_state.coins === 4200, 'and the player\'s save as it is now');
ok(r.d.others.length >= 4, 'and the player\'s other reports');
ok(r.d.report.src === undefined, 'the connection hash is not sent to the back office');
r = await call(tokA, 'GET', '/api/admin/report_img?id=' + id1 + '&n=0');
ok(r.code === 200 && r.ct === 'image/jpeg' && r.h.get('x-content-type-options') === 'nosniff' && /sandbox/.test(r.h.get('content-security-policy') || ''), 'a picture comes back as a JPEG, never sniffed as a page');
ok(r.raw && r.raw.length === Buffer.from(JPG, 'base64').length && r.raw[0] === 0xff, 'the same bytes as sent');
r = await call(tokA, 'GET', '/api/admin/report_img?id=' + id1 + '&n=1');
ok(r.code === 200 && r.ct === 'image/png', 'the second picture is a PNG');
r = await call(tokA, 'GET', '/api/admin/report_img?id=' + id1 + '&n=7');
ok(r.code === 404, 'no such picture: 404');

// --- the team works on it; the player sees how far it got
r = await call(tokA, 'POST', '/api/admin/report', JSON.stringify({ id: id1, status: 'fixing', note: 'ราคาชุดหักซ้ำ แก้ใน econ.js' }));
ok(r.d.ok, 'the team marks it "fixing" with a note');
r = await call(tokA, 'GET', '/api/admin/report?id=' + id1);
ok(r.d.report.status === 'fixing' && r.d.report.note.includes('econ.js') && r.d.report.handler === 'Dev', 'status, note and who handled it');
r = await call(tokA, 'POST', '/api/admin/report', JSON.stringify({ id: id1, status: 'nonsense' }));
ok(r.code === 400, 'an unknown status (and nothing else): refused');
const newest = db.prepare('SELECT MAX(id) AS id FROM reports WHERE account = 2').get().id;
await call(tokA, 'POST', '/api/admin/report', JSON.stringify({ id: newest, status: 'done' }));
r = await call(tokB, 'GET', '/api/report/mine');
ok(r.code === 200 && r.d.reports[0].id === newest && r.d.reports[0].status === 'done', 'the player sees "done" on their newest report');
ok(r.d.reports.length <= 5 && r.d.reports.every(x => x.note === undefined), 'only their last 5, without the team\'s notes');
r = await call(tokC, 'GET', '/api/report/mine');
ok(r.d.reports.length === 1 && r.d.reports[0].msg === 'another player', 'another player sees only their own');
r = await call(tokA, 'GET', '/api/admin/overview');
ok(r.code === 200 && r.d.reports24 === 8 && r.d.reports_new === 6 && r.d.reports_fixing === 1, 'the overview counts them -> ' + [r.d.reports24, r.d.reports_new, r.d.reports_fixing]);

// --- deleting, and old ones going
r = await call(tokA, 'POST', '/api/admin/report', JSON.stringify({ id: idAnon, delete: true }));
ok(r.d.ok && !db.prepare('SELECT 1 AS x FROM reports WHERE id = ?').get(idAnon) && !db.prepare('SELECT 1 AS x FROM report_imgs WHERE report = ?').get(idAnon), 'deleted with its picture');
db.prepare('UPDATE reports SET at = ? WHERE id = ?').run(Date.now() - 91 * 864e5, id1);
r = await call(tokB, 'GET', '/api/report/mine');
const before = db.prepare('SELECT COUNT(*) AS n FROM report_imgs').get().n;
// trimReports runs now and then after a report; run it the same way until it has
for (let i = 0; i < 400 && db.prepare('SELECT 1 AS x FROM reports WHERE id = ?').get(id1); i++) {
  ip = '9.9.' + (i % 250) + '.' + Math.floor(i / 250);
  await send('', { cat: 'other', msg: 'filler ' + i });
}
ok(!db.prepare('SELECT 1 AS x FROM reports WHERE id = ?').get(id1) && !db.prepare('SELECT 1 AS x FROM report_imgs WHERE report = ?').get(id1), 'a report over 90 days old goes, with its pictures (had ' + before + ')');

// --- the database never fills up (the game's saves live there too): each picture's size is kept, everyone together
// sends at most 200 reports an hour, all pictures stay under 150 MB (older reports lose theirs first) and at most
// 5000 reports are kept
const sendPic = tag => { ip = '7.7.7.' + tag; return send('', { cat: 'bug', msg: 'with a picture ' + tag, imgs: [JPG] }); };
r = await sendPic(1);
ok(r.d.ok && db.prepare('SELECT size FROM report_imgs WHERE report = ?').get(r.d.id).size === JPG.length, "each picture's size is kept");
const ins = db.prepare("INSERT INTO reports (at, account, src, cat, msg, ctx, imgs, status, updated) VALUES (?, NULL, ?, 'other', ?, '{}', 0, 'new', ?)");
const hourNow = db.prepare('SELECT COUNT(*) AS n FROM reports WHERE at > ?').get(Date.now() - 3600e3).n;
for (let i = hourNow; i < 200; i++) ins.run(Date.now() - 60e3, 'flood' + i, 'flood', Date.now());
r = await sendPic(2);
ok(r.code === 429 && r.d.error === 'busy', '200 reports from everyone in the last hour: the next one waits');
db.prepare("DELETE FROM reports WHERE msg = 'flood'").run();
// three older reports with (pretend) 60 MB of pictures each: with the newest report, only two of them fit in 150 MB
const big = [];
for (let k = 0; k < 3; k++) {
  const id = Number(ins.run(Date.now() - 2 * 864e5, 'big' + k, 'big ' + k, Date.now()).lastInsertRowid);
  db.prepare('UPDATE reports SET imgs = 1 WHERE id = ?').run(id);
  db.prepare("INSERT INTO report_imgs (report, n, mime, size, data) VALUES (?, 0, 'image/jpeg', ?, ?)").run(id, 60e6, JPG);
  big.push(id);
}
r = await sendPic(3);
const left = id => db.prepare('SELECT imgs FROM reports WHERE id = ?').get(id).imgs + '/' + db.prepare('SELECT COUNT(*) AS n FROM report_imgs WHERE report = ?').get(id).n;
ok(r.d.ok && left(r.d.id) === '1/1' && left(big[2]) === '1/1' && left(big[1]) === '1/1' && left(big[0]) === '0/0',
  'pictures over 150 MB in all: the oldest report loses its pictures, newer ones keep theirs -> ' + [r.d.id, big[2], big[1], big[0]].map(left));
ok(db.prepare('SELECT COALESCE(SUM(size), 0) AS s FROM report_imgs').get().s <= 150e6, 'all pictures together stay under 150 MB');
const lastOld = db.prepare('SELECT MAX(id) AS id FROM reports').get().id;
db.exec('BEGIN');
for (let i = 0; i < 5000; i++) ins.run(Date.now() - 2 * 864e5, 'many' + i, 'many ' + i, Date.now());
db.exec('COMMIT');
r = await sendPic(4);
const total = db.prepare('SELECT COUNT(*) AS n FROM reports').get().n;
ok(r.d.ok && total === 5000 && !db.prepare('SELECT 1 AS x FROM reports WHERE id <= ?').get(lastOld) && db.prepare('SELECT 1 AS x FROM reports WHERE id = ?').get(r.d.id),
  'at most 5000 reports: the oldest go first, the newest stays -> ' + total);
ok(db.prepare('SELECT COUNT(*) AS n FROM report_imgs WHERE report NOT IN (SELECT id FROM reports)').get().n === 0, 'no picture is left without its report');

console.log(bad ? `REPORTTEST FAIL (${bad} failed)` : 'REPORTTEST PASS');
process.exit(bad ? 1 : 0);
