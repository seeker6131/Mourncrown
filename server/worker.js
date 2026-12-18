// City Life online server (Cloudflare Worker): https://lifecityth.com (also citylife.<subdomain>.workers.dev, which sends players on)
//  - serves the web build from KV (WEB): big files are stored gzipped and unzipped on the way out
//  - /api/auth/google: Google sign-in (ID token checked with Google), gives a session token
//  - /api/auth/guest: a beta account without Google (only this browser keeps its token); off when GUEST = "off"
//  - /api/auth/link: a guest account links a Google sign-in and keeps its character
//  - /api/me, /api/save, /api/name: the account's character name and save (opaque Godot blob)
//  - /api/ws?zone=..: one Durable Object per zone relays positions, looks, chat and emotes between players
//  - /api/log: browsers send game errors and player bug reports; /admin + /api/admin/*: the back office (developer accounts only)
// Bindings: WEB (KV), DB (D1), ZONE (Durable Object class Zone), GOOGLE_CLIENT_ID (text)

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', wasm: 'application/wasm', pck: 'application/octet-stream', ico: 'image/x-icon', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', woff: 'font/woff', css: 'text/css; charset=utf-8' };
const typeOf = k => TYPES[(k.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const FRESH = /(^|\/)(index\.html|version\.json|manifest\.webmanifest|admin\.js|admin\.css)$/;
const ZONES = ['downtown', 'park', 'fishing', 'vip', 'suburb', 'jail', 'immigration', 'plaza'];   // not the farm: everyone has their own
const WORLD_MAX_X = 2560;   // the plaza is four screens wide
const SAVE_MAX = 256 * 1024;
const ZONE_CAP = 150;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

// names: Thai / English letters, digits, _ ; 2-16 characters; a small rude-word list
const BAD = ['fuck', 'shit', 'bitch', 'dick', 'admin', 'แอดมิน', 'เหี้ย', 'ควย', 'สัส', 'เย็ด', 'ระยำ', 'หี', 'แตด'];
function cleanName(s) {
  const n = String(s ?? '').normalize('NFC').trim();
  if (!/^[\u0E00-\u0E7FA-Za-z0-9_]{2,16}$/.test(n)) return null;
  const low = n.toLowerCase();
  return BAD.some(b => low.includes(b)) ? null : n;
}
function cleanText(s) {
  let t = String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 60);
  for (const b of BAD) if (b !== 'admin' && b !== 'แอดมิน') t = t.split(b).join('*'.repeat(b.length));
  return t;
}

// developer accounts: SHA-256 of "citylife-dev:" + their Google email (the addresses themselves are not kept here)
const DEV_EMAIL_HASHES = [
  'e23a8d57039c711f4b2a236a436d55d0affaf8367824b94e122ac9f94e6daa27',
  '915d77f318f6a308486266eaca3c2bd1dad52bfc0a81a86a4e382cab70c42d27',
  'b0b62439816b975e1df338c1b8d124119ca15a1b424f87dbe9f9125de011a172'
];

async function googleSub(env, credential) {
  if (!env.GOOGLE_CLIENT_ID || !credential || credential.length > 4096) return null;
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
  if (!r.ok) return null;
  const t = await r.json();
  if (t.aud !== env.GOOGLE_CLIENT_ID) return null;
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(t.iss ?? '')) return null;
  if (Number(t.exp) * 1000 < Date.now() || !t.sub) return null;
  const email = String(t.email_verified) === 'true' ? String(t.email || '').toLowerCase() : '';
  const dev = email !== '' && DEV_EMAIL_HASHES.includes(await sha256('citylife-dev:' + email));
  return { sub: String(t.sub), dev, wl: email ? await sha256('citylife-wl:' + email) : '', hint: maskEmail(email) };
}

// "abcdef@gmail.com" -> "ab***@gmail.com": enough for the team to tell applicants apart, not the address
function maskEmail(e) {
  const i = e.indexOf('@');
  if (i < 1) return '';
  return e.slice(0, Math.min(2, i)) + '***' + e.slice(i);
}
function platformOf(req) {
  const ua = req.headers.get('user-agent') || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Macintosh/i.test(ua) && /Mobile|Touch/i.test(ua)) return 'iOS';
  return 'PC';
}

