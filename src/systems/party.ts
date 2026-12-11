// 👥 Parties (director 22 Nov): up to 4 heroes. Farming near each other gives each one an EXP bonus on their own kills
// (+10% with 1 friend near, +15% with 2, +20% with 3). "Near" is worked out by the map room from real positions (never
// what a game says). Gold and items stay with whoever earned them — nobody's loot is taken.
// The parties live in the server's 'chat-world' room (server/worker.ts); this file holds the rules both sides use.

export const PARTY_MAX = 4;
/** a friend this close (px) counts as "near" for the EXP bonus */
export const PARTY_NEAR = 640;
/** an invite lasts this long */
export const INVITE_MS = 60000;
/** a member not seen online this long leaves the party by itself (closed the game) */
export const PARTY_IDLE_MS = 20 * 60000;
/** the room's "near" count lasts this long (the room sends it again every ~20 s while friends stay near) */
export const PNEAR_MS = 30000;
/** the EXP bonus (%) with this many party friends near */
export const partyExpBonus = (near: number) => [0, 10, 15, 20][Math.max(0, Math.min(3, Math.floor(near) || 0))];

/** ⚔ a team-dungeon room (director 11 Dec, "like a hero pick screen"): a party with a number, the stage, who is ready and
 *  the form each one shows. The leader starts it; everyone then enters the stage on their own run (systems/teamDungeon.ts). */
export interface Lobby { code: string; n: number; ready: string[]; fk: Record<string, string> }
export interface Party { id: string; leader: string; members: string[]; lobby?: Lobby }
export interface PInfo { name: string; lv: number; room: string; seen: number; /** the class (from the Player) */ cls?: string }
export interface PartyBook { parties: Map<string, Party>; of: Map<string, string>; invites: Map<string, { from: string; party: string; until: number }>; info: Map<string, PInfo> }
export const newBook = (): PartyBook => ({ parties: new Map(), of: new Map(), invites: new Map(), info: new Map() });

type R = { ok: true; party?: Party; left?: Party | null } | { refused: string };
const pid = (leader: string, now: number) => `p${now.toString(36)}${leader.slice(0, 4)}`;

/** A asks B to join A's party (A's party is made when A has none) */
export function invite(b: PartyBook, from: string, to: string, now: number): R {
  if (!to || from === to) return { refused: 'self' };
  if (b.of.has(to)) return { refused: 'busy' };   // (already in a party)
  let p = b.parties.get(b.of.get(from) ?? '');
  if (p && p.leader !== from) return { refused: 'leader' };   // (only the leader invites)
  if (p && p.members.length >= PARTY_MAX) return { refused: 'full' };
  const had = b.invites.get(to); if (had && had.until > now && had.from !== from) return { refused: 'asked' };   // (someone else is asking them right now)
  if (!p) { p = { id: pid(from, now), leader: from, members: [from] }; b.parties.set(p.id, p); b.of.set(from, p.id); }
  b.invites.set(to, { from, party: p.id, until: now + INVITE_MS });
  return { ok: true, party: p };
}
/** B answers an invite */
export function answer(b: PartyBook, who: string, yes: boolean, now: number): R {
  const inv = b.invites.get(who); b.invites.delete(who);
  if (!inv || inv.until < now) return { refused: 'gone' };
  if (!yes) { dropLonely(b, inv.party, now); return { ok: true }; }
  const p = b.parties.get(inv.party);
  if (!p) return { refused: 'gone' };
  if (b.of.has(who)) return { refused: 'busy' };
  if (p.members.length >= PARTY_MAX) return { refused: 'full' };
  p.members.push(who); b.of.set(who, p.id);
  return { ok: true, party: p };
}
/** a party of one that nobody is being asked into any more is broken up (the leader asked, the friend said no) */
function dropLonely(b: PartyBook, id: string, now: number) {
  const p = b.parties.get(id); if (!p || p.members.length > 1) return;
  for (const v of b.invites.values()) if (v.party === id && v.until >= now) return;
  for (const m of p.members) b.of.delete(m); b.parties.delete(id);
}
/** leave (or be kicked by the leader): a party of one is broken up; a leaving leader hands over to the next member */
export function leave(b: PartyBook, who: string, by: string = who): R {
  const p = b.parties.get(b.of.get(who) ?? ''); if (!p) return { refused: 'none' };
  if (by !== who && p.leader !== by) return { refused: 'leader' };
  p.members = p.members.filter(m => m !== who); b.of.delete(who);
  if (p.leader === who) p.leader = p.members[0] ?? '';
  if (p.lobby) { p.lobby.ready = p.lobby.ready.filter(m => m !== who); delete p.lobby.fk[who]; }
  if (p.members.length <= 1) { for (const m of p.members) b.of.delete(m); b.parties.delete(p.id); for (const [k, v] of b.invites) if (v.party === p.id) b.invites.delete(k); return { ok: true, left: null, party: { ...p, members: p.members } }; }
  return { ok: true, left: p, party: p };
}
export const partyOf = (b: PartyBook, who: string) => b.parties.get(b.of.get(who) ?? '') ?? null;
/** party friends near this hero, from the map room's list of ids within PARTY_NEAR */
export const nearFriends = (members: string[] | undefined, me: string, nearIds: string[]) => (members ?? []).filter(m => m !== me && nearIds.includes(m)).length;

