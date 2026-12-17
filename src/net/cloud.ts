// The save kept on the game server (server/worker.ts on Cloudflare). Every device gets a guest account by itself; a
// Google login (when GOOGLE_CLIENT_ID is set) links it, so the same hero loads on any phone. The game keeps working
// offline: the local save is always written first, the server copy follows a few seconds later.
// ⚠️ Step 1: the server stores what the game sends. Step 2 moves the rules (src/server/handlers.ts) to the server.
/** the game server; on this machine only, ?srv=local talks to a local copy (wrangler dev, for testing) */
export const SERVER = typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('srv') === 'local'
  ? 'http://127.0.0.1:8787' : 'https://mourncrown.egowenit.workers.dev';
/** Google sign-in (Google Cloud project 'mourncrown', web client) — public, not a secret */
export const GOOGLE_CLIENT_ID = '481032367362-eu2jvusbdcecpppgnb5gf2bp8a46664b.apps.googleusercontent.com';
const ACC = 'mc_cloud', SAVE_KEY = 'eldergrove_save_v1', DELAY = 60_000;   // (valuable fields live on the server; this copy carries settings / position — once a minute saves the daily quota)

interface Acc { id: string; token: string; rev: number; google?: boolean; name?: string; admin?: boolean }
export const cloud = { state: 'off' as 'off' | 'ok' | 'saving' | 'error', at: 0 };
/** is this device's account linked to a Google account (the hero loads on any device) */
export const googleLinked = () => ok() && !!acc()?.google;
/** the director's account (the server says so): sees the admin-only class / form switch */
export const isAdmin = () => ok() && !!acc()?.admin;
const ok = () => typeof window !== 'undefined' && typeof fetch === 'function' && typeof localStorage !== 'undefined';
let accCache: Acc | null | undefined;   // (read every frame for the name tag: parsed once)
function acc(): Acc | null { if (accCache !== undefined) return accCache ? { ...accCache } : null; try { accCache = JSON.parse(localStorage.getItem(ACC) ?? 'null'); } catch { accCache = null; } return accCache ? { ...accCache } : null; }
function setAcc(a: Acc) { accCache = { ...a }; try { localStorage.setItem(ACC, JSON.stringify(a)); } catch { /* private mode */ } }
async function req(path: string, init: RequestInit = {}, a = acc()) {
  const r = await fetch(SERVER + path, { ...init, headers: { 'content-type': 'application/json', ...(a ? { 'x-mc-token': a.token } : {}), ...(init.headers ?? {}) } });
  return { status: r.status, body: await r.json().catch(() => ({})) as Record<string, unknown> };
}
/** 🏛 the all-time boards (top 20 + my place, at most a minute old) — null when offline / not signed in */
export async function allTimeBoard(): Promise<Record<string, unknown> | null> { if (!ok() || !acc()) return null; try { const r = await req('/alltime'); return r.status === 200 ? r.body : null; } catch { return null; } }
/** 🚩 "grew too fast" on an all-time board → the back office only */
export async function atReport(board: string, rank: number): Promise<'ok' | 'again' | 'limit' | 'fail'> {
  if (!ok() || !acc()) return 'fail';
  try { const r = await req('/atReport', { method: 'POST', body: JSON.stringify({ board, rank }) }); return r.status === 429 ? 'limit' : r.status !== 200 ? 'fail' : r.body.again ? 'again' : 'ok'; } catch { return 'fail'; }
}
/** 🏆 the weekly boards (top 10 of each + last week's winners) — null when offline / not signed in */
export async function weeklyBoard(): Promise<Record<string, unknown> | null> { if (!ok() || !acc()) return null; try { const r = await req('/weekly'); return r.status === 200 ? r.body : null; } catch { return null; } }
/** 👑 the fashion thrones' top 3 + honour guard (server/worker.ts fashionTop) — null when offline / not signed in */
export async function fashionBoard(): Promise<{ top: { name: string; v: number; look?: unknown; mounts?: string[]; pet?: string }[]; guard: { id: string; owner: string }[] } | null> { if (!ok() || !acc()) return null; try { const r = await req('/fashion'); return r.status === 200 ? r.body as never : null; } catch { return null; } }
/** ⚔ the Golden Temple event: closed / prep / fight (the back office opens it) */
export async function arenaStatus(): Promise<{ phase: 'closed' | 'prep' | 'fight'; start?: number; fightAt?: number; ends?: number; pot?: number } | null> { if (!ok() || !acc()) return null; try { const r = await req('/arena'); return r.status === 200 ? r.body as never : null; } catch { return null; } }
/** 🛟 problem reports from this device (net/probe.ts) — true when the server took them */
export async function sendProbes(list: unknown[]): Promise<boolean> { if (!ok() || !acc()) return false; try { const r = await req('/probe', { method: 'POST', body: JSON.stringify({ list }), keepalive: true }); return r.status === 200; } catch { return false; } }
/** 🗼 this month's tower board (top 10 + my floor) — null when offline / not signed in */
export async function towerBoard(): Promise<{ top: { name: string; lv: number; cls: string; v: number }[]; m: string } | null> { if (!ok() || !acc()) return null; try { const r = await req('/tower'); return r.status === 200 ? r.body as never : null; } catch { return null; } }
/** 🌋 the world boss board (HP, top 100, my place) — null when offline / not signed in */
export async function hvChCount(b: number, map = 0): Promise<number[] | null> { if (!ok() || !acc()) return null; try { const r = await req('/hvch?b=' + b + (map ? '&m=' + map : '')); return r.status === 200 ? (r.body as { n?: number[] }).n ?? null : null; } catch { return null; } }
export async function wbBoard(): Promise<Record<string, unknown> | null> { if (!ok() || !acc()) return null; try { const r = await req('/wboss'); return r.status === 200 ? r.body : null; } catch { return null; } }
/** 💳 top-up: the director's bank QR with the pack's price written in (or why not: closed / noqr / login / net) */
export async function payQr(pack: string): Promise<{ qr: string; thb: number; dia: number; days?: number; first: boolean } | { error: string }> {
  if (!ok() || !acc()) return { error: 'login' };
  try { const r = await req('/pay/qr?pack=' + encodeURIComponent(pack)); return r.status === 200 ? r.body as { qr: string; thb: number; dia: number; days?: number; first: boolean } : { error: String(r.body.error ?? 'service') }; } catch { return { error: 'net' }; }
}
/** 💳 top-up: the slip picture (base64 JPEG) → the server checks it with Thunder → diamonds arrive by the game's connection */
export async function paySlip(pack: string, img: string): Promise<{ ok: true; dia: number; days?: number } | { error: string }> {
  if (!ok() || !acc()) return { error: 'login' };
  try { const r = await req('/pay/slip', { method: 'POST', body: JSON.stringify({ pack, img }) }); return r.status === 200 && r.body.ok ? { ok: true, dia: Number(r.body.dia), days: Number(r.body.days) || 0 } : { error: String(r.body.error ?? 'service') }; } catch { return { error: 'net' }; }
}
/** 📣 the post event: send the screenshot of a post (base64 JPEG) → the admins' queue */
export async function promoPost(plat: string, link: string, img: string): Promise<{ ok: true } | { error: string }> {
  if (!ok() || !acc()) return { error: 'login' };
  try { const r = await req('/promo/post', { method: 'POST', body: JSON.stringify({ plat, link, img }) }); return r.status === 200 && r.body.ok ? { ok: true } : { error: String(r.body.error ?? 'service') }; } catch { return { error: 'net' }; }
}
/** 📣 my last posts (and whether the event is on) */
export async function promoMine(): Promise<{ on: boolean; rows: { pid: number; plat: string; at: number; status: string; posts?: number }[] } | null> {
  if (!ok() || !acc()) return null;
  try { const r = await req('/promo/mine'); return r.status === 200 ? r.body as never : null; } catch { return null; }
}
/** 🚩 report a player's chat line (the server keeps it for the admin; 3 reporters in a day = no chat for a day) */
export async function reportChat(target: string, text: string, room: string): Promise<'ok' | 'again' | 'limit' | 'fail'> {
  if (!ok() || !acc()) return 'fail';
  try { const r = await req('/report', { method: 'POST', body: JSON.stringify({ target, text, room }) }); return r.status === 429 ? 'limit' : r.status !== 200 ? 'fail' : r.body.again ? 'again' : 'ok'; } catch { return 'fail'; }
}
/** this device's Google sign-in was refused by the server (signed out / an old key): sign in again to get the hero back
 *  (no guest account is made meanwhile — it would start a fresh hero) */