function randomHex(n) {
  const b = new Uint8Array(n); crypto.getRandomValues(b);
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// the session's account, from "Authorization: Bearer <token>" or ?token=
async function account(env, req, url) {
  const h = req.headers.get('authorization') || '';
  const tok = h.startsWith('Bearer ') ? h.slice(7) : (url.searchParams.get('token') || '');
  if (!/^[0-9a-f]{64}$/.test(tok)) return null;
  const row = await env.DB.prepare('SELECT a.id, a.name FROM sessions s JOIN accounts a ON a.id = s.account WHERE s.token = ? AND s.expires > ?')
    .bind(await sha256(tok), Date.now()).first();
  return row || null;
}


// ---------------------------------------------------------------- back office (/admin)
const LOG_KINDS = ['error', 'report'];
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').slice(0, n);

async function addLog(env, kind, msg, ctx, accountId, src) {
  await env.DB.prepare('INSERT INTO logs (at, kind, account, src, msg, ctx) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(Date.now(), kind, accountId ?? null, src ?? null, clip(msg, 800), clip(ctx, 400)).run();
  if (Math.random() < 0.02) {   // keep 30 days and at most 5000 lines
    await env.DB.prepare('DELETE FROM logs WHERE at < ? OR id <= (SELECT MAX(id) FROM logs) - 5000').bind(Date.now() - 30 * 864e5).run();
  }
}

// ---------------------------------------------------------------- closed beta whitelist
// While the gate is on, only developer accounts and whitelisted accounts can play (every game call and the
// zone sockets are refused for anyone else). A Google address can be invited before its account exists.
const WL_MAX = 100;
async function gateOn(env) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'gate'").first();
  return !r || r.v !== 'off';
}
async function allowed(env, accId) {
  if (!(await gateOn(env))) return true;
  return !!(await env.DB.prepare('SELECT 1 AS ok FROM whitelist WHERE account = ? UNION SELECT 1 FROM devs WHERE account = ?').bind(accId, accId).first());
}
// a Google sign-in whose address was invited: the account joins the whitelist
async function claimInvite(env, accId, wl) {
  if (!wl) return;
  const inv = await env.DB.prepare('SELECT note FROM wl_emails WHERE hash = ?').bind(wl).first();
  if (!inv) return;
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO whitelist (account, added, note) VALUES (?, ?, ?)').bind(accId, Date.now(), inv.note || ''),
    env.DB.prepare('DELETE FROM wl_emails WHERE hash = ?').bind(wl),
  ]);
}
async function applyOpen(env) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'apply'").first();
  return !r || r.v !== 'off';
}
async function wlCount(env) {
  const r = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM whitelist WHERE account NOT IN (SELECT account FROM devs)) + (SELECT COUNT(*) FROM wl_emails) AS n').first();
  return r ? r.n : 0;
}

async function isDev(env, accId) {
  return !!(await env.DB.prepare('SELECT 1 AS d FROM devs WHERE account = ?').bind(accId).first());
}

// every zone's players and recent chat (asked from each zone's Durable Object)
async function zonesLive(env) {
  return Promise.all(ZONES.map(async z => {
    try {
      const r = await env.ZONE.get(env.ZONE.idFromName(z)).fetch(new Request('https://zone/' + z + '/stats', { headers: { 'x-admin': '1' } }));
      const d = await r.json();
      return { zone: z, players: d.players || [], chat: d.chat || [] };
    } catch (e) { return { zone: z, players: [], chat: [], error: String(e.message || e) }; }
  }));
}

