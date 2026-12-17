// 🤖 Village life: heroes who live in the world like players (director 22 Nov: "like real players in everything — they shop,
// walk to the buildings, farm, die, get hungry; never stiff; never touch the players"). Rules, all of them pure and timed by
// the SERVER's clock (the map room sends it), so every player in the same room sees the same heroes at the same spots:
//  • who: a fixed roster with names, classes, a level that grows day by day;
//  • where: each 20-minute block a hero is offline, in the village, or farming a map that fits its level (more at night);
//  • what: decided in src/world/botCrowd.ts from the same seeds (walk, fight its own monster, enter a building, rest, die).
// They never talk, never trade, never take a monster, a drop or a kill from anyone, and are not counted as online.
import { STAGES } from '../world/stages';
import { FORM_LEVEL } from '../data/classes';

export const BOT_N = 96;
export const BLOCK_MS = 20 * 60000;
/** the roster's first day (levels grow from here) */
export const BOT_EPOCH = Date.UTC(2026, 10, 20);
/** at most this many in one room (the server can lower it: the map room's 'hi' sends its number) */
export const BOT_ROOM_MAX = 6;

/** a small fast hash → a seeded random stream (the same numbers on every device) */
export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// names the way Thai players name their heroes: Thai nicknames, food, English handles, numbers, a few decorations
const TH = ['ต้น', 'มิ้น', 'ปอนด์', 'แบงค์', 'ฟ้า', 'ไอซ์', 'บอส', 'โอ๊ต', 'เจ', 'นุ่น', 'เบียร์', 'กาย', 'ภูมิ', 'พลอย', 'แพร', 'ฟลุ๊ค', 'ต้าร์', 'เก่ง', 'ปาล์ม', 'วิว', 'กอล์ฟ', 'เฟิร์ส', 'แจ็ค', 'น้ำ'];
const FOOD = ['หมูกรอบ', 'ข้าวมันไก่', 'ชาเย็น', 'ส้มตำ', 'ไข่เจียว', 'ลูกชิ้น', 'กะเพรา', 'ขนมครก', 'ทุเรียน', 'หมูทอด', 'มาม่า', 'โกโก้'];
const EN = ['Shadow', 'Kuro', 'Zeus', 'Ryu', 'Luna', 'Ace', 'Neko', 'Blaze', 'Ghost', 'Rin', 'Kai', 'Nova', 'Yuki', 'Raven', 'Vex', 'Mochi', 'Toro', 'Saber', 'Hiro', 'Jin'];
const TAIL = ['', '', '', '99', 'TH', 'x', '_', 'z', '007', '24', 'Pro', 'Jr', 'Zz', '888', '69', 'Kung'];
const PRE = ['', '', '', 'น้อง', 'พี่', 'เจ้า', 'ท่าน', 'ไอ้'];
function botName(i: number) {
  const r = rng(hash('name' + i)), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const k = r();
  if (k < 0.3) return pick(PRE) + pick(TH) + (r() < 0.3 ? pick(TH) : '');
  if (k < 0.5) return pick(FOOD) + (r() < 0.4 ? pick(['ทอด', 'ซ่า', 'แซ่บ', 'จัง', '555']) : '');
  if (k < 0.85) return pick(EN) + pick(TAIL);
  return pick(EN).toLowerCase() + pick(TH);
}

export interface BotInfo { i: number; id: string; name: string; cls: 'sword' | 'archer' | 'mage' | 'cleric'; look: 'm' | 'f'; lv0: number; rate: number; night: number }
const roster: BotInfo[] = [];
export function bot(i: number): BotInfo {
  if (roster[i]) return roster[i];
  const r = rng(hash('bot' + i)), used = new Set(roster.filter(Boolean).map(b => b.name));
  let name = botName(i); for (let k = 1; used.has(name); k++) name = botName(i + 1000 * k);
  const b: BotInfo = { i, id: 'b:' + (hash('id' + i) % 1e8).toString(36), name: name.slice(0, 16), cls: (['sword', 'archer', 'mage', 'cleric'] as const)[Math.floor(r() * 4)], look: r() < 0.35 ? 'f' : 'm',
    lv0: Math.floor(3 + r() * 45), rate: 0.6 + r() * 2.4, night: r() };
  roster[i] = b; return b;
}
/** the hero's level today (it plays, so it grows) */
export const botLevel = (b: BotInfo, now: number) => Math.max(1, Math.min(99, Math.floor(b.lv0 + Math.max(0, now - BOT_EPOCH) / 86400000 * b.rate)));
/** its form (0 = villager under Lv10) */
export const botTier = (lv: number) => FORM_LEVEL.reduce((t, need, i) => (lv >= need ? i : t), 0);

/** Bangkok hour → how likely a hero is playing (evenings busy, early morning quiet) */
function onlineChance(now: number, night: number) {
  const hBkk = (new Date(now).getUTCHours() + 7) % 24;
  const base = [0.35, 0.25, 0.15, 0.1, 0.08, 0.08, 0.12, 0.2, 0.28, 0.32, 0.35, 0.38, 0.45, 0.42, 0.38, 0.4, 0.45, 0.52, 0.6, 0.66, 0.7, 0.68, 0.6, 0.48][hBkk];
  return Math.min(0.85, base * (hBkk < 6 ? 0.6 + night : 1));   // (night owls play late)
}
/** where the hero is in this block: null (offline), 'v' (the village) or 'm<n>' (farming map n) */
export function botRoom(b: BotInfo, block: number): string | null {
  const t = block * BLOCK_MS, r = rng(hash(`${b.id}:${block}`));
  if (r() > onlineChance(t, b.night)) return null;
  if (r() < 0.22) return 'v';
  const lv = botLevel(b, t), open = STAGES.filter(s => s.req <= lv);
  if (!open.length) return 'v';
  const top = open.slice(-4), st = top[Math.floor(r() * top.length)];
  return 'm' + st.n;
}
export const blockOf = (now: number) => Math.floor(now / BLOCK_MS);
/** the heroes in this room now (the same list on every device), at most `max` */
export function botsIn(room: string, now: number, max = BOT_ROOM_MAX) {
  const block = blockOf(now), out: BotInfo[] = [];
  for (let i = 0; i < BOT_N && out.length < max; i++) { const b = bot(i); if (botRoom(b, block) === room) out.push(b); }
  return out.map(b => ({ b, block }));
}
/** a room the heroes may live in: the home village and the monster maps (not the battlefield, raids, heaven, dungeons) */
export const botRoomOk = (room: string) => room === 'v' || (/^m(\d+)$/.test(room) && Number(room.slice(1)) >= 1 && Number(room.slice(1)) <= 50);
export const isBotId = (id: string) => id.startsWith('b:');
export function botById(id: string) { for (let i = 0; i < BOT_N; i++) if (bot(i).id === id) return bot(i); return null; }
