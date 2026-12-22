// Life City online server (Cloudflare Worker): https://lifecityth.com (also citylife.<subdomain>.workers.dev, which sends players on)
//  - serves the web build from KV (WEB): big files are stored gzipped and unzipped on the way out
//  - /api/auth/google: Google sign-in (ID token checked with Google), gives a session token;
//    /api/auth/google/redirect: the same sign-in posted back by Google itself, for the iPhone Home Screen app
//  - /api/auth/guest: a beta account without Google (only this browser keeps its token); off when GUEST = "off"
//  - /api/auth/link: a guest account links a Google sign-in and keeps its character
//  - /api/me, /api/name: the account and its character name; /api/state, /api/act: the game state, kept and
//    changed only here (econ.js): the game asks for every buy/sell/harvest/catch and shows what the server says
//  - /api/ws?zone=..: one Durable Object per zone relays positions, looks, chat and emotes between players
//  - /api/log: browsers send game errors and player bug reports; /admin + /api/admin/*: the back office (developer accounts only)
// Bindings: WEB (KV), DB (D1), ZONE (Durable Object class Zone), GOOGLE_CLIENT_ID (text)

import * as E from './econ.js';
import qrcode from './qrcode.js';

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', wasm: 'application/wasm', pck: 'application/octet-stream', ico: 'image/x-icon', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', woff: 'font/woff', css: 'text/css; charset=utf-8' };
const typeOf = k => TYPES[(k.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const FRESH = /(^|\/)(index\.html|version\.json|manifest\.webmanifest|admin\.js|admin\.css)$/;
const ZONES = ['downtown', 'park', 'fishing', 'vip', 'suburb', 'jail', 'immigration', 'plaza', 'hospital', 'mine', 'mine_cave', 'port', 'island'];   // not the farm: everyone has their own
// zones of a later update (econ_data opens): nobody gets in before the day, except the team (to try it out)
const ZONE_SYS = { mine: 'mine', mine_cave: 'mine', port: 'island', island: 'island' };
const WORLD_MAX_X = 2560;   // the plaza is four screens wide
const ZONE_CAP = 150;
// Keepalive: every game says 'ping' about every 20 s and Cloudflare answers 'pong' for the zone without waking it.
// A connection that has said nothing for this long is gone (a phone that lost its network never says goodbye,
// and Cloudflare may notice only minutes later): its player leaves for everyone, so nobody keeps seeing them
// frozen where they stood. A zone with players looks for such connections every ZONE_SWEEP_MS.
const ZONE_IDLE_MS = 70000;
const ZONE_SWEEP_MS = 30000;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

// names: Thai / English letters, digits, _ ; 2-16 characters; a small rude-word list
const BAD = ['fuck', 'shit', 'bitch', 'dick', 'admin', 'แอดมิน', 'เหี้ย', 'ควย', 'สัส', 'เย็ด', 'ระยำ', 'หี', 'แตด'];
function cleanName(s) {
  const n = String(s ?? '').normalize('NFC').trim();
  if (!/^[\u0E00-\u0E7FA-Za-z0-9_]{2,16}$/.test(n)) return null;
  const low = n.toLowerCase();
  return BAD.some(b => low.includes(b)) ? null : n;
}
function cleanText(s, max = 60) {
  let t = String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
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

// a Google sign-in becomes a session: the account (made on first sign-in), team grant, invite and applicant hint
async function googleSession(env, g) {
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
  return { token: tok, name: acc.name || '' };
}

// Sign-in by going to Google and back, for the game or back office installed on an iPhone's Home Screen: there,
// Google's pop-up window opens apart from the app and cannot hand the sign-in back. Google posts it to this
// address as a form, which works once the address is one of the OAuth client's "Authorized redirect URIs"
// (Google Cloud Console). Until then the apps keep the pop-up.
const GOOGLE_BACK = '/api/auth/google/redirect';
async function googleBackReady(env, origin) {
  if (!env.GOOGLE_CLIENT_ID) return false;
  const key = 'gredirect:' + origin;
  const row = await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(key).first();
  if (row) {
    try { const c = JSON.parse(row.v); if (Date.now() - c.at < (c.ok ? 6 * 3600e3 : 600e3)) return !!c.ok; } catch (e) { /* asked again below */ }
  }
  // ask Google: an address it accepts gets the browser sent back to it (here "not signed in", as nobody is),
  // one it does not know goes to Google's own error page
  let ok = false;
  try {
    const back = origin + GOOGLE_BACK;
    const r = await fetch('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID, redirect_uri: back, response_type: 'id_token', scope: 'openid', nonce: randomHex(8), prompt: 'none' }), { redirect: 'manual' });
    ok = (r.headers.get('location') || '').startsWith(back);
  } catch (e) { ok = false; }
  await env.DB.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(key, JSON.stringify({ ok, at: Date.now() })).run();
  return ok;
}
function cookiesOf(req) {
  const out = {};
  for (const c of (req.headers.get('cookie') || '').split(/;\s*/)) {
    const i = c.indexOf('=');
    if (i < 1) continue;
    try { out[c.slice(0, i)] = decodeURIComponent(c.slice(i + 1)); } catch (e) { /* a broken cookie is skipped */ }
  }
  return out;
}
// the page Google's form lands on: keeps the session where the app looks for it, then opens the app again
// opened: someone opened the address itself (a link, a typed address): a way into the game, not a failed sign-in
function googleBackPage(app, token, opened = false) {
  const key = app === 'admin' ? 'cl_admin_token' : 'mc_token';
  const home = app === 'admin' ? '/admin/?app=1' : '/?app=1';
  const btn = (href, text) => '<p><a href="' + href + '" style="display:inline-block;padding:12px 28px;border-radius:12px;background:#9fe3cf;color:#1f3d36;font-weight:700;text-decoration:none">' + text + '</a></p>';
  const body = '<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Life City</title></head><body style="margin:0;padding:48px 16px;text-align:center;background:#ffd6e2;color:#3a3040;font:17px/1.5 system-ui,sans-serif">' +
    (token
      ? '<p>กำลังเข้าสู่ระบบ...</p><script>try{localStorage.setItem(' + JSON.stringify(key) + ',' + JSON.stringify(token) + ')}catch(e){}location.replace(' + JSON.stringify(home) + ')</script>'
      : opened
        ? '<p><b>หน้านี้มีไว้รับการเข้าสู่ระบบที่ Google ส่งกลับมา</b></p><p>ไม่ต้องเปิดเอง กดเข้าสู่ระบบจากในเกมได้เลย</p>' +
          btn(app === 'admin' ? '/admin/' : '/', app === 'admin' ? 'ไปหลังบ้าน' : 'ไปที่เกม Life City')
        : '<p><b>เข้าสู่ระบบไม่สำเร็จ</b></p><p>ลองกดเข้าสู่ระบบอีกครั้งนะ</p>' + btn(home, 'กลับ')) +
    '</body></html>';
  return new Response(body, { status: token || opened ? 200 : 400, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
    'set-cookie': 'cl_back=; Path=/api/auth/; Max-Age=0; Secure; SameSite=None' } });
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
  // one trip to the database: the account, whether it is on the team or the whitelist, the gate, and its game state
  const row = await env.DB.prepare(`SELECT a.id, a.name, a.seen, (SELECT 1 FROM devs d WHERE d.account = a.id) AS dev,
      (SELECT 1 FROM whitelist w WHERE w.account = a.id) AS wl, (SELECT v FROM settings WHERE k = 'gate') AS gate,
      (SELECT 1 FROM applications p WHERE p.account = a.id AND p.at < ?3
        UNION ALL SELECT 1 FROM whitelist w WHERE w.account = a.id AND w.added < ?3 LIMIT 1) AS cbt,
      (SELECT v FROM settings WHERE k = 'open_at') AS open_at, (SELECT v FROM settings WHERE k = 'maint') AS maint,
      g.ver AS gver, g.data AS gdata
    FROM sessions s JOIN accounts a ON a.id = s.account LEFT JOIN gstate g ON g.account = a.id WHERE s.token = ?1 AND s.expires > ?2`)
    .bind(await sha256(tok), Date.now(), OBT_OPEN).first();
  if (!row) return null;
  const { gver, gdata, ...acc } = row;
  acc.dev = !!acc.dev;
  acc.cbt = !!acc.cbt;      // applied for the closed beta (before the open beta): gets its gifts (econ.js giftCbt)
  // the whitelist plays from the opening day only (the team plays any time)
  const openAt = Number(acc.open_at) || CBT_OPEN;
  acc.open_at = openAt;
  acc.waiting = !acc.dev && !!acc.wl && acc.gate !== 'off' && Date.now() < openAt;
  acc.allowed = acc.dev || acc.gate === 'off' || (!!acc.wl && !acc.waiting);
  acc.maint = maintOf(acc.maint, Date.now());
  acc.state = gdata ? { ver: gver, s: JSON.parse(gdata) } : null;   // used once by the first try of mutate()
  return acc;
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

// ---------------------------------------------------------------- bug reports from players
// The report window in the game (settings > แจ้งปัญหา): a kind, what happened in the player's words, up to 3 pictures
// (the game's screen or a photo from the device) and what the game knew at that moment (version, device, screen, zone,
// position, the last messages and errors). Only the team sees them (/api/admin/report*). Pictures must really be
// JPEG / PNG / WebP (their first bytes are checked) and are served back with that type only. Kept 90 days, pictures
// of the newest 400 reports. Floods: 6 an hour from one player or one connection, and strangers (not signed in)
// stop once there are 300 in a day.
const REPORT_CATS = ['bug', 'stuck', 'display', 'money', 'other'];
const REPORT_STATUS = ['new', 'fixing', 'done', 'wontfix'];
const REPORT_IMGS = 3, REPORT_IMG_B64 = 960000, REPORT_BODY = 3200000;
// what reports may take of the database, so a flood can never fill it (the game's saves live there too): the pictures
// of the newest reports up to REPORT_PIC_BUDGET characters in all (older reports keep their words, not their
// pictures), at most REPORT_KEEP reports, and at most REPORT_HOUR_ALL new reports an hour from everyone together
const REPORT_PIC_BUDGET = 150e6, REPORT_KEEP = 5000, REPORT_HOUR_ALL = 200;

function imageMime(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return 'image/png';
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return '';
}
function b64bytes(s) {
  if (typeof s !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
  try {
    const bin = atob(s);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  } catch (e) { return null; }
}

async function postReport(req, env, url) {
  if (Number(req.headers.get('content-length') || 0) > REPORT_BODY) return json({ error: 'big' }, 413);
  const raw = await req.text();
  if (raw.length > REPORT_BODY) return json({ error: 'big' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch (e) { return json({ error: 'json' }, 400); }
  if (!body || typeof body !== 'object') return json({ error: 'json' }, 400);
  const msg = clip(body.msg, 2000).trim();
  if (msg.length < 4) return json({ error: 'msg' }, 400);
  const cat = REPORT_CATS.includes(body.cat) ? body.cat : 'other';
  const imgs = Array.isArray(body.imgs) ? body.imgs : [];
  if (imgs.length > REPORT_IMGS) return json({ error: 'imgs' }, 400);
  const pics = [];
  for (const s of imgs) {
    if (typeof s !== 'string' || s.length > REPORT_IMG_B64) return json({ error: 'img_big' }, 413);
    const mime = imageMime(b64bytes(s) || []);
    if (!mime) return json({ error: 'img' }, 400);
    pics.push({ mime, data: s });
  }
  const who = await account(env, req, url);
  const now = Date.now();
  const src = await sha256('report:' + (req.headers.get('cf-connecting-ip') || '') + ':' + new Date(now).toISOString().slice(0, 10));
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE at > ? AND (src = ? OR account = ?)').bind(now - 3600e3, src, who ? who.id : -1).first();
  if (recent && recent.n >= 6) return json({ error: 'busy' }, 429);
  if (!who) {
    const day = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE at > ?').bind(now - 864e5).first();
    if (day && day.n >= 300) return json({ error: 'busy' }, 429);
  }
  const hour = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE at > ?').bind(now - 3600e3).first();
  if (hour && hour.n >= REPORT_HOUR_ALL) return json({ error: 'busy' }, 429);
  // what the game sent about itself, and what the server sees (the browser, the kind of device)
  const ctx = body.ctx && typeof body.ctx === 'object' && !Array.isArray(body.ctx) ? body.ctx : {};
  ctx.ua = clip(req.headers.get('user-agent'), 300);
  ctx.platform = platformOf(req);
  let ctxs = JSON.stringify(ctx);
  if (ctxs.length > 12000) ctxs = JSON.stringify({ cut: ctxs.slice(0, 10000), ua: ctx.ua, platform: ctx.platform });
  const r = await env.DB.prepare('INSERT INTO reports (at, account, src, cat, msg, ctx, imgs, status, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(now, who ? who.id : null, src, cat, msg, ctxs, pics.length, 'new', now).first();
  try {
    for (let i = 0; i < pics.length; i++) {
      await env.DB.prepare('INSERT INTO report_imgs (report, n, mime, size, data) VALUES (?, ?, ?, ?, ?)').bind(r.id, i, pics[i].mime, pics[i].data.length, pics[i].data).run();
    }
  } catch (e) {
    await env.DB.prepare('DELETE FROM report_imgs WHERE report = ?').bind(r.id).run();
    await env.DB.prepare('DELETE FROM reports WHERE id = ?').bind(r.id).run();
    throw e;
  }
  if (pics.length || Math.random() < 0.05) await trimReports(env);
  return json({ ok: true, id: r.id });
}

async function trimReports(env) {
  const DB = env.DB;
  const old = Date.now() - 90 * 864e5;
  await DB.prepare('DELETE FROM report_imgs WHERE report IN (SELECT id FROM reports WHERE at < ?)').bind(old).run();
  await DB.prepare('DELETE FROM reports WHERE at < ?').bind(old).run();
  const keep = await DB.prepare('SELECT MIN(id) AS id FROM (SELECT id FROM reports ORDER BY id DESC LIMIT ?)').bind(REPORT_KEEP).first();
  if (keep && keep.id) {
    await DB.prepare('DELETE FROM report_imgs WHERE report < ?').bind(keep.id).run();
    await DB.prepare('DELETE FROM reports WHERE id < ?').bind(keep.id).run();
  }
  // the newest report whose pictures, added to all newer ones, go over the budget: it and older ones lose theirs
  const cut = await DB.prepare('SELECT MAX(report) AS id FROM (SELECT report, SUM(size) OVER (ORDER BY report DESC) AS run FROM report_imgs) WHERE run > ?')
    .bind(REPORT_PIC_BUDGET).first();
  if (cut && cut.id) {
    await DB.prepare('DELETE FROM report_imgs WHERE report <= ?').bind(cut.id).run();
    await DB.prepare('UPDATE reports SET imgs = 0 WHERE id <= ? AND imgs > 0').bind(cut.id).run();
  }
}

// the team's side: the list, one report in full (with what was logged for that player around then), its pictures,
// and its status and notes
async function reportsAdmin(req, env, url, acc, p) {
  const DB = env.DB;
  if (p === '/api/admin/reports' && req.method === 'GET') {
    const st = REPORT_STATUS.includes(url.searchParams.get('status')) ? url.searchParams.get('status') : '';
    const q = clip(url.searchParams.get('q'), 40).trim().toLowerCase();
    const rows = (await DB.prepare(
      `SELECT r.id, r.at, r.account, r.cat, substr(r.msg, 1, 300) AS msg, r.imgs, r.status, r.updated, a.name,
              json_extract(r.ctx, '$.game.zone') AS zone, json_extract(r.ctx, '$.game.started') AS started, json_extract(r.ctx, '$.ver') AS ver, json_extract(r.ctx, '$.platform') AS platform,
              json_extract(r.ctx, '$.ua') AS ua, (SELECT COUNT(*) FROM logs l WHERE l.account = r.account AND l.at BETWEEN r.at - 3600000 AND r.at + 600000) AS near
       FROM reports r LEFT JOIN accounts a ON a.id = r.account
       WHERE (? = '' OR r.status = ?) AND (? = '' OR lower(r.msg) LIKE ? OR lower(a.name) LIKE ? OR CAST(r.id AS TEXT) = ? OR CAST(r.account AS TEXT) = ?)
       ORDER BY r.id DESC LIMIT 200`).bind(st, st, q, '%' + q + '%', '%' + q + '%', q.replace('#', ''), q.replace('#', '')).all()).results;
    const counts = (await DB.prepare('SELECT status, COUNT(*) AS n FROM reports GROUP BY status').all()).results;
    return json({ reports: rows, counts: Object.fromEntries(counts.map(c => [c.status, c.n])) });
  }
  if (p === '/api/admin/report' && req.method === 'GET') {
    const id = Number(url.searchParams.get('id')) || 0;
    const r = await DB.prepare('SELECT r.id, r.at, r.account, r.cat, r.msg, r.ctx, r.imgs, r.status, r.note, r.updated, a.name, h.name AS handler FROM reports r LEFT JOIN accounts a ON a.id = r.account LEFT JOIN accounts h ON h.id = r.handler WHERE r.id = ?').bind(id).first();
    if (!r) return json({ error: 'none' }, 404);
    const near = r.account ? (await DB.prepare('SELECT id, at, kind, msg, ctx FROM logs WHERE account = ? AND at BETWEEN ? AND ? ORDER BY at DESC LIMIT 40')
      .bind(r.account, r.at - 3600e3, r.at + 600e3).all()).results : [];
    const others = r.account ? (await DB.prepare('SELECT id, at, cat, status, substr(msg, 1, 120) AS msg FROM reports WHERE account = ? AND id != ? ORDER BY id DESC LIMIT 10')
      .bind(r.account, id).all()).results : [];
    const pics = (await DB.prepare('SELECT n, mime, LENGTH(data) AS b64 FROM report_imgs WHERE report = ? ORDER BY n').bind(id).all()).results;
    const st = r.account ? await DB.prepare('SELECT data FROM gstate WHERE account = ?').bind(r.account).first() : null;
    return json({ report: r, near, others, pics, now_state: st ? summary(JSON.parse(st.data)) : null });
  }
  if (p === '/api/admin/report_img' && req.method === 'GET') {
    const row = await DB.prepare('SELECT mime, data FROM report_imgs WHERE report = ? AND n = ?')
      .bind(Number(url.searchParams.get('id')) || 0, Number(url.searchParams.get('n')) || 0).first();
    const b = row && b64bytes(row.data);
    if (!b || imageMime(b) !== row.mime) return json({ error: 'none' }, 404);
    return new Response(b, { headers: { 'content-type': row.mime, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox" } });
  }
  if (p === '/api/admin/report' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const id = Number(body.id) || 0;
    if (!(await DB.prepare('SELECT 1 AS x FROM reports WHERE id = ?').bind(id).first())) return json({ error: 'none' }, 404);
    if (body.delete) {
      await DB.prepare('DELETE FROM report_imgs WHERE report = ?').bind(id).run();
      await DB.prepare('DELETE FROM reports WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
    const status = REPORT_STATUS.includes(body.status) ? body.status : null;
    const note = typeof body.note === 'string' ? clip(body.note, 2000) : null;
    if (status === null && note === null) return json({ error: 'nothing' }, 400);
    await DB.prepare('UPDATE reports SET status = COALESCE(?, status), note = COALESCE(?, note), updated = ?, handler = ? WHERE id = ?')
      .bind(status, note, Date.now(), acc.id, id).run();
    return json({ ok: true });
  }
  return null;
}

// ---------------------------------------------------------------- closed beta whitelist
// While the gate is on, only developer accounts and whitelisted accounts can play (every game call and the
// zone sockets are refused for anyone else). A Google address can be invited before its account exists.
const WL_MAX = 100;
// CBT opens 22 Dec 2026 20:00 Thai time (UTC+7) (owner, 22 Dec: "จะเปิด cbt ให้ก่อนเลย วันนี้ 20:00"; it was 25 Dec
// 00:00); settings 'open_at' (ms) can move it
const CBT_OPEN = Date.UTC(2026, 11, 22, 13, 0, 0);
async function gateOn(env) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'gate'").first();
  return !r || r.v !== 'off';
}
async function allowed(env, accId) {
  if (!(await gateOn(env))) return true;
  if (await env.DB.prepare('SELECT 1 AS ok FROM devs WHERE account = ?').bind(accId).first()) return true;
  const o = await env.DB.prepare("SELECT v FROM settings WHERE k = 'open_at'").first();
  if (Date.now() < (Number(o && o.v) || CBT_OPEN)) return false;
  return !!(await env.DB.prepare('SELECT 1 AS ok FROM whitelist WHERE account = ?').bind(accId).first());
}
// ---------------------------------------------------------------- server closed (ปิดเซิร์ฟ)
// While closed, only developer accounts play: every game call and zone socket of anyone else gets 'maint' (the
// game shows a notice with the reopening time). Bug reports and the back office stay open. By itself it closes
// from the end of the closed beta (31 Dec 2026 00:00 Thai time) to the open beta (1 Jan 2027 00:00); the back office
// can close it now (until a time, or until opened again), open it, or go back to that schedule: settings 'maint'
// = {"mode": "auto" | "on" | "off", "until": ms or 0, "msg": text}
const MAINT_FROM = Date.UTC(2026, 11, 30, 17, 0, 0);
const OBT_OPEN = Date.UTC(2026, 11, 31, 17, 0, 0);
function maintOf(v, now) {
  let c = {};
  try { c = v ? JSON.parse(v) : {}; } catch (e) { c = {}; }
  const mode = ['on', 'off'].includes(c.mode) ? c.mode : 'auto';
  const msg = clip(c.msg, 120).trim() || (now < OBT_OPEN ? 'ปิดเซิร์ฟเวอร์ชั่วคราว เตรียมเปิด OBT' : 'ปิดปรับปรุงเซิร์ฟเวอร์ชั่วคราว');
  if (mode === 'off') return { mode, closed: false, until: 0, msg, from: MAINT_FROM, to: OBT_OPEN };
  if (mode === 'on') {
    const until = Number(c.until) || 0;
    return { mode, closed: !(until && now >= until), until, msg, from: MAINT_FROM, to: OBT_OPEN };
  }
  return { mode, closed: now >= MAINT_FROM && now < OBT_OPEN, until: OBT_OPEN, msg, from: MAINT_FROM, to: OBT_OPEN };
}
async function maintNow(env) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'maint'").first();
  return maintOf(r && r.v, Date.now());
}
const maintSay = m => ({ closed: m.closed, until: m.closed ? m.until : 0, msg: m.closed ? m.msg : '' });
async function maintAdmin(req, env, acc) {
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const mode = ['on', 'off', 'auto'].includes(b.mode) ? b.mode : '';
    if (!mode) return json({ error: 'mode' }, 400);
    const until = mode === 'on' ? Math.max(0, Math.floor(Number(b.until) || 0)) : 0;
    if (until && until <= Date.now()) return json({ error: 'until', msg: 'เวลาเปิดต้องเป็นเวลาข้างหน้า' }, 400);
    const msg = mode === 'on' ? clip(b.msg, 120).trim() : '';
    await env.DB.prepare("INSERT INTO settings (k, v) VALUES ('maint', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
      .bind(JSON.stringify({ mode, until, msg })).run();
    await addLog(env, 'news', 'ปิดเซิร์ฟ: ' + { on: 'ปิดตอนนี้', off: 'เปิดเซิร์ฟ', auto: 'ตามเวลาที่ตั้งไว้' }[mode], '', acc.id, null);
  }
  return json({ ...(await maintNow(env)), now: Date.now(), wipe: await wipeInfo(env) });
}

// ---------------------------------------------------------------- the open beta starts clean (ล้างข้อมูล CBT)
// The back office wipes every closed-beta account (made before the open beta) once, while the server is closed:
// econ.js wipeCbt keeps only what real money bought. First the closed beta is copied to gstate_cbt / bank_log_cbt
// (a second run adds only accounts not copied yet), then each state is rewritten if nobody wrote it in between
// (a dev playing meanwhile: run it again for the rest). The bank history of coins and the outfit likes go too.
const WIPE_WORD = 'ล้างข้อมูล CBT';
async function wipeInfo(env) {
  const DB = env.DB;
  const done = await DB.prepare("SELECT v FROM settings WHERE k = 'cbt_wipe'").first();
  const rows = (await DB.prepare(`SELECT json_extract(g.data, '$.cbt_wiped') AS w, json_extract(g.data, '$.gold') AS gold,
      json_extract(g.data, '$.bank_g') AS bank_g, json_extract(g.data, '$.vip') AS vip, json_array_length(g.data, '$.paid') AS paid
      FROM gstate g JOIN accounts a ON a.id = g.account WHERE a.created < ?`).bind(OBT_OPEN).all()).results || [];
  const todo = rows.filter(r => !r.w);
  let last = null;
  try { last = done ? JSON.parse(done.v) : null; } catch (e) { last = null; }
  return { word: WIPE_WORD, last, accounts: todo.length, already: rows.length - todo.length,
    gold: todo.reduce((a, r) => a + (Number(r.gold) || 0) + (Number(r.bank_g) || 0), 0),
    vip: todo.filter(r => Number(r.vip) === 1).length, paid: todo.reduce((a, r) => a + (Number(r.paid) || 0), 0) };
}
async function wipeAdmin(req, env, acc) {
  const DB = env.DB;
  const b = await req.json().catch(() => ({}));
  if (!(await maintNow(env)).closed) return json({ error: 'open', msg: 'ปิดเซิร์ฟก่อน ระหว่างล้างต้องไม่มีผู้เล่นอยู่ในเกม' }, 409);
  if (String(b.confirm || '').trim() !== WIPE_WORD) return json({ error: 'confirm', msg: 'พิมพ์ "' + WIPE_WORD + '" ให้ตรงก่อน' }, 400);
  const now = Date.now();
  await DB.batch([
    DB.prepare(`INSERT OR IGNORE INTO gstate_cbt (account, ver, data, updated, at)
      SELECT g.account, g.ver, g.data, g.updated, ? FROM gstate g JOIN accounts a ON a.id = g.account WHERE a.created < ?`).bind(now, OBT_OPEN),
    DB.prepare(`INSERT OR IGNORE INTO bank_log_cbt (op, account, kind, coins, gold, fee_coins, fee_gold, at, posted, applied)
      SELECT op, account, kind, coins, gold, fee_coins, fee_gold, at, posted, applied FROM bank_log WHERE at < ?`).bind(OBT_OPEN),
  ]);
  const rows = (await DB.prepare(`SELECT g.account, g.ver, g.data FROM gstate g JOIN accounts a ON a.id = g.account
      WHERE a.created < ? AND json_extract(g.data, '$.cbt_wiped') IS NULL`).bind(OBT_OPEN).all()).results || [];
  let n = 0, busy = 0;
  for (let i = 0; i < rows.length; i += 25) {
    const res = await DB.batch(rows.slice(i, i + 25).map(r =>
      DB.prepare('UPDATE gstate SET ver = ver + 1, data = ?, updated = ? WHERE account = ? AND ver = ?')
        .bind(JSON.stringify(E.wipeCbt(JSON.parse(r.data), now)), now, r.account, r.ver)));
    for (const x of res) { if (changes(x) === 1) n++; else busy++; }
  }
  const before = (await wipeInfo(env)).last;
  await DB.batch([
    // coins only: a row that moved gold stays with the gold it explains
    DB.prepare('DELETE FROM bank_log WHERE at < ? AND gold = 0 AND fee_gold = 0 AND account IN (SELECT id FROM accounts WHERE created < ?)').bind(OBT_OPEN, OBT_OPEN),
    DB.prepare('DELETE FROM flike WHERE at < ?').bind(OBT_OPEN),
    DB.prepare("INSERT INTO settings (k, v) VALUES ('cbt_wipe', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
      .bind(JSON.stringify({ at: now, by: acc.id, n: n + ((before && before.n) || 0) })),
  ]);
  await addLog(env, 'news', 'ล้างข้อมูล CBT ' + n + ' บัญชี' + (busy ? ' (ค้าง ' + busy + ' บัญชี กดอีกครั้ง)' : ''), '', acc.id, null);
  return json({ ok: true, n, busy, wipe: await wipeInfo(env) });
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
// applying puts the account straight on the whitelist while there are seats (owner, 22 Dec: everyone who applies plays
// at once, up to WL_MAX); settings 'auto_wl' = 'off' (the back office) sends new ones to the waiting list again
async function autoWl(env) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'auto_wl'").first();
  return !r || r.v !== 'off';
}
async function wlCount(env) {
  const r = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM whitelist WHERE account NOT IN (SELECT account FROM devs)) + (SELECT COUNT(*) FROM wl_emails) AS n').first();
  return r ? r.n : 0;
}

// a short readable line about a player's state for the back office lists
function summary(s) {
  return { coins: s.coins, gold: s.gold, bank_coins: s.bank_c, bank_gold: s.bank_g, hunger: Math.round(s.hunger), charm: E.charm(s),
    day: Math.floor(s.t / 1440) + 1, items: Object.values(s.storage).reduce((a, b) => a + b, 0), clothes: s.owned.length,
    friends: Object.keys(s.friends).length, vip: !!s.vip, jailed: !!s.jailed, fainted: !!s.fainted, aggro: Math.round(s.aggro),
    plots: s.plots.length, animals: s.animals.length, onboarded: !!s.onboarded, bumps: s.bumps || 0 };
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

// ---------------------------------------------------------------- Thunder (bank slip checks for top-ups)
// The team types the API key from the Thunder developer portal into the back office. It is kept here on the server
// (settings 'thunder') and never sent back to any browser: the form only learns whether one is set, its last
// 4 characters, when and by whom. A key is checked with Thunder (GET /info) before it is saved.
const THUNDER_KEY_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const THUNDER_ERR = {
  INVALID_API_KEY: 'คีย์นี้ใช้ไม่ได้ (Thunder ไม่รู้จัก) ก๊อปมาใหม่จากหน้า Thunder อีกครั้ง',
  MISSING_API_KEY: 'ยังไม่ได้ใส่คีย์',
  IP_NOT_ALLOWED: 'Thunder ไม่ให้เซิร์ฟเวอร์เกมเข้า เพราะตั้งจำกัด IP ไว้ ให้ปิดการจำกัด IP ในหน้า Thunder ก่อน',
  BRANCH_INACTIVE: 'สาขา (branch) ของคีย์นี้ถูกปิดอยู่ในหน้า Thunder',
  QUOTA_EXCEEDED: 'โควต้าตรวจสลิปของเดือนนี้หมดแล้ว',
  SERVICE_BANNED: 'บัญชี Thunder ถูกระงับ ติดต่อ Thunder',
  USER_BANNED: 'บัญชี Thunder ถูกระงับ ติดต่อ Thunder',
  SERVICE_DELETED: 'แอปใน Thunder ถูกลบไปแล้ว สร้างใหม่แล้วเอาคีย์ใหม่มาใส่',
  RATE_LIMIT_EXCEEDED: 'ถาม Thunder ถี่เกินไป รอสักครู่แล้วลองใหม่',
};
const thunderBase = env => String(env.THUNDER_BASE || 'https://api.thunder.in.th/v2').replace(/\/+$/, '');
async function thunderKey(env) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'thunder'").first();
  try { return r ? JSON.parse(r.v) : null; } catch (e) { return null; }
}
// GET /info with a key: what the form shows (the account's e-mail address in the answer is left out)
async function thunderInfo(env, key) {
  let r, d;
  try {
    r = await fetch(thunderBase(env) + '/info', { headers: { authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(10000) });
    d = await r.json().catch(() => null);
  } catch (e) { return { ok: false, code: 'UNREACHABLE', msg: 'ติดต่อ Thunder ไม่ได้ตอนนี้ ลองใหม่อีกครั้ง' }; }
  if (!d || d.success !== true || !d.data) {
    const code = String((d && d.error && d.error.code) || 'HTTP_' + r.status).slice(0, 40);
    return { ok: false, code, msg: THUNDER_ERR[code] || 'Thunder ตอบว่าใช้ไม่ได้ (' + code + ')' };
  }
  const a = d.data.application || {}, q = a.quota || {}, ar = a.autoRenew || {}, b = d.data.branch || {};
  const n = v => (v === null || v === undefined || !Number.isFinite(Number(v))) ? null : Number(v);
  return { ok: true, info: {
    app: clip(a.name, 60), branch: clip(b.name, 60), active: b.isActive !== false, product: clip((d.data.product || {}).name, 60),
    used: n(q.used), max: n(q.max), remaining: n(q.remaining), expires: clip(ar.expiresAt, 40),
    // autoRenew.expired is Thunder's auto-renew switch for the end date, not "has run out": that comes from the date itself
    expired: Number.isFinite(Date.parse(ar.expiresAt)) && Date.parse(ar.expiresAt) < Date.now(),
    credit: n((d.data.account || {}).credit),
  } };
}
async function thunderAdmin(req, env, acc) {
  const DB = env.DB;
  const cur = await thunderKey(env);
  const view = k => k && k.key ? { set: true, tail: String(k.key).slice(-4), at: k.at || 0, by: k.by || null } : { set: false };
  if (req.method === 'GET') return json({ thunder: view(cur) });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const b = await req.json().catch(() => ({}));
  if (b.remove) {
    await DB.prepare("DELETE FROM settings WHERE k = 'thunder'").run();
    await addLog(env, 'news', 'ลบคีย์ตรวจสลิป Thunder', '', acc.id, null);
    return json({ ok: true, thunder: { set: false } });
  }
  if (b.test) {
    if (!cur || !cur.key) return json({ ok: false, code: 'MISSING_API_KEY', msg: THUNDER_ERR.MISSING_API_KEY, thunder: view(cur) });
    return json({ ...(await thunderInfo(env, cur.key)), thunder: view(cur) });
  }
  const key = String(b.key ?? '').trim();
  if (!THUNDER_KEY_RE.test(key)) return json({ ok: false, code: 'FORMAT', msg: 'คีย์ของ Thunder หน้าตาแบบนี้ xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx (ตัวเลขกับ a-f 36 ตัว)', thunder: view(cur) }, 400);
  const t = await thunderInfo(env, key);
  // a key Thunder turns down is not saved; one it cannot be asked about now is not either (try again later)
  if (!t.ok) return json({ ...t, thunder: view(cur) }, 400);
  const k = { key, at: Date.now(), by: acc.id };   // exactly as pasted (only the spaces around it trimmed)
  await DB.prepare("INSERT INTO settings (k, v) VALUES ('thunder', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(k)).run();
  await addLog(env, 'news', 'ตั้งคีย์ตรวจสลิป Thunder ใหม่', '', acc.id, null);
  return json({ ...t, saved: true, thunder: view(k) });
}

// ---------------------------------------------------------------- the clothes as the team set them
// settings 'clothes' = {v, over: {id: [tier, cur, amount]}}: only the pieces changed from the game's own table.
// Kept in memory for a few seconds (every action asks for it); a save in the back office takes effect at once on
// that server, within CLOTHES_CACHE_MS everywhere. The game is told the version (cv) with every answer.
const CLOTHES_CACHE_MS = 15000;
let clothesCache = { at: 0, v: -1, over: {} };
async function clothesCfg(env, fresh = false) {
  if (!fresh && Date.now() - clothesCache.at < CLOTHES_CACHE_MS) return clothesCache;
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'clothes'").first();
  let d = {};
  try { d = r ? JSON.parse(r.v) : {}; } catch (e) { d = {}; }
  const v = Number(d.v) || 0, over = d.over && typeof d.over === 'object' ? d.over : {};
  if (v !== clothesCache.v) E.setClothes(over);
  clothesCache = { at: Date.now(), v, over };
  return clothesCache;
}
// one piece's setting from the form: [tier, cur, amount] or null (not valid)
function cleanPiece(x) {
  if (!Array.isArray(x) || x.length !== 3) return null;
  const tier = String(x[0]), cur = String(x[1]);
  if (!(E.DATA.tiers || []).includes(tier) || !E.CUR.includes(cur)) return null;
  const n = Math.floor(Number(x[2]));
  if (cur === 'none') return [tier, cur, 0];
  const max = cur === 'gold' ? 100000 : 10000000;
  return Number.isFinite(n) && n >= 1 && n <= max ? [tier, cur, n] : null;
}
async function clothesAdmin(req, env, acc) {
  const DB = env.DB;
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const set = b.set && typeof b.set === 'object' ? b.set : {};
    const cur = await clothesCfg(env, true);
    const over = { ...cur.over };
    const bad = [];
    let n = 0;
    for (const [id, x] of Object.entries(set).slice(0, 500)) {
      const base = E.DATA.clothes[id];
      if (!base) { bad.push(id); continue; }
      if (x === null) { if (over[id]) { delete over[id]; n++; } continue; }
      const c = cleanPiece(x);
      if (!c) { bad.push(id); continue; }
      // the same as the game's own table: no change kept
      if (c[0] === base.tier && c[1] === base.cur && (c[1] === 'none' || c[2] === base.amount)) delete over[id];
      else over[id] = c;
      n++;
    }
    if (bad.length) return json({ error: 'bad', bad: bad.slice(0, 20) }, 400);
    const v = Date.now();
    await DB.prepare("INSERT INTO settings (k, v) VALUES ('clothes', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify({ v, over })).run();
    await addLog(env, 'news', 'จัดเทียร์/ราคาชุด ' + n + ' ชิ้น', '', acc.id, null);
    await clothesCfg(env, true);
  }
  const cfg = await clothesCfg(env, true);
  const now = E.clothesNow();
  const owners = {};
  for (const r of (await DB.prepare(`SELECT j.value AS id, COUNT(*) AS n FROM gstate g, json_each(g.data, '$.owned') j
      WHERE g.account NOT IN (SELECT account FROM devs) GROUP BY j.value`).all()).results || []) owners[r.id] = r.n;
  const free = new Set(E.FREE);
  const pieces = Object.entries(E.DATA.clothes).map(([id, c]) => ({
    id, name: c.name || id, slot: c.slot, sex: c.sex, base: [c.tier, c.cur, c.amount], now: [now[id].tier, now[id].cur, now[id].amount],
    changed: !!cfg.over[id], free: free.has(id), owners: free.has(id) ? null : (owners[id] || 0),
  }));
  return json({ ok: true, v: cfg.v, tiers: E.DATA.tiers, tier_fashion: E.DATA.tier_fashion, vip_pass: E.K.VIP_PASS_GOLD, pieces });
}

// ---------------------------------------------------------------- top-ups: gold for a bank slip, checked by Thunder
// The player transfers baht to the game's account and sends the slip's picture. Thunder reads the slip's QR with the
// bank (POST /verify/bank: matchAccount = the receiver is an account registered in Thunder, checkDuplicate). 1 baht =
// 1 gold. A slip pays once (topups.ref = its transRef, unique), only if it went to the game's account, and only if
// it is at most TOPUP_MAX_AGE_MS old. Every gold credit is in `topups` for good (not reset at the open beta).
const TOPUP_MAX_AGE_MS = 3 * 864e5;
const TOPUP_TRIES_10MIN = 4, TOPUP_TRIES_DAY = 15;     // per player (each check uses the Thunder quota)
const TOPUP_ASKS_HOUR = 120;                          // Thunder checks an hour for the whole game
const TOPUP_IMG_MAX = 1400000;                        // base64 characters (the game sends a JPEG of ~650 KB)
// a final answer: the same picture is not sent to Thunder again
const TOPUP_FINAL = ['NOT_FOUND', 'WRONG_ACC', 'OLD', 'SMALL', 'DUP', 'USED', 'BAD_IMG'];
const TOPUP_MSG = {
  closed: 'ตอนนี้ยังเติมโกลด์ไม่ได้ ทีมงานกำลังเตรียมระบบ',
  NOT_FOUND: 'อ่านสลิปไม่ได้ ใช้รูปสลิปจากแอปธนาคารตรงๆ ให้เห็น QR ชัดๆ (ไม่ครอป ไม่แคปหน้าจออื่น)',
  PENDING: 'สลิปธนาคารกรุงเทพต้องรอประมาณ 5 นาทีหลังโอนถึงจะตรวจได้ รอแป๊บแล้วส่งใหม่นะ',
  WRONG_ACC: 'สลิปนี้ไม่ได้โอนเข้าบัญชีของเกม ดูเลขบัญชีในหน้าเติมโกลด์อีกครั้ง',
  OLD: 'สลิปเก่าเกิน 3 วัน ใช้เติมไม่ได้ ถ้าเพิ่งโอนจริงๆ แจ้งทีมงานพร้อมสลิปนะ',
  SMALL: 'ยอดโอนน้อยกว่า 1 บาท ใช้เติมไม่ได้',
  DUP: 'สลิปนี้เคยถูกตรวจไปแล้ว ถ้ายังไม่ได้โกลด์ แจ้งทีมงานพร้อมสลิปนะ',
  USED: 'สลิปนี้ใช้เติมไปแล้ว',
  BAD_IMG: 'รูปนี้เปิดไม่ได้ ลองเลือกรูปสลิปใหม่อีกครั้ง',
  UNREACHABLE: 'ตรวจสลิปไม่ได้ตอนนี้ ลองใหม่อีกครั้งในอีกสักครู่',
  TEAM: 'ระบบตรวจสลิปขัดข้อง ทีมงานได้รับแจ้งแล้ว ลองใหม่ภายหลังนะ',
  LIMIT: 'ส่งสลิปถี่เกินไป รอสัก 10 นาทีแล้วลองใหม่นะ',
  LIMIT_DAY: 'วันนี้ส่งสลิปครบจำนวนแล้ว ลองใหม่พรุ่งนี้ หรือแจ้งทีมงาน',
  BUSY: 'มีคนส่งสลิปเยอะมาก ลองใหม่ในอีกสักครู่นะ',
  GUEST: 'ผูกบัญชี Google ก่อนเติมโกลด์ (ตั้งค่า > ผูกบัญชี Google) ตัวละครและโกลด์จะได้ไม่หายถ้าล้างเบราว์เซอร์หรือเปลี่ยนเครื่อง',
};
async function topupCfg(env) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'topup'").first();
  let c = {};
  try { c = r ? JSON.parse(r.v) : {}; } catch (e) { c = {}; }
  return { on: !!c.on, bank: c.bank || '', number: c.number || '', name: c.name || '', promptpay: c.promptpay || '', at: c.at || 0, by: c.by || null };
}
// open = switched on in the back office, a Thunder key is set and the game has an account to pay into
async function topupOpen(env, c) {
  const k = await thunderKey(env);
  return { open: !!(c.on && k && k.key && c.promptpay), key: k && k.key ? k.key : '' };
}

// ---- the QR the player scans to pay: Thai PromptPay (EMVCo), the amount inside so nobody types it wrong
// id: a phone number (10 digits), a national ID or tax number (13) or an e-wallet (15). baht: null = no amount
export function promptpayPayload(id, baht) {
  const f = (tag, v) => tag + String(v.length).padStart(2, '0') + v;
  const acc = id.length === 10 ? f('01', ('0066' + id.slice(1)).slice(-13)) : id.length === 13 ? f('02', id) : f('03', id);
  let s = f('00', '01') + f('01', baht ? '12' : '11') + f('29', f('00', 'A000000677010111') + acc) + f('58', 'TH') + f('53', '764')
    + (baht ? f('54', Number(baht).toFixed(2)) : '') + '6304';
  let crc = 0xffff;                       // CRC-16/CCITT-FALSE over everything up to and with "6304"
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return s + crc.toString(16).toUpperCase().padStart(4, '0');
}
// the QR's squares, one string of 0/1 a row (the game and the back office draw them, with a white edge around)
export function qrRows(text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount(), rows = [];
  for (let y = 0; y < n; y++) { let r = ''; for (let x = 0; x < n; x++) r += q.isDark(y, x) ? '1' : '0'; rows.push(r); }
  return rows;
}
const TOPUP_AMOUNTS = [29, 49, 99, 199, 299, 499, 999];     // the choices in the game (baht = gold)
const TOPUP_QR_MAX = 10000;
async function topupQr(env, acc, url) {
  const c = await topupCfg(env);
  const o = await topupOpen(env, c);
  if (!o.open) return json({ ok: false, code: 'closed', msg: TOPUP_MSG.closed }, 403);
  if (!(await linkedGoogle(env, acc.id))) return json({ ok: false, code: 'GUEST', msg: TOPUP_MSG.GUEST }, 403);
  // baht=any: a QR without an amount, the player types it in the bank app (gold = what the slip says)
  const raw = url.searchParams.get('baht'), baht = raw === 'any' ? 0 : Number(raw);
  if (raw !== 'any' && (!Number.isInteger(baht) || baht < 1 || baht > TOPUP_QR_MAX)) return json({ ok: false, code: 'amount', msg: 'ยอดเติมไม่ถูกต้อง' }, 400);
  const payload = promptpayPayload(c.promptpay, baht || null);
  return json({ ok: true, baht, name: c.name, payload, rows: qrRows(payload) });
}
async function topupTry(env, uid, img, code, asked, ref = null, satang = null) {
  await env.DB.prepare('INSERT INTO topup_tries (at, account, img, code, msg, ref, satang, asked) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(Date.now(), uid, img, code, TOPUP_MSG[code] || '', ref, satang, asked ? 1 : 0).run();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM topup_tries WHERE at < ?').bind(Date.now() - 60 * 864e5).run();
}
const linkedGoogle = async (env, uid) => !!(await env.DB.prepare('SELECT 1 AS g FROM glinks WHERE account = ?').bind(uid).first());
async function topupInfo(env, acc) {
  const c = await topupCfg(env);
  const o = await topupOpen(env, c);
  const history = (await env.DB.prepare('SELECT at, satang, gold, (ref LIKE \'team:%\') AS team, note FROM topups WHERE account = ? ORDER BY at DESC LIMIT 10').bind(acc.id).all()).results || [];
  const guest = !(await linkedGoogle(env, acc.id));
  return json({ ok: true, open: o.open, guest, bank: c.bank, number: c.number, name: c.name, promptpay: c.promptpay, amounts: TOPUP_AMOUNTS,
    rate: 1, vip_pass: E.K.VIP_PASS_GOLD, history });
}
async function topupSlip(req, env, acc) {
  const DB = env.DB, uid = acc.id, now = Date.now();
  const say = (code, extra = {}, status = 200) => json({ ok: false, code, msg: TOPUP_MSG[code] || code, ...extra }, status);
  const c = await topupCfg(env);
  const o = await topupOpen(env, c);
  if (!o.open) return say('closed', {}, 403);
  // real money on a guest account (only this browser holds it) could be lost with the browser's data: Google first
  if (!(await linkedGoogle(env, uid))) return say('GUEST', {}, 403);
  const b = await req.json().catch(() => ({}));
  const img = typeof b.img === 'string' ? b.img : '';
  const bytes = img.length <= TOPUP_IMG_MAX ? b64bytes(img) : null;
  const mime = bytes ? imageMime(bytes) : '';
  if (!mime) return say('BAD_IMG', {}, 400);
  // limits first (a refused try is not written down: it costs nothing)
  const cnt = async (sql, ...a) => ((await DB.prepare(sql).bind(...a).first()) || {}).n || 0;
  if (await cnt('SELECT COUNT(*) AS n FROM topup_tries WHERE account = ? AND at > ?', uid, now - 600e3) >= TOPUP_TRIES_10MIN) return say('LIMIT', {}, 429);
  if (await cnt('SELECT COUNT(*) AS n FROM topup_tries WHERE account = ? AND at > ?', uid, now - 864e5) >= TOPUP_TRIES_DAY) return say('LIMIT_DAY', {}, 429);
  if (await cnt('SELECT COUNT(*) AS n FROM topup_tries WHERE asked = 1 AND at > ?', now - 3600e3) >= TOPUP_ASKS_HOUR) return say('BUSY', {}, 503);
  const h = await sha256(img);
  // this very picture: already paid, or already turned down for good (no Thunder quota used again)
  if (await DB.prepare('SELECT 1 AS a FROM topups WHERE img = ?').bind(h).first()) { await topupTry(env, uid, h, 'USED', false); return say('USED'); }
  const before = await DB.prepare(`SELECT code FROM topup_tries WHERE img = ? AND asked = 1 AND at > ? ORDER BY at DESC LIMIT 1`).bind(h, now - 864e5).first();
  if (before && TOPUP_FINAL.includes(before.code)) { await topupTry(env, uid, h, before.code, false); return say(before.code); }
  // ask Thunder
  let r, d;
  try {
    r = await fetch(thunderBase(env) + '/verify/bank', {
      method: 'POST', headers: { authorization: 'Bearer ' + o.key, 'content-type': 'application/json' }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ base64: 'data:' + mime + ';base64,' + img, matchAccount: true, checkDuplicate: true, remark: 'lifecity #' + uid }),
    });
    d = await r.json().catch(() => null);
  } catch (e) { await topupTry(env, uid, h, 'UNREACHABLE', true); return say('UNREACHABLE', {}, 502); }
  if (!d || d.success !== true || !d.data) {
    const ec = String((d && d.error && d.error.code) || 'HTTP_' + (r ? r.status : 0));
    const code = ec === 'SLIP_NOT_FOUND' ? 'NOT_FOUND' : ec === 'SLIP_PENDING' ? 'PENDING'
      : ['INVALID_IMAGE_FORMAT', 'IMAGE_SIZE_TOO_LARGE', 'VALIDATION_ERROR', 'INVALID_IMAGE_TYPE'].includes(ec) ? 'BAD_IMG'
      : ec === 'RATE_LIMIT_EXCEEDED' ? 'BUSY' : 'TEAM';
    if (code === 'TEAM') await addLog(env, 'server', 'ตรวจสลิปไม่ได้: Thunder ตอบ ' + ec, (THUNDER_ERR[ec] || '') + ' | ผู้เล่น #' + uid, uid, null);
    await topupTry(env, uid, h, code, true);
    return say(code);
  }
  const data = d.data, raw = data.rawSlip || {};
  const ref = clip(raw.transRef, 80).trim();
  const baht = Number(raw.amount && raw.amount.amount);
  const satang = Number.isFinite(baht) ? Math.round(baht * 100) : 0;
  const when = Date.parse(raw.date || '');
  const sender = raw.sender || {}, sname = (sender.account && sender.account.name) || {};
  if (!ref || !Number.isFinite(baht)) { await topupTry(env, uid, h, 'NOT_FOUND', true); return say('NOT_FOUND'); }
  if (await DB.prepare('SELECT 1 AS a FROM topups WHERE ref = ?').bind(ref).first()) { await topupTry(env, uid, h, 'USED', true, ref, satang); return say('USED'); }
  if (data.isDuplicate === true) { await topupTry(env, uid, h, 'DUP', true, ref, satang); return say('DUP'); }
  if (!data.matchedAccount) { await topupTry(env, uid, h, 'WRONG_ACC', true, ref, satang); return say('WRONG_ACC'); }
  if (!Number.isFinite(when) || now - when > TOPUP_MAX_AGE_MS || when - now > 600e3) { await topupTry(env, uid, h, 'OLD', true, ref, satang); return say('OLD'); }
  const gold = Math.floor(satang / 100);
  if (gold < 1) { await topupTry(env, uid, h, 'SMALL', true, ref, satang); return say('SMALL'); }
  // the gold and the slip's row go in one transaction: a slip already there (two taps at once) undoes both
  let total = 0;
  try {
    await mutate(env, uid, s => {
      total = E.addGold(s, gold);
      return { stmts: nv => [guarded(env, `INSERT INTO topups (at, account, ref, satang, gold, slip_at, sender, bank, img) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE 1`,
        uid, nv, now, uid, ref, satang, gold, clip(raw.date, 40), clip(sname.th || sname.en, 80), clip(sender.bank && (sender.bank.short || sender.bank.name), 20), h)] };
    });
  } catch (e) {
    if (await DB.prepare('SELECT 1 AS a FROM topups WHERE ref = ?').bind(ref).first()) { await topupTry(env, uid, h, 'USED', false, ref, satang); return say('USED'); }
    throw e;
  }
  await topupTry(env, uid, h, 'OK', true, ref, satang);
  return json({ ok: true, gold_added: gold, gold: total, baht: satang / 100 });
}
async function topupAdmin(req, env, acc) {
  const DB = env.DB, now = Date.now();
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const c = await topupCfg(env);
    const save = async x => DB.prepare("INSERT INTO settings (k, v) VALUES ('topup', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(x)).run();
    if (b.to && typeof b.to === 'object') {
      const t = b.to;
      const bank = clip(t.bank, 40).trim(), name = clip(t.name, 60).trim();
      const number = clip(t.number, 30).replace(/[^0-9-]/g, ''), promptpay = clip(t.promptpay, 20).replace(/[^0-9]/g, '');
      if (number && number.replace(/-/g, '').length < 6) return json({ ok: false, msg: 'เลขบัญชีสั้นเกินไป' }, 400);
      if (promptpay && ![10, 13, 15].includes(promptpay.length)) return json({ ok: false, msg: 'พร้อมเพย์ใช้เบอร์มือถือ 10 หลัก หรือเลขบัตร 13 หลัก' }, 400);
      if (!promptpay) return json({ ok: false, msg: 'ใส่พร้อมเพย์ด้วย ระบบใช้สร้าง QR ให้ผู้เล่นสแกนจ่าย' }, 400);
      if (!name) return json({ ok: false, msg: 'ใส่ชื่อบัญชีด้วย ผู้เล่นจะได้เช็กก่อนโอน' }, 400);
      Object.assign(c, { bank, number, name, promptpay, at: now, by: acc.id });
      await save(c);
      await addLog(env, 'news', 'ตั้งบัญชีรับเงินเติมโกลด์ใหม่', '', acc.id, null);
    } else if (b.on === true || b.on === false) {
      if (b.on) {
        const k = await thunderKey(env);
        if (!k || !k.key) return json({ ok: false, msg: 'ใส่คีย์ Thunder ก่อน' }, 400);
        if (!c.promptpay) return json({ ok: false, msg: 'ใส่พร้อมเพย์ก่อน (ใช้สร้าง QR)' }, 400);
      }
      c.on = b.on;
      await save(c);
      await addLog(env, 'news', 'เติมโกลด์ ' + (b.on ? 'เปิด' : 'ปิด'), '', acc.id, null);
    } else if (b.grant && typeof b.grant === 'object') {
      // the team gives (or takes back) gold by hand: always with a reason, in the top-up list and the player's log
      const id = Math.floor(Number(b.grant.id)) || 0, g = Math.trunc(Number(b.grant.gold));
      const note = clip(b.grant.note, 80).trim();
      if (!(await DB.prepare('SELECT 1 AS a FROM accounts WHERE id = ?').bind(id).first())) return json({ ok: false, msg: 'ไม่มีผู้เล่นรหัสนี้' }, 404);
      if (!Number.isFinite(g) || !g || Math.abs(g) > 100000) return json({ ok: false, msg: 'จำนวนโกลด์ไม่ถูกต้อง' }, 400);
      if (!note) return json({ ok: false, msg: 'ใส่เหตุผลด้วย' }, 400);
      let total = 0, given = 0;
      await mutate(env, id, s => {
        const was = s.gold || 0;
        total = E.addGold(s, g);
        given = total - was;
        return { stmts: nv => [guarded(env, 'INSERT INTO topups (at, account, ref, satang, gold, by, note) SELECT ?, ?, ?, 0, ?, ?, ? WHERE 1',
          id, nv, now, id, 'team:' + now + ':' + randomHex(4), given, acc.id, note)] };
      });
      await DB.prepare('INSERT INTO alog (at, account, by, what) VALUES (?, ?, ?, ?)').bind(now, id, acc.id, 'โกลด์ ' + (given > 0 ? '+' : '') + given + ' · ' + note).run();
      return json({ ok: true, given, gold: total });
    }
  }
  const c = await topupCfg(env);
  const o = await topupOpen(env, c);
  const day0 = (() => { const t = new Date(now + 7 * 3600e3); t.setUTCHours(0, 0, 0, 0); return t.getTime() - 7 * 3600e3; })();   // Thai midnight
  const sum = async from => (await DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(satang), 0) AS satang, COALESCE(SUM(gold), 0) AS gold FROM topups WHERE ref NOT LIKE 'team:%' AND at >= ?").bind(from).first()) || {};
  const list = (await DB.prepare(`SELECT t.id, t.at, t.account, a.name, t.ref, t.satang, t.gold, t.slip_at, t.sender, t.bank, t.by, t.note
    FROM topups t LEFT JOIN accounts a ON a.id = t.account ORDER BY t.at DESC LIMIT 100`).all()).results || [];
  const tries = (await DB.prepare(`SELECT t.at, t.account, a.name, t.code, t.msg, t.ref, t.satang FROM topup_tries t LEFT JOIN accounts a ON a.id = t.account
    WHERE t.code != 'OK' ORDER BY t.at DESC LIMIT 60`).all()).results || [];
  const held = (await DB.prepare("SELECT COALESCE(SUM(json_extract(data, '$.gold')), 0) AS g FROM gstate WHERE account NOT IN (SELECT account FROM devs)").first()) || {};
  // a QR without an amount for the team to scan with their own bank app: it must show the right name (no need to pay)
  const preview = c.promptpay ? qrRows(promptpayPayload(c.promptpay, null)) : null;
  return json({ ok: true, cfg: { on: c.on, bank: c.bank, number: c.number, name: c.name, promptpay: c.promptpay, at: c.at },
    open: o.open, has_key: !!o.key, preview, today: await sum(day0), all: await sum(0), held: held.g || 0, list, tries });
}

async function adminApi(req, env, url, acc) {
  const p = url.pathname;
  const DB = env.DB;
  const now = Date.now();
  if (p.startsWith('/api/admin/report')) {
    const r = await reportsAdmin(req, env, url, acc, p);
    if (r) return r;
  }
  if (p === '/api/admin/thunder') return thunderAdmin(req, env, acc);
  if (p === '/api/admin/clothes') return clothesAdmin(req, env, acc);
  if (p === '/api/admin/topup') return topupAdmin(req, env, acc);
  if (p === '/api/admin/maint') return maintAdmin(req, env, acc);
  if (p === '/api/admin/wipe' && req.method === 'POST') return wipeAdmin(req, env, acc);
  if (p === '/api/admin/overview') {
    const t0 = Date.now();
    const one = async (sql, ...b) => (await DB.prepare(sql).bind(...b).first()) || {};
    const accounts = await one('SELECT COUNT(*) AS n, SUM(name IS NOT NULL) AS named FROM accounts');
    const dbMs = Date.now() - t0;
    const active24 = await one('SELECT COUNT(*) AS n FROM accounts WHERE seen > ?', now - 864e5);
    const active7 = await one('SELECT COUNT(*) AS n FROM accounts WHERE seen > ?', now - 7 * 864e5);
    const new24 = await one('SELECT COUNT(*) AS n FROM accounts WHERE created > ?', now - 864e5);
    const saves = await one('SELECT COUNT(*) AS n, SUM(LENGTH(data)) AS bytes FROM gstate');
    const money = await one("SELECT SUM(json_extract(data, '$.coins') + json_extract(data, '$.bank_c')) AS coins, SUM(json_extract(data, '$.gold') + json_extract(data, '$.bank_g')) AS gold, SUM(json_extract(data, '$.jailed')) AS jailed FROM gstate WHERE account NOT IN (SELECT account FROM devs)");
    const devs = await one('SELECT COUNT(*) AS n FROM devs');
    const sessions = await one('SELECT COUNT(*) AS n FROM sessions WHERE expires > ?', now);
    const logs = (await DB.prepare('SELECT kind, COUNT(*) AS n FROM logs WHERE at > ? GROUP BY kind').bind(now - 864e5).all()).results;
    const reps = await one("SELECT SUM(at > ?) AS day, SUM(status = 'new') AS fresh, SUM(status = 'fixing') AS fixing FROM reports", now - 864e5);
    const days = (await DB.prepare("SELECT CAST((created - ?) / 86400000 AS INTEGER) AS d, COUNT(*) AS n FROM accounts WHERE created > ? GROUP BY d").bind(now - 14 * 864e5, now - 14 * 864e5).all()).results;
    const t1 = Date.now();
    const kvOk = !!(await env.WEB.get('index.html', 'stream').then(s => { if (s) s.cancel(); return s; }));
    const kvMs = Date.now() - t1;
    const zones = await zonesLive(env);
    return json({ now, db_ms: dbMs, kv_ok: kvOk, kv_ms: kvMs, google: !!env.GOOGLE_CLIENT_ID, colo: (req.cf && req.cf.colo) || '',
      accounts: accounts.n || 0, named: accounts.named || 0, active24: active24.n || 0, active7: active7.n || 0, new24: new24.n || 0,
      saves: saves.n || 0, save_bytes: saves.bytes || 0, coins_all: money.coins || 0, gold_all: money.gold || 0, jailed: money.jailed || 0, devs: devs.n || 0, sessions: sessions.n || 0,
      logs24: Object.fromEntries(logs.map(r => [r.kind, r.n])), signups14: days,
      reports24: reps.day || 0, reports_new: reps.fresh || 0, reports_fixing: reps.fixing || 0,
      zones: zones.map(z => ({ zone: z.zone, players: z.players, error: z.error })) });
  }
  if (p === '/api/admin/players') {
    const q = clip(url.searchParams.get('q'), 20).trim().toLowerCase();
    const rows = (await DB.prepare(
      `SELECT a.id, a.name, a.created, a.seen, LENGTH(g.data) AS save_bytes, g.data AS st,
              (SELECT 1 FROM devs d WHERE d.account = a.id) AS dev
       FROM accounts a LEFT JOIN gstate g ON g.account = a.id
       WHERE (? = '' OR a.name_key LIKE ? OR CAST(a.id AS TEXT) = ?)
       ORDER BY a.seen DESC LIMIT 200`).bind(q, '%' + q + '%', q).all()).results;
    return json({ players: rows.map(({ st, ...r }) => ({ ...r, dev: !!r.dev, stats: st ? summary(JSON.parse(st)) : null })) });
  }
  // one player's whole state, bank moves and what the team changed
  if (p === '/api/admin/player' && req.method === 'GET') {
    const id = Number(url.searchParams.get('id')) || 0;
    const a = await DB.prepare('SELECT id, name, created, seen FROM accounts WHERE id = ?').bind(id).first();
    if (!a) return json({ error: 'no_account' }, 404);
    const t = await loadState(env, id);
    const audit = (await DB.prepare('SELECT l.at, l.what, b.name AS by FROM alog l LEFT JOIN accounts b ON b.id = l.by WHERE l.account = ? ORDER BY l.at DESC LIMIT 30').bind(id).all()).results;
    return json({ account: a, state: t ? E.view(t.s, now) : null, summary: t ? summary(t.s) : null, bank: await bankHistory(env, id), audit,
      names: { items: Object.fromEntries(Object.entries(E.DATA.items).map(([k, v]) => [k, v.name])), crops: Object.fromEntries(Object.entries(E.DATA.crops).map(([k, v]) => [k, v.name])), animals: Object.fromEntries(Object.entries(E.DATA.animals).map(([k, v]) => [k, v.name])) } });
  }
  // the team fixes a player's state by hand: every change is written to alog with the reason
  if (p === '/api/admin/player' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const id = Number(body.id) || 0;
    if (!(await DB.prepare('SELECT 1 AS a FROM accounts WHERE id = ?').bind(id).first())) return json({ error: 'no_account' }, 404);
    const reason = clip(body.reason, 80).trim();
    if (!reason) return json({ error: 'reason' }, 400);
    const n = v => { const x = Math.trunc(Number(v)); return Number.isFinite(x) && Math.abs(x) <= 1e9 ? x : 0; };
    const what = [];
    await mutate(env, id, s => {
      what.length = 0;
      const dc = n(body.coins);
      if (dc) { s.coins = Math.max(0, s.coins + dc); what.push('เหรียญ ' + (dc > 0 ? '+' : '') + dc); }
      const item = String(body.item || ''), k = n(body.n);
      if (item && k && E.DATA.items[item]) {
        s.storage[item] = Math.max(0, (s.storage[item] || 0) + k);
        if (!s.storage[item]) delete s.storage[item];
        what.push(E.DATA.items[item].name + ' ' + (k > 0 ? '+' : '') + k);
      }
      const cl = String(body.clothes || '');
      if (cl && E.DATA.clothes[cl] && !s.owned.includes(cl)) { s.owned.push(cl); what.push('ให้ชุด ' + cl); }
      if (body.release && s.jailed) { s.jailed = false; s.aggro = E.K.AGGRO_RELEASE; what.push('ปล่อยออกจากคุก'); }
      if (body.wake && s.fainted) { s.fainted = false; s.faint_until = 0; s.hunger = Math.max(s.hunger, 50); what.push('ให้ฟื้น'); }
      if (body.feed) { s.hunger = 100; what.push('อิ่มเต็ม'); }
      if (body.vip && !s.vip) { s.vip = true; what.push('ให้บัตร VIP'); }
    });
    if (!what.length) return json({ error: 'nothing' }, 400);
    await DB.prepare('INSERT INTO alog (at, account, by, what) VALUES (?, ?, ?, ?)').bind(now, id, acc.id, what.join(', ') + ' · ' + reason).run();
    return json({ ok: true, what });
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
    return json({ gate: await gateOn(env), apply: await applyOpen(env), auto: await autoWl(env), max: WL_MAX, used: await wlCount(env), list, invites, apps });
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
    if (b.auto === 'on' || b.auto === 'off') {
      await DB.prepare("INSERT INTO settings (k, v) VALUES ('auto_wl', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(b.auto).run();
      await addLog(env, 'news', 'whitelist auto approve ' + b.auto, '', acc.id, null);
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
    // everyone waiting, first come first in, up to the seats left; the rest keep waiting
    if (b.approve_all) {
      const free = WL_MAX - (await wlCount(env));
      if (free <= 0) return json({ error: 'full', max: WL_MAX }, 409);
      const res = await DB.batch([
        DB.prepare(`INSERT OR IGNORE INTO whitelist (account, added, note) SELECT account, ?, 'สมัคร ' || COALESCE(platform, '') FROM applications
                    WHERE account NOT IN (SELECT account FROM whitelist) ORDER BY at, account LIMIT ?`).bind(now, free),
        DB.prepare('DELETE FROM applications WHERE account IN (SELECT account FROM whitelist)'),
      ]);
      const waiting = await DB.prepare('SELECT COUNT(*) AS n FROM applications').first();
      await addLog(env, 'news', 'whitelist approve all: ' + changes(res[0]), '', acc.id, null);
      return json({ ok: true, approved: changes(res[0]), waiting: waiting ? waiting.n : 0 });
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


// ---------------------------------------------------------------- the game state (anti-cheat)
// One JSON row per account (gstate). Every change goes through mutate(): read, bring the clock up to now,
// apply the actions with econ.js, write back only if nobody wrote in between (ver), else try again.
// The bank balance is part of the same row, so a deposit takes the wallet and fills the bank in one write.
async function loadState(env, uid) {
  const row = await env.DB.prepare('SELECT ver, data FROM gstate WHERE account = ?').bind(uid).first();
  return row ? { ver: row.ver, s: JSON.parse(row.data) } : null;
}
const changes = r => (r && r.meta ? r.meta.changes : r && r.changes) || 0;
// fn(s, now, ev) may return {stmts(ver) -> extra statements to run in the same transaction}
async function mutate(env, uid, fn, opts = {}) {
  let pre = opts.pre;            // the state already read with the account (saves a trip on the first try)
  for (let tries = 0; tries < 6; tries++) {
    const now = Date.now();
    const row = pre !== undefined ? pre : await loadState(env, uid);
    pre = undefined;
    const s = row ? row.s : E.fresh(now);
    const ev = E.catchUp(s, now);
    if (opts.dev) E.grantDev(s);
    if (opts.gift) E.giftCbt(s, now, ev);
    const out = (await fn(s, now, ev)) || {};
    const nv = row ? row.ver + 1 : 1;
    const data = JSON.stringify(s);
    const head = row
      ? env.DB.prepare('UPDATE gstate SET ver = ?, data = ?, updated = ? WHERE account = ? AND ver = ?').bind(nv, data, now, uid, row.ver)
      : env.DB.prepare('INSERT OR IGNORE INTO gstate (account, ver, data, updated) VALUES (?, 1, ?, ?)').bind(uid, data, now);
    const r = await env.DB.batch([head, ...(out.stmts ? out.stmts(nv) : [])]);
    if (changes(r[0]) === 1) return { s, ev, now, out };
    await new Promise(res => setTimeout(res, 20 + Math.random() * 60));
  }
  throw new Error('state busy ' + uid);
}
// a statement that only takes effect if the state row is at version nv (= our write went through)
const guarded = (env, sql, uid, nv, ...binds) => env.DB.prepare(sql + ' AND (SELECT ver FROM gstate WHERE account = ?) = ?').bind(...binds, uid, nv);
function bankLogStmts(env, uid, logs, now) {
  return nv => logs.map(l => guarded(env,
    'INSERT INTO bank_log (op, account, kind, coins, gold, fee_coins, fee_gold, at, posted, applied) SELECT ?, ?, ?, ?, ?, ?, ?, ?, 1, 1 WHERE 1',
    uid, nv, uid + ':' + randomHex(8), uid, l.kind, l.coins, l.gold, l.fee_coins, l.fee_gold, now));
}
async function bankHistory(env, uid) {
  return (await env.DB.prepare('SELECT kind, coins, gold, fee_coins, fee_gold, at FROM bank_log WHERE account = ? AND posted = 1 ORDER BY at DESC LIMIT 12').bind(uid).all()).results || [];
}
const MAX_OPS = 30;
const MOVE_EVERY_MS = 100;    // how often a zone sends everyone's steps
let lastBusyLog = 0;     // see the 503 in fetch()
// a batch of actions from the game. rid makes a resend (lost answer) safe: the same rid is answered from memory
// ---------------------------------------------------------------- the stock market (one for everyone)
// Kept in settings 'stocks' and moved forward only when someone looks or trades (econ.js advanceMarket). Moving it
// is a conditional write on the tick it was read at: two requests at the turn of a tick cannot both move it, the
// second one reads the first one's prices. The game never sends a price: it sends the one it showed (to be checked).
async function marketNow(env, now) {
  const cur = Math.floor(now / (E.K.STOCK_TICK * 1000));
  let m = null;
  for (let tries = 0; tries < 4; tries++) {
    const row = await env.DB.prepare("SELECT v FROM settings WHERE k = 'stocks'").first();
    m = null;
    try { m = row ? JSON.parse(row.v) : null; } catch (e) { m = null; }
    if (!m || typeof m.t !== 'number' || !m.px) {
      const fresh = E.newMarket(cur, Math.random, now);
      const r = row
        ? await env.DB.prepare("UPDATE settings SET v = ? WHERE k = 'stocks' AND v = ?").bind(JSON.stringify(fresh), row.v).run()
        : await env.DB.prepare("INSERT OR IGNORE INTO settings (k, v) VALUES ('stocks', ?)").bind(JSON.stringify(fresh)).run();
      if (changes(r) === 1) return fresh;
      continue;                      // someone else made it at the same moment: take theirs
    }
    if (m.t >= cur) return m;
    const old = m.t;
    E.advanceMarket(m, cur, Math.random);
    const r = await env.DB.prepare("UPDATE settings SET v = ? WHERE k = 'stocks' AND json_extract(v, '$.t') = ?").bind(JSON.stringify(m), old).run();
    if (changes(r) === 1) return m;
  }
  return m;
}
// what the stock window shows: prices, the last hours of each, the news, when the next move comes
async function stocksView(env, acc) {
  const now = Date.now();
  if (!E.isOpen('stocks', now, acc.dev)) return { open: false, opens: (E.DATA.opens || {}).stocks || 0 };
  const m = await marketNow(env, now);
  const tick = E.K.STOCK_TICK * 1000;
  return { open: true, t: m.t, now, next: (m.t + 1) * tick, px: m.px, h: m.h, news: m.news || [] };
}

async function runActs(env, uid, dev, body, pre, seenAt = 0, gift = false) {
  const cv = (await clothesCfg(env)).v;     // the clothes as the team set them, for this request's buying
  const ops = Array.isArray(body.ops) ? body.ops.slice(0, MAX_OPS) : [];
  // a trade: the market as it is now (read once for the whole batch, before the state)
  const market = ops.some(o => o && /^stock_/.test(String(o.op))) && E.isOpen('stocks', Date.now(), dev) ? await marketNow(env, Date.now()) : null;
  const rid = /^[a-z0-9]{6,32}$/.test(String(body.rid || '')) ? String(body.rid) : '';
  let res = [], logs = [];
  const r = await mutate(env, uid, (s, now, ev) => {
    if (rid && s.rid === rid) { res = s.rres || []; return; }
    res = []; logs = [];
    // at most 300 requests a minute per player (the game sends at most 4 a second)
    const win = Math.floor(now / 60000);
    if (s.rq_w !== win) { s.rq_w = win; s.rq_n = 0; }
    if (++s.rq_n > 300 && ops.length) { res = ops.map(() => ({ ok: false, err: 'busy', msg: '' })); return; }
    for (const o of ops) {
      const x = E.act(s, String(o && o.op || ''), o && o.a, { now, dev, ev, market });
      if (x.log) { logs.push(x.log); delete x.log; }
      res.push(x);
    }
    if (rid) { s.rid = rid; s.rres = res; }
    const bank = bankLogStmts(env, uid, logs, now);
    // "last seen" for the back office rides on the same write, at most once a minute (fewer database writes)
    const seen = now - (Number(seenAt) || 0) > 60000 ? [env.DB.prepare('UPDATE accounts SET seen = ? WHERE id = ?').bind(now, uid)] : [];
    return { stmts: nv => [...bank(nv), ...seen] };
  }, { dev, pre, gift });
  return { ok: true, res, ev: r.ev, state: E.view(r.s, r.now), now: r.now, cv };
}
// one player gives food from their bag to a fainted player (asked by the zone, which knows both)
async function feedPlayer(env, fromUid, toUid, item, fromName) {
  const food = ((E.DATA.items[item] || {}).food) || 0;
  if (food <= 0 || fromUid === toUid) return false;
  const t = await loadState(env, toUid);
  if (!t || !t.s.fainted) return false;
  let took = false;
  await mutate(env, fromUid, s => { took = s.storage[item] > 0; if (took) { s.storage[item] -= 1; if (s.storage[item] <= 0) delete s.storage[item]; } });
  if (!took) return false;
  let woke = false;
  await mutate(env, toUid, (s, now, ev) => { woke = E.fedBy(s, food, fromName, ev); });
  if (!woke) await mutate(env, fromUid, s => { s.storage[item] = (s.storage[item] || 0) + 1; });   // too late: give it back
  return woke;
}
async function brawlPlayers(env, attUid, tgtUid) {
  if (!attUid || !tgtUid || attUid === tgtUid) return false;
  let ok = false;
  await mutate(env, attUid, (s, now, ev) => { ok = !!E.act(s, 'brawl', {}, { now, ev }).ok; });
  if (ok) await mutate(env, tgtUid, s => { E.hitBy(s); });
  return ok;
}
// ---------------------------------------------------------------- O-X between two players (no house)
// both bets are taken from the players' saved money before the first move; the winner gets the pot less
// OX_FEE (a small cut that leaves the game, so betting does not make money), a draw gives both bets back
export const OX_BETS = [0, 20, 50, 100, 500];
export const OX_FEE = 0.1;
export const OX_TURN_MS = 30000;      // a player who does not move in time loses
async function oxStake(env, uidX, uidO, bet) {
  if (!uidX || !uidO || uidX === uidO) return 'self';
  if (bet <= 0) return '';
  const has = async uid => { const t = await loadState(env, uid); return t && t.s.coins >= bet; };
  if (!(await has(uidX))) return 'x';
  if (!(await has(uidO))) return 'o';
  let tookX = false, tookO = false;
  await mutate(env, uidX, s => { tookX = s.coins >= bet; if (tookX) s.coins -= bet; });
  if (!tookX) return 'x';
  await mutate(env, uidO, s => { tookO = s.coins >= bet; if (tookO) s.coins -= bet; });
  if (!tookO) { await mutate(env, uidX, s => { s.coins += bet; }); return 'o'; }
  return '';
}
// result: 'X' / 'O' (that side wins) or '=' (draw). Returns what each side got back.
async function oxSettle(env, g, result) {
  const pot = g.bet * 2;
  const prize = pot - Math.floor(pot * OX_FEE);
  const got = { X: 0, O: 0 };
  if (result === '=') { got.X = g.bet; got.O = g.bet; } else got[result] = prize;
  for (const side of ['X', 'O']) {
    const pl = side === 'X' ? g.x : g.o;
    if (got[side] > 0 || result === side) await mutate(env, Number(pl.uid), s => {
      s.coins = Math.min(2000000000, s.coins + got[side]);
      if (result === side) s.social = (s.social || 0) + 2;
    });
  }
  return got;
}
const OX_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function oxWinner(b) {
  for (const l of OX_LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return b[l[0]];
  return b.every(v => v) ? '=' : '';
}

// what a player may wear in front of others: only pieces they own (or the free starter ones)
async function wearable(env, uid) {
  const t = await loadState(env, uid);
  const own = new Set(t ? t.s.owned : []);
  own.bumps = t ? (t.s.bumps || 0) : 0;
  for (const sex of ['male', 'female']) {
    for (const id of Object.values(E.DATA.default_outfit[sex])) own.add(id);
    for (const l of Object.values(E.DATA.starter_pieces[sex])) for (const id of l) own.add(id);
  }
  return own;
}

// ---------------------------------------------------------------- friends between players, private messages, fashion
// Friends: a request (fask) becomes two pfriend rows when the other player accepts. Private messages (dm) only go
// between friends. Who is where comes live from the zones (whoMap); a player not in any zone counts as online
// while their game keeps talking to the server (accounts.seen). Pushes reach a player through their zone.
// Fashion: players like the outfit of someone in the same zone (the zone checks that), 5 hearts a day, one per
// person per day; the week's top 3 (Monday to Sunday, Thai time) get coins and a title for the next week.
const FRIENDS_MAX = 100;
const ASKS_OUT_MAX = 30, ASKS_IN_MAX = 50;
const DM_MAX = 120;                       // characters in one private message
const LIKES_PER_DAY = 5;
export const FASHION_PRIZES = [2000, 1000, 500];
const FASHION_MIN = 3;                    // likes needed to win a prize
const ONLINE_MS = 150000;                 // the game asks the server at least every 20 s; seen is written once a minute
const TH = 7 * 3600e3;                    // Thai time is UTC+7
const DAY = 864e5, WEEK = 7 * DAY;
export const thaiDay = t => Math.floor((t + TH) / DAY);
export const thaiWeek = t => Math.floor((t + TH + 3 * DAY) / WEEK);     // weeks start on Monday 00:00 Thai time
export const weekEnds = w => (w + 1) * WEEK - TH - 3 * DAY;

// who is in which zone right now: asked from every zone and kept a few seconds in this worker (only the data
// is shared between requests, never a request's own fetches)
let whoCache = { at: 0, map: null };
async function whoMap(env, maxAge = 8000) {
  if (whoCache.map && Date.now() - whoCache.at < maxAge) return whoCache.map;
  const map = new Map(), counts = {};
  await Promise.all(ZONES.map(async z => {
    counts[z] = 0;
    try {
      const r = await env.ZONE.get(env.ZONE.idFromName(z)).fetch(new Request('https://zone/' + z + '/who', { headers: { 'x-admin': '1' } }));
      const d = await r.json();
      for (const u of d.uids || []) { map.set(Number(u), z); counts[z]++; }
    } catch (e) {}
  }));
  map.counts = counts;
  whoCache = { at: Date.now(), map };
  return map;
}
// a message to one player's game, through the zone they are in (nothing if they are not in one)
async function pushTo(env, uid, m) {
  for (const age of [5000, 0]) {          // not there any more: look again once, they may have just moved
    const z = (await whoMap(env, age)).get(Number(uid));
    if (!z) return false;
    try {
      const r = await env.ZONE.get(env.ZONE.idFromName(z)).fetch(new Request('https://zone/' + z + '/push',
        { method: 'POST', headers: { 'x-admin': '1' }, body: JSON.stringify({ uid: String(uid), m }) }));
      if ((await r.json()).sent > 0) return true;
    } catch (e) {}
  }
  return false;
}
// a first step done outside the game state (zone, friend, like): marked in the state once
async function guideMarkAcc(env, uid, k, pre) {
  const t = pre !== undefined ? pre : await loadState(env, uid);
  if (t && t.s.guide && t.s.guide[k]) return;
  await mutate(env, uid, s => { E.guideMark(s, k); }, { pre: t });
}
const lookOf = pl => {
  try { const p = typeof pl === 'string' ? JSON.parse(pl) : pl; return p ? { sex: p.sex, outfit: p.outfit, tint: p.tint, top_tint: p.top_tint } : null; } catch (e) { return null; }
};

async function socialList(env, acc) {
  const uid = acc.id, now = Date.now();
  const [fr, asks, sent] = await env.DB.batch([
    env.DB.prepare(`SELECT a.id, a.name, a.seen, json_extract(g.data, '$.player') AS pl,
        (SELECT COUNT(*) FROM dm WHERE dm.account = a.id AND dm.other = ?1 AND dm.seen = 0) AS unread
      FROM pfriend f JOIN accounts a ON a.id = f.other LEFT JOIN gstate g ON g.account = a.id WHERE f.account = ?1 LIMIT 200`).bind(uid),
    env.DB.prepare(`SELECT a.name, q.at, json_extract(g.data, '$.player') AS pl FROM fask q JOIN accounts a ON a.id = q.account
      LEFT JOIN gstate g ON g.account = a.id WHERE q.other = ? ORDER BY q.at DESC LIMIT 50`).bind(uid),
    env.DB.prepare('SELECT a.name FROM fask q JOIN accounts a ON a.id = q.other WHERE q.account = ? ORDER BY q.at DESC LIMIT 50').bind(uid),
  ]);
  const map = await whoMap(env);
  const friends = (fr.results || []).filter(r => r.name).map(r => {
    const zone = map.get(Number(r.id)) || '';
    return { name: r.name, zone, online: !!zone || now - (r.seen || 0) < ONLINE_MS, unread: r.unread || 0, look: lookOf(r.pl) };
  });
  friends.sort((a, b) => (b.online - a.online) || (b.unread - a.unread) || (a.name < b.name ? -1 : 1));
  return { ok: true, friends, asks: (asks.results || []).filter(r => r.name).map(r => ({ name: r.name, at: r.at, look: lookOf(r.pl) })), sent: (sent.results || []).map(r => r.name).filter(Boolean),
    counts: map.counts || {}, max: FRIENDS_MAX };
}

async function socialDo(env, acc, b) {
  const op = String(b.op || ''), uid = acc.id, now = Date.now(), DB = env.DB;
  const nm = cleanName(b.name);
  const other = nm ? await DB.prepare('SELECT id, name FROM accounts WHERE name_key = ?').bind(nm.toLowerCase()).first() : null;
  if (!other) return { ok: false, msg: 'ไม่พบผู้เล่นชื่อนี้' };
  if (other.id === uid) return { ok: false, msg: 'นี่คือตัวคุณเองนะ' };
  const oid = other.id;
  const friends = async () => !!(await DB.prepare('SELECT 1 AS f FROM pfriend WHERE account = ? AND other = ?').bind(uid, oid).first());
  const count = async (sql, ...v) => ((await DB.prepare(sql).bind(...v).first()) || {}).n || 0;
  const makeFriends = async () => {
    if (await count('SELECT COUNT(*) AS n FROM pfriend WHERE account = ?', uid) >= FRIENDS_MAX) return { ok: false, msg: 'เพื่อนครบ ' + FRIENDS_MAX + ' คนแล้ว' };
    if (await count('SELECT COUNT(*) AS n FROM pfriend WHERE account = ?', oid) >= FRIENDS_MAX) return { ok: false, msg: other.name + ' มีเพื่อนเต็มแล้ว' };
    await DB.batch([
      DB.prepare('INSERT OR IGNORE INTO pfriend (account, other, since) VALUES (?, ?, ?)').bind(uid, oid, now),
      DB.prepare('INSERT OR IGNORE INTO pfriend (account, other, since) VALUES (?, ?, ?)').bind(oid, uid, now),
      DB.prepare('DELETE FROM fask WHERE (account = ? AND other = ?) OR (account = ? AND other = ?)').bind(uid, oid, oid, uid),
    ]);
    await guideMarkAcc(env, uid, 'friend', acc.state).catch(() => {});
    await guideMarkAcc(env, oid, 'friend').catch(() => {});
    await pushTo(env, oid, { t: 'social', k: 'yes', name: acc.name }).catch(() => {});
    return { ok: true, friends: true, msg: 'เป็นเพื่อนกับ ' + other.name + ' แล้ว' };
  };
  if (op === 'ask') {
    if (await friends()) return { ok: true, friends: true, msg: other.name + ' เป็นเพื่อนกันอยู่แล้ว' };
    // they asked first: asking back is a yes
    if (await DB.prepare('SELECT 1 AS q FROM fask WHERE account = ? AND other = ?').bind(oid, uid).first()) return makeFriends();
    if (await DB.prepare('SELECT 1 AS q FROM fask WHERE account = ? AND other = ?').bind(uid, oid).first()) return { ok: true, msg: 'ส่งคำขอไปแล้ว รอ ' + other.name + ' ตอบนะ' };
    if (await count('SELECT COUNT(*) AS n FROM pfriend WHERE account = ?', uid) >= FRIENDS_MAX) return { ok: false, msg: 'เพื่อนครบ ' + FRIENDS_MAX + ' คนแล้ว' };
    if (await count('SELECT COUNT(*) AS n FROM fask WHERE account = ?', uid) >= ASKS_OUT_MAX) return { ok: false, msg: 'ขอเป็นเพื่อนไว้หลายคนแล้ว รอเขาตอบก่อนนะ' };
    if (await count('SELECT COUNT(*) AS n FROM fask WHERE account = ? AND at > ?', uid, now - 60000) >= 10) return { ok: false, msg: 'ช้าลงหน่อยนะ' };
    if (await count('SELECT COUNT(*) AS n FROM fask WHERE other = ?', oid) >= ASKS_IN_MAX) return { ok: false, msg: other.name + ' มีคำขอค้างอยู่เยอะ ลองใหม่ทีหลังนะ' };
    await DB.prepare('INSERT OR IGNORE INTO fask (account, other, at) VALUES (?, ?, ?)').bind(uid, oid, now).run();
    await pushTo(env, oid, { t: 'social', k: 'ask', name: acc.name }).catch(() => {});
    return { ok: true, msg: 'ส่งคำขอเป็นเพื่อนถึง ' + other.name + ' แล้ว' };
  }
  if (op === 'yes') {
    if (await friends()) return { ok: true, friends: true, msg: other.name + ' เป็นเพื่อนกันอยู่แล้ว' };
    if (!(await DB.prepare('SELECT 1 AS q FROM fask WHERE account = ? AND other = ?').bind(oid, uid).first())) return { ok: false, msg: 'คำขอนี้ไม่มีแล้ว' };
    return makeFriends();
  }
  if (op === 'no') {
    await DB.prepare('DELETE FROM fask WHERE account = ? AND other = ?').bind(oid, uid).run();
    return { ok: true, msg: '' };
  }
  if (op === 'cancel') {
    await DB.prepare('DELETE FROM fask WHERE account = ? AND other = ?').bind(uid, oid).run();
    return { ok: true, msg: 'ยกเลิกคำขอแล้ว' };
  }
  if (op === 'remove') {
    await DB.prepare('DELETE FROM pfriend WHERE (account = ? AND other = ?) OR (account = ? AND other = ?)').bind(uid, oid, oid, uid).run();
    return { ok: true, msg: 'เลิกเป็นเพื่อนกับ ' + other.name + ' แล้ว' };
  }
  if (op === 'dm') {
    if (!(await friends())) return { ok: false, msg: 'ส่งข้อความส่วนตัวได้เฉพาะเพื่อนนะ' };
    const text = cleanText(b.text, DM_MAX);
    if (!text) return { ok: false, msg: 'พิมพ์ข้อความก่อนนะ' };
    const r = await DB.prepare('SELECT COUNT(*) AS n, MAX(at) AS last FROM dm WHERE account = ? AND at > ?').bind(uid, now - 60000).first();
    if (r && (r.n >= 20 || now - (r.last || 0) < 700)) return { ok: false, msg: 'ส่งช้าลงหน่อยนะ' };
    await DB.prepare('INSERT INTO dm (account, other, text, at) VALUES (?, ?, ?, ?)').bind(uid, oid, text, now).run();
    if (Math.random() < 0.01) await DB.prepare('DELETE FROM dm WHERE at < ?').bind(now - 30 * DAY).run();
    await pushTo(env, oid, { t: 'dm', name: acc.name, text, at: now }).catch(() => {});
    return { ok: true, msg: '', text, at: now };
  }
  return { ok: false, msg: 'ทำไม่ได้' };
}

async function dmThread(env, acc, name) {
  const nm = cleanName(name);
  const other = nm ? await env.DB.prepare('SELECT id, name FROM accounts WHERE name_key = ?').bind(nm.toLowerCase()).first() : null;
  if (!other) return { ok: false, msg: 'ไม่พบผู้เล่นชื่อนี้' };
  const uid = acc.id, oid = other.id;
  const [rows] = await env.DB.batch([
    env.DB.prepare('SELECT account = ?1 AS mine, text, at FROM dm WHERE (account = ?1 AND other = ?2) OR (account = ?2 AND other = ?1) ORDER BY at DESC LIMIT 50').bind(uid, oid),
    env.DB.prepare('UPDATE dm SET seen = 1 WHERE account = ? AND other = ? AND seen = 0').bind(oid, uid),
  ]);
  const zone = (await whoMap(env)).get(oid) || '';
  const fr = !!(await env.DB.prepare('SELECT 1 AS f FROM pfriend WHERE account = ? AND other = ?').bind(uid, oid).first());
  return { ok: true, name: other.name, zone, friend: fr, msgs: (rows.results || []).reverse().map(r => ({ mine: !!r.mine, text: r.text, at: r.at })) };
}

// a like for the outfit of a player in the same zone (asked by the zone, which knows both)
async function likeOutfit(env, giver, target) {
  if (!giver || !target || giver === target) return { ok: false, msg: 'กดชอบชุดตัวเองไม่ได้นะ' };
  const now = Date.now(), day = thaiDay(now), week = thaiWeek(now);
  const r = await env.DB.prepare('SELECT COUNT(*) AS n, SUM(other = ?) AS same FROM flike WHERE account = ? AND day = ?').bind(target, giver, day).first();
  if (r && r.same) return { ok: false, msg: 'วันนี้กดชอบชุดคนนี้ไปแล้ว พรุ่งนี้กดได้อีกนะ' };
  if (r && r.n >= LIKES_PER_DAY) return { ok: false, msg: 'วันนี้ใช้หัวใจครบ ' + LIKES_PER_DAY + ' ดวงแล้ว พรุ่งนี้มาใหม่นะ' };
  await env.DB.prepare('INSERT OR IGNORE INTO flike (account, other, day, week, at) VALUES (?, ?, ?, ?, ?)').bind(giver, target, day, week, now).run();
  await guideMarkAcc(env, giver, 'like').catch(() => {});
  const tot = await env.DB.prepare('SELECT COUNT(*) AS n FROM flike WHERE other = ? AND week = ?').bind(target, week).first();
  return { ok: true, left: LIKES_PER_DAY - ((r && r.n) || 0) - 1, total: (tot && tot.n) || 0 };
}

// the week before this one gets its top 3 once: the prize and the title go into the winner's state in the same
// transaction as the fwin row, so two requests settling together can never pay twice
async function settleWeek(env, w) {
  if (w < 1 || await env.DB.prepare('SELECT 1 AS d FROM fwin WHERE week = ? AND rank = 0').bind(w).first()) return;
  const top = (await env.DB.prepare('SELECT other AS id, COUNT(*) AS likes, MAX(at) AS last FROM flike WHERE week = ? GROUP BY other ORDER BY likes DESC, last ASC LIMIT 3').bind(w).all()).results || [];
  for (let i = 0; i < top.length; i++) {
    const t = top[i], prize = FASHION_PRIZES[i] || 0;
    if (t.likes < FASHION_MIN) break;
    await mutate(env, Number(t.id), s => {
      s.coins = Math.min(2000000000, s.coins + prize);
      s.star = { week: w, rank: i + 1 };
      return { stmts: nv => [guarded(env, 'INSERT INTO fwin (week, rank, account, likes, prize) SELECT ?, ?, ?, ?, ? WHERE 1', Number(t.id), nv, w, i + 1, Number(t.id), t.likes, prize)] };
    }).catch(() => {});      // already paid by another request (the fwin row exists): nothing changes
  }
  await env.DB.prepare('INSERT OR IGNORE INTO fwin (week, rank, account, likes, prize) VALUES (?, 0, 0, 0, 0)').bind(w).run();
}

async function fashionBoard(env, acc) {
  const now = Date.now(), week = thaiWeek(now), day = thaiDay(now);
  await settleWeek(env, week - 1).catch(() => {});
  const [top, mine, used, last] = await env.DB.batch([
    env.DB.prepare(`SELECT l.other AS id, a.name, COUNT(*) AS likes, MAX(l.at) AS last, json_extract(g.data, '$.player') AS pl
      FROM flike l JOIN accounts a ON a.id = l.other LEFT JOIN gstate g ON g.account = l.other
      WHERE l.week = ? GROUP BY l.other ORDER BY likes DESC, last ASC LIMIT 10`).bind(week),
    env.DB.prepare('SELECT COUNT(*) AS n, MAX(at) AS last FROM flike WHERE other = ? AND week = ?').bind(acc.id, week),
    env.DB.prepare('SELECT COUNT(*) AS n FROM flike WHERE account = ? AND day = ?').bind(acc.id, day),
    env.DB.prepare(`SELECT w.rank, w.likes, w.prize, a.name, json_extract(g.data, '$.player') AS pl FROM fwin w
      JOIN accounts a ON a.id = w.account LEFT JOIN gstate g ON g.account = w.account WHERE w.week = ? AND w.rank > 0 ORDER BY w.rank`).bind(week - 1),
  ]);
  const my = (mine.results || [])[0] || {}, likes = my.n || 0;
  let rank = 0;      // the same order as the prizes: more hearts first, then whoever reached that many first
  if (likes > 0) rank = 1 + (((await env.DB.prepare('SELECT COUNT(*) AS n FROM (SELECT other, COUNT(*) AS c, MAX(at) AS last FROM flike WHERE week = ?1 GROUP BY other) WHERE c > ?2 OR (c = ?2 AND last < ?3)').bind(week, likes, my.last || 0).first()) || {}).n || 0);
  return { ok: true, week, ends: weekEnds(week), now,
    top: (top.results || []).map(r => ({ name: r.name || '', likes: r.likes, look: lookOf(r.pl) })),
    me: { likes, rank, left: Math.max(0, LIKES_PER_DAY - ((((used.results || [])[0]) || {}).n || 0)) },
    last: (last.results || []).map(r => ({ rank: r.rank, name: r.name || '', likes: r.likes, prize: r.prize, look: lookOf(r.pl) })),
    prizes: FASHION_PRIZES, min: FASHION_MIN, per_day: LIKES_PER_DAY };
}

async function api(req, env, url) {
  const p = url.pathname;
  if (p === '/api/health') return json({ ok: true, game: 'citylife', google: !!env.GOOGLE_CLIENT_ID });
  // the clothes as the team set them (tier, where sold, price): the game's shops show these
  if (p === '/api/clothes' && req.method === 'GET') { const cc = await clothesCfg(env); return json({ v: cc.v, over: cc.over }); }
  if (p === '/api/config') return json({ google_client_id: env.GOOGLE_CLIENT_ID || '', gate: await gateOn(env), apply: await applyOpen(env),
    maint: maintSay(await maintNow(env)) });

  if (p === '/api/auth/google' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const g = await googleSub(env, body.credential);
    if (!g) return json({ error: 'google' }, 401);
    return json(await googleSession(env, g));
  }
  // the iPhone Home Screen app: can it sign in by going to Google and back yet? (see googleBackReady)
  if (p === '/api/auth/redirect_ok' && req.method === 'GET') return json({ ok: await googleBackReady(env, url.origin) });
  // ...and here Google posts that sign-in back, as a form
  // the address opened by itself (it only takes Google's form): a page with the way into the game, not a bare error
  if (p === GOOGLE_BACK && req.method === 'GET') return googleBackPage(cookiesOf(req).cl_back === 'admin' ? 'admin' : 'game', '', true);
  if (p === GOOGLE_BACK && req.method === 'POST') {
    const c = cookiesOf(req);
    const app = c.cl_back === 'admin' ? 'admin' : 'game';
    const form = await req.formData().catch(() => null);
    const cred = form ? String(form.get('credential') || '') : '';
    const csrf = form ? String(form.get('g_csrf_token') || '') : '';
    // Google's own check against a forged form: the token in the form must match the cookie its script set here
    if (!cred || !csrf || csrf !== (c.g_csrf_token || '')) return googleBackPage(app, '');
    const g = await googleSub(env, cred);
    if (!g) return googleBackPage(app, '');
    return googleBackPage(app, (await googleSession(env, g)).token);
  }

  if (p === '/api/auth/guest' && req.method === 'POST') {
    if (env.GUEST === 'off' || await gateOn(env)) return json({ error: 'guest_off' }, 403);   // closed beta: Google only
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

  // a bug report: also from a player who cannot sign in (that may be the bug), with tighter limits then
  if (p === '/api/report' && req.method === 'POST') return postReport(req, env, url);

  const acc = await account(env, req, url);
  if (!acc) return json({ error: 'auth' }, 401);
  if (p.startsWith('/api/admin/')) {
    if (!acc.dev) return json({ error: 'not_dev' }, 403);
    return adminApi(req, env, url, acc);
  }
  // the server is closed: the team only (403, so the game does not send it again)
  if (acc.maint.closed && !acc.dev) return json({ error: 'maint', ...maintSay(acc.maint) }, 403);
  // closed beta: apply with the Google account you are signed in with (one tap, no form)
  if (p === '/api/cbt/apply' && req.method === 'POST') {
    if (acc.allowed || acc.waiting) return json({ ok: true, approved: true, waiting: acc.waiting, open_at: acc.open_at });
    if (!(await env.DB.prepare('SELECT 1 AS g FROM glinks WHERE account = ?').bind(acc.id).first())) return json({ error: 'google' }, 403);
    if (!(await applyOpen(env))) return json({ error: 'closed' }, 403);
    const now = Date.now(), plat = platformOf(req);
    if (await autoWl(env)) {
      // straight in while a seat is free: one statement, so two people applying at once cannot both take the last seat
      const res = await env.DB.prepare(`INSERT OR IGNORE INTO whitelist (account, added, note) SELECT ?1, ?2, ?3
          WHERE (SELECT COUNT(*) FROM whitelist WHERE account NOT IN (SELECT account FROM devs)) + (SELECT COUNT(*) FROM wl_emails) < ?4`)
        .bind(acc.id, now, 'สมัคร ' + plat + ' (อัตโนมัติ)', WL_MAX).run();
      if (changes(res)) {
        await env.DB.prepare('DELETE FROM applications WHERE account = ?').bind(acc.id).run();
        const openAt = Number(acc.open_at) || CBT_OPEN;
        return json({ ok: true, approved: true, waiting: now < openAt, open_at: openAt });
      }
    }
    await env.DB.prepare('INSERT OR IGNORE INTO applications (account, at, platform) VALUES (?, ?, ?)').bind(acc.id, now, plat).run();
    return json({ ok: true, applied: true });
  }
  // closed beta: not on the whitelist = no game at all (linking Google stays open: it may carry an invite)
  if (p !== '/api/auth/link' && !acc.allowed) {
    const ap = await env.DB.prepare('SELECT 1 AS a FROM applications WHERE account = ?').bind(acc.id).first();
    const gl = await env.DB.prepare('SELECT 1 AS g FROM glinks WHERE account = ?').bind(acc.id).first();
    return json({ error: 'whitelist', id: acc.id, applied: !!ap, google: !!gl, apply_open: await applyOpen(env),
      approved: acc.waiting, open_at: acc.open_at }, 403);
  }

  // the player's own last reports and how far the team got with each
  if (p === '/api/report/mine' && req.method === 'GET') {
    const rows = (await env.DB.prepare('SELECT id, at, cat, status, substr(msg, 1, 60) AS msg FROM reports WHERE account = ? ORDER BY id DESC LIMIT 5').bind(acc.id).all()).results;
    return json({ reports: rows });
  }

  // top-ups: where to transfer, my last top-ups; a slip's picture to check
  if (p === '/api/topup' && req.method === 'GET') return topupInfo(env, acc);
  if (p === '/api/topup/qr' && req.method === 'GET') return topupQr(env, acc, url);
  if (p === '/api/topup' && req.method === 'POST') return topupSlip(req, env, acc);
  if (p === '/api/me' && req.method === 'GET') {
    const dev = acc.dev;
    const linked = await env.DB.prepare('SELECT 1 AS g FROM glinks WHERE account = ?').bind(acc.id).first();
    const st = await runActs(env, acc.id, dev, {}, acc.state, 0, acc.cbt);
    const cc = await clothesCfg(env);
    return json({ id: acc.id, name: acc.name || '', dev, guest: !linked, state: st.state, ev: st.ev, now: st.now, clothes: { v: cc.v, over: cc.over } });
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
  // the game state: read it, or send actions (buy, sell, harvest, cast...) and get the server's answer
  if (p === '/api/state' && req.method === 'GET') return json(await runActs(env, acc.id, acc.dev, {}, acc.state, acc.seen, acc.cbt));
  if (p === '/api/act' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') return json({ error: 'body' }, 400);
    return json(await runActs(env, acc.id, acc.dev, body, acc.state, acc.seen, acc.cbt));
  }
  if (p === '/api/bank' && req.method === 'GET') {
    const t = await loadState(env, acc.id);
    return json({ coins: t ? t.s.bank_c : 0, gold: t ? t.s.bank_g : 0, history: await bankHistory(env, acc.id) });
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
  if (p === '/api/social' && req.method === 'GET') return json(await socialList(env, acc));
  if (p === '/api/social' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    return json(await socialDo(env, acc, body || {}));
  }
  if (p === '/api/dm' && req.method === 'GET') return json(await dmThread(env, acc, url.searchParams.get('with') || ''));
  if (p === '/api/fashion' && req.method === 'GET') return json(await fashionBoard(env, acc));
  if (p === '/api/stocks' && req.method === 'GET') return json(await stocksView(env, acc));
  if (p === '/api/ws') {
    if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'ws' }, 426);
    if (!acc.name) return json({ error: 'name' }, 403);
    const zone = url.searchParams.get('zone') || '';
    if (!ZONES.includes(zone)) return json({ error: 'zone' }, 400);
    if (ZONE_SYS[zone] && !E.isOpen(ZONE_SYS[zone], Date.now(), acc.dev)) return json({ error: 'closed' }, 403);
    // the VIP area: only with the VIP card (bought with gold, for life), whatever the game asks
    const vs = acc.state && acc.state.s;
    if (zone === 'vip' && !acc.dev && !(vs && vs.vip)) return json({ error: 'vip' }, 403);
    // the island: only after taking the ferry over in swimwear (econ.js ferry), whatever the game asks
    if (zone === 'island' && !acc.dev && !(vs && vs.island)) return json({ error: 'island' }, 403);
    const stub = env.ZONE.get(env.ZONE.idFromName(zone));
    const h = new Headers(req.headers);
    h.delete('x-admin');                  // only the worker itself may ask a zone for its lists
    h.set('x-uid', String(acc.id));
    h.set('x-name', encodeURIComponent(acc.name));   // header values must be plain bytes: a Thai name is sent encoded
    h.set('x-dev', acc.dev ? '1' : '');
    // last week's fashion top 3 wear their title this week (from the state the server wrote, not the game's word)
    const st = acc.state && acc.state.s;
    h.set('x-star', String(st && st.star && st.star.week === thaiWeek(Date.now()) - 1 ? st.star.rank : 0));
    if (zone === 'plaza' && st) await guideMarkAcc(env, acc.id, 'plaza', acc.state).catch(() => {});
    return stub.fetch(new Request('https://zone/' + zone, { headers: h }));
  }
  return json({ error: 'not_found' }, 404);
}

async function serveStatic(req, env, ctx, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405 });
  let key = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (key === '' || key.endsWith('/')) key += 'index.html';
  // big files are kept gzipped in KV (a KV value is at most 25 MB). They go out as stored, marked as gzip
  // (encodeBody 'manual', so Cloudflare does not zip them a second time); unzipped here only for a client that
  // does not take gzip
  let got = await env.WEB.getWithMetadata(key, { type: 'stream' });
  let body = got.value, gz = false;
  if (!body) {
    got = await env.WEB.getWithMetadata(key + '.gz', { type: 'stream' });
    body = got.value; gz = !!body;
  }
  if (!body) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  // a big file goes out still zipped, as stored, when the browser takes gzip (every browser does): nothing to
  // unzip here, and with its exact length a download cut short fails as a network error the page can retry,
  // instead of arriving shorter than it is (a game file that "does not parse")
  const asIs = gz && /\bgzip\b/i.test(req.headers.get('accept-encoding') || '');
  // the game's own files are checked with the server on every visit (an unchanged file is not downloaded
  // again: ETag + 304), so an update reaches everyone at once; pictures and fonts may be kept 10 minutes
  const etag = got.metadata && got.metadata.etag ? '"' + got.metadata.etag + '"' : '';
  const revalidate = FRESH.test(key) || /\.(pck|wasm|js|html|json)$/.test(key);
  const headers = {
    'content-type': typeOf(key),
    'cache-control': revalidate ? 'no-cache' : 'public, max-age=600',
    'x-content-type-options': 'nosniff',
    'cross-origin-opener-policy': 'same-origin-allow-popups',
    'strict-transport-security': 'max-age=31536000',   // the browser goes straight to https next time
  };
  if (gz) headers.vary = 'accept-encoding';
  if (etag) {
    headers.etag = etag;
    // (Cloudflare may weaken the tag to W/"..." when it compresses the file: either form matches)
    if ((req.headers.get('if-none-match') || '').split(/,\s*/).some(t => t.replace(/^W\//, '') === etag)) {
      body.cancel();
      return new Response(null, { status: 304, headers });
    }
  }
  if (asIs) {
    headers['content-encoding'] = 'gzip';
    if (got.metadata && got.metadata.size) headers['content-length'] = String(got.metadata.size);
  }
  if (req.method === 'HEAD') { body.cancel(); return new Response(null, { headers, encodeBody: asIs ? 'manual' : 'automatic' }); }
  if (asIs) return new Response(body, { headers, encodeBody: 'manual' });     // (manual: Cloudflare does not zip it again)
  if (gz) body = body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(body, { headers });
}

export default {
  _feed: feedPlayer,    // tests only
  _brawl: brawlPlayers, // tests only
  _oxStake: oxStake,    // tests only
  _oxSettle: oxSettle,  // tests only
  _settleWeek: settleWeek,   // tests only
  _likeOutfit: likeOutfit,   // tests only
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // plain http (an address typed or linked without https, as chat apps do): the game cannot start there (the
    // browser allows it only on a secure page), so send the browser to the https address. Not this machine's own
    // test server.
    if (url.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(url.host)) {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, url);
      if (url.pathname === '/admin') return Response.redirect(url.origin + '/admin/', 302);
      return await serveStatic(req, env, ctx, url);
    } catch (e) {
      const msg = String(e && e.message || e).slice(0, 200);
      // the database is full of work for a few seconds: tell the game to try again (it resends with the same rid,
      // never counted twice) and write one log line every 30 s, not one per refused request (that is more work)
      if (/overloaded|Too many|busy/i.test(msg)) {
        const t = Date.now();
        if (t - lastBusyLog > 30000) { lastBusyLog = t; ctx.waitUntil(addLog(env, 'server', msg, req.method + ' ' + url.pathname, null, null).catch(() => {})); }
        return new Response(JSON.stringify({ error: 'busy', msg: 'เซิร์ฟเวอร์ยุ่ง ลองใหม่อีกครั้ง' }), { status: 503, headers: { 'content-type': 'application/json', 'retry-after': '1' } });
      }
      ctx.waitUntil(addLog(env, 'server', msg, req.method + ' ' + url.pathname + ' ' + String(e && e.stack || '').slice(0, 300), null, null).catch(() => {}));
      return json({ error: 'server', msg }, 500);
    }
  },
};

// One zone: everyone in it, relayed with the hibernation WebSocket API.
// Client -> server: {t:"hi", look, x, y, dir}  {t:"mv", x, y, dir, w}  {t:"say", text}  {t:"emo", k}  {t:"look", look}
//                   {t:"feed", to, food}  (give food to a fainted player)
//                   {t:"npc", n, k:"say"|"go"|"hold", text, x, y, s}  (a shared NPC reacting to this player)
//                   {t:"like", to}  (a heart for the outfit of someone here)
// Server -> client: {t:"news", text} (announcement from the team)
//                   {t:"liked", ok, msg, left, name, to}  {t:"like", from, total}  (hearts for outfits)
//                   {t:"social", k:"ask"|"yes", name}  {t:"dm", name, text, at}  (friends, pushed by the worker)
//                   {t:"welcome", you, peers:[...]}  {t:"join", p}  (p.pose: "sit" / "lie" / "surf" held now, or "")  {t:"mvs", l:[[id, x, y, dir, w], ...]}  {t:"say", id, text}  {t:"emo", id, k}  {t:"look", id, look}  {t:"leave", id}
//                   {t:"fed", from, food}
export class Zone {
  constructor(state, env) {
    this.state = state; this.env = env;
    try { state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } catch (e) {}
  }
  idleMs() { return Number(this.env.ZONE_IDLE_MS) || ZONE_IDLE_MS; }      // shorter in the local tests only
  sweepMs() { return Number(this.env.ZONE_SWEEP_MS) || ZONE_SWEEP_MS; }
  // when this connection last said something: its last keepalive (answered by Cloudflare, or here as a fallback)
  // 0 = it never sent one (a game from before the keepalive): it is left to Cloudflare as before
  heard(ws, a) {
    let t = a.seen || 0;
    try { const r = this.state.getWebSocketAutoResponseTimestamp(ws); if (r) t = Math.max(t, +r); } catch (e) {}
    return t;
  }
  // players whose connection went quiet leave; the number still here
  async sweep() {
    const now = Date.now(), idle = this.idleMs();
    let live = 0;
    for (const ws of this.state.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a || a.gone) continue;
      const t = this.heard(ws, a);
      if (t && now - t > idle) await this.drop(ws, 4001, 'idle');
      else live++;
    }
    return live;
  }
  async alarm() {
    if (await this.sweep()) await this.state.storage.setAlarm(Date.now() + this.sweepMs());
  }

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
    if (req.headers.get('x-admin') === '1' && path.endsWith('/who')) {     // who is here (friends' places, head counts)
      const uids = [];
      for (const ws of this.state.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.hi) uids.push(a.uid); }
      return Response.json({ uids });
    }
    if (req.headers.get('x-admin') === '1' && path.endsWith('/push')) {    // a message for one player here (friend request, private message)
      const { uid, m } = await req.json();
      const s = JSON.stringify(m);
      let sent = 0;
      for (const ws of this.state.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.hi && String(a.uid) === String(uid)) { this.send(ws, s); sent++; } }
      return Response.json({ sent });
    }
    if (req.headers.get('x-admin') === '1' && path.endsWith('/news')) {    // an announcement from the team to everyone here
      const { text } = await req.json();
      const s = JSON.stringify({ t: 'news', text: String(text).slice(0, 120) });
      for (const ws of this.state.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.hi) this.send(ws, s); }
      return Response.json({ ok: true });
    }
    const uid = req.headers.get('x-uid'), dev = req.headers.get('x-dev') === '1';
    let name = req.headers.get('x-name') || '';
    try { name = decodeURIComponent(name); } catch (e) {}
    await this.sweep();     // quiet connections leave first: they hold no place here and are not listed to a newcomer
    const socks = this.state.getWebSockets();
    if (socks.filter(ws => !(ws.deserializeAttachment() || {}).gone).length >= ZONE_CAP) return new Response('full', { status: 503 });
    // the same account is already here: a second tab, or a phone that came back before this end noticed its
    // old connection had died. The old one leaves for everyone now (not when that dead connection finally
    // times out), so nobody sees a copy of this player standing where they were, the player included.
    for (const ws of socks) {
      const a = ws.deserializeAttachment();
      if (a && a.uid === uid) await this.drop(ws, 4000, 'replaced');
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(server);
    const star = Math.min(3, Math.max(0, Number(req.headers.get('x-star')) || 0));
    server.serializeAttachment({ uid, name, dev, star, id: randomHex(4), hi: false, x: 330, y: 262, dir: 'south', w: false, look: null, lastSay: 0, lastFeed: 0 });
    if ((await this.state.storage.getAlarm()) == null) await this.state.storage.setAlarm(Date.now() + this.sweepMs());
    return new Response(null, { status: 101, webSocket: client });
  }

  async chatLog() {
    if (!this.chat) this.chat = (await this.state.storage.get('chat')) || [];
    return this.chat;
  }

  pub(a) { return { id: a.id, name: a.name, dev: !!a.dev, star: a.star || 0, x: a.x, y: a.y, dir: a.dir, w: a.w, look: a.look, pose: a.pose || '' }; }

  send(ws, m) { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch (e) {} }

  others(from, m) {
    const s = JSON.stringify(m);
    for (const ws of this.state.getWebSockets()) {
      if (ws === from) continue;
      const a = ws.deserializeAttachment();
      if (a && a.hi) this.send(ws, s);
    }
  }

  // {t:"mvs", l:[[id, x, y, dir, walking], ...]}: everyone's latest step since the last one (each phone skips its own)
  flushMoves() {
    this.moveTimer = null;
    if (!this.moves || !this.moves.size) return;
    const s = JSON.stringify({ t: 'mvs', l: [...this.moves.values()] });
    this.moves.clear();
    for (const ws of this.state.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && a.hi) this.send(ws, s);
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2048) return;
    if (raw === 'ping') {         // the keepalive, when Cloudflare did not answer it for the zone
      const a = ws.deserializeAttachment();
      if (a && !a.gone) { a.seen = Date.now(); ws.serializeAttachment(a); this.send(ws, 'pong'); }
      return;
    }
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const a = ws.deserializeAttachment();
    if (!a || a.gone) return;     // a connection this player already replaced: it can do nothing here any more
    const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
    const dir = d => (['south', 'north', 'west', 'east'].includes(d) ? d : 'south');
    const look = l => {
      if (!l || typeof l !== 'object') return null;
      const o = {};
      for (const [k, v] of Object.entries(l.outfit || {}).slice(0, 10)) if (/^[a-z]{2,8}$/.test(k) && /^[a-z0-9_]{0,40}$/.test(String(v))) o[k] = String(v);
      return { sex: l.sex === 'female' ? 'female' : 'male', outfit: o, name: a.name, tint: num(l.tint, 0, 11, 0) | 0, top_tint: num(l.top_tint, 0, 8, 0) | 0, faint: !!l.faint };
    };
    // clothes shown to others must be owned (checked against the server's state, not the game's word)
    const honest = async l => {
      if (!l) return l;
      const own = await wearable(this.env, Number(a.uid)).catch(() => null);
      if (!own) return l;
      const def = E.DATA.default_outfit[l.sex];
      for (const [k, v] of Object.entries(l.outfit)) if (v && !own.has(v)) { if (def[k]) l.outfit[k] = def[k]; else delete l.outfit[k]; }
      l.bump = own.bumps > 0;   // the lump on the head comes from the server too
      return l;
    };
    if (m.t === 'hi') {
      a.hi = true; a.x = num(m.x, 0, WORLD_MAX_X, 330); a.y = num(m.y, 0, 360, 262); a.dir = dir(m.dir); a.look = await honest(look(m.look));
      ws.serializeAttachment(a);
      const peers = [];
      for (const o of this.state.getWebSockets()) {
        if (o === ws) continue;
        const b = o.deserializeAttachment();
        if (b && b.hi && !b.gone && b.uid !== a.uid) peers.push(this.pub(b));   // never this player's own old connection
      }
      this.send(ws, { t: 'welcome', you: a.id, peers, now: Date.now() });
      this.others(ws, { t: 'join', p: this.pub(a) });
    } else if (!a.hi) {
      return;
    } else if (m.t === 'mv') {
      a.x = num(m.x, 0, WORLD_MAX_X, a.x); a.y = num(m.y, 0, 360, a.y); a.dir = dir(m.dir); a.w = !!m.w;
      if (a.w) a.pose = '';          // walking ends sitting / lying / surfing
      ws.serializeAttachment(a);
      // steps are gathered and sent to everyone together 10 times a second: with 100 people walking in one zone
      // that is 10 messages a second to each phone instead of about 300 (and a tenth of the work here)
      (this.moves || (this.moves = new Map())).set(a.id, [a.id, Math.round(a.x), Math.round(a.y), a.dir, a.w ? 1 : 0]);
      if (!this.moveTimer) this.moveTimer = setTimeout(() => this.flushMoves(), MOVE_EVERY_MS);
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
      if (['angry', 'bump', 'nosebleed', 'happy', 'love', 'wave', 'sit', 'mine', 'surf', 'lie', 'drink', 'up'].includes(m.k)) {
        // a pose that lasts is kept, so someone who comes into the zone later sees it too (pub: pose)
        if (['sit', 'lie', 'surf'].includes(m.k)) a.pose = m.k;
        else if (['up', 'drink', 'wave', 'mine'].includes(m.k)) a.pose = '';
        ws.serializeAttachment(a);
        this.others(ws, { t: 'emo', id: a.id, k: m.k });
      }
    } else if (m.t === 'feed') {
      // the food comes out of the giver's bag on the server and wakes the other player there too
      const now = Date.now();
      if (now - a.lastFeed < 2000) return;
      a.lastFeed = now; ws.serializeAttachment(a);
      const item = String(m.item || '');
      for (const o of this.state.getWebSockets()) {
        const b = o.deserializeAttachment();
        if (b && b.hi && b.id === String(m.to) && b.look && b.look.faint) {
          const ok = await feedPlayer(this.env, Number(a.uid), Number(b.uid), item, a.name).catch(() => false);
          this.send(ws, { t: 'fed_done', ok });
          if (ok) this.send(o, { t: 'fed', from: a.name, food: (E.DATA.items[item] || {}).food || 0 });
          break;
        }
      }
    } else if (m.t === 'brawl') {
      const now = Date.now();
      if (now - (a.lastBrawl || 0) < 3000) return;    // one fight at a time
      a.lastBrawl = now; ws.serializeAttachment(a);
      const to = String(m.to || '').slice(0, 40);
      // a fight with another player is settled here, for both of them: the attacker's aggression (and jail),
      // a lump on each head. Fights with an NPC go through /api/act like everything else.
      for (const o of this.state.getWebSockets()) {
        const b = o.deserializeAttachment();
        if (b && b.hi && b.id === to && o !== ws) {
          const ok = await brawlPlayers(this.env, Number(a.uid), Number(b.uid)).catch(() => false);
          if (!ok) return;
          break;
        }
      }
      this.others(ws, { t: 'brawl', id: a.id, to, win: !!m.win });
    } else if (m.t === 'like') {
      // a heart for the outfit of someone here: counted on the server, everyone here sees the hearts
      const now = Date.now();
      if (now - (a.lastLike || 0) < 1500) return;
      a.lastLike = now; ws.serializeAttachment(a);
      const [o, b] = this.sock(String(m.to || ''));
      if (!o || o === ws) return;
      const r = await likeOutfit(this.env, Number(a.uid), Number(b.uid)).catch(() => ({ ok: false, msg: 'กดชอบไม่ได้ ลองใหม่อีกครั้ง' }));
      this.send(ws, { t: 'liked', ok: !!r.ok, msg: r.msg || '', left: r.left ?? -1, name: b.name, to: b.id });
      if (r.ok) {
        this.send(o, { t: 'like', from: a.name, total: r.total });
        const s = JSON.stringify({ t: 'emo', id: b.id, k: 'love' });
        for (const x of this.state.getWebSockets()) { const c = x.deserializeAttachment(); if (c && c.hi) this.send(x, s); }
      }
    } else if (m.t.startsWith('ox_')) {
      await this.ox(ws, a, m);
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
      a.look = await honest(look(m.look)); ws.serializeAttachment(a);
      this.others(ws, { t: 'look', id: a.id, look: a.look });
    }
  }

  // ---------------------------------------------------------------- O-X between two players here
  // {t:"ox_ask", to, bet} -> the other gets {t:"ox_ask", from, name, bet}; {t:"ox_yes"|"ox_no", from};
  // {t:"ox_move", i}; {t:"ox_claim"} (the other ran out of time); {t:"ox_quit"}.
  // Both get {t:"ox", g:{b, turn, x:name, o:name, bet, you, over, win, left}} after every change.
  sock(id) {
    for (const o of this.state.getWebSockets()) { const b = o.deserializeAttachment(); if (b && b.hi && b.id === id) return [o, b]; }
    return [null, null];
  }
  async oxSend(g, extra = {}) {
    for (const side of ['X', 'O']) {
      const pl = side === 'X' ? g.x : g.o;
      const [o] = this.sock(pl.id);
      if (o) this.send(o, { t: 'ox', g: { b: g.b, turn: g.turn, x: g.x.name, o: g.o.name, bet: g.bet, you: side, over: g.over || '',
        left: Math.max(0, OX_TURN_MS - (Date.now() - g.at)), ...extra, got: extra.got ? extra.got[side] : 0 } });
    }
  }
  async oxEnd(g, result, why) {
    if (g.over) return;
    g.over = result === '=' ? 'draw' : 'win';
    await this.state.storage.delete('ox:' + g.id);
    for (const pl of [g.x, g.o]) {
      const [o, b] = this.sock(pl.id);
      if (o && b.ox === g.id) { b.ox = ''; o.serializeAttachment(b); }
    }
    const got = await oxSettle(this.env, g, result).catch(() => ({ X: 0, O: 0 }));
    await this.oxSend(g, { win: result, why, got });
  }
  async ox(ws, a, m) {
    const now = Date.now();
    if (m.t === 'ox_ask') {
      if (now - (a.lastOx || 0) < 3000 || a.ox) return;
      const bet = Number(m.bet);
      if (!OX_BETS.includes(bet)) return;
      const [o, b] = this.sock(String(m.to || ''));
      if (!o || o === ws) return;
      if (b.ox) { this.send(ws, { t: 'ox_msg', text: b.name + ' กำลังเล่นกับคนอื่นอยู่' }); return; }
      if (Math.abs(b.x - a.x) > 160) { this.send(ws, { t: 'ox_msg', text: 'เดินเข้าไปใกล้ ' + b.name + ' อีกนิด' }); return; }
      a.lastOx = now; ws.serializeAttachment(a);
      b.inv = { from: a.id, bet, at: now }; o.serializeAttachment(b);
      this.send(o, { t: 'ox_ask', from: a.id, name: a.name, bet });
      this.send(ws, { t: 'ox_msg', text: 'ส่งคำชวนไปที่ ' + b.name + ' แล้ว รอตอบ...' });
    } else if (m.t === 'ox_no') {
      const inv = a.inv; a.inv = null; ws.serializeAttachment(a);
      const [o] = inv ? this.sock(inv.from) : [null];
      if (o) this.send(o, { t: 'ox_msg', text: a.name + ' ไม่รับคำชวน' });
    } else if (m.t === 'ox_yes') {
      const inv = a.inv; a.inv = null; ws.serializeAttachment(a);
      if (!inv || inv.from !== String(m.from) || now - inv.at > 30000 || a.ox) { this.send(ws, { t: 'ox_msg', text: 'คำชวนหมดเวลาแล้ว' }); return; }
      const [o, b] = this.sock(inv.from);
      if (!o || b.ox) { this.send(ws, { t: 'ox_msg', text: 'อีกฝ่ายไม่อยู่แล้ว' }); return; }
      const err = await oxStake(this.env, Number(b.uid), Number(a.uid), inv.bet).catch(() => 'net');
      if (err) {
        const who = err === 'x' ? b.name : err === 'o' ? a.name : '';
        const text = who ? who + ' มีเหรียญไม่พอเดิมพัน ' + inv.bet : 'เริ่มเกมไม่ได้ ลองใหม่อีกครั้ง';
        this.send(ws, { t: 'ox_msg', text }); this.send(o, { t: 'ox_msg', text });
        return;
      }
      const g = { id: randomHex(6), x: { id: b.id, uid: b.uid, name: b.name }, o: { id: a.id, uid: a.uid, name: a.name },
        b: ['', '', '', '', '', '', '', '', ''], turn: 'X', bet: inv.bet, at: now, over: '' };
      await this.state.storage.put('ox:' + g.id, g);
      b.ox = g.id; o.serializeAttachment(b);
      a.ox = g.id; ws.serializeAttachment(a);
      await this.oxSend(g);
    } else if (a.ox) {
      const g = await this.state.storage.get('ox:' + a.ox);
      if (!g) { a.ox = ''; ws.serializeAttachment(a); return; }
      const side = g.x.id === a.id ? 'X' : 'O';
      const other = side === 'X' ? 'O' : 'X';
      if (m.t === 'ox_quit') { await this.oxEnd(g, other, 'quit'); return; }
      if (m.t === 'ox_claim') {
        if (g.turn === other && now - g.at > OX_TURN_MS) await this.oxEnd(g, side, 'time');
        return;
      }
      if (m.t !== 'ox_move' || g.turn !== side) return;
      if (now - g.at > OX_TURN_MS + 3000) { await this.oxEnd(g, other, 'time'); return; }
      const i = Number(m.i);
      if (!Number.isInteger(i) || i < 0 || i > 8 || g.b[i]) return;
      g.b[i] = side;
      const w = oxWinner(g.b);
      if (w) { await this.oxEnd(g, w, 'board'); return; }
      g.turn = other; g.at = now;
      await this.state.storage.put('ox:' + g.id, g);
      await this.oxSend(g);
    }
  }

  async webSocketClose(ws) { await this.drop(ws, 1000, 'bye'); }
  async webSocketError(ws) { await this.drop(ws, 1000, 'bye'); }
  // a player's connection ends (closed, broken, or replaced by a new one of the same account): everyone here
  // is told once, and the connection is marked gone so it is never listed or sent anything again, even while
  // the runtime still holds it
  async drop(ws, code, why) {
    const a = ws.deserializeAttachment();
    if (a && !a.gone) {
      const was = a.hi;
      a.hi = false;
      a.gone = true;      // at once: never listed, sent to or heard from again, and a second close does nothing
      try { ws.serializeAttachment(a); } catch (e) {}
      if (this.moves) this.moves.delete(a.id);
      if (a.ox) {         // walking away mid-game loses it
        const g = await this.state.storage.get('ox:' + a.ox);
        if (g) await this.oxEnd(g, g.x.id === a.id ? 'O' : 'X', 'left').catch(() => {});
      }
      if (was) this.others(ws, { t: 'leave', id: a.id });
    }
    try { ws.close(code, why); } catch (e) {}
  }
}