async function adminApi(req, env, url, acc) {
  const p = url.pathname;
  const DB = env.DB;
  const now = Date.now();
  if (p === '/api/admin/overview') {
    const t0 = Date.now();
    const one = async (sql, ...b) => (await DB.prepare(sql).bind(...b).first()) || {};
    const accounts = await one('SELECT COUNT(*) AS n, SUM(name IS NOT NULL) AS named FROM accounts');
    const dbMs = Date.now() - t0;
    const active24 = await one('SELECT COUNT(*) AS n FROM accounts WHERE seen > ?', now - 864e5);
    const active7 = await one('SELECT COUNT(*) AS n FROM accounts WHERE seen > ?', now - 7 * 864e5);
    const new24 = await one('SELECT COUNT(*) AS n FROM accounts WHERE created > ?', now - 864e5);
    const saves = await one('SELECT COUNT(*) AS n, SUM(LENGTH(data)) AS bytes FROM saves');
    const devs = await one('SELECT COUNT(*) AS n FROM devs');
    const sessions = await one('SELECT COUNT(*) AS n FROM sessions WHERE expires > ?', now);
    const logs = (await DB.prepare('SELECT kind, COUNT(*) AS n FROM logs WHERE at > ? GROUP BY kind').bind(now - 864e5).all()).results;
    const days = (await DB.prepare("SELECT CAST((created - ?) / 86400000 AS INTEGER) AS d, COUNT(*) AS n FROM accounts WHERE created > ? GROUP BY d").bind(now - 14 * 864e5, now - 14 * 864e5).all()).results;
    const t1 = Date.now();
    const kvOk = !!(await env.WEB.get('index.html', 'stream').then(s => { if (s) s.cancel(); return s; }));
    const kvMs = Date.now() - t1;
    const zones = await zonesLive(env);
    return json({ now, db_ms: dbMs, kv_ok: kvOk, kv_ms: kvMs, google: !!env.GOOGLE_CLIENT_ID, colo: (req.cf && req.cf.colo) || '',
      accounts: accounts.n || 0, named: accounts.named || 0, active24: active24.n || 0, active7: active7.n || 0, new24: new24.n || 0,
      saves: saves.n || 0, save_bytes: saves.bytes || 0, devs: devs.n || 0, sessions: sessions.n || 0,
      logs24: Object.fromEntries(logs.map(r => [r.kind, r.n])), signups14: days,
      zones: zones.map(z => ({ zone: z.zone, players: z.players, error: z.error })) });
  }
  if (p === '/api/admin/players') {
    const q = clip(url.searchParams.get('q'), 20).trim().toLowerCase();
    const rows = (await DB.prepare(
      `SELECT a.id, a.name, a.created, a.seen, LENGTH(s.data) AS save_bytes, st.data AS stats, st.updated AS stats_at,
              (SELECT 1 FROM devs d WHERE d.account = a.id) AS dev
       FROM accounts a LEFT JOIN saves s ON s.account = a.id LEFT JOIN stats st ON st.account = a.id
       WHERE (? = '' OR a.name_key LIKE ? OR CAST(a.id AS TEXT) = ?)
       ORDER BY a.seen DESC LIMIT 200`).bind(q, '%' + q + '%', q).all()).results;
    return json({ players: rows.map(r => ({ ...r, dev: !!r.dev, stats: r.stats ? JSON.parse(r.stats) : null })) });
  }
  if (p === '/api/admin/logs' && req.method === 'GET') {
    const kind = url.searchParams.get('kind') || '';
    const rows = (await DB.prepare(
      `SELECT l.id, l.at, l.kind, l.msg, l.ctx, l.account, a.name FROM logs l LEFT JOIN accounts a ON a.id = l.account
       WHERE (? = '' OR l.kind = ?) ORDER BY l.id DESC LIMIT 300`).bind(kind, kind).all()).results;
    return json({ logs: rows });
  }
  if (p === '/api/admin/logs/delete' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    if (body.all) await DB.prepare('DELETE FROM logs WHERE (? = \'\' OR kind = ?)').bind(String(body.kind || ''), String(body.kind || '')).run();
    else await DB.prepare('DELETE FROM logs WHERE id = ?').bind(Number(body.id) || 0).run();
    return json({ ok: true });
  }
  if (p === '/api/admin/chat') {
    const zones = await zonesLive(env);
    return json({ zones: zones.map(z => ({ zone: z.zone, chat: z.chat })) });
  }
  if (p === '/api/admin/announce' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const text = clip(body.text, 120).trim();
    if (!text) return json({ error: 'text' }, 400);
    await Promise.all(ZONES.map(z => env.ZONE.get(env.ZONE.idFromName(z)).fetch(new Request('https://zone/' + z + '/news', {
      method: 'POST', headers: { 'x-admin': '1' }, body: JSON.stringify({ text }) })).catch(() => null)));
    await addLog(env, 'news', text, '', acc.id, null);
    return json({ ok: true });
  }
  if (p === '/api/admin/whitelist' && req.method === 'GET') {
    const list = (await DB.prepare(
      `SELECT w.account, w.added, w.note, a.name, a.seen, (SELECT 1 FROM glinks g WHERE g.account = w.account) AS google,
              (SELECT hint FROM ahint h WHERE h.account = w.account) AS hint
       FROM whitelist w LEFT JOIN accounts a ON a.id = w.account WHERE w.account NOT IN (SELECT account FROM devs) ORDER BY w.added DESC`).all()).results;
    const invites = (await DB.prepare('SELECT substr(hash, 1, 10) AS id, added, note FROM wl_emails ORDER BY added DESC').all()).results;
    const apps = (await DB.prepare(
      `SELECT p.account, p.at, p.platform, h.hint FROM applications p LEFT JOIN ahint h ON h.account = p.account
       WHERE p.account NOT IN (SELECT account FROM whitelist) ORDER BY p.at`).all()).results;
    return json({ gate: await gateOn(env), apply: await applyOpen(env), max: WL_MAX, used: await wlCount(env), list, invites, apps });
  }
  if (p === '/api/admin/whitelist' && req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const note = clip(b.note, 40).trim();
    if (b.gate === 'on' || b.gate === 'off') {
      await DB.prepare("INSERT INTO settings (k, v) VALUES ('gate', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(b.gate).run();
      await addLog(env, 'news', 'whitelist gate ' + b.gate, '', acc.id, null);
      return json({ ok: true });
    }
    if (b.apply === 'on' || b.apply === 'off') {
      await DB.prepare("INSERT INTO settings (k, v) VALUES ('apply', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(b.apply).run();
      return json({ ok: true });
    }
    if (b.reject_id) { await DB.prepare('DELETE FROM applications WHERE account = ?').bind(Number(b.reject_id) || 0).run(); return json({ ok: true }); }
    if (b.approve_id) {
      if ((await wlCount(env)) >= WL_MAX) return json({ error: 'full', max: WL_MAX }, 409);
      const id = Number(b.approve_id) || 0;
      const ap = await DB.prepare('SELECT platform FROM applications WHERE account = ?').bind(id).first();
      if (!ap) return json({ error: 'no_account' }, 404);
      await DB.batch([
        DB.prepare('INSERT OR IGNORE INTO whitelist (account, added, note) VALUES (?, ?, ?)').bind(id, now, 'สมัคร ' + (ap.platform || '')),
        DB.prepare('DELETE FROM applications WHERE account = ?').bind(id),
      ]);
      return json({ ok: true });
    }
    if (b.remove_id) { await DB.prepare('DELETE FROM whitelist WHERE account = ?').bind(Number(b.remove_id) || 0).run(); return json({ ok: true }); }
    if (b.remove_invite) { await DB.prepare('DELETE FROM wl_emails WHERE substr(hash, 1, 10) = ?').bind(String(b.remove_invite).slice(0, 10)).run(); return json({ ok: true }); }
    if ((await wlCount(env)) >= WL_MAX) return json({ error: 'full', max: WL_MAX }, 409);
    if (b.add_id) {
      const id = Number(b.add_id) || 0;
      const a = await DB.prepare('SELECT id FROM accounts WHERE id = ?').bind(id).first();
      if (!a) return json({ error: 'no_account' }, 404);
      await DB.prepare('INSERT OR IGNORE INTO whitelist (account, added, note) VALUES (?, ?, ?)').bind(id, now, note).run();
      return json({ ok: true });
    }
    if (b.add_email) {
      const email = String(b.add_email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: 'email' }, 400);
      const hash = await sha256('citylife-wl:' + email);   // the address itself is not stored
      await DB.prepare('INSERT OR IGNORE INTO wl_emails (hash, added, note) VALUES (?, ?, ?)').bind(hash, now, note).run();
      return json({ ok: true });
    }
    return json({ error: 'what' }, 400);
  }
  return json({ error: 'not_found' }, 404);
}


// ---------------------------------------------------------------- bank
// The bank balance lives here, never in the game save. Every move has an op id (made by the game, kept
// per account): the same op sent again changes nothing, so a retry after a lost answer is safe.
// Deposit: rides on the save that takes the money out of the wallet, in one transaction (/api/save, x-bank).
// Withdrawal: taken from the balance at once and held as "not yet applied" until a save says the wallet
// has it (x-bank ack); until then /api/me hands it back to the game, so closing the game never loses it.
const BANK_MAX = 2000000000;
const bankOp = (accId, op) => (/^[a-f0-9]{8,32}$/.test(String(op || '')) ? accId + ':' + op : '');
const bankInt = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 && n <= BANK_MAX ? n : -1; };
// withdrawal fee: 1% of coins (at least 1), 1% of gold (rounded down, so small gold amounts are free)
const bankFee = (c, g) => ({ c: c > 0 ? Math.max(1, Math.ceil(c / 100)) : 0, g: Math.floor(g / 100) });

