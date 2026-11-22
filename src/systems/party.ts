// 👥 Parties (director 22 Nov): up to 4 heroes. Farming near each other gives each one an EXP bonus on their own kills
// (+10% with 1 friend near, +15% with 2, +20% with 3). "Near" is worked out by the map room from real positions (never
// what a game says). Gold and items stay with whoever earned them — nobody's loot is taken.
// The parties live in the server's 'chat-world' room (server/worker.ts); this file holds the rules both sides use.

export const PARTY_MAX = 4;
/** a friend this close (px) counts as "near" for the EXP bonus */
export const PARTY_NEAR = 640;
/** an invite lasts this long */
export const INVITE_MS = 60000;
/** the EXP bonus (%) with this many party friends near */
export const partyExpBonus = (near: number) => [0, 10, 15, 20][Math.max(0, Math.min(3, Math.floor(near)))];

export interface Party { id: string; leader: string; members: string[] }
export interface PartyBook { parties: Map<string, Party>; of: Map<string, string>; invites: Map<string, { from: string; party: string; until: number }> }
export const newBook = (): PartyBook => ({ parties: new Map(), of: new Map(), invites: new Map() });

type R = { ok: true; party?: Party; left?: Party | null } | { refused: string };
const pid = (leader: string, now: number) => `p${now.toString(36)}${leader.slice(0, 4)}`;

/** A asks B to join A's party (A's party is made when A has none) */
export function invite(b: PartyBook, from: string, to: string, now: number): R {
  if (from === to) return { refused: 'self' };
  if (b.of.has(to)) return { refused: 'busy' };   // (already in a party)
  let p = b.parties.get(b.of.get(from) ?? '');
  if (p && p.leader !== from) return { refused: 'leader' };   // (only the leader invites)
  if (p && p.members.length >= PARTY_MAX) return { refused: 'full' };
  if (!p) { p = { id: pid(from, now), leader: from, members: [from] }; b.parties.set(p.id, p); b.of.set(from, p.id); }
  b.invites.set(to, { from, party: p.id, until: now + INVITE_MS });
  return { ok: true, party: p };
}
/** B answers an invite */
export function answer(b: PartyBook, who: string, yes: boolean, now: number): R {
  const inv = b.invites.get(who); b.invites.delete(who);
  if (!inv || inv.until < now) return { refused: 'gone' };
  if (!yes) return { ok: true };
  const p = b.parties.get(inv.party);
  if (!p) return { refused: 'gone' };
  if (b.of.has(who)) return { refused: 'busy' };
  if (p.members.length >= PARTY_MAX) return { refused: 'full' };
  p.members.push(who); b.of.set(who, p.id);
  return { ok: true, party: p };
}
/** leave (or be kicked by the leader): a party of one is broken up; a leaving leader hands over to the next member */
export function leave(b: PartyBook, who: string, by: string = who): R {
  const p = b.parties.get(b.of.get(who) ?? ''); if (!p) return { refused: 'none' };
  if (by !== who && p.leader !== by) return { refused: 'leader' };
  p.members = p.members.filter(m => m !== who); b.of.delete(who);
  if (p.leader === who) p.leader = p.members[0] ?? '';
  if (p.members.length <= 1) { for (const m of p.members) b.of.delete(m); b.parties.delete(p.id); return { ok: true, left: null, party: { ...p, members: p.members } }; }
  return { ok: true, left: p, party: p };
}
export const partyOf = (b: PartyBook, who: string) => b.parties.get(b.of.get(who) ?? '') ?? null;
/** party friends near this hero, from the map room's list of ids within PARTY_NEAR */
export const nearFriends = (members: string[] | undefined, me: string, nearIds: string[]) => (members ?? []).filter(m => m !== me && nearIds.includes(m)).length;
