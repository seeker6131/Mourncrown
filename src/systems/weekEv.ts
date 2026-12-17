// 🎉 the weekend event (director 9 Dec, a player: "the game goes stale too fast — events often"): every Saturday–Sunday
// (Thai time) the game runs one event by itself, a different one each week, in turn: EXP +50% → monster gold +50% →
// the smelter at half price → again. Nothing to switch on; the game and the server read the same clock.
import { xmasOpen, xmasExpNow, XMAS_UNTIL } from './xmasTree';
export type WeekEvKind = 'exp' | 'gold' | 'fuse' | 'xmas';
export const WEEK_EV_KINDS: WeekEvKind[] = ['exp', 'gold', 'fuse'];
export const WEEK_EV_EXP = 50, WEEK_EV_GOLD_K = 1.5, WEEK_EV_FUSE_K = 0.5;
const BKK = 7 * 3600000, DAY = 86400000, WEEK = 7 * DAY;
/** Saturday 12 Dec 2026 00:00 Thai time — the first weekend (EXP) */
export const WEEK_EV_START = Date.UTC(2026, 11, 12) - BKK;
/** this weekend's event (or null on weekdays / before the first one) and when it ends */
export function weekEvNow(now = Date.now()): { kind: WeekEvKind; end: number; next?: undefined } | null {
  if (xmasOpen(now)) return { kind: 'xmas', end: XMAS_UNTIL };   // (🎄 the Christmas tree days win over the weekend's)
  if (now < WEEK_EV_START) return null;
  const w = Math.floor((now - WEEK_EV_START) / WEEK), t0 = WEEK_EV_START + w * WEEK;
  if (now >= t0 + 2 * DAY) return null;   // (Saturday + Sunday)
  return { kind: WEEK_EV_KINDS[w % WEEK_EV_KINDS.length], end: t0 + 2 * DAY };
}
/** the next weekend's event and when it starts */
export function weekEvNext(now = Date.now()): { kind: WeekEvKind; at: number } {
  const w = Math.max(0, Math.floor((now - WEEK_EV_START) / WEEK) + (now < WEEK_EV_START ? 0 : 1));
  return { kind: WEEK_EV_KINDS[w % WEEK_EV_KINDS.length], at: WEEK_EV_START + w * WEEK };
}
/** 🎄 (director 13 Dec: "EXP x2 — 3 days", then "start x1.2, climb x1.5 x1.8 x2.0 x2.2 — the more trees given, the more") the
 *  Christmas tree days replace a flat x2: the bonus is the whole server's ladder (systems/xmasTree.ts), never stacked on the weekend's */
export const weekEvExp = (now = Date.now()) => { const k = weekEvNow(now)?.kind; return k === 'xmas' ? xmasExpNow(now) : k === 'exp' ? WEEK_EV_EXP : 0; };
export const weekEvGoldK = (now = Date.now()) => weekEvNow(now)?.kind === 'gold' ? WEEK_EV_GOLD_K : 1;
export const weekEvFuseK = (now = Date.now()) => weekEvNow(now)?.kind === 'fuse' ? WEEK_EV_FUSE_K : 1;
export const WEEK_EV_NAME: Record<WeekEvKind, string> = { exp: '⭐ EXP +50%', gold: '💰 ทองจากมอน +50%', fuse: '🔥 โรงหลอมลดราคา 50%', xmas: '🎄 ต้นคริสต์มาส' };
