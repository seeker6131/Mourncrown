// ⚔ The team dungeon "ดันเจี้ยนพิเศษ (ทีม)" (director 11 Dec): a party of 2-4 heroes, Lv30+, three stages a day — each one
// once (sunken coral palace, clockwork forge, hall of nightmare mirrors). Three waves, then the stage's boss. The fuller the
// party, the harder each hero hits (the boss grows slower than the party): a full party of 4 clears easiest. The best pay
// of any run in the game, and team shards (เศษตราทีม) for the team shop: a wing only sold there, rare materials, the team box.
// Pure rules: the game shows them, the server runs them (handlers.ts tdEnter / tdPay / tdBuy / tdBox, worker.ts the room).
import type { GameState } from '../core/state';
import { dayKey } from './daily';
import { addItem, countItem, removeItem } from './inventory';
import { itemDef } from '../data/items';
import { addLootMail, type MailLoot } from './mail';
import { weekId } from './weekCount';
import { mountsOf } from './mounts';
import { grantSeaName } from './cosmetics';
import type { MountId } from '../data/mounts';

export const TD_MAPS = [561, 562, 563] as const;
export const isTeamDng = (n: number) => n === 561 || n === 562 || n === 563;
/** 0 / 1 / 2 for maps 561 / 562 / 563 */
export const tdIdx = (n: number) => Math.max(0, Math.min(2, n - 561));
export const TD_LV = 30, TD_MIN = 2, TD_MAX = 4, TD_RUNS = 3;
/** a run lasts at most this long (s); the waves (monsters each, before the boss) */
export const TD_SECS = 600, TD_WAVES = [8, 10, 12];
/** a run of 2+ heroes starts this long after the second hero arrives (ms) — time to gather */
export const TD_START_MS = 8000;
/** each stage is tougher than the one before (HP and hits) */
export const TD_STAGE_K = [1, 1.3, 1.65];
/** the monsters' level: the party's average level, never under 30, never over 150, +4 a stage */
export const tdLevel = (lvs: number[], n: number) => Math.max(TD_LV, Math.min(150, Math.round(lvs.reduce((a, b) => a + b, 0) / Math.max(1, lvs.length)))) + 4 * tdIdx(n);
/** ⚔ the team's damage bonus by heroes in the room (director: "the fuller the team, the more damage") */
/** 📜 the bond scroll (director 11 Dec): used inside a run, the whole team hits harder for a while — one at a time */
export const TD_SCROLL = 'td_scroll', TD_BUFF = { ms: 60000, k: 1.25 };
/** the team's damage now: the party bonus × the scroll while it runs */
export const tdDmgK = (heroes: number, buffLeftMs: number) => tdTeamK(heroes) * (buffLeftMs > 0 ? TD_BUFF.k : 1);
export const tdTeamK = (n: number) => [1, 1, 1.15, 1.3, 1.45][Math.max(0, Math.min(4, Math.floor(n) || 0))];
/** the monsters' / boss's HP: grows with the party, slower than the party's damage (×players ×tdTeamK) */
export const tdMobHpK = (n: number) => 1 + 0.45 * (Math.max(1, Math.min(4, n)) - 1);
export const tdBossHpK = (n: number) => 1 + 0.65 * (Math.max(1, Math.min(4, n)) - 1);
/** numbers the room uses for HP (× the level's normal HP and the gear factor) */
export const TD_MOB = { hp: 1.3, atk: 1.2 }, TD_BOSS = { hp: 4.5, atk: 1.5 };
export const tdRoom = (n: number, party: string) => `m${n}-${party.replace(/[^a-z0-9]/gi, '').slice(0, 24)}`;
export const tdPartyOfRoom = (room: string) => /^m56[123]-([a-z0-9]+)$/i.exec(room)?.[1] ?? '';

// ── the hero's day ───────────────────────────────────────────────────────────────────────────────────────────────
export interface TdRun { n: number; at: number; party: string; paid?: boolean }
export interface TdState { day: string; done: number[]; cur?: TdRun; wk?: number; bought?: Record<string, number>; /** runs won, ever (the titles) */ cl?: number }
type S = GameState & { tdg?: TdState; wings?: string[] };
const wingsOf = (s: GameState) => ((s as S).wings ??= []);
export function tdOf(s: GameState, now: number): TdState {
  const st = s as S, d = dayKey(now);
  if (!st.tdg) st.tdg = { day: d, done: [] };
  if (st.tdg.day !== d) { st.tdg.day = d; st.tdg.done = []; }
  return st.tdg;
}
/** 🎖 titles for runs won (director 11 Dec) — ids in SPECIAL_TITLES */
export const TD_TITLES: [number, string][] = [[10, 'td10'], [50, 'td50'], [100, 'td100']];
/** count one run won; returns a title just earned (or null) */
export function tdClear(s: GameState, now: number, titles: string[]): string | null {
  const t = tdOf(s, now); t.cl = (t.cl ?? 0) + 1;
  for (const [n, id] of TD_TITLES) if (t.cl >= n && !titles.includes(id)) { titles.push(id); return id; }
  return null;
}
export const tdLeft = (s: GameState, now: number) => Math.max(0, TD_RUNS - tdOf(s, now).done.length);
/** a run still open (its room may still pay): entered within the time + a margin */
export const tdOpen = (r: TdRun | undefined, now: number) => !!r && !r.paid && now - r.at < (TD_SECS + 120) * 1000;

