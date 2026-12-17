// 💌 Welcome back (director 27 Nov): a hero away for 3 days or more finds a gift letter on return — potions, EXP tonics and
// gold by level — at most once every 30 days (no "leave on purpose for a gift" farming), from Lv10 (not fresh throwaway
// accounts). The server decides: "away since" is when this hero's save was last written (server/worker.ts Player).
import type { GameState } from '../core/state';
import { addMail, type Gift } from './mail';

const DAY = 86400000;
export const CB_AWAY = 3 * DAY, CB_EVERY = 30 * DAY, CB_MIN_LV = 10;
type CS = GameState & { cbAt?: number };
/** the gift for a hero of this level */
export function comebackGiftOf(level: number): Gift {
  return { gold: Math.min(200000, level * 2000), items: [{ id: 'hp_potion_l', qty: 20 }, { id: 'mp_potion', qty: 20 }, { id: 'tonic_exp', qty: 2 }, { id: 'tonic_atk', qty: 2 }, { id: 'scroll_return', qty: 3 }] };
}
/** (server, when the game connects) away long enough and not given lately: the letter goes in; true = given */
export function comeback(s: GameState, lastAt: number, now = Date.now()): boolean {
  const c = s as CS;
  if (!lastAt || now - lastAt < CB_AWAY || (s.level ?? 1) < CB_MIN_LV || now - (c.cbAt ?? 0) < CB_EVERY) return false;
  c.cbAt = now;
  const days = Math.floor((now - lastAt) / DAY);
  return !!addMail(s, { id: 'cb' + now.toString(36), from: 'ทีมงาน Mourncrown', title: '💌 ยินดีต้อนรับกลับมา!', text: `หายไป ${days} วัน คิดถึงนะ! ของขวัญต้อนรับกลับ: ยา ยาปัญญา ยาเพิ่มพลัง และทอง — ไปลุยต่อกันเลย`, until: now + 14 * DAY, ...comebackGiftOf(s.level ?? 1) }, now);
}