async function bankState(env, accId, history) {
  const b = await env.DB.prepare('SELECT coins, gold FROM bank WHERE account = ?').bind(accId).first();
  const pend = await env.DB.prepare("SELECT op, coins, gold FROM bank_log WHERE account = ? AND kind = 'out' AND posted = 1 AND applied = 0").bind(accId).all();
  const out = {
    coins: b ? b.coins : 0, gold: b ? b.gold : 0,
    pending: (pend.results || []).map(r => ({ op: r.op.slice(r.op.indexOf(':') + 1), coins: r.coins, gold: r.gold })),
  };
  if (history) {
    const h = await env.DB.prepare('SELECT kind, coins, gold, fee_coins, fee_gold, at FROM bank_log WHERE account = ? AND posted = 1 ORDER BY at DESC LIMIT 12').bind(accId).all();
    out.history = h.results || [];
  }
  return out;
}

// the statements that post deposits and confirm withdrawals carried by a save (run in the save's transaction)
function bankSaveStatements(env, accId, hdr) {
  const st = [];
  let o; try { o = JSON.parse(hdr || '{}'); } catch (e) { return st; }
  if (!o || typeof o !== 'object') return st;
  const now = Date.now();
  const deps = Array.isArray(o.dep) ? o.dep.slice(0, 20) : [];
  if (deps.length) st.push(env.DB.prepare('INSERT OR IGNORE INTO bank (account, coins, gold, updated) VALUES (?, 0, 0, ?)').bind(accId, now));
  for (const d of deps) {
    const op = bankOp(accId, d && d.op), c = bankInt(d && d.c), g = bankInt(d && d.g);
    if (!op || c < 0 || g < 0 || c + g === 0) continue;
    st.push(env.DB.prepare("INSERT OR IGNORE INTO bank_log (op, account, kind, coins, gold, at) VALUES (?, ?, 'in', ?, ?, ?)").bind(op, accId, c, g, now));
    st.push(env.DB.prepare("UPDATE bank SET coins = MIN(?, coins + (SELECT coins FROM bank_log WHERE op = ?)), gold = MIN(?, gold + (SELECT gold FROM bank_log WHERE op = ?)), updated = ? WHERE account = ? AND EXISTS (SELECT 1 FROM bank_log WHERE op = ? AND account = ? AND kind = 'in' AND posted = 0)")
      .bind(BANK_MAX, op, BANK_MAX, op, now, accId, op, accId));
    st.push(env.DB.prepare("UPDATE bank_log SET posted = 1, applied = 1 WHERE op = ? AND account = ? AND kind = 'in'").bind(op, accId));
  }
  const acks = Array.isArray(o.ack) ? o.ack.slice(0, 50) : [];
  for (const a of acks) {
    const op = bankOp(accId, a);
    if (op) st.push(env.DB.prepare("UPDATE bank_log SET applied = 1 WHERE op = ? AND account = ? AND kind = 'out'").bind(op, accId));
  }
  return st;
}