export let relogin = false;
function dropAcc() { accCache = null; try { localStorage.removeItem(ACC); } catch { /* private mode */ } }
async function account(): Promise<Acc | null> {
  const a = acc(); if (a) return a;
  if (relogin) return null;
  const r = await req('/auth/guest', { method: 'POST' }, null);
  if (r.status !== 200) return null;
  const n = { id: String(r.body.id), token: String(r.body.token), rev: 0 }; setAcc(n); return n;
}

let started = false;
/** at boot (before the player presses start): make sure there is an account and take the server's save when it is newer
 *  (played on another device). Never blocks the game. If the server cannot be reached (no signal, or the server is
 *  restarting) it keeps trying by itself — 3 s, 6 s, 12 s ... every 30 s — and `late(took)` tells when it got through. */
export async function cloudBoot(gameStarted: () => boolean, late?: (took: boolean) => void): Promise<boolean> {
  if (!ok() || started) return false; started = true;
  const first = await attempt(gameStarted); if (first !== null) return first;
  let wait = 3000;
  const again = async () => { const t = await attempt(gameStarted); if (t === null) { wait = Math.min(30000, wait * 2); setTimeout(again, wait); } else late?.(t); };
  setTimeout(again, wait);
  return false;
}
/** one try: true / false = connected (true: took the server's newer save), null = could not reach the server */
async function attempt(gameStarted: () => boolean): Promise<boolean | null> {
  let took = false;
  try {
    let a = await account(); if (!a) { cloud.state = 'error'; return relogin ? false : null; }
    let me = await req('/me');   // name / Google link may have been set on another device
    if (me.status === 401) {   // the server does not know this device's key any more
      const wasGoogle = !!a.google; dropAcc();
      if (wasGoogle) { relogin = true; cloud.state = 'error'; return false; }   // sign in with Google again (the title shows the button)
      a = await account(); if (!a) { cloud.state = 'error'; return null; }   // a guest: a new guest account
      me = await req('/me');
    }
    if (me.status === 200) { a.google = !!me.body.google; a.name = me.body.name ? String(me.body.name) : undefined; a.admin = !!me.body.admin; setAcc(a); }
    const r = await req('/save'); if (r.status !== 200) { cloud.state = 'error'; return null; }
    const rev = Number(r.body.rev) || 0;
    if (rev > a.rev && r.body.data && !gameStarted()) { localStorage.setItem(SAVE_KEY, JSON.stringify(r.body.data)); a.rev = rev; setAcc(a); took = true; }
    else if (rev === 0 && localStorage.getItem(SAVE_KEY)) { a.rev = 0; setAcc(a); dirty = true; }
    else if (rev !== a.rev) { a.rev = rev; setAcc(a); }   // (another device moved on while this one is playing: the next write wins)
    cloud.state = 'ok'; cloud.at = Number(r.body.at) || 0;
    if (dirty) flush();
  } catch { cloud.state = 'error'; return null; }
  return took;
}