/** members who closed the game long ago leave by themselves; returns [the party they were in, who left] for each */
export function sweep(b: PartyBook, now: number) {
  const out: { party: Party; who: string; broke: boolean }[] = [];
  for (const [k, v] of b.invites) if (v.until < now) { b.invites.delete(k); dropLonely(b, v.party, now); }
  for (const p of [...b.parties.values()]) for (const m of [...p.members]) {
    const seen = b.info.get(m)?.seen ?? 0;
    if (now - seen > PARTY_IDLE_MS) { const r = leave(b, m); if ('ok' in r) out.push({ party: r.party!, who: m, broke: r.left === null }); }
  }
  for (const k of [...b.info.keys()]) if (!b.of.has(k) && !b.invites.has(k) && now - (b.info.get(k)?.seen ?? 0) > PARTY_IDLE_MS) b.info.delete(k);
  return out;
}

// ── ⚔ the team-dungeon room ──────────────────────────────────────────────────────────────────────────────────────────
/** a room invite lasts this long (director: a 30 s card) */
export const LOBBY_INVITE_MS = 30000;
const TD_NS = [561, 562, 563];
/** a free 4-digit room number */
function newCode(b: PartyBook, rnd: () => number) {
  const used = new Set([...b.parties.values()].map(p => p.lobby?.code).filter(Boolean));
  for (let i = 0; i < 50; i++) { const c = String(1000 + Math.floor(rnd() * 9000)); if (!used.has(c)) return c; }
  return String(Date.now() % 9000 + 1000);
}
/** make a room: a new party (or my party, when I lead it) gets a number and a stage */
export function lobbyMake(b: PartyBook, who: string, n: number, now: number, rnd: () => number = Math.random): R {
  if (!TD_NS.includes(n)) n = TD_NS[0];
  let p = partyOf(b, who);
  if (p && p.leader !== who) return { refused: 'leader' };
  if (!p) { p = { id: pid(who, now), leader: who, members: [who] }; b.parties.set(p.id, p); b.of.set(who, p.id); }
  if (!p.lobby) p.lobby = { code: newCode(b, rnd), n, ready: [], fk: {} }; else p.lobby.n = n;
  return { ok: true, party: p };
}
/** join a room by its number */
export function lobbyJoin(b: PartyBook, who: string, code: string): R {
  const p = [...b.parties.values()].find(q => q.lobby?.code === code);
  if (!p) return { refused: 'code' };
  if (p.members.includes(who)) return { ok: true, party: p };
  if (b.of.has(who)) return { refused: 'inparty' };
  if (p.members.length >= PARTY_MAX) return { refused: 'full' };
  p.members.push(who); b.of.set(who, p.id); b.invites.delete(who);
  return { ok: true, party: p };
}
/** change the room: the leader picks the stage (everyone's ready mark is cleared); anyone marks ready / shows a form */
export function lobbySet(b: PartyBook, who: string, a: { n?: number; ready?: boolean; fk?: string }): R {
  const p = partyOf(b, who); if (!p?.lobby) return { refused: 'nolobby' };
  const L = p.lobby;
  if (a.n !== undefined) { if (p.leader !== who) return { refused: 'leader' }; if (!TD_NS.includes(a.n)) return { refused: 'map' }; if (L.n !== a.n) { L.n = a.n; L.ready = []; } }
  if (a.ready !== undefined) { L.ready = L.ready.filter(m => m !== who); if (a.ready) L.ready.push(who); }
  if (a.fk !== undefined) { const k = String(a.fk).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 12); if (k) L.fk[who] = k; }
  return { ok: true, party: p };
}
/** the leader starts: 2+ heroes, every other one ready — the room stays (the next stage later) with the ready marks cleared */
export function lobbyStart(b: PartyBook, who: string): { ok: true; party: Party; n: number } | { refused: string } {
  const p = partyOf(b, who); if (!p?.lobby) return { refused: 'nolobby' };
  if (p.leader !== who) return { refused: 'leader' };
  if (p.members.length < 2) return { refused: 'few' };
  if (p.members.some(m => m !== who && !p.lobby!.ready.includes(m))) return { refused: 'notready' };
  const n = p.lobby.n; p.lobby.ready = [];
  return { ok: true, party: p, n };
}
/** what a game is shown: the party with each member's name, level and the room they are in (map rooms are named `m<n>…`) */
export interface PView { id: string; leader: string; members: { id: string; name: string; lv: number; room: string; cls?: string }[]; lobby?: Lobby }
export function view(b: PartyBook, p: Party | null | undefined): PView | null {
  if (!p) return null;
  return { id: p.id, leader: p.leader, members: p.members.map(id => { const i = b.info.get(id); return { id, name: i?.name ?? '?', lv: i?.lv ?? 1, room: i?.room ?? '', cls: i?.cls }; }), ...(p.lobby ? { lobby: p.lobby } : {}) };
}
/** kept in the room's storage (a restart keeps the parties) */
export const bookJson = (b: PartyBook) => ({ parties: [...b.parties.values()], info: [...b.info] });
export function bookFrom(j: unknown): PartyBook {
  const b = newBook(), o = j as { parties?: Party[]; info?: [string, PInfo][] } | null;
  for (const p of o?.parties ?? []) { if (!p?.id || !Array.isArray(p.members)) continue; b.parties.set(p.id, p); for (const m of p.members) b.of.set(m, p.id); }
  for (const [k, v] of o?.info ?? []) b.info.set(k, v);
  return b;
}
/** the map number of a map room name ('m12', 'm12-2', 'm500'): 0 = not a monster map */
export const roomMap = (room: string) => { const m = /^m(\d+)/.exec(room ?? ''); return m ? Number(m[1]) : 0; };
/** 🔨 (director 7 Dec "the hammer: the party gets much stronger, hits bosses harder — so nobody leaves it out") a hammer in
 *  the party near you (the hammer itself too, with a friend near): DEF, boss damage and EXP up. The room says who is near
 *  and of which class (from the Player — never what a game says); the game holds it in hamAura for derive() */
export const HAM_DEF = 15, HAM_BOSS = 10, HAM_EXP = 10;
export const hamAura = { until: 0 };
export const hamOn = (now = Date.now()) => hamAura.until > now;