async function api(req, env, url) {
  const p = url.pathname;
  if (p === '/api/health') return json({ ok: true, game: 'citylife', google: !!env.GOOGLE_CLIENT_ID });
  if (p === '/api/config') return json({ google_client_id: env.GOOGLE_CLIENT_ID || '', gate: await gateOn(env), apply: await applyOpen(env) });

  if (p === '/api/auth/google' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const g = await googleSub(env, body.credential);
    if (!g) return json({ error: 'google' }, 401);
    const gid = await sha256('g:' + g.sub);   // the Google id itself is not stored
    let acc = await env.DB.prepare('SELECT id, name FROM accounts WHERE google = ?').bind(gid).first();
    if (!acc) {
      await env.DB.prepare('INSERT INTO accounts (google, created, seen) VALUES (?, ?, ?)').bind(gid, Date.now(), Date.now()).run();
      acc = await env.DB.prepare('SELECT id, name FROM accounts WHERE google = ?').bind(gid).first();
    }
    if (g.dev) await env.DB.prepare('INSERT OR IGNORE INTO devs (account) VALUES (?)').bind(acc.id).run();
    await env.DB.prepare('INSERT OR IGNORE INTO glinks (account) VALUES (?)').bind(acc.id).run();
    await claimInvite(env, acc.id, g.wl);
    if (g.hint) await env.DB.prepare('INSERT INTO ahint (account, hint) VALUES (?, ?) ON CONFLICT(account) DO UPDATE SET hint = excluded.hint').bind(acc.id, g.hint).run();
    const tok = randomHex(32);
    await env.DB.prepare('INSERT INTO sessions (token, account, expires) VALUES (?, ?, ?)').bind(await sha256(tok), acc.id, Date.now() + 60 * 864e5).run();
    return json({ token: tok, name: acc.name || '' });
  }

  if (p === '/api/auth/guest' && req.method === 'POST') {
    if (env.GUEST === 'off') return json({ error: 'guest_off' }, 403);
    const gid = 'guest:' + await sha256('guest:' + randomHex(16));
    const r = await env.DB.prepare('INSERT INTO accounts (google, created, seen) VALUES (?, ?, ?) RETURNING id').bind(gid, Date.now(), Date.now()).first();
    const tok = randomHex(32);
    await env.DB.prepare('INSERT INTO sessions (token, account, expires) VALUES (?, ?, ?)').bind(await sha256(tok), r.id, Date.now() + 60 * 864e5).run();
    return json({ token: tok, name: '' });
  }

  if (p === '/api/log' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const kind = LOG_KINDS.includes(body.kind) ? body.kind : 'error';
    if (!body.msg) return json({ error: 'msg' }, 400);
    const ip = req.headers.get('cf-connecting-ip') || '';
    const src = await sha256('log:' + ip + ':' + new Date().toISOString().slice(0, 10));
    const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM logs WHERE src = ? AND at > ?').bind(src, Date.now() - 600e3).first();
    if (recent && recent.n >= 30) return json({ ok: false, error: 'busy' }, 429);
    const who = await account(env, req, url);
    const ctx = clip(body.ctx, 300) + ' | ' + clip(req.headers.get('user-agent'), 120);
    await addLog(env, kind, body.msg, ctx, who ? who.id : null, src);
    return json({ ok: true });
  }

  const acc = await account(env, req, url);
  if (!acc) return json({ error: 'auth' }, 401);
  if (p.startsWith('/api/admin/')) {
    if (!(await isDev(env, acc.id))) return json({ error: 'not_dev' }, 403);
    return adminApi(req, env, url, acc);
  }
  // closed beta: apply with the Google account you are signed in with (one tap, no form)
  if (p === '/api/cbt/apply' && req.method === 'POST') {
    if (await allowed(env, acc.id)) return json({ ok: true, approved: true });
    if (!(await env.DB.prepare('SELECT 1 AS g FROM glinks WHERE account = ?').bind(acc.id).first())) return json({ error: 'google' }, 403);
    if (!(await applyOpen(env))) return json({ error: 'closed' }, 403);
    await env.DB.prepare('INSERT OR IGNORE INTO applications (account, at, platform) VALUES (?, ?, ?)').bind(acc.id, Date.now(), platformOf(req)).run();
    return json({ ok: true, applied: true });
  }
  // closed beta: not on the whitelist = no game at all (linking Google stays open: it may carry an invite)
  if (p !== '/api/auth/link' && !(await allowed(env, acc.id))) {
    const ap = await env.DB.prepare('SELECT 1 AS a FROM applications WHERE account = ?').bind(acc.id).first();
    const gl = await env.DB.prepare('SELECT 1 AS g FROM glinks WHERE account = ?').bind(acc.id).first();
    return json({ error: 'whitelist', id: acc.id, applied: !!ap, google: !!gl, apply_open: await applyOpen(env) }, 403);
  }

  if (p === '/api/me' && req.method === 'GET') {
    const s = await env.DB.prepare('SELECT data FROM saves WHERE account = ?').bind(acc.id).first();
    await env.DB.prepare('UPDATE accounts SET seen = ? WHERE id = ?').bind(Date.now(), acc.id).run();
    const dev = await env.DB.prepare('SELECT 1 AS d FROM devs WHERE account = ?').bind(acc.id).first();
    const linked = await env.DB.prepare('SELECT 1 AS g FROM glinks WHERE account = ?').bind(acc.id).first();
    return json({ id: acc.id, name: acc.name || '', save: s ? s.data : '', dev: !!dev, guest: !linked, bank: await bankState(env, acc.id, false) });
  }
  // a guest account takes a Google sign-in and keeps its character and save
  if (p === '/api/auth/link' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const g = await googleSub(env, body.credential);
    if (!g) return json({ error: 'google' }, 401);
    const gid = await sha256('g:' + g.sub);
    const other = await env.DB.prepare('SELECT id, name FROM accounts WHERE google = ?').bind(gid).first();
    if (other && other.id !== acc.id) return json({ error: 'google_used', name: other.name || '' }, 409);
    await env.DB.prepare('UPDATE accounts SET google = ? WHERE id = ?').bind(gid, acc.id).run();
    await env.DB.prepare('INSERT OR IGNORE INTO glinks (account) VALUES (?)').bind(acc.id).run();
    if (g.dev) await env.DB.prepare('INSERT OR IGNORE INTO devs (account) VALUES (?)').bind(acc.id).run();
    await claimInvite(env, acc.id, g.wl);
    if (g.hint) await env.DB.prepare('INSERT INTO ahint (account, hint) VALUES (?, ?) ON CONFLICT(account) DO UPDATE SET hint = excluded.hint').bind(acc.id, g.hint).run();
    return json({ ok: true, dev: g.dev });
  }
  if (p === '/api/save' && req.method === 'PUT') {
    const data = await req.text();
    if (data.length > SAVE_MAX || !/^[A-Za-z0-9+/=]*$/.test(data)) return json({ error: 'save' }, 400);
    await env.DB.batch([
      env.DB.prepare('INSERT INTO saves (account, data, updated) VALUES (?, ?, ?) ON CONFLICT(account) DO UPDATE SET data = excluded.data, updated = excluded.updated')
        .bind(acc.id, data, Date.now()),
      ...bankSaveStatements(env, acc.id, req.headers.get('x-bank')),
    ]);
    const st = req.headers.get('x-stats');
    if (st && st.length <= 1500) {
      try {
        const o = JSON.parse(st);
        if (o && typeof o === 'object') await env.DB.prepare('INSERT INTO stats (account, data, updated) VALUES (?, ?, ?) ON CONFLICT(account) DO UPDATE SET data = excluded.data, updated = excluded.updated')
          .bind(acc.id, JSON.stringify(o), Date.now()).run();
      } catch (e) {}
    }
    return json({ ok: true, bank: req.headers.get('x-bank') ? await bankState(env, acc.id, false) : undefined });
  }
  if (p === '/api/bank' && req.method === 'GET') return json(await bankState(env, acc.id, true));
  if (p === '/api/bank/withdraw' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const op = bankOp(acc.id, body.op), c = bankInt(body.coins), g = bankInt(body.gold);
    if (!op || c < 0 || g < 0 || c + g === 0) return json({ error: 'amount' }, 400);
    const fee = bankFee(c, g), now = Date.now();
    // the record goes in only if the balance covers it; the balance drops only for a record not yet posted
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO bank_log (op, account, kind, coins, gold, fee_coins, fee_gold, at) SELECT ?, ?, 'out', ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM bank WHERE account = ? AND coins >= ? AND gold >= ?)")
        .bind(op, acc.id, c - fee.c, g - fee.g, fee.c, fee.g, now, acc.id, c, g),
      env.DB.prepare("UPDATE bank SET coins = coins - ?, gold = gold - ?, updated = ? WHERE account = ? AND EXISTS (SELECT 1 FROM bank_log WHERE op = ? AND account = ? AND kind = 'out' AND posted = 0)")
        .bind(c, g, now, acc.id, op, acc.id),
      env.DB.prepare("UPDATE bank_log SET posted = 1 WHERE op = ? AND account = ? AND kind = 'out'").bind(op, acc.id),
    ]);
    const rec = await env.DB.prepare("SELECT coins, gold, fee_coins, fee_gold FROM bank_log WHERE op = ? AND account = ? AND kind = 'out' AND posted = 1").bind(op, acc.id).first();
    const st = await bankState(env, acc.id, true);
    if (!rec) return json({ error: 'not_enough', ...st }, 409);
    return json({ ok: true, got: { coins: rec.coins, gold: rec.gold, fee_coins: rec.fee_coins, fee_gold: rec.fee_gold }, ...st });
  }
  if (p === '/api/name' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const n = cleanName(body.name);
    if (!n) return json({ error: 'name_bad' }, 400);
    const taken = await env.DB.prepare('SELECT id FROM accounts WHERE name_key = ? AND id != ?').bind(n.toLowerCase(), acc.id).first();
    if (taken) return json({ error: 'name_taken' }, 409);
    await env.DB.prepare('UPDATE accounts SET name = ?, name_key = ? WHERE id = ?').bind(n, n.toLowerCase(), acc.id).run();
    return json({ name: n });
  }
  if (p === '/api/ws') {
    if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'ws' }, 426);
    if (!acc.name) return json({ error: 'name' }, 403);
    const zone = url.searchParams.get('zone') || '';
    if (!ZONES.includes(zone)) return json({ error: 'zone' }, 400);
    const stub = env.ZONE.get(env.ZONE.idFromName(zone));
    const h = new Headers(req.headers);
    h.set('x-uid', String(acc.id));
    h.set('x-name', acc.name);
    const dev = await env.DB.prepare('SELECT 1 AS d FROM devs WHERE account = ?').bind(acc.id).first();
    h.set('x-dev', dev ? '1' : '');
    return stub.fetch(new Request('https://zone/' + zone, { headers: h }));
  }
  return json({ error: 'not_found' }, 404);
}