export interface TdParty { id: string; members: { id: string; lv: number }[] }
/** may this hero go in? 'ok' + whether it is a re-entry (the same run, after a dropped connection: never counted again) */
export function tdCheck(s: GameState, n: number, p: TdParty | null, me: string, now: number): { ok: true; again: boolean } | { refused: string } {
  if (!isTeamDng(n)) return { refused: 'map' };
  if (s.level < TD_LV) return { refused: 'level' };
  if (!p || !p.members.some(m => m.id === me)) return { refused: 'party' };
  if (p.members.length < TD_MIN) return { refused: 'few' };
  const t = tdOf(s, now);
  if (t.cur && t.cur.n === n && t.cur.party === p.id && tdOpen(t.cur, now)) return { ok: true, again: true };
  if (t.done.includes(n)) return { refused: 'done' };
  if (t.done.length >= TD_RUNS) return { refused: 'left' };
  return { ok: true, again: false };
}
export function tdEnter(s: GameState, n: number, p: TdParty | null, me: string, now: number) {
  const c = tdCheck(s, n, p, me, now); if ('refused' in c) return c;
  const t = tdOf(s, now);
  if (!c.again) { t.done.push(n); t.cur = { n, at: now, party: p!.id }; }
  return { ok: true as const, again: c.again, room: tdRoom(n, p!.id), left: tdLeft(s, now) };
}

// ── the pay ──────────────────────────────────────────────────────────────────────────────────────────────────────
export const TD_SHARD = 'td_shard', TD_BOX = 'td_box';
/** what one hero is paid for a cleared stage (never shown as numbers: the result window lists what came) */
export function tdLoot(n: number, heroes: number, secs: number, lv: number, rnd: () => number) {
  const i = tdIdx(n), k = Math.max(TD_MIN, Math.min(TD_MAX, heroes));
  const shards = [5, 7, 9][i] + 2 * (k - TD_MIN) + (secs < TD_SECS / 2 ? 2 : 0);
  const gold = Math.round((200 + lv * 40) * 5 * 2.5 * [1, 1.2, 1.4][i]);
  const items: Record<string, number> = { [TD_SHARD]: shards, mana_shard: 8 + Math.floor(rnd() * 5) + 2 * i, ancient_core: 1 + (rnd() < 0.5 ? 1 : 0) + (i === 2 ? 1 : 0) };
  if (rnd() < [0.25, 0.35, 0.5][i] + 0.05 * (k - TD_MIN)) items[TD_BOX] = 1;
  if (lv >= 90 && rnd() < 0.5) items.mat_feather = 1 + i;
  return { gold, items, gear: i === 2 ? 3 : 2 };
}
/** into the bag, or the mailbox when full (always received) */
export function giveOrMail(s: GameState, items: Record<string, number>, from: string, title: string, now: number) {
  const toMail: MailLoot[] = [];
  for (const [id, q] of Object.entries(items)) if (q > 0 && !addItem(s, id, q)) toMail.push({ id, qty: q, rar: itemDef(id).rarity });
  return toMail.length > 0 && !!addLootMail(s, { from, title, text: 'กระเป๋าเต็ม — รางวัลมาอยู่ที่นี่' }, toMail, now);
}