let dirty = false, timer: ReturnType<typeof setTimeout> | null = null, busy = false;
/** the local save was just written: send it to the server a little later (many saves in a row = one upload) */
export function cloudSaved() {
  if (!ok()) return; dirty = true;
  const first = (acc()?.rev ?? 0) === 0;   // (the server has no save yet: a new player — send it now, or the game waits a minute to go online)
  if (!timer) timer = setTimeout(() => { timer = null; flush(); }, first ? 1500 : DELAY);
}
export async function flush(keepalive = false) {
  if (!ok() || !dirty || busy || frozen) return;
  const a = acc(), raw = localStorage.getItem(SAVE_KEY); if (!a || !raw) return;
  busy = true; dirty = false; cloud.state = 'saving';
  try {
    let r = await req('/save', { method: 'PUT', body: `{"rev":${a.rev},"data":${raw}}`, keepalive });
    if (r.status === 409) { a.rev = Number(r.body.rev) || 0; r = await req('/save', { method: 'PUT', body: `{"rev":${a.rev},"data":${raw}}`, keepalive }); }   // the newest write wins
    if (r.status === 200) { a.rev = Number(r.body.rev); setAcc(a); cloud.state = 'ok'; cloud.at = Number(r.body.at); }
    else { dirty = true; cloud.state = r.status === 429 ? 'ok' : 'error'; if (!timer) timer = setTimeout(() => { timer = null; flush(); }, DELAY); }
  } catch { dirty = true; cloud.state = 'error'; }
  busy = false;
}
if (ok()) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });

/** a Google sign-in credential from the button: link this device's hero to the Google account, or (that Google account
 *  already has a hero) sign this device in to it and take its save. 'switched' = the save on this device was replaced. */
export async function googleLogin(credential: string): Promise<'linked' | 'switched' | 'cancel' | 'fail'> {
  if (!ok()) return 'fail';
  try {
    await flush();   // this device's latest progress reaches its own account first
    const r = await req('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) });
    if (r.status !== 200) return 'fail';
    relogin = false;
    if (r.body.linked) { const a = acc()!; a.google = true; setAcc(a); return 'linked'; }
    const n: Acc = { id: String(r.body.id), token: String(r.body.token), rev: 0, google: true };
    { const me = await req('/me', {}, n).catch(() => null); if (me?.status === 200) { if (me.body.name) n.name = String(me.body.name); n.admin = !!me.body.admin; } }   // (24 Nov: the hero's name came only with the next sync — 'Name your hero' was asked of a named hero)
    const sv = await req('/save', {}, n);
    if (sv.status === 200 && sv.body.data) return await moveTo(n, sv.body.data, Number(sv.body.rev) || 0) ? 'switched' : 'cancel';
    setAcc(n); dirty = true; flush();   // a new Google account: the hero on this device becomes its hero
    return 'linked';
  } catch { return 'fail'; }
}

// ---------- 📱 several devices (director 16 Nov: "like any game — play on many devices") ----------
/** a hero, shortly (for the "switch hero?" box) */
export interface HeroSum { name: string; level: number }
function heroOf(data: unknown): HeroSum | null {
  const d = data as { name?: unknown; level?: unknown } | null; if (!d || typeof d !== 'object') return null;
  return { name: String(d.name ?? '?'), level: Number(d.level) || 1 };
}
export function localHero(): HeroSum | null { try { return heroOf(JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null')); } catch { return null; } }
/** the UI asks the player before this device's hero is swapped for another (set by net/devices.ts) */
let askSwitch: (here: HeroSum | null, there: HeroSum | null) => Promise<boolean> = async () => true;
export function setAskSwitch(f: typeof askSwitch) { askSwitch = f; }
/** heroes this device played before a switch: kept so the player can go back (a guest hero would be lost otherwise) */
const PREV = 'mc_cloud_prev';
interface Prev { acc: Acc; hero: HeroSum; at: number }
export function prevHeroes(): Prev[] { try { const p = JSON.parse(localStorage.getItem(PREV) ?? '[]'); return Array.isArray(p) ? p : []; } catch { return []; } }
function setPrev(p: Prev[]) { try { localStorage.setItem(PREV, JSON.stringify(p.slice(0, 4))); } catch { /* private mode */ } }
/** switch this device to account `n` whose save is `data` — after asking; the hero here is kept in the list */
async function moveTo(n: Acc, data: unknown, rev: number): Promise<boolean> {
  const cur = acc(), here = localHero(), there = heroOf(data);
  if (cur && cur.id === n.id) { n.rev = rev; n.google = n.google || cur.google; setAcc(n); localStorage.setItem(SAVE_KEY, JSON.stringify(data)); return true; }   // (the same hero: just this device's new key)
  if (cur && here && !(await askSwitch(here, there))) { try { await req('/auth/logout', { method: 'POST' }, n); } catch { /* the unused key */ } return false; }
  if (cur && here) { dirty = true; await flush(); setPrev([{ acc: acc() ?? cur, hero: here, at: Date.now() }, ...prevHeroes().filter(p => p.acc.id !== cur.id && p.acc.id !== n.id)]); }
  else setPrev(prevHeroes().filter(p => p.acc.id !== n.id));
  n.rev = rev; setAcc(n); dirty = false;
  if (data) localStorage.setItem(SAVE_KEY, JSON.stringify(data)); else localStorage.removeItem(SAVE_KEY);
  return true;
}
/** a short code to sign in on another device (10 minutes, once) */
export async function makeCode(): Promise<string | null> {
  if (!ok() || !acc()) return null;
  try { await flush(); const r = await req('/auth/code', { method: 'POST' }); return r.status === 200 ? String(r.body.code) : null; } catch { return null; }
}
/** type the code from the other device: this device plays that hero */
export async function useCode(code: string): Promise<'switched' | 'cancel' | 'code' | 'rate' | 'banned' | 'fail'> {
  if (!ok()) return 'fail';
  try {
    const r = await req('/auth/code/use', { method: 'POST', body: JSON.stringify({ code }) }, null);
    if (r.status === 404) return 'code'; if (r.status === 429) return 'rate'; if (r.status === 403) return 'banned'; if (r.status !== 200) return 'fail';
    const n: Acc = { id: String(r.body.id), token: String(r.body.token), rev: 0 };
    const me = await req('/me', {}, n); if (me.status === 200) { n.google = !!me.body.google; n.name = me.body.name ? String(me.body.name) : undefined; }
    const sv = await req('/save', {}, n);
    relogin = false;
    return await moveTo(n, sv.status === 200 ? sv.body.data : null, sv.status === 200 ? Number(sv.body.rev) || 0 : 0) ? 'switched' : 'cancel';
  } catch { return 'fail'; }
}
/** go back to a hero this device played before */
export async function switchBack(i: number): Promise<'switched' | 'gone' | 'fail'> {
  const p = prevHeroes()[i]; if (!p) return 'fail';
  try {
    const sv = await req('/save', {}, p.acc);
    if (sv.status === 401) { setPrev(prevHeroes().filter((_, j) => j !== i)); return 'gone'; }
    if (sv.status !== 200) return 'fail';
    const prev = askSwitch; askSwitch = async () => true;   // (the player already chose)
    try { await moveTo({ ...p.acc }, sv.body.data, Number(sv.body.rev) || 0); } finally { askSwitch = prev; }
    return 'switched';
  } catch { return 'fail'; }
}
/** another device opened this hero: this one stops sending (it would undo the other's progress) */
let frozen = false;
export function freezeCloud() { frozen = true; dirty = false; }

/** sign out on this device (menu): the latest progress is sent first, then this device forgets the account and its
 *  local copy — the hero stays on the server with the Google account */
export async function signOut() {
  if (!ok()) return;
  try { dirty = true; await flush(); await req('/auth/logout', { method: 'POST' }); } catch { /* offline: the key just stays unused */ }
  dropAcc(); try { localStorage.removeItem(SAVE_KEY); } catch { /* private mode */ }
}
/** the player's name on the server (null = not chosen yet) */
export const accountName = () => (ok() ? acc()?.name ?? null : null);
/** choose the name once: 'bad' = not allowed (2-16 Thai/English letters, digits, _), 'taken' = someone has it */
export async function chooseName(name: string): Promise<'ok' | 'bad' | 'taken' | 'fail'> {
  if (!ok()) return 'fail';
  try {
    const r = await req('/name', { method: 'POST', body: JSON.stringify({ name }) });
    if (r.status === 200 || (r.status === 409 && r.body.error === 'set')) { const a = acc()!; a.name = String(r.body.name); setAcc(a); return 'ok'; }
    return r.body.error === 'taken' ? 'taken' : r.body.error === 'bad' ? 'bad' : 'fail';
  } catch { return 'fail'; }
}

/** this player's account code (shown in the profile so a player can send it to the admin — not a secret; the token is) */
export const accountId = () => (ok() ? acc()?.id ?? null : null);
/** this device's session token (for the map room WebSocket), or null offline */
export const accountToken = () => (ok() ? acc()?.token ?? null : null);