async function serveStatic(req, env, ctx, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405 });
  let key = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (key === '' || key.endsWith('/')) key += 'index.html';
  // big files are kept gzipped in KV (a KV value is at most 25 MB): unzip here and let Cloudflare
  // compress for the browser as usual (sending the gzip through as-is got it compressed twice)
  let got = await env.WEB.getWithMetadata(key, { type: 'stream' });
  let body = got.value, gz = false;
  if (!body) {
    got = await env.WEB.getWithMetadata(key + '.gz', { type: 'stream' });
    body = got.value; gz = !!body;
  }
  if (!body) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  // the game's own files are checked with the server on every visit (an unchanged file is not downloaded
  // again: ETag + 304), so an update reaches everyone at once; pictures and fonts may be kept 10 minutes
  const etag = got.metadata && got.metadata.etag ? '"' + got.metadata.etag + '"' : '';
  const revalidate = FRESH.test(key) || /\.(pck|wasm|js|html|json)$/.test(key);
  const headers = {
    'content-type': typeOf(key),
    'cache-control': revalidate ? 'no-cache' : 'public, max-age=600',
    'x-content-type-options': 'nosniff',
    'cross-origin-opener-policy': 'same-origin-allow-popups',
  };
  if (etag) {
    headers.etag = etag;
    // (Cloudflare may weaken the tag to W/"..." when it compresses the file: either form matches)
    if ((req.headers.get('if-none-match') || '').split(/,\s*/).some(t => t.replace(/^W\//, '') === etag)) {
      body.cancel();
      return new Response(null, { status: 304, headers });
    }
  }
  if (req.method === 'HEAD') { body.cancel(); return new Response(null, { headers }); }
  if (gz) body = body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(body, { headers });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, url);
      if (url.pathname === '/admin') return Response.redirect(url.origin + '/admin/', 302);
      return await serveStatic(req, env, ctx, url);
    } catch (e) {
      const msg = String(e && e.message || e).slice(0, 200);
      ctx.waitUntil(addLog(env, 'server', msg, req.method + ' ' + url.pathname + ' ' + String(e && e.stack || '').slice(0, 300), null, null).catch(() => {}));
      return json({ error: 'server', msg }, 500);
    }
  },
};

