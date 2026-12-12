// 👥 The party on this game's side (rules: src/systems/party.ts; the book lives in the server's chat-world room). Notes come
// through the game's own socket (net/play.ts → 'net:party' …); actions go through play.send (the Player object adds this
// hero's real name and level). Offline there are no parties.
import { bus, EV } from '../core/events';
import { mapName } from '../world/stages';
import { play } from './play';
import { hamAura, type PView } from '../systems/party';
import { isBotId, botById } from '../systems/bots';

export const party = {
  p: null as PView | null,
  /** an invite waiting for my answer */
  inv: null as { from: string; name: string; lv: number; until: number; lobby?: { code: string; n: number } } | null,
  /** party friends near me right now (the map room counts them) */
  near: { n: 0, until: 0, ham: false } as { n: number; until: number; ham?: boolean },
  nearNow() { return this.near.until > Date.now() ? this.near.n : 0; },
  /** 🔨 a hammer among the party near me (systems/party.ts hamAura) */
  hamNow() { return this.near.until > Date.now() && !!this.near.ham; },
  has(id: string) { return !!this.p?.members.some(m => m.id === id); },
};
const REFUSE: Record<string, string> = {
  offline: 'ผู้เล่นนี้ไม่ได้ออนไลน์', busy: 'ผู้เล่นนี้อยู่ปาร์ตี้อื่นแล้ว', leader: 'หัวหน้าปาร์ตี้เท่านั้นที่ทำได้', full: 'ปาร์ตี้เต็มแล้ว (4 คน)',
  asked: 'มีคนกำลังชวนผู้เล่นนี้อยู่ ลองใหม่อีกครู่', code: 'ไม่พบห้องเลขนี้', inparty: 'ออกจากปาร์ตี้เดิมก่อน', nolobby: 'ยังไม่มีห้อง', few: 'ต้องมีอย่างน้อย 2 คน', map: 'ด่านไม่ถูกต้อง', gone: 'คำเชิญหมดเวลาแล้ว', self: 'ชวนตัวเองไม่ได้', rate: 'พิมพ์เร็วเกินไป', none: 'ยังไม่มีปาร์ตี้',
};
async function act(name: string, args: Record<string, unknown> = {}) {
  const o = await play.send(name, args), r = o.r as { refused?: string; p?: PView | null } | null;
  if (r?.refused) { bus.emit(EV.TOAST, REFUSE[r.refused] ?? (r.refused === 'timeout' ? 'เชื่อมต่อช้า ลองใหม่' : 'ทำไม่ได้ตอนนี้'), '#ffb08a'); return null; }
  if (r && 'p' in r) { party.p = r.p ?? null; bus.emit('party:changed'); }
  return r;
}
export const partyInvite = (to: string) => {
  if (isBotId(to)) {   // (🤖 a hero of the village: politely says no after a moment, like someone busy)
    const b = botById(to); setTimeout(() => bus.emit(EV.TOAST, `${b?.name ?? '?'} ปฏิเสธคำเชิญปาร์ตี้`, '#ffd8a0'), 3000 + Math.random() * 6000);
    return Promise.resolve({ ok: true } as { refused?: string; p?: PView | null });
  }
  return act('partyInvite', { to });
};
export const partyAnswer = (yes: boolean) => { party.inv = null; bus.emit('party:inv'); return act('partyAnswer', { yes }); };
export const partyLeave = () => act('partyLeave');
export const partyKick = (to: string) => act('partyKick', { to });
// ⚔ the team-dungeon room (systems/party.ts lobby*; the window: ui/teamLobbyDom.ts)
export const lobbyMake = (n: number) => act('partyLMake', { n });
export const lobbyJoin = (code: string) => act('partyLJoin', { code });
export const lobbySet = (a: { n?: number; fk?: string }) => act('partyLSet', a);
export const lobbyStart = () => act('partyLStart');
export const lobbyInvite = (to: string) => act('partyLInvite', { to });
/** (the leader pressed start) everyone's game goes into the stage — TopDownScene listens */
bus.on('net:lgo', (m: { n: number }) => bus.emit('td:lobbyGo', Number(m.n) || 0));
export const partySay = (text: string) => act('partySay', { text: text.slice(0, 90) });