// ── the team shop (shards → goods) ───────────────────────────────────────────────────────────────────────────────
export const TD_WING = 'x_trio';
export interface TdGood { id: string; name: string; cost: number; item?: string; qty?: number; wing?: string; mount?: MountId; /** 🌊 a name colour */ name2?: 'sea'; /** 🐾 a pet */ pet?: 'squid'; /** at most this many a week */ wk?: number }
export const TD_SHOP: TdGood[] = [
  { id: 'wing', name: 'ปีกสามสายสัมพันธ์', cost: 600, wing: TD_WING },
  { id: 'squid', name: 'หมึกยักษ์ทะเลลึก', cost: 900, mount: 'squid' },   // (🐙 director 11 Dec: one per account)
  { id: 'box', name: 'กล่องดันทีม', cost: 40, item: TD_BOX, qty: 1, wk: 10 },
  { id: 'feather', name: 'ขนนกเทวา ×5', cost: 30, item: 'mat_feather', qty: 5, wk: 5 },
  { id: 'skylight', name: 'ผลึกแสงสวรรค์ ×2', cost: 45, item: 'mat_skylight', qty: 2, wk: 5 },
  { id: 'godheart', name: 'หัวใจเทพร่วงหล่น ×1', cost: 160, item: 'mat_godheart', qty: 1, wk: 1 },
  { id: 'core', name: 'แก่นโบราณ ×3', cost: 25, item: 'ancient_core', qty: 3, wk: 5 },
  { id: 'abyss', name: 'ผลึกอเวจี ×1', cost: 35, item: 'abyss_shard', qty: 1, wk: 5 },
  { id: 'scroll', name: 'ม้วนพลังสายสัมพันธ์ ×1', cost: 40, item: TD_SCROLL, qty: 1, wk: 3 },   // (📜 the whole team, one run)
  { id: 'name', name: 'สีชื่อฟ้าทะเลลึก', cost: 300, name2: 'sea' },   // (🌊 one per account)
  { id: 'pet', name: 'หมึกจิ๋ว', cost: 450, pet: 'squid' },   // (🐙 one per account)
  { id: 'sbox', name: 'กล่องลับเทวา ×1', cost: 50, item: 'secret_box', qty: 1, wk: 3 },
];
export const tdGood = (id: string) => TD_SHOP.find(g => g.id === id) ?? null;
function tdWeek(s: GameState, now: number) { const t = tdOf(s, now), w = weekId(now); if (t.wk !== w) { t.wk = w; t.bought = {}; } return t.bought ??= {}; }
export const tdBoughtThisWeek = (s: GameState, id: string, now: number) => tdWeek(s, now)[id] ?? 0;
/** one-per-account goods already owned */
export const tdOwned = (s: GameState, g: TdGood) => !!((g.wing && wingsOf(s).includes(g.wing)) || (g.mount && mountsOf(s).includes(g.mount)) || (g.name2 && ((s as S & { nameColors?: string[] }).nameColors ?? []).includes(g.name2)) || (g.pet && ((s as S & { pets?: string[] }).pets ?? []).includes(g.pet)));
/** 📜 may this hero read a bond scroll now: in an open run, holding one (nothing taken here) */
export function tdScrollCheck(s: GameState, now: number): { room: string; n: number } | { refused: string } {
  const t = tdOf(s, now), cur = t.cur;
  if (!cur || !tdOpen(cur, now)) return { refused: 'run' };
  if (countItem(s, TD_SCROLL) < 1) return { refused: 'scroll' };
  return { room: tdRoom(cur.n, cur.party), n: cur.n };
}
/** buy one good: everything checked before the shards are taken; the good is given before they are */
export function tdBuy(s: GameState, id: string, now: number): { ok: true; good: TdGood } | { refused: string } {
  const g = tdGood(id); if (!g) return { refused: 'what' };
  if (tdOwned(s, g)) return { refused: 'owned' };
  if (countItem(s, TD_SHARD) < g.cost) return { refused: 'shards' };
  const b = tdWeek(s, now);
  if (g.wk && (b[g.id] ?? 0) >= g.wk) return { refused: 'week' };
  if (g.wing) wingsOf(s).push(g.wing);
  else if (g.mount) mountsOf(s).push(g.mount);
  else if (g.name2) grantSeaName(s);
  else if (g.pet) { const p = s as S & { pets?: string[] }; p.pets = [...(p.pets ?? []), g.pet]; }
  else if (g.item && !addItem(s, g.item, g.qty ?? 1)) return { refused: 'bag' };
  removeItem(s, TD_SHARD, g.cost); b[g.id] = (b[g.id] ?? 0) + 1;
  return { ok: true, good: g };
}

// ── the team box (opened by the server) ─────────────────────────────────────────────────────────────────────────
/** what one box holds (never shown as chances) */
export function tdBoxRoll(s: GameState, rnd: () => number): { gold: number; items: Record<string, number>; wing?: string } {
  const r = rnd();
  if (r < 0.006 && !wingsOf(s).includes(TD_WING)) return { gold: 0, items: {}, wing: TD_WING };
  if (r < 0.04) return { gold: 0, items: { mat_godheart: 1 } };
  if (r < 0.12) return { gold: 0, items: { secret_box: 1 } };
  if (r < 0.3) return { gold: 0, items: { mat_skylight: 1 + Math.floor(rnd() * 2) } };
  if (r < 0.5) return { gold: 0, items: { mat_feather: 3 + Math.floor(rnd() * 4) } };
  if (r < 0.7) return { gold: 0, items: { [TD_SHARD]: 6 + Math.floor(rnd() * 10) } };
  if (r < 0.85) return { gold: 0, items: { ancient_core: 2 + Math.floor(rnd() * 3), mana_shard: 15 + Math.floor(rnd() * 16) } };
  return { gold: Math.round((20000 + s.level * 1500) * (1 + rnd())), items: {} };
}
export function tdBoxOpen(s: GameState, rnd: () => number, now: number): { ok: true; gold: number; items: Record<string, number>; wing?: string; mailed: boolean } | { refused: string } {
  if (countItem(s, TD_BOX) < 1) return { refused: 'none' };
  const got = tdBoxRoll(s, rnd);
  removeItem(s, TD_BOX, 1);   // (the box is gone first, then what it held is given — the bag full sends it to the mailbox)
  if (got.wing) wingsOf(s).push(got.wing);
  s.gold += got.gold;
  const mailed = giveOrMail(s, got.items, '⚔ ดันเจี้ยนพิเศษ (ทีม)', 'ของจากกล่องดันทีม', now);
  return { ok: true, ...got, mailed };
}