// One zone: everyone in it, relayed with the hibernation WebSocket API.
// Client -> server: {t:"hi", look, x, y, dir}  {t:"mv", x, y, dir, w}  {t:"say", text}  {t:"emo", k}  {t:"look", look}
//                   {t:"feed", to, food}  (give food to a fainted player)
//                   {t:"npc", n, k:"say"|"go"|"hold", text, x, y, s}  (a shared NPC reacting to this player)
// Server -> client: {t:"news", text} (announcement from the team)
//                   {t:"welcome", you, peers:[...]}  {t:"join", p}  {t:"mv", id, x, y, dir, w}  {t:"say", id, text}  {t:"emo", id, k}  {t:"look", id, look}  {t:"leave", id}
//                   {t:"fed", from, food}
export class Zone {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (req.headers.get('x-admin') === '1' && path.endsWith('/stats')) {   // the back office (only the worker can reach a DO)
      const players = [];
      for (const ws of this.state.getWebSockets()) {
        const a = ws.deserializeAttachment();
        if (a && a.hi) players.push({ id: a.id, uid: a.uid, name: a.name, dev: !!a.dev, x: Math.round(a.x), faint: !!(a.look && a.look.faint), sex: a.look ? a.look.sex : '' });
      }
      return Response.json({ players, chat: await this.chatLog() });
    }
    if (req.headers.get('x-admin') === '1' && path.endsWith('/news')) {    // an announcement from the team to everyone here
      const { text } = await req.json();
      const s = JSON.stringify({ t: 'news', text: String(text).slice(0, 120) });
      for (const ws of this.state.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.hi) this.send(ws, s); }
      return Response.json({ ok: true });
    }
    const uid = req.headers.get('x-uid'), name = req.headers.get('x-name'), dev = req.headers.get('x-dev') === '1';
    const socks = this.state.getWebSockets();
    if (socks.length >= ZONE_CAP) return new Response('full', { status: 503 });
    for (const ws of socks) {   // the same account opened a second tab: the old one goes
      const a = ws.deserializeAttachment();
      if (a && a.uid === uid) { try { ws.close(4000, 'replaced'); } catch (e) {} }
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ uid, name, dev, id: randomHex(4), hi: false, x: 330, y: 262, dir: 'south', w: false, look: null, lastSay: 0, lastFeed: 0 });
    return new Response(null, { status: 101, webSocket: client });
  }

  async chatLog() {
    if (!this.chat) this.chat = (await this.state.storage.get('chat')) || [];
    return this.chat;
  }

  pub(a) { return { id: a.id, name: a.name, dev: !!a.dev, x: a.x, y: a.y, dir: a.dir, w: a.w, look: a.look }; }

  send(ws, m) { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch (e) {} }

  others(from, m) {
    const s = JSON.stringify(m);
    for (const ws of this.state.getWebSockets()) {
      if (ws === from) continue;
      const a = ws.deserializeAttachment();
      if (a && a.hi) this.send(ws, s);
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2048) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const a = ws.deserializeAttachment();
    if (!a) return;
    const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
    const dir = d => (['south', 'north', 'west', 'east'].includes(d) ? d : 'south');
    const look = l => {
      if (!l || typeof l !== 'object') return null;
      const o = {};
      for (const [k, v] of Object.entries(l.outfit || {}).slice(0, 10)) if (/^[a-z]{2,8}$/.test(k) && /^[a-z0-9_]{0,40}$/.test(String(v))) o[k] = String(v);
      return { sex: l.sex === 'female' ? 'female' : 'male', outfit: o, name: a.name, tint: num(l.tint, 0, 11, 0) | 0, top_tint: num(l.top_tint, 0, 8, 0) | 0, faint: !!l.faint };
    };
    if (m.t === 'hi') {
      a.hi = true; a.x = num(m.x, 0, WORLD_MAX_X, 330); a.y = num(m.y, 0, 360, 262); a.dir = dir(m.dir); a.look = look(m.look);
      ws.serializeAttachment(a);
      const peers = [];
      for (const o of this.state.getWebSockets()) {
        if (o === ws) continue;
        const b = o.deserializeAttachment();
        if (b && b.hi) peers.push(this.pub(b));
      }
      this.send(ws, { t: 'welcome', you: a.id, peers, now: Date.now() });
      this.others(ws, { t: 'join', p: this.pub(a) });
    } else if (!a.hi) {
      return;
    } else if (m.t === 'mv') {
      a.x = num(m.x, 0, WORLD_MAX_X, a.x); a.y = num(m.y, 0, 360, a.y); a.dir = dir(m.dir); a.w = !!m.w;
      ws.serializeAttachment(a);
      this.others(ws, { t: 'mv', id: a.id, x: Math.round(a.x), y: Math.round(a.y), dir: a.dir, w: a.w });
    } else if (m.t === 'say') {
      const now = Date.now();
      if (now - a.lastSay < 1200) return;   // flood guard
      const text = cleanText(m.text);
      if (!text) return;
      a.lastSay = now; ws.serializeAttachment(a);
      this.others(ws, { t: 'say', id: a.id, text });
      const log = await this.chatLog();     // the last 60 lines of this zone, for the back office
      log.push({ at: now, name: a.name, text });
      if (log.length > 60) log.splice(0, log.length - 60);
      await this.state.storage.put('chat', log);
    } else if (m.t === 'emo') {
      if (['angry', 'bump', 'nosebleed', 'happy', 'love', 'wave', 'sit'].includes(m.k)) this.others(ws, { t: 'emo', id: a.id, k: m.k });
    } else if (m.t === 'feed') {
      const now = Date.now();
      if (now - a.lastFeed < 2000) return;
      a.lastFeed = now; ws.serializeAttachment(a);
      for (const o of this.state.getWebSockets()) {
        const b = o.deserializeAttachment();
        if (b && b.hi && b.id === String(m.to) && b.look && b.look.faint) {
          this.send(o, { t: 'fed', from: a.name, food: num(m.food, 0, 60, 20) });
          break;
        }
      }
    } else if (m.t === 'brawl') {
      const now = Date.now();
      if (now - (a.lastBrawl || 0) < 3000) return;    // one fight at a time
      a.lastBrawl = now; ws.serializeAttachment(a);
      this.others(ws, { t: 'brawl', id: a.id, to: String(m.to || '').slice(0, 40), win: !!m.win });
    } else if (m.t === 'npc') {
      // a shared NPC reacting to this player (the NPCs themselves walk by the clock on every client)
      const now = Date.now();
      if (now - (a.lastNpc || 0) < 400) return;
      const n = num(m.n, -1, 15, -1) | 0;
      if (n < 0) return;
      const out = { t: 'npc', id: a.id, n, k: '' };
      if (m.k === 'say') { out.k = 'say'; out.text = cleanText(m.text); if (!out.text) return; }
      else if (m.k === 'go') { out.k = 'go'; out.x = Math.round(num(m.x, 0, WORLD_MAX_X, 0)); out.y = Math.round(num(m.y, 0, 360, 262)); out.s = num(m.s, 0, 30, 10); }
      else if (m.k === 'hold') { out.k = 'hold'; out.s = num(m.s, 0, 10, 2); }
      else return;
      a.lastNpc = now; ws.serializeAttachment(a);
      this.others(ws, out);
    } else if (m.t === 'look') {
      a.look = look(m.look); ws.serializeAttachment(a);
      this.others(ws, { t: 'look', id: a.id, look: a.look });
    }
  }

  async webSocketClose(ws) { this.leave(ws); }
  async webSocketError(ws) { this.leave(ws); }
  leave(ws) {
    const a = ws.deserializeAttachment();
    if (a && a.hi) this.others(ws, { t: 'leave', id: a.id });
    try { ws.close(1000, 'bye'); } catch (e) {}
  }
}