bus.on('net:party', (m: { p: PView | null; joined?: string; gone?: string; kicked?: boolean | number; broke?: number; quiet?: number }) => {
  const had = !!party.p; party.p = m.p ?? null;
  if (!party.p) { party.near = { n: 0, until: 0 }; hamAura.until = 0; }
  if (!m.quiet) {
    if (m.joined) bus.emit(EV.TOAST, `🤝 ${m.joined} เข้าร่วมปาร์ตี้`, '#9fffb0');
    else if (m.gone) bus.emit(EV.TOAST, m.kicked ? `👥 ${m.gone} ถูกเชิญออกจากปาร์ตี้` : `👥 ${m.gone} ออกจากปาร์ตี้`, '#ffd8a0');
    else if (!party.p && had) bus.emit(EV.TOAST, m.kicked && typeof m.kicked === 'number' ? '👥 คุณถูกเชิญออกจากปาร์ตี้' : '👥 ปาร์ตี้ถูกยุบแล้ว', '#ffd8a0');
  }
  bus.emit('party:changed');
});
bus.on('net:pinv', (m: { from: string; name: string; lv: number; until: number; lobby?: { code: string; n: number } }) => { party.inv = { from: m.from, name: String(m.name ?? '?'), lv: Number(m.lv) || 1, until: Date.now() + Math.max(5000, Math.min(60000, m.until - Date.now() || 60000)), ...(m.lobby ? { lobby: { code: String(m.lobby.code), n: Number(m.lobby.n) || 0 } } : {}) }; bus.emit('party:inv'); });
bus.on('net:pno', (m: { name: string }) => bus.emit(EV.TOAST, `${m.name} ปฏิเสธคำเชิญปาร์ตี้`, '#ffd8a0'));
bus.on('net:pnear', (m: { n: number; ham?: boolean; until: number }) => { party.near = { n: Number(m.n) || 0, until: Date.now() + 30000, ham: !!m.ham && Number(m.n) > 0 }; hamAura.until = party.near.ham ? party.near.until : 0; bus.emit('party:changed'); });
bus.on('net:pchat', (m: { id: string; name: string; text: string; at?: number }) => bus.emit('chat:line', { ch: 'party', id: m.id, name: m.name, text: m.text, at: m.at }));
/** 👣 following a party friend (players 28 Nov: "a party follow system") — the button in ui/partyDom.ts; TopDownScene.followStep
 *  walks the hero after them and goes to the map they go to */
export const follow = { id: '', name: '' };
export function setFollow(id: string, name = '') { follow.id = id; follow.name = name; bus.emit('party:changed'); }
bus.on('party:changed', () => { if (follow.id && !party.has(follow.id)) { follow.id = ''; follow.name = ''; } });
/** the room this game is in now ('' = none): friends see where I am (TopDownScene sets it) */
let room = '', sent = '';
function syncWhere() { if (!party.p || room === sent || !play.online) return; sent = room; void play.send('partyWhere', { room }); }
export function partyRoom(r: string) { room = r; syncWhere(); }
export const myRoom = () => room;
bus.on('party:changed', () => { if (!party.p) sent = ''; syncWhere(); });
/** where a friend is, in words */
export function roomLabel(r: string) {
  if (!r) return '—';
  if (r === 'v') return 'หมู่บ้าน'; if (r === 'w' || r.startsWith('w-')) return 'ป่าดงดิบ'; if (r === 'gv' || r.startsWith('g-')) return 'หมู่บ้านกิลด์';
  const m = /^m(\d+)(?:-(\d+))?/.exec(r); if (!m) return '—';
  return mapName(Number(m[1]));
}
/** a monster map a friend is on that I could go to (the map number), else 0 */
export function roomStage(r: string) { const m = /^m(\d+)/.exec(r ?? ''); const n = m ? Number(m[1]) : 0; return n > 0 && n !== 400 && n !== 300 ? n : 0; }
/** the shard of map room `base` a friend is in (join the same one) */
export function friendShard(base: string) {
  for (const m of party.p?.members ?? []) { if (m.room === base) return 1; const x = new RegExp('^' + base + '-(\\d+)$').exec(m.room); if (x) return Number(x[1]); }
  return 1;
}
