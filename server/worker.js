// City Life online server (Cloudflare Worker): closed beta on citylife.<subdomain>.workers.dev
//  - serves the web build from KV (WEB): big files are stored gzipped and unzipped on the way out
//  - /api/auth/google: Google sign-in (ID token checked with Google), gives a session token
//  - /api/auth/guest: a beta account without Google (only this browser keeps its token); off when GUEST = "off"
//  - /api/me, /api/save, /api/name: the account's character name and save (opaque Godot blob)
//  - /api/ws?zone=..: one Durable Object per zone relays positions, looks, chat and emotes between players
// Bindings: WEB (KV), DB (D1), ZONE (Durable Object class Zone), GOOGLE_CLIENT_ID (text)

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', wasm: 'application/wasm', pck: 'application/octet-stream', ico: 'image/x-icon', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8' };
const typeOf = k => TYPES[(k.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const FRESH = /(^|\/)(index\.html|version\.json|manifest\.webmanifest)$/;
const ZONES = ['downtown', 'park', 'fishing', 'farm', 'vip', 'suburb', 'jail', 'immigration', 'plaza'];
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
  '915d77f318f6a308486266eaca3c2bd1dad52bfc0a81a86a4e382cab70c42d27'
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
  return { sub: String(t.sub), dev };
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

async function api(req, env, url) {
  const p = url.pathname;
  if (p === '/api/health') return json({ ok: true, game: 'citylife', google: !!env.GOOGLE_CLIENT_ID });
  if (p === '/api/config') return json({ google_client_id: env.GOOGLE_CLIENT_ID || '' });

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
    const tok = randomHex(32);
    await env.DB.prepare('INSERT INTO sessions (token, account, expires) VALUES (?, ?, ?)').bind(await sha256(tok), acc.id, Date.now() + 60 * 864e5).run();
    return json({ token: tok, name: acc.name || '' });
  }

  if (p === '/api/auth/guest' && req.method === 'POST') {
    if (env.GUEST === 'off') return json({ error: 'guest_off' }, 403);
    const gid = await sha256('guest:' + randomHex(16));
    const r = await env.DB.prepare('INSERT INTO accounts (google, created, seen) VALUES (?, ?, ?) RETURNING id').bind(gid, Date.now(), Date.now()).first();
    const tok = randomHex(32);
    await env.DB.prepare('INSERT INTO sessions (token, account, expires) VALUES (?, ?, ?)').bind(await sha256(tok), r.id, Date.now() + 60 * 864e5).run();
    return json({ token: tok, name: '' });
  }

  const acc = await account(env, req, url);
  if (!acc) return json({ error: 'auth' }, 401);

  if (p === '/api/me' && req.method === 'GET') {
    const s = await env.DB.prepare('SELECT data FROM saves WHERE account = ?').bind(acc.id).first();
    await env.DB.prepare('UPDATE accounts SET seen = ? WHERE id = ?').bind(Date.now(), acc.id).run();
    const dev = await env.DB.prepare('SELECT 1 AS d FROM devs WHERE account = ?').bind(acc.id).first();
    return json({ id: acc.id, name: acc.name || '', save: s ? s.data : '', dev: !!dev });
  }
  if (p === '/api/save' && req.method === 'PUT') {
    const data = await req.text();
    if (data.length > SAVE_MAX || !/^[A-Za-z0-9+/=]*$/.test(data)) return json({ error: 'save' }, 400);
    await env.DB.prepare('INSERT INTO saves (account, data, updated) VALUES (?, ?, ?) ON CONFLICT(account) DO UPDATE SET data = excluded.data, updated = excluded.updated')
      .bind(acc.id, data, Date.now()).run();
    return json({ ok: true });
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
  let body = await env.WEB.get(key, 'stream');
  if (!body) {
    const gz = await env.WEB.get(key + '.gz', 'stream');
    if (gz) body = gz.pipeThrough(new DecompressionStream('gzip'));
  }
  if (!body) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  const headers = {
    'content-type': typeOf(key),
    'cache-control': FRESH.test(key) ? 'no-cache' : 'public, max-age=600',
    'x-content-type-options': 'nosniff',
    'cross-origin-opener-policy': 'same-origin-allow-popups',
  };
  return new Response(req.method === 'HEAD' ? null : body, { headers });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, url);
      return await serveStatic(req, env, ctx, url);
    } catch (e) {
      return json({ error: 'server', msg: String(e && e.message || e).slice(0, 200) }, 500);
    }
  },
};

// One zone: everyone in it, relayed with the hibernation WebSocket API.
// Client -> server: {t:"hi", look, x, y, dir}  {t:"mv", x, y, dir, w}  {t:"say", text}  {t:"emo", k}  {t:"look", look}
//                   {t:"feed", to, food}  (give food to a fainted player)
// Server -> client: {t:"welcome", you, peers:[...]}  {t:"join", p}  {t:"mv", id, x, y, dir, w}  {t:"say", id, text}  {t:"emo", id, k}  {t:"look", id, look}  {t:"leave", id}
//                   {t:"fed", from, food}
export class Zone {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(req) {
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
      this.send(ws, { t: 'welcome', you: a.id, peers });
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
