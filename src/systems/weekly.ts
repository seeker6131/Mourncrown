// 🏆 Weekly boards (director 27 Nov): who hunted the most monsters, who gained the most levels, who won the most team
// battles this week (Monday 00:00 → Sunday 24:00, Bangkok). The server counts (the kill pay, gainExp, the battle pay all run
// in act() on the server); the top 3 of each board get a title for 7 days and a small gift by mail when the week is over.
// Nothing here can be raised from the game: `wk`, `wkPrev`, `tUntil` are not client keys (server/worker.ts CLIENT_KEYS).
import type { GameState } from '../core/state';
import { addMail, type Gift } from './mail';
import { titlesOf } from '../data/achievements';

const DAY = 86400000;
export { weekId, weekEnd, wkOf, wkAdd, wkMax, wkValue, type Wk, type WkBoard } from './weekCount';
import type { WkBoard } from './weekCount';
export const WK_BOARDS: { k: WkBoard; name: string; unit: string; title: string; tname: string }[] = [
  { k: 'kills', name: '⚔ นักล่าแห่งสัปดาห์', unit: 'ตัว', title: 'wk_kills', tname: '⚔ นักล่าแห่งสัปดาห์' },
  { k: 'lv', name: '🚀 ดาวรุ่งแห่งสัปดาห์', unit: 'เลเวล', title: 'wk_lv', tname: '🚀 ดาวรุ่งแห่งสัปดาห์' },
  { k: 'pvp', name: '🏆 ราชาสมรภูมิแห่งสัปดาห์', unit: 'ครั้งที่ชนะ', title: 'wk_pvp', tname: '🏆 ราชาสมรภูมิแห่งสัปดาห์' },
  { k: 'tower', name: '🗼 นักปีนหอคอยแห่งสัปดาห์', unit: 'ชั้น', title: 'wk_tower', tname: '🗼 นักปีนหอคอยแห่งสัปดาห์' },   // (director 27 Nov: the highest floor cleared this week)
];
export const WK_TITLE_DAYS = 7;
type WS = GameState & { tUntil?: Record<string, number>; title?: string | null };

/** the gift by place */
export function wkGift(rank: number): Gift { return rank === 1 ? { gold: 100000, items: [{ id: 'secret_box', qty: 3 }] } : rank === 2 ? { gold: 60000, items: [{ id: 'secret_box', qty: 2 }] } : { gold: 40000, items: [{ id: 'secret_box', qty: 1 }] }; }
/** (server, Player DO) place `rank` on board `k` for week w: the title for 7 days + the gift letter — once (the letter id) */
export function wkPay(s: GameState, w: number, k: WkBoard, rank: number, now = Date.now()): boolean {
  const b = WK_BOARDS.find(q => q.k === k); if (!b || rank < 1 || rank > 3) return false;
  const id = `wk${w}-${k}`;
  if (!addMail(s, { id, from: 'อันดับประจำสัปดาห์', title: `${b.name} อันดับ ${rank}!`, text: `ยินดีด้วย! สัปดาห์ที่แล้วคุณได้อันดับ ${rank} — ได้ฉายา「${b.tname}」${WK_TITLE_DAYS} วัน + ของรางวัล`, until: now + 14 * DAY, ...wkGift(rank) }, now)) return false;
  const ts = titlesOf(s); if (!ts.includes(b.title)) ts.push(b.title);
  const p = s as WS; (p.tUntil ??= {})[b.title] = Math.max(p.tUntil[b.title] ?? 0, now + WK_TITLE_DAYS * DAY);
  return true;
}
/** (server) the 7-day titles that ran out are taken back (and taken off if worn); true = something changed */
export function wkExpire(s: GameState, now = Date.now()): boolean {
  const p = s as WS; if (!p.tUntil) return false;
  let ch = false;
  for (const [id, until] of Object.entries(p.tUntil)) if (now >= until) {
    const ts = titlesOf(s), i = ts.indexOf(id); if (i >= 0) ts.splice(i, 1);
    if (p.title === id) p.title = null;
    delete p.tUntil[id]; ch = true;
  }
  return ch;
}
